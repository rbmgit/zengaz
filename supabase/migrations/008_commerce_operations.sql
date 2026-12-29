begin;

create table if not exists public.shipping_zones(
  id uuid primary key default gen_random_uuid(),
  name text not null check(length(trim(name)) between 2 and 120),
  priority integer not null default 100 check(priority between 0 and 100000),
  active boolean not null default true,
  provinces text[] not null default '{}',
  cities text[] not null default '{}',
  districts text[] not null default '{}',
  postcode_prefixes text[] not null default '{}',
  sku_allowlist text[] not null default '{}',
  collection_allowlist text[] not null default '{}',
  sku_blocklist text[] not null default '{}',
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.shipping_rates(
  id uuid primary key default gen_random_uuid(),
  zone_id uuid not null references public.shipping_zones(id) on delete cascade,
  carrier text not null check(length(trim(carrier)) between 2 and 80),
  service text not null check(length(trim(service)) between 2 and 80),
  flat_fee integer not null default 0 check(flat_fee between 0 and 999999999),
  per_unit_fee integer not null default 0 check(per_unit_fee between 0 and 999999999),
  free_over integer check(free_over is null or free_over between 1 and 999999999),
  min_units integer not null default 1 check(min_units between 1 and 999),
  max_units integer not null default 999 check(max_units between min_units and 999),
  priority integer not null default 100 check(priority between 0 and 100000),
  active boolean not null default true,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists shipping_rates_zone_active on public.shipping_rates(zone_id,active,priority);
create index if not exists shipping_zones_active on public.shipping_zones(active,priority);

create table if not exists public.commerce_controls(
  id integer primary key default 1 check(id=1),
  checkout_public boolean not null default false,
  payment_test_enabled boolean not null default false,
  payment_test_used boolean not null default false,
  payment_test_claim uuid,
  payment_test_ticket uuid,
  updated_by uuid references auth.users(id),
  updated_at timestamptz not null default now()
);
insert into public.commerce_controls(id) values(1) on conflict(id) do nothing;
alter table public.commerce_controls add column if not exists payment_test_ticket uuid;
alter table public.commerce_controls add column if not exists doku_verified_at timestamptz;
alter table public.commerce_controls add column if not exists doku_verified_invoice text;

create table if not exists public.payment_webhook_logs(
  id bigint generated always as identity primary key,
  provider text not null default 'DOKU',
  request_id text not null,
  invoice text not null default '',
  signature_valid boolean not null default false,
  body_hash text not null default '',
  status text not null check(status in ('accepted','rejected','processed','error')),
  detail jsonb not null default '{}'::jsonb,
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  unique(provider,request_id)
);
create index if not exists payment_webhook_logs_received on public.payment_webhook_logs(received_at desc);

create table if not exists public.payment_reconciliation_runs(
  id uuid primary key,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  status text not null check(status in ('running','completed','error')),
  reconciled integer not null default 0 check(reconciled>=0),
  retried integer not null default 0 check(retried>=0),
  error text,
  actor text
);
create index if not exists payment_reconciliation_runs_started on public.payment_reconciliation_runs(started_at desc);

do $$declare t text;begin
  foreach t in array array['shipping_zones','shipping_rates','commerce_controls','payment_webhook_logs','payment_reconciliation_runs'] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on public.%I from public, anon, authenticated',t);
  end loop;
end$$;

create or replace function public.commerce_text_list(v jsonb)
returns text[] language sql immutable set search_path='' as $function$
  select case
    when jsonb_typeof(coalesce(v,'[]'::jsonb))='array' then coalesce((select array_agg(trim(value)) from jsonb_array_elements_text(v) where trim(value)<>''),'{}'::text[])
    when trim(coalesce(v #>> '{}',''))='' then '{}'::text[]
    else regexp_split_to_array(trim(v #>> '{}'),'\\s*,\\s*')
  end
$function$;
revoke all on function public.commerce_text_list(jsonb) from public,anon,authenticated;

create or replace function public.commerce_snapshot(private_view boolean default false)
returns jsonb language sql stable security definer set search_path='' as $function$
  select jsonb_build_object(
    'checkout_public',coalesce((select checkout_public from public.commerce_controls where id=1),false),
    'payment_test_enabled',case when private_view then coalesce((select payment_test_enabled from public.commerce_controls where id=1),false) else false end,
    'payment_test_used',case when private_view then coalesce((select payment_test_used from public.commerce_controls where id=1),false) else false end,
    'doku_verified_at',case when private_view then (select doku_verified_at from public.commerce_controls where id=1) else null end,
    'doku_verified_invoice',case when private_view then (select doku_verified_invoice from public.commerce_controls where id=1) else null end,
    'shipping_ready',exists(
      select 1 from public.shipping_zones z join public.shipping_rates r on r.zone_id=z.id
      where z.active and r.active
    ),
    'shipping',coalesce((
      select jsonb_agg(jsonb_build_object(
        'id',z.id,'name',z.name,'priority',z.priority,'active',z.active,
        'provinces',z.provinces,'cities',z.cities,'districts',z.districts,
        'postcode_prefixes',z.postcode_prefixes,'sku_allowlist',z.sku_allowlist,
        'collection_allowlist',z.collection_allowlist,'sku_blocklist',z.sku_blocklist,
        'rates',coalesce((select jsonb_agg(jsonb_build_object(
          'id',r.id,'carrier',r.carrier,'service',r.service,'flat_fee',r.flat_fee,
          'per_unit_fee',r.per_unit_fee,'free_over',r.free_over,'min_units',r.min_units,
          'max_units',r.max_units,'priority',r.priority,'active',r.active
        ) order by r.priority,r.carrier,r.service) from public.shipping_rates r where r.zone_id=z.id and (private_view or r.active)), '[]'::jsonb)
      ) order by z.priority,z.name)
      from public.shipping_zones z where private_view or z.active
    ),'[]'::jsonb),
    'products',coalesce((select jsonb_object_agg(p.sku,jsonb_build_object('collection',p.collection,'price',p.price)) from public.products p where p.status='published' and (private_view or exists(select 1 from public.reviewed rv where rv.sku=p.sku and rv.retail_ok))),'{}'::jsonb),
    'webhooks',case when private_view then coalesce((select jsonb_agg(to_jsonb(x) order by x.received_at desc) from (select * from public.payment_webhook_logs order by received_at desc limit 200)x),'[]'::jsonb) else '[]'::jsonb end,
    'reconciliations',case when private_view then coalesce((select jsonb_agg(to_jsonb(x) order by x.started_at desc) from (select * from public.payment_reconciliation_runs order by started_at desc limit 100)x),'[]'::jsonb) else '[]'::jsonb end
  )
$function$;
revoke all on function public.commerce_snapshot(boolean) from public,anon,authenticated;

create or replace function public.public_commerce_config()
returns jsonb language sql stable security definer set search_path='' as $function$
  select public.commerce_snapshot(false)
$function$;
revoke all on function public.public_commerce_config() from public,anon,authenticated;
grant execute on function public.public_commerce_config() to service_role;

create or replace function public.manage_commerce(d jsonb)
returns jsonb language plpgsql security definer set search_path='' as $function$
declare
  op text:=d->>'op';
  z public.shipping_zones;
  r public.shipping_rates;
  c public.commerce_controls;
  claim uuid;
  run_id uuid;
begin
  if length(d::text)>50000 or op is null then raise exception 'Invalid'; end if;
  if op in ('record_webhook','start_reconciliation','finish_reconciliation','mark_doku_verified') then
    if coalesce(current_setting('request.jwt.claim.role',true),'')<>'service_role' then raise exception 'Forbidden'; end if;
  elsif not public.has_role(array['OWNER']) then
    raise exception 'Forbidden';
  end if;

  if op='read' then
    return public.commerce_snapshot(true);
  elsif op='save_controls' then
    select * into c from public.commerce_controls where id=1 for update;
    update public.commerce_controls set
      checkout_public=case when d ? 'checkout_public' then (d->>'checkout_public')::boolean else c.checkout_public end,
      payment_test_enabled=case when d ? 'payment_test_enabled' then (d->>'payment_test_enabled')::boolean else c.payment_test_enabled end,
      updated_by=auth.uid(),updated_at=now()
    where id=1;
    return public.commerce_snapshot(true);
  elsif op='claim_test_order' then
    select * into c from public.commerce_controls where id=1 for update;
    if c.payment_test_used then
      if c.payment_test_ticket is distinct from nullif(d->>'ticket','')::uuid then raise exception 'Payment test unavailable'; end if;
      return jsonb_build_object('claim_id',c.payment_test_claim,'retry',true);
    end if;
    if not c.payment_test_enabled or nullif(d->>'ticket','') is null then raise exception 'Payment test unavailable'; end if;
    claim:=gen_random_uuid();
    update public.commerce_controls set payment_test_used=true,payment_test_claim=claim,payment_test_ticket=(d->>'ticket')::uuid,updated_by=auth.uid(),updated_at=now() where id=1;
    return jsonb_build_object('claim_id',claim);
  elsif op='save_zone' then
    insert into public.shipping_zones(id,name,priority,active,provinces,cities,districts,postcode_prefixes,sku_allowlist,collection_allowlist,sku_blocklist,created_by,updated_at)
    values(coalesce(nullif(d->>'id','')::uuid,gen_random_uuid()),trim(d->>'name'),coalesce((d->>'priority')::integer,100),coalesce((d->>'active')::boolean,true),
      public.commerce_text_list(d->'provinces'),public.commerce_text_list(d->'cities'),public.commerce_text_list(d->'districts'),public.commerce_text_list(d->'postcode_prefixes'),
      public.commerce_text_list(d->'sku_allowlist'),public.commerce_text_list(d->'collection_allowlist'),public.commerce_text_list(d->'sku_blocklist'),auth.uid(),now())
    on conflict(id) do update set name=excluded.name,priority=excluded.priority,active=excluded.active,provinces=excluded.provinces,cities=excluded.cities,districts=excluded.districts,postcode_prefixes=excluded.postcode_prefixes,sku_allowlist=excluded.sku_allowlist,collection_allowlist=excluded.collection_allowlist,sku_blocklist=excluded.sku_blocklist,updated_at=now();
    return public.commerce_snapshot(true);
  elsif op='delete_zone' then
    delete from public.shipping_zones where id=(d->>'id')::uuid;
    return public.commerce_snapshot(true);
  elsif op='save_rate' then
    insert into public.shipping_rates(id,zone_id,carrier,service,flat_fee,per_unit_fee,free_over,min_units,max_units,priority,active,created_by,updated_at)
    values(coalesce(nullif(d->>'id','')::uuid,gen_random_uuid()),(d->>'zone_id')::uuid,trim(d->>'carrier'),trim(d->>'service'),coalesce((d->>'flat_fee')::integer,0),coalesce((d->>'per_unit_fee')::integer,0),nullif(d->>'free_over','')::integer,coalesce((d->>'min_units')::integer,1),coalesce((d->>'max_units')::integer,999),coalesce((d->>'priority')::integer,100),coalesce((d->>'active')::boolean,true),auth.uid(),now())
    on conflict(id) do update set zone_id=excluded.zone_id,carrier=excluded.carrier,service=excluded.service,flat_fee=excluded.flat_fee,per_unit_fee=excluded.per_unit_fee,free_over=excluded.free_over,min_units=excluded.min_units,max_units=excluded.max_units,priority=excluded.priority,active=excluded.active,updated_at=now();
    return public.commerce_snapshot(true);
  elsif op='delete_rate' then
    delete from public.shipping_rates where id=(d->>'id')::uuid;
    return public.commerce_snapshot(true);
  elsif op='record_webhook' then
    insert into public.payment_webhook_logs(provider,request_id,invoice,signature_valid,body_hash,status,detail)
    values(coalesce(nullif(d->>'provider',''),'DOKU'),left(d->>'request_id',200),left(coalesce(d->>'invoice',''),120),coalesce((d->>'signature_valid')::boolean,false),left(coalesce(d->>'body_hash',''),200),coalesce(d->>'status','error'),'{}'::jsonb)
    on conflict(provider,request_id) do update set invoice=excluded.invoice,signature_valid=excluded.signature_valid,body_hash=excluded.body_hash,status=excluded.status,detail=excluded.detail,processed_at=case when excluded.status in ('accepted','processed') then now() else payment_webhook_logs.processed_at end;
    return jsonb_build_object('ok',true);
  elsif op='start_reconciliation' then
    run_id:=coalesce(nullif(d->>'id','')::uuid,gen_random_uuid());
    insert into public.payment_reconciliation_runs(id,status,actor) values(run_id,'running',d->>'actor') on conflict(id) do nothing;
    return jsonb_build_object('id',run_id);
  elsif op='finish_reconciliation' then
    update public.payment_reconciliation_runs set status=coalesce(d->>'status','completed'),finished_at=now(),reconciled=coalesce((d->>'reconciled')::integer,0),retried=coalesce((d->>'retried')::integer,0),error=nullif(d->>'error','') where id=(d->>'id')::uuid;
    return jsonb_build_object('ok',true);
  elsif op='mark_doku_verified' then
    update public.commerce_controls set doku_verified_at=now(),doku_verified_invoice=left(d->>'invoice',120),updated_at=now() where id=1;
    return public.commerce_snapshot(true);
  end if;
  raise exception 'Unsupported operation';
end
$function$;
revoke all on function public.manage_commerce(jsonb) from public,anon;
grant execute on function public.manage_commerce(jsonb) to authenticated,service_role;

alter function public.site_v4() rename to site_v4_catalogue;
create or replace function public.site_v4()
returns jsonb language sql stable security definer set search_path='' as $function$
  select public.site_v4_catalogue() || jsonb_build_object('commerce',public.public_commerce_config())
$function$;
revoke all on function public.site_v4() from public;
grant execute on function public.site_v4() to anon,authenticated;

commit;
