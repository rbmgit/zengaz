begin;

alter table public.trades
  add column if not exists provider_invoice text
    generated always as ('ZG' || number::text) stored;
create unique index if not exists trades_provider_invoice_key
  on public.trades(provider_invoice);

create table if not exists public.payment_notifications(
  provider text not null default 'DOKU',
  request_id text primary key,
  invoice text not null,
  trade uuid not null references public.trades,
  provider_status text not null,
  body_hash text not null default '',
  received timestamptz not null default now()
);
alter table public.payment_notifications enable row level security;
revoke all on public.payment_notifications from public, anon, authenticated;

create or replace function public.trade_core(d jsonb, admin_mode boolean)
returns jsonb language plpgsql security definer set search_path='' as $function$
declare
  op text:=d->>'op';
  t public.trades;
  orig public.trades;
  a uuid:=case when admin_mode then auth.uid() else (d->>'actor')::uuid end;
  ticket_id uuid:=(d->>'ticket')::uuid;
  c jsonb:=d->'contact';
  rows_in jsonb:=d->'lines';
  lines_out jsonb:='[]';
  l jsonb;
  offer jsonb;
  p public.reviewed;
  unit int;
  q int;
  minimum int;
  discount int;
  amount bigint:=0;
  state text;
  fr int:=coalesce((d->>'shipping')::int,0);
  expire_at timestamptz;
  event jsonb:='{}';
  notification_id text:=nullif(trim(d->>'request_id'),'');
  provider_status text:=upper(nullif(trim(d->>'provider_status'),''));
