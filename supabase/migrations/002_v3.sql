-- Apply once after 001. Preserve old ledger, keys and seed.
begin;
alter table public.products add column seo_title text, add column seo_description text;
create table public.collections(name text primary key, slug text unique not null, created_at timestamptz default now(), check(char_length(btrim(name)) between 1 and 80), check(slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'));
insert into public.collections(name,slug) select distinct collection, trim(both '-' from regexp_replace(lower(collection),'[^a-z0-9]+','-','g')) from public.products;
alter table public.collections enable row level security;
revoke all on public.collections from public,anon,authenticated;
grant select on public.collections to authenticated;
create policy collections_read on public.collections for select to authenticated using((select public.has_role(array['OWNER','CATALOGUE_ADMIN','READ_ONLY','WAREHOUSE_OPERATOR'])));
create trigger audit_collections after insert or update on public.collections for each row execute function public.audit_change();
create trigger audit_warehouses after insert or update on public.warehouses for each row execute function public.audit_change();

create function public.add_collection(label text) returns void language plpgsql security definer set search_path='' as $$
begin
 if not public.has_role(array['OWNER','CATALOGUE_ADMIN']) then raise exception 'Forbidden'; end if;
 if label is distinct from btrim(label) then raise exception 'Whitespace';end if;
 insert into public.collections(name,slug) values(label,trim(both '-' from regexp_replace(lower(label),'[^a-z0-9]+','-','g'))) on conflict(name) do nothing;
end $$;
create function public.manage_access(account uuid, permission text) returns void language plpgsql security definer set search_path='' as $$
begin
 if not public.has_role(array['OWNER']) or account=auth.uid() then raise exception 'Forbidden'; end if;
 if permission='REVOKE' then
   delete from public.user_roles where user_id=account;
   if found then insert into public.audit_logs(table_name,action,actor,record_key) values('user_roles','DELETE',auth.uid(),account::text);end if;
 else
   insert into public.user_roles values(account,permission) on conflict(user_id) do update set role=excluded.role;
 end if;
end $$;
create function public.add_warehouse(code text,label text) returns void language plpgsql security definer set search_path='' as $$
begin
 if not public.has_role(array['OWNER']) or code !~ '^[a-z0-9_-]{1,40}$' or length(trim(label)) not between 1 and 100 then raise exception 'Forbidden or invalid';end if;
 insert into public.warehouses values(code,label);
end $$;

-- Preserve original product validation and price audit behind a stricter entry point.
alter function public.save_product(jsonb,text) rename to save_product_v21;
revoke all on function public.save_product_v21(jsonb,text) from public,anon,authenticated;
create function public.save_product(item jsonb,price_reason text default '') returns void language plpgsql security definer set search_path='' as $$
declare oldrow public.products%rowtype; a text; spec jsonb; s text:=item->>'sku'; threshold integer;
begin
 if not public.has_role(array['OWNER','CATALOGUE_ADMIN']) then raise exception 'Forbidden';end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext(s));
 select * into oldrow from public.products where sku=s for update;
 if item ? 'updated_at' and oldrow.updated_at is distinct from (item->>'updated_at')::timestamptz then raise exception 'Stale product';end if;
 a:=coalesce(item->>'price_status',oldrow.price_status,'preliminary');
 if oldrow.price is distinct from (item->>'price')::int and oldrow.price is not null then a:='preliminary';end if;
 if a not in ('approved','preliminary') or (a<>coalesce(oldrow.price_status,'preliminary') and not public.has_role(array['OWNER'])) then raise exception 'Owner price approval required';end if;
 spec:=coalesce(item->'specifications',oldrow.specifications,'{}'::jsonb);
 threshold:=coalesce((item->>'minimum_stock')::int,oldrow.minimum_stock,0);
 if length(trim(item->>'name')) not between 1 and 120 or length(trim(item->>'brand')) not between 1 and 100 or
 length(item->>'description')>3000 or length(item->>'seo_title')>90 or length(item->>'seo_description')>220 or
 jsonb_typeof(spec)<>'object' or length(spec::text)>4096 then raise exception 'Invalid product'; end if;
 if exists(select 1 from jsonb_each(spec) where jsonb_typeof(value) not in ('string','number','boolean') or trim(key)='') then raise exception 'Invalid specifications';end if;
 perform public.add_collection(item->>'collection');
 perform public.save_product_v21(item,price_reason);
 update public.products set price_status=a,specifications=spec,minimum_stock=threshold,
 seo_title=case when item?'seo_title' then nullif(item->>'seo_title','') else seo_title end,
 seo_description=case when item?'seo_description' then nullif(item->>'seo_description','') else seo_description end where sku=s;
end $$;
create function public.batch_products(items jsonb,reason text) returns integer language plpgsql security definer set search_path='' as $$
declare rowdata jsonb; currentrow public.products%rowtype;
begin
 if not public.has_role(array['OWNER','CATALOGUE_ADMIN']) or jsonb_array_length(items) not between 1 and 200 or
 (select count(distinct v->>'sku') from jsonb_array_elements(items)v)<>jsonb_array_length(items) then raise exception 'Invalid batch';end if;
 for rowdata in select value from jsonb_array_elements(items) order by value->>'sku' loop
   perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext(rowdata->>'sku'));
   select * into strict currentrow from public.products where sku=rowdata->>'sku' for update;
   if rowdata - array['sku','name','collection','status','price','featured','updated_at']::text[] <> '{}'::jsonb then raise exception 'Unexpected field';end if;
   perform public.save_product(to_jsonb(currentrow)||rowdata||'{"operation":"update"}'::jsonb,reason);
 end loop;
 return jsonb_array_length(items);
