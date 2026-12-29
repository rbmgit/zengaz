begin;
create table if not exists public.global_models(
 id text primary key check(id ~ '^[a-zA-Z0-9-]{1,60}$'),
 draft jsonb not null, live jsonb, revision integer not null default 1,
 updated_by uuid not null references auth.users(id), updated_at timestamptz not null default now()
);
create unique index if not exists global_route on public.global_models(lower(id));
create table if not exists public.global_history(
 id text references public.global_models(id), revision int, actor uuid references auth.users(id),
 action text not null, snapshot jsonb not null, created_at timestamptz not null default now(),primary key(id,revision));
alter table public.global_models enable row level security;
alter table public.global_history enable row level security;
revoke all on public.global_models,public.global_history from public,anon,authenticated;
create or replace function public.global_published() returns jsonb language sql stable security definer set search_path='' as $$
select coalesce(jsonb_agg(live order by (live->'entries'->0->>'page')::int),'[]') from public.global_models where live is not null
$$;
create or replace function public.global_workspace() returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if not public.has_role(array['OWNER','CATALOGUE_ADMIN']) then raise exception 'Forbidden';end if;
 return jsonb_build_object('rows',(select coalesce(jsonb_agg(jsonb_build_object('doc',draft,'revision',revision,'active',live is not null) order by id),'[]') from public.global_models),
 'events',(select coalesce(jsonb_agg(t),'[]') from (select id,revision,action,created_at,actor from public.global_history order by created_at desc limit 100)t));
end $$;
create or replace function public.global_save(doc jsonb,expected int,operation text) returns integer language plpgsql security definer set search_path='' as $$
declare k text:=doc->>'id'; old public.global_models; v jsonb; a jsonb; n integer; seen int[]:='{}'; page_no int;
begin
 if not public.has_role(array['OWNER','CATALOGUE_ADMIN']) or operation is null or operation not in ('draft','publish','withdraw') or (operation<>'draft' and not public.has_role(array['OWNER'])) then raise exception 'Forbidden';end if;
 if k is null or length(doc::text)>120000 or coalesce(length(trim(doc->>'name')),0)<1 or coalesce(length(trim(doc->>'description')),0)<5 or coalesce(doc->>'category','')='' or coalesce(doc->>'image','')!~'^[0-9]{1,7}$' or jsonb_typeof(doc->'entries') is distinct from 'array' or jsonb_array_length(doc->'entries')<1 or doc ?| array['price','stock','offer','checkout'] then raise exception 'Data model tidak valid';end if;
 for a in select value from jsonb_array_elements(doc->'entries') loop
 page_no:=(a->>'page')::int;
 if page_no is null or page_no not between 2 and 87 or page_no=any(seen) or coalesce(a->>'title','')='' or jsonb_typeof(a->'images') is distinct from 'array' or exists(select from jsonb_array_elements_text(a->'images') as x where x is null or x!~'^[0-9]{1,7}$') then raise exception 'Periksa halaman, gambar atau duplikasi';end if;
 seen:=array_append(seen,page_no);
 end loop;
 if operation='publish' then perform pg_advisory_xact_lock(20727007);end if;
 select * into old from public.global_models where id=k for update;
 if coalesce(old.revision,0) is distinct from expected then raise exception 'Versi berubah, muat ulang';end if;
 if operation='publish' and exists(select from public.global_models m, jsonb_array_elements(m.live->'entries') a1 where m.id<>k and (a1->>'page')::integer=any(seen)) then raise exception 'Halaman sudah dipakai model aktif';end if;
 if operation='publish' and (doc->>'reviewed' is distinct from 'true' or old.draft is distinct from doc) then raise exception 'Simpan dan tinjau draf dahulu';end if;
 if operation='draft' and old.draft=doc then return old.revision;end if;
 v:=case operation when 'withdraw' then null when 'publish' then doc-'reviewed'-'mapping' else old.live end;
 n:=expected+1;
 if expected=0 then insert into public.global_models(id,draft,live,updated_by) values(k,doc,v,auth.uid());
 else update public.global_models set draft=doc,live=v,revision=n,updated_by=auth.uid(),updated_at=now() where id=k;end if;
 insert into public.global_history values(k,n,auth.uid(),operation,doc,now());
 return n;
end $$;
revoke all on function public.global_workspace(),public.global_save(jsonb,int,text),public.global_published() from public,anon,authenticated;
grant execute on function public.global_workspace(),public.global_save(jsonb,int,text) to authenticated;
grant execute on function public.global_published() to anon,authenticated;
commit;