begin
  if length(d::text)>50000 or op is null then raise exception 'Invalid'; end if;
  if admin_mode and not public.has_role(array['OWNER']) then raise exception 'Forbidden'; end if;
  if admin_mode and op='list' then
    return jsonb_build_object(
      'movements',(select jsonb_agg(m) from (select reference,sku,kind,quantity,id from public.inventory_movements where reference like 'V4:%' order by id desc limit 1000)m),
      'trades',(select jsonb_agg(to_jsonb(x)-'ticket'-'payment_url') from (select * from public.trades order by updated desc limit 200)x),
      'events',(select jsonb_agg(x) from (select * from public.trade_events order by id desc limit 500)x),
      'refunds',(select jsonb_agg(r) from public.refunds r)
    );
  end if;
  if not admin_mode and op='mine' then
    return coalesce((select jsonb_agg(jsonb_build_object('number',number,'total',total,'status',status,'tracking',tracking)) from public.trades where customer=(d->>'customer')::uuid),'[]');
  end if;
  if op='sweep' then
    for t in select * from public.trades where deadline<=now() and (status='quoted' or (status='pending_payment' and not claimed)) order by deadline limit 50 for update skip locked loop
      if t.kind='order' then perform public.move_trade(t,'release',a); end if;
      update public.trades set status=case when kind='order' then 'cancelled' else 'expired' end,updated=now() where id=t.id;
      insert into public.trade_events(trade,action,actor) values(t.id,'expired',a);
    end loop;
    return 'true';
  end if;
  if op in ('order','quote','convert','estimate') then
    if admin_mode then raise exception 'Use gated endpoint'; end if;
    perform pg_advisory_xact_lock(hashtext(ticket_id::text));
    select * into t from public.trades where ticket=ticket_id;
    if found then
      if op='estimate'
        or t.kind<>(case when op='quote' then 'quote' else 'order' end)
        or t.contact is distinct from c
        or t.service is distinct from d->>'service'
        or (op='order' and (
          t.method is distinct from d->>'method'
          or t.total is distinct from (d->>'expected')::bigint
        ))
        or (
          select jsonb_agg(jsonb_build_array(x->>'sku',x->>'qty') order by x->>'sku')
          from jsonb_array_elements(t.lines) x
        ) is distinct from (
          select jsonb_agg(jsonb_build_array(x->>'sku',x->>'qty') order by x->>'sku')
          from jsonb_array_elements(rows_in) x
        )
      then raise exception 'Request conflict'; end if;
      return to_jsonb(t)-'ticket'-'contact'-'customer';
    end if;
    if op='convert' then
      select * into strict orig from public.trades where id=(d->>'id')::uuid and status='accepted' and deadline>now() and kind='quote' for update;
      rows_in:=orig.lines; c:=orig.contact; fr:=orig.shipping;
    end if;
    if op<>'quote' and not exists(select from public.user_roles where user_id=a and role='OWNER') then raise exception 'Actor required'; end if;
    if coalesce(jsonb_array_length(rows_in),0) not between 1 and 50 or jsonb_array_length(rows_in)<>(select count(distinct x->>'sku') from jsonb_array_elements(rows_in)x) or (op<>'estimate' and (coalesce(c->>'email','') !~ '^[^ @]+@[^ @]+[.][^ @]+$' or coalesce(c->>'phone','') !~ '^[+0-9 -]{8,24}$' or length(trim(coalesce(c->>'name','')))<2 or length(trim(coalesce(c->>'address','')))<5 or (op='quote' and length(trim(coalesce(c->>'company','')))<2))) then raise exception 'Invalid contact or lines'; end if;
    for l in select value from jsonb_array_elements(rows_in) order by value->>'sku' loop
      perform pg_advisory_xact_lock(hashtext(l->>'sku'));
      select * into strict p from public.reviewed where sku=l->>'sku' and status='published';
      q:=(l->>'qty')::int;
      if q is null or q not between 1 and 999 or (op<>'quote' and not(p.checked and p.retail_ok)) then raise exception 'Not eligible'; end if;
      unit:=case when op='quote' then null when op='convert' then (l->>'unit')::int else p.price end;
      amount:=amount+coalesce(unit,0)::bigint*q;
      lines_out:=lines_out||jsonb_build_object('name',p.name,'sku',p.sku,'qty',q,'unit',unit);
    end loop;
    if op='estimate' then
      if not exists(select 1 from jsonb_array_elements(lines_out) x where not exists(select 1 from public.inventory_balances b where b.sku=x->>'sku' and warehouse_id='main' and sellable-reserved>=(x->>'qty')::int)) then
        return jsonb_build_object('subtotal',amount,'shipping',fr,'total',amount+fr,'service',d->>'service','lines',lines_out);
      end if;
      raise exception 'Stock';
    end if;
    if op='order' and (d->>'expected')::bigint is distinct from amount+fr then raise exception 'Total changed'; end if;
    insert into public.trades(method,service,ticket,kind,status,contact,lines,total,shipping,deadline,parent_id,customer,terms)
      values(d->>'method',d->>'service',ticket_id,case when op='quote' then 'quote' else 'order' end,case when op='quote' then 'new' else 'pending_payment' end,c,lines_out,nullif(amount+fr,0),fr,case when op<>'quote' then now()+interval '30 minutes' end,orig.id,(d->>'customer')::uuid,orig.terms)
      returning * into t;
    if op<>'quote' then perform public.move_trade(t,'reserve',a); end if;
    if op='convert' then
      update public.trades set status='converted',updated=now() where id=orig.id;
      insert into public.trade_events(trade,action,actor) values(orig.id,'converted',a);
    end if;
  else
    if op in ('read','cancel','claim') and not admin_mode then
      select * into strict t from public.trades where ticket=ticket_id for update;
    elsif op='provider' and not admin_mode then
      if notification_id is null or length(notification_id)>200 then raise exception 'Invalid notification'; end if;
      if exists(select 1 from public.payment_notifications where request_id=notification_id) then
        return jsonb_build_object(
          'duplicate',true,
          'status',(select status from public.trades where id=(select trade from public.payment_notifications where request_id=notification_id))
        );
      end if;
      select * into strict t from public.trades where provider_invoice=d->>'invoice' for update;
    else
      select * into strict t from public.trades where id=(d->>'id')::uuid for update;
    end if;
    if op='read' then return to_jsonb(t)-'ticket'-'contact'-'customer'; end if;
    state:=t.status;
    if admin_mode and op='note' and length(trim(d->>'note')) between 1 and 1000 then
      event:=jsonb_build_object('note',d->>'note');
    elsif admin_mode and t.kind='quote' then
      if op='review' and state='new' then state:='under_review';
      elsif op='reject' and state in ('new','under_review','quoted') then state:='rejected';
      elsif op='accept' and state='quoted' and t.deadline>now() and length(trim(coalesce(d->>'proof','')))>=4 then state:='accepted'; event:=jsonb_build_object('proof',d->>'proof');
      elsif op='offer' and state='under_review' then
        expire_at:=(d->>'deadline')::timestamptz;
        if expire_at is null or expire_at<=now() or length(trim(coalesce(d->>'terms','')))<4 then raise exception 'Terms required'; end if;
        for l in select value from jsonb_array_elements(t.lines) loop
          offer:=d->'offers'->(l->>'sku'); q:=(l->>'qty')::int; minimum:=(offer->>'minimum')::int; discount:=(offer->>'discount')::int; unit:=(offer->>'price')::int;
          if coalesce(minimum,0) not between 1 and q or coalesce(discount,-1) not between 0 and 99 or coalesce(unit,0)<1 then raise exception 'Invalid terms'; end if;
          unit:=round(unit::numeric*(100-discount)/100);
          if unit<1 then raise exception 'Invalid net'; end if;
          amount:=amount+unit::bigint*q; lines_out:=lines_out||(l||jsonb_build_object('unit',unit,'minimum',minimum,'discount',discount,'price',(offer->>'price')::int));
        end loop;
        t.lines:=lines_out; t.total:=amount+fr; t.shipping:=fr; t.deadline:=expire_at; t.terms:=d->>'terms'; state:='quoted';
      else raise exception 'Invalid quote transition'; end if;
    elsif t.kind='order' then
      if op='claim' and not admin_mode and state='pending_payment' and t.deadline>now() then
        if t.claimed and t.payment_url is null then raise exception 'Await reconciliation'; end if;
        update public.trades set claimed=true where id=t.id;
      elsif op='attach' and t.claimed and not admin_mode and state='pending_payment' and t.payment_url is null and t.deadline>now() then
        t.payment_url:=d->>'url';
      elsif op='provider' and not admin_mode then
        if provider_status is null or (d->>'amount')::bigint is distinct from t.total or (t.provider_id is not null and t.provider_id is distinct from (d->>'transaction') and not (state='pending_payment' and d->>'status'='pending' and provider_status='FAILED')) or nullif(d->>'transaction','') is null then raise exception 'Mismatch'; end if;
        if t.provider_id is not null and t.payment_state=d->>'status' then return jsonb_build_object('duplicate',true,'status',state); end if;
        if state='refunded' or state='cancelled' and d->>'status'<>'paid' or state<>'pending_payment' and d->>'status' in ('denied','pending','expired','cancelled') then return '{}'::jsonb; end if;
        if provider_status='FAILED' and d->>'status'='pending' then
          t.payment_state:='pending';
          event:=jsonb_build_object('transaction',d->>'transaction','status','pending','provider_status',provider_status,'amount',t.total);
        else
          t.payment_state:=d->>'status';
          t.provider_id:=d->>'transaction';
          event:=jsonb_build_object('transaction',t.provider_id,'status',d->>'status','provider_status',provider_status,'amount',t.total);
          if d->>'status'='paid' and state='pending_payment' then state:='paid';
          elsif d->>'status' in ('expired','cancelled','denied') and state='pending_payment' then state:='cancelled'; perform public.move_trade(t,'release',a);
          elsif d->>'status'='refunded' and state in ('pending_payment','paid','processing','ready_to_ship','shipped','delivered') then
            if state not in ('shipped','delivered') then perform public.move_trade(t,'release',a); end if;
            insert into public.refunds values(t.provider_id,t.id,t.total,now(),a); state:='refunded';
          elsif d->>'status'='paid' and state='cancelled' then event:=event||'{"review":true}'::jsonb;
          end if;
        end if;
      elsif op='cancel' and state='pending_payment' and not t.claimed then state:='cancelled'; perform public.move_trade(t,'release',a);
      elsif admin_mode and t.payment_state in ('review','refund_review') and op in ('processing','ready_to_ship','shipped','delivered') then raise exception 'Reconcile payment before fulfillment';
      elsif admin_mode and op='processing' and state='paid' then state:=op;
      elsif admin_mode and op='ready_to_ship' and state='processing' then state:=op;
      elsif admin_mode and op='shipped' and state='ready_to_ship' and length(trim(coalesce(d->>'tracking','')))>=3 then state:=op; t.tracking:=d->>'tracking'; perform public.move_trade(t,'fulfill',a);
      elsif admin_mode and op='delivered' and state='shipped' then state:=op;
      elsif admin_mode and op='refund' and state in ('paid','processing','ready_to_ship','shipped','delivered') and length(trim(coalesce(d->>'proof','')))>=4 and (d->>'amount')::bigint=t.total then
        insert into public.refunds values(d->>'proof',t.id,t.total,now(),a);
        if state in ('shipped','delivered') then if d->>'restock'='yes' then perform public.move_trade(t,'customer_return',a); end if; else perform public.move_trade(t,'release',a); end if;
        t.payment_state:='refunded'; state:='refunded'; event:=jsonb_build_object('receipt',d->>'proof','restock',d->>'restock');
      else raise exception 'Invalid transition'; end if;
    else raise exception 'Invalid action'; end if;
    update public.trades set payment_state=t.payment_state,status=state,lines=t.lines,total=t.total,shipping=t.shipping,terms=t.terms,deadline=t.deadline,payment_url=t.payment_url,provider_id=t.provider_id,tracking=t.tracking,updated=now() where id=t.id returning * into t;
  end if;
  if op='provider' and not admin_mode then
    insert into public.payment_notifications(provider,request_id,invoice,trade,provider_status,body_hash)
      values('DOKU',notification_id,d->>'invoice',t.id,provider_status,coalesce(d->>'body_hash',''));
  end if;
  insert into public.trade_events(trade,action,actor,detail) values(t.id,op,a,event);
  return to_jsonb(t)-'ticket'-'contact'-'customer';
end
$function$;

revoke all on function public.trade_core(jsonb,boolean) from public, anon, authenticated;
revoke all on function public.move_trade(public.trades,text,uuid) from public, anon, authenticated;
revoke all on function public.service_trade(jsonb) from public, anon, authenticated;
revoke all on function public.manage_trade(jsonb) from public, anon, authenticated;
grant execute on function public.service_trade(jsonb) to service_role;
grant execute on function public.manage_trade(jsonb) to authenticated;

commit;