end $$;

alter function public.public_catalogue() rename to catalogue_v21;
revoke all on function public.catalogue_v21() from public,anon,authenticated;
create function public.public_catalogue() returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(j||jsonb_build_object('legacy_id',p.legacy_id,'seo_title',p.seo_title,'seo_description',p.seo_description) order by p.sku),'[]'::jsonb)
 from jsonb_array_elements(public.catalogue_v21()) j join public.products p on p.sku=j->>'sku' where p.status='published'
$$;
revoke all on function public.public_catalogue() from public;
grant execute on function public.public_catalogue() to anon, authenticated;
-- New uploads pass only through the validated server endpoint. Preserve existing public bucket links.
revoke insert on public.product_images from authenticated;
drop policy catalogue_upload on storage.objects;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('zg-private','zg-private',false,2000000,array['image/webp']);
alter table public.product_images add column uploaded_by uuid references auth.users(id);
create function public.attach_media(account uuid,code text,filename text,caption text) returns void language plpgsql security definer set search_path='' as $$
begin
 if not exists(select 1 from public.user_roles where user_id=account and role in ('OWNER','CATALOGUE_ADMIN')) or filename !~ '^[0-9a-f-]{36}\.webp$' or length(trim(caption)) not between 1 and 120 then raise exception 'Forbidden or invalid';end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext(code));
 insert into public.product_images(sku,src,label,position,uploaded_by) select code,'/assets/images/products/live/'||filename,caption,coalesce(max(position),-1)+1,account from public.product_images where sku=code;
end $$;
revoke all on function public.attach_media(uuid,text,text,text) from public,anon,authenticated;
grant execute on function public.attach_media(uuid,text,text,text) to service_role;
create function public.promote_image(code text,photo bigint) returns void language plpgsql security definer set search_path='' as $$
declare pos int;
begin
 if not public.has_role(array['OWNER','CATALOGUE_ADMIN']) then raise exception 'Forbidden';end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext(code));
 select position into strict pos from public.product_images where sku=code and id=photo for update;
 if pos>0 then
 update public.product_images set position=(select max(position)+1 from public.product_images where sku=code) where id=photo;
 update public.product_images set position=pos where sku=code and position=pos-1;
 update public.product_images set position=pos-1 where id=photo;
 end if;
end $$;


alter table public.inventory_movements add column reversal_of bigint unique references public.inventory_movements(id);
alter table public.stocktake_items add column observed_at timestamptz;
alter table public.stocktake_sessions add column reviewed_by uuid references auth.users(id),add column reviewed_at timestamptz;
grant select on public.stocktake_sessions,public.stocktake_items to authenticated;
create policy take_read on public.stocktake_sessions for select to authenticated using((select public.has_role(array['OWNER','WAREHOUSE_OPERATOR','READ_ONLY'])));
create policy take_items_read on public.stocktake_items for select to authenticated using((select public.has_role(array['OWNER','WAREHOUSE_OPERATOR','READ_ONLY'])));
create trigger audit_take after insert or update on public.stocktake_sessions for each row execute function public.audit_change();
alter function public.record_movement(jsonb) rename to movement_v21;
revoke all on function public.movement_v21(jsonb) from public,anon,authenticated;
create function public.record_movement(item jsonb) returns bigint language plpgsql security definer set search_path='' as $$
begin
 if item->>'kind'='stocktake' or (item->>'kind'<>'transfer' and nullif(item->>'destination_id','') is not null) or length(item->>'notes')>2000 or length(item->>'reference')>100 then raise exception 'Use stocktake session or correct parameters';end if;
 return public.movement_v21(item);
end $$;
create function public.submit_count(session_key uuid,location_id text,counts jsonb) returns void language plpgsql security definer set search_path='' as $$
declare rowdata jsonb; bal public.inventory_balances%rowtype;
begin
 if not public.has_role(array['OWNER','WAREHOUSE_OPERATOR']) or coalesce(jsonb_array_length(counts),0) not between 1 and 200 then raise exception 'Invalid count or role';end if;
 insert into public.stocktake_sessions(id,warehouse_id,status,created_by) values(session_key,location_id,'pending',auth.uid());
 for rowdata in select value from jsonb_array_elements(counts) order by value->>'sku' loop
   select * into strict bal from public.inventory_balances where sku=rowdata->>'sku' and warehouse_id=location_id for update;
   if rowdata->>'counted' is null or (rowdata->>'counted')::int<bal.reserved then raise exception 'Check reserved units';end if;
   insert into public.stocktake_items(session_id,sku,expected,counted,observed_at) values(session_key,bal.sku,bal.sellable,(rowdata->>'counted')::int,bal.updated_at);
 end loop;
