begin;

-- Owner-confirmed one-time opening inventory for the existing 37-SKU catalogue.
-- The whole batch is atomic: any pre-existing balance or opening movement aborts it.
create function public.initialize_opening_inventory(batch_id uuid)
returns jsonb
language plpgsql
security definer
set search_path=''
as $$
declare
  product_count int;
  balance_count int;
  opening_count int;
  sku_row record;
  movement_id bigint;
begin
  if auth.uid() is null or not public.has_role(array['OWNER']) then
    raise exception 'Forbidden';
  end if;
  if batch_id is null then
    raise exception 'Missing batch id';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtext('inventory-opening:main')
  );
  lock table public.inventory_balances in share row exclusive mode;
  lock table public.inventory_movements in share row exclusive mode;

  select count(*) into product_count from public.products;
  if product_count <> 37 then
    raise exception 'Expected 37 products, found %', product_count;
  end if;

  select count(*) into balance_count
  from public.inventory_balances b
  where b.warehouse_id='main'
    and exists (select 1 from public.products p where p.sku=b.sku);
  if balance_count <> 0 then
    raise exception 'Opening blocked: existing inventory balances found';
  end if;

  select count(*) into opening_count
  from public.inventory_movements m
  where m.warehouse_id='main' and m.kind='opening';
  if opening_count <> 0 then
    raise exception 'Opening blocked: existing opening movements found';
  end if;

  for sku_row in select sku from public.products order by sku loop
    movement_id := public.record_movement(
      jsonb_build_object(
        'request_id', pg_catalog.gen_random_uuid(),
        'sku', sku_row.sku,
        'warehouse_id', 'main',
        'kind', 'opening',
        'quantity', 1,
        'reference', 'OWNER_OPENING:' || batch_id::text,
        'notes', 'Owner-confirmed physical opening inventory: 1 sellable unit per SKU'
      )
    );
  end loop;

  insert into public.audit_logs(table_name, action, actor, record_key)
  values ('inventory_initialization', 'OPENING_BATCH', auth.uid(), batch_id::text);

  return jsonb_build_object(
    'status', 'initialized',
    'batch_id', batch_id,
    'warehouse_id', 'main',
    'sku_count', product_count,
    'units', product_count
  );
end
$$;

revoke all on function public.initialize_opening_inventory(uuid) from public, anon;
grant execute on function public.initialize_opening_inventory(uuid) to authenticated;

commit;
