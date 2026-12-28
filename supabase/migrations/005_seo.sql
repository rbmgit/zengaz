begin;
-- Marketing URLs never replace SKUs or the original immutable product slug.
create table public.product_routes (
 path_slug text primary key check(length(path_slug)<=90 and path_slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
 sku text not null references public.products(sku),active boolean not null,
 editor uuid not null references auth.users,changed timestamptz not null default now()
);
create unique index one_live_url on public.product_routes(sku) where active;
alter table public.product_routes enable row level security;
revoke all on public.product_routes from public,anon,authenticated;
create function public.guard_alias() returns trigger language plpgsql security definer set search_path='' as $$
begin
 perform pg_advisory_xact_lock(hashtext('slug:'||new.slug));
 if exists(select 1 from public.product_routes where path_slug=new.slug and sku<>new.sku) then raise exception 'Reserved public URL';end if;
 return new;
end$$;
create trigger guard_alias before insert or update of slug on public.products for each row execute function public.guard_alias();
alter function public.manage_site(jsonb) rename to manage_site41;
revoke all on function public.manage_site41(jsonb) from public,anon,authenticated;
create function public.manage_site(d jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare result jsonb; code text:=d->>'id'; proposed text:=d->>'slug';original text; current_slug text;
begin
 if not public.has_role(array['OWNER']) then raise exception 'Forbidden';end if;
 if d->>'kind'='slug' then
 select slug into strict original from public.products where sku=code for update;
 select coalesce((select path_slug from public.product_routes where sku=code and active),original) into current_slug;
 if current_slug is distinct from d->>'previous' or proposed is null or proposed=current_slug then raise exception 'Reload product URL';end if;
 perform pg_advisory_xact_lock(hashtext('slug:'||proposed));
 if exists(select from public.products where slug=proposed and sku<>code) or exists(select from public.product_routes where path_slug=proposed and sku<>code) or exists(select from public.publications where id='/product/'||proposed||'/' and kind='redirect') then raise exception 'URL already in use';end if;
 update public.product_routes set active=false where sku=code and active;
 insert into public.product_routes values(proposed,code,true,auth.uid(),now())
 on conflict(path_slug) do update set active=true,editor=auth.uid(),changed=now();
 if exists(select from public.publications where id='/product/'||current_slug||'/' and kind='seo') then
 update public.publications set id='/product/'||proposed||'/',updated=now() where id='/product/'||current_slug||'/' and kind='seo';
 end if;
 insert into public.revisions(entry) values(d||jsonb_build_object('editor',auth.uid(),'updated',now()));
 return 'true';
 end if;
 if d->>'kind'='article' and code='/panduan/merawat-desain/' then raise exception 'Reserved guide';end if;
 result:=public.manage_site41(d);
 if d->>'kind'='read' then result:=result||jsonb_build_object('slugs',coalesce((select jsonb_object_agg(sku,path_slug) from public.product_routes where active),'{}'::jsonb));end if;
 return result;
end$$;
revoke all on function public.manage_site(jsonb) from public,anon;
grant execute on function public.manage_site(jsonb) to authenticated;
alter function public.site_v4() rename to site_v41;
revoke all on function public.site_v41() from public,anon,authenticated;
create function public.site_v4() returns jsonb language sql stable security definer set search_path='' as $$
select public.site_v41()||jsonb_build_object('paths',coalesce((select jsonb_agg(jsonb_build_object('sku',r.sku,'slug',r.path_slug,'active',r.active)) from public.product_routes r join public.products p using(sku) where p.status='published'),'[]'::jsonb))
$$;
revoke all on function public.site_v4() from public;
grant execute on function public.site_v4() to anon,authenticated;
commit;