end $$;
create function public.review_count(session_key uuid,approve boolean) returns void language plpgsql security definer set search_path='' as $$
declare sess public.stocktake_sessions%rowtype; r public.stocktake_items%rowtype; bal public.inventory_balances%rowtype;
begin
 if not public.has_role(array['OWNER']) or approve is null then raise exception 'Forbidden';end if;
 select * into strict sess from public.stocktake_sessions where id=session_key and status='pending' for update;
 if approve then
   if sess.created_by=auth.uid() then raise exception 'Independent review required';end if;
   for r in select * from public.stocktake_items where session_id=session_key order by sku loop
     perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext(r.sku));
     select * into strict bal from public.inventory_balances where sku=r.sku and warehouse_id=sess.warehouse_id for update;
     if bal.updated_at is distinct from r.observed_at or bal.sellable<>r.expected then raise exception 'Stale count';end if;
     perform public.movement_v21(jsonb_build_object('sku',r.sku,'warehouse_id',sess.warehouse_id,'kind','stocktake','quantity',r.counted,'request_id',gen_random_uuid(),'notes','Approved count','reference',session_key));
   end loop;
 end if;
 update public.stocktake_sessions set status=case when approve then 'approved' else 'rejected' end,reviewed_by=auth.uid(),reviewed_at=now() where id=session_key;
end $$;
-- Exact latest-event reversal only. Check both endpoints for transfers.
create function public.reverse_move(original_id bigint,retry_id uuid,reason text) returns bigint language plpgsql security definer set search_path='' as $$
declare m public.inventory_movements%rowtype; old public.inventory_movements%rowtype; k text; snapshot jsonb; bal public.inventory_balances%rowtype; result bigint;
begin
 if not public.has_role(array['OWNER']) or coalesce(length(trim(reason)),0) not between 1 and 500 or retry_id is null then raise exception 'Forbidden or missing reason'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext(retry_id::text));
 select * into old from public.inventory_movements where request_id=retry_id;
 if found then
   if old.reversal_of=original_id and old.notes=reason and old.actor=auth.uid() then return old.id;end if;
   raise exception 'Idempotency mismatch';
 end if;
 select * into strict m from public.inventory_movements where id=original_id;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext(m.sku));
 if m.kind in ('opening','reversal') or exists(select 1 from public.inventory_movements where sku=m.sku and id>m.id and (warehouse_id in (m.warehouse_id,m.destination_id) or destination_id in (m.warehouse_id,m.destination_id))) then raise exception 'Only latest non-opening can be reversed';end if;
 foreach k in array (case when m.kind='transfer' then array[m.warehouse_id,m.destination_id] else array[m.warehouse_id] end) loop
   select * into strict bal from public.inventory_balances where sku=m.sku and warehouse_id=k for update;
   snapshot:=case when m.kind<>'transfer' then m.previous_balance when k=m.warehouse_id then m.previous_balance->'source' else m.previous_balance->'destination' end;
   if to_jsonb(bal)-'updated_at' is distinct from (case when m.kind<>'transfer' then m.new_balance when k=m.warehouse_id then m.new_balance->'source' else m.new_balance->'destination' end)-'updated_at' then raise exception 'Balance changed'; end if;
   update public.inventory_balances set sellable=(snapshot->>'sellable')::int,reserved=(snapshot->>'reserved')::int,damaged=(snapshot->>'damaged')::int,updated_at=now() where sku=m.sku and warehouse_id=k;
 end loop;
 insert into public.inventory_movements(request_id,sku,warehouse_id,destination_id,kind,quantity,reference,notes,previous_balance,new_balance,actor,reversal_of)
 values(retry_id,m.sku,m.warehouse_id,m.destination_id,'reversal',m.quantity,m.id::text,reason,m.new_balance,m.previous_balance,auth.uid(),m.id) returning id into result;
 return result;
end $$;
do $$declare fn regprocedure;begin
 foreach fn in array array['public.save_product(jsonb,text)','public.batch_products(jsonb,text)','public.add_collection(text)','public.add_warehouse(text,text)','public.manage_access(uuid,text)','public.promote_image(text,bigint)','public.record_movement(jsonb)','public.submit_count(uuid,text,jsonb)','public.review_count(uuid,boolean)','public.reverse_move(bigint,uuid,text)']::regprocedure[] loop
 execute format('revoke all on function %s from public, anon',fn);
 execute format('grant execute on function %s to authenticated',fn);
 end loop;
end $$;
-- Index media checks and both sides of latest-movement lookups.
create index zg_media_source on public.product_images(src);
create index zg_move_source on public.inventory_movements(sku,warehouse_id,id desc);
create index zg_move_destination on public.inventory_movements(sku,destination_id,id desc) where destination_id is not null;
create index zg_take_recent on public.stocktake_sessions(created_at desc);
create index zg_audit_recent on public.audit_logs(created_at desc);
commit;

