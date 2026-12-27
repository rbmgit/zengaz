begin;
alter table public.products drop constraint products_status_check, add constraint products_status_check check(status in ('draft','pending','published','archived'));
create table public.approvals(sku text primary key references public.products, checks jsonb not null,evidence text not null, reviewer uuid not null references auth.users, reviewed timestamptz default now());
create table public.publications(id text primary key, kind text not null check(kind in ('seo','article','redirect')), state text not null check(state in ('draft','review','published')),payload jsonb not null, due timestamptz not null, updated timestamptz default now(),editor uuid references auth.users);
create table public.revisions(id bigint generated always as identity primary key,entry jsonb not null,created timestamptz default now());
create function public.invalidate_review() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_table_name='products' and (to_jsonb(new)-'updated_at'-'minimum_stock'-'featured')=(to_jsonb(old)-'updated_at'-'minimum_stock'-'featured') then return new;end if;
 delete from public.approvals where sku=coalesce(new.sku,old.sku);
 return new;
end$$;
create trigger changes after update on public.products for each row execute function public.invalidate_review();
create trigger photos after insert or update or delete on public.product_images for each row execute function public.invalidate_review();

alter function public.public_catalogue() rename to raw_catalogue31;
revoke all on function public.raw_catalogue31() from public,anon,authenticated;
create view public.reviewed with (security_invoker=true) as
 select p.*,coalesce(a.checks @> '{"name":true,"sku":true,"images":true,"collection":true}',false) checked,
 coalesce(a.checks @> '{"availability":true,"specs":true,"price":true}',false) and p.price_status='approved' and p.verification='verified' retail_ok
 from public.products p left join public.approvals a using(sku);
revoke all on public.reviewed from public,anon,authenticated;
create function public.public_catalogue() returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg((j-array['name','price','description','stock','official_model','specifications','seo_title','seo_description'])||
 case when p.checked then jsonb_build_object('name',p.name,'description',p.description,'seo_title',p.seo_title,'seo_description',p.seo_description) else '{}'::jsonb end ||
 case when p.checked and p.retail_ok then jsonb_build_object('price',p.price,'stock',j->'stock','specifications',p.specifications,'official_model',p.official_model) else '{}'::jsonb end ||
 jsonb_build_object('checked',p.checked,'available',p.checked and p.retail_ok and exists(select 1 from public.inventory_balances b where b.sku=p.sku and b.warehouse_id='main' and b.sellable>b.reserved)) order by p.sku),'[]')
 from jsonb_array_elements(public.raw_catalogue31()) j join public.reviewed p on p.sku=j->>'sku'
$$;
create function public.site_v4() returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('products',public.public_catalogue(),'pages',coalesce(jsonb_agg(jsonb_build_object('kind',kind,'id',id,'data',payload,'updated',greatest(updated,due))) filter(where id is not null),'[]'))
 from public.publications where state='published' and due<=now()
$$;
revoke all on function public.public_catalogue(),public.site_v4() from public;
grant execute on function public.public_catalogue(),public.site_v4() to anon,authenticated;
create function public.manage_site(d jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare k text:=d->>'kind'; i text:=d->>'id'; b jsonb:=d->'data'; st text:=d->>'state'; oldrow public.publications; fresh public.publications; x public.products;
begin
 if not public.has_role(array['OWNER']) or length(d::text)>30000 then raise exception 'Forbidden';end if;
 if k='read' then return jsonb_build_object('approvals',(select jsonb_object_agg(sku,to_jsonb(a)) from public.approvals a),'pages',(select jsonb_agg(p order by p.updated desc) from public.publications p),'history',(select jsonb_agg(entry) from (select entry from public.revisions order by id desc limit 50) r));end if;
 if k='verify' then
 select * into strict x from public.products where sku=i for update;
 if (d->>'version')::timestamptz is distinct from x.updated_at or coalesce(length(trim(d->>'evidence')),0)<4 or jsonb_typeof(b)<>'object' then raise exception 'Refresh and cite evidence';end if;
 perform 1 from public.product_images where sku=i for update;
 if not found or (b->>'price'='true' and x.price_status<>'approved') or (b->>'specs'='true' and x.verification<>'verified') or (b->>'availability'='true' and not exists(select from public.inventory_balances where warehouse_id='main' and sku=i)) then raise exception 'Review price, stock and model first';end if;
 insert into public.approvals values(i,b,d->>'evidence',auth.uid(),now()) on conflict(sku) do update set checks=b,evidence=excluded.evidence,reviewer=auth.uid(),reviewed=now();
 return 'true';
 end if;
 if i !~ '^(/|(/[a-z0-9-]+){1,3}/)$' or length(i)>180 or jsonb_typeof(b)<>'object' or length(b->>'title')>95 or length(b->>'description')>240 then raise exception 'Invalid page';end if;
 if k='article' and (i !~ '^/panduan/[a-z0-9]+(-[a-z0-9]+)*/$' or i in ('/panduan/membaca-motif/','/panduan/permintaan-grosir/') or coalesce(b->>'source','') !~ '^https://[^ ]+$' or length(coalesce(b->>'title',''))<5 or length(coalesce(b->>'description',''))<25 or jsonb_typeof(b->'links') is distinct from 'array' or exists(select from jsonb_array_elements_text(b->'links') l where l !~ '^(/[a-z0-9-]+){1,3}/$') or coalesce(b->>'image','') !~ '^(/assets/images/(brand|products)/[a-z0-9-]+\.webp)?$' or (st='published' and length(coalesce(b->>'body',''))<600)) then raise exception 'Article incomplete';end if;
 if k='seo' and (i='/' and (b->>'noindex'='true' or coalesce(b->>'canonical','') not in ('','/')) or coalesce(b->>'canonical','') !~ '^(/|(/[a-z0-9-]+){1,3}/)?$') then raise exception 'Unsafe canonical';end if;
 if k='redirect' and (i='/' or b->>'target'=i or coalesce(b->>'target','') !~ '^(/|(/[a-z0-9-]+){1,3}/)$') then raise exception 'Unsafe redirect';end if;
 select * into oldrow from public.publications where id=i for update;
 if oldrow.updated is distinct from (d->>'version')::timestamptz or (oldrow.kind is not null and oldrow.kind<>k) then raise exception 'Refresh first';end if;
 if k='article' and st='published' and (oldrow.state is distinct from 'review' or oldrow.payload is distinct from b) then raise exception 'Review exact revision first';end if;
 insert into public.publications values(i,k,st,b,coalesce((d->>'due')::timestamptz,now()),now(),auth.uid()) on conflict(id) do update set state=st,payload=b,due=excluded.due,editor=auth.uid(),updated=now() returning * into fresh;
 insert into public.revisions(entry) values(to_jsonb(fresh));return 'true';
end$$;
revoke all on function public.manage_site(jsonb) from public,anon;
grant execute on function public.manage_site(jsonb) to authenticated;
-- A single private transaction boundary for quotes and orders. Only service or an owner wrapper can invoke it.
create table public.trades(
 id uuid primary key default gen_random_uuid(), number bigint generated always as identity unique, ticket uuid unique not null,
 kind text not null check(kind in ('quote','order')), status text not null, contact jsonb not null, lines jsonb not null,
 total bigint check(total>0 and total<=999999999), shipping int not null default 0 check(shipping>=0),
 terms text, deadline timestamptz, payment_url text,claimed boolean not null default false, provider_id text unique, tracking text, parent_id uuid unique references public.trades,
 customer uuid references auth.users, created timestamptz default now(), updated timestamptz default now());
create index trade_due on public.trades(status,deadline);
create table public.trade_events(id bigint generated always as identity primary key,trade uuid references public.trades,action text not null,actor uuid references auth.users,detail jsonb,created timestamptz default now());
create table public.refunds(id text primary key,trade uuid unique references public.trades,amount bigint not null, recorded timestamptz default now(),actor uuid references auth.users);
create table public.holds(trade uuid references public.trades,sku text references public.products,qty int not null check(qty>0),primary key(trade,sku));
create index hold_sku on public.holds(sku);
do $$declare t text;begin foreach t in array array['approvals','publications','revisions','trades','trade_events','refunds','holds'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from public,anon,authenticated',t);
 execute format('create trigger audit_%I after insert or update on public.%I for each row execute function public.audit_change()',t,t);
end loop;end$$;
-- Prevent legacy manual release, fulfillment or reversal from spending committed reservations.
create function public.hold_guard() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_table_name='inventory_movements' then
 if new.reversal_of is not null and exists(select from public.inventory_movements where id=new.reversal_of and reference like 'V4:%') then raise exception 'Use trade workflow';end if;
 elsif new.warehouse_id='main' and new.reserved<(select coalesce(sum(qty),0) from public.holds where sku=new.sku) then raise exception 'Reserved by order';end if;
 return new;
end$$;
create trigger hold_guard before update on public.inventory_balances for each row execute function public.hold_guard();
create trigger protect_ledger before insert on public.inventory_movements for each row execute function public.hold_guard();
create function public.move_trade(t public.trades,k text,actor_id uuid) returns void language plpgsql security definer set search_path='' as $$
declare l jsonb;s text;q int;b public.inventory_balances;r public.inventory_balances;
begin
 for l in select value from jsonb_array_elements(t.lines) order by value->>'sku' loop
 s:=l->>'sku';q:=(l->>'qty')::int;
 perform pg_advisory_xact_lock(hashtext(s));
 select * into strict b from public.inventory_balances where warehouse_id='main' and sku=s for update;
 if k='reserve' then insert into public.holds values(t.id,s,q);
 elsif k in ('release','fulfill') then delete from public.holds where trade=t.id and sku=s and qty=q;if not found then raise exception 'Missing hold';end if;
 elsif k<>'customer_return' then raise exception 'Invalid movement';end if;
 update public.inventory_balances set reserved=reserved+case when k='reserve' then q when k='customer_return' then 0 else -q end,
 sellable=sellable+case when k='fulfill' then -q when k='customer_return' then q else 0 end,updated_at=now() where sku=s and warehouse_id='main' returning * into r;
 insert into public.inventory_movements(request_id,sku,warehouse_id,kind,quantity,reference,previous_balance,new_balance,actor)
 values(gen_random_uuid(),s,'main',k,q,'V4:'||t.id,to_jsonb(b),to_jsonb(r),actor_id);
 end loop;
end$$;
create function public.trade_core(d jsonb,admin_mode boolean) returns jsonb language plpgsql security definer set search_path='' as $$
declare op text:=d->>'op'; t public.trades; orig public.trades; a uuid:=case when admin_mode then auth.uid() else (d->>'actor')::uuid end;
 ticket_id uuid:=(d->>'ticket')::uuid; c jsonb:=d->'contact'; rows_in jsonb:=d->'lines'; lines_out jsonb:='[]';l jsonb;offer jsonb; p public.reviewed;
 unit int; q int; minimum int;discount int; amount bigint:=0;state text;fr int:=coalesce((d->>'shipping')::int,0);expire_at timestamptz; event jsonb:='{}';
begin
 if length(d::text)>50000 or op is null then raise exception 'Invalid';end if;
 if admin_mode and not public.has_role(array['OWNER']) then raise exception 'Forbidden';end if;
 if admin_mode and op='list' then return jsonb_build_object('trades',(select jsonb_agg(to_jsonb(x)-'ticket'-'payment_url') from (select * from public.trades order by updated desc limit 200)x),'events',(select jsonb_agg(x) from (select * from public.trade_events order by id desc limit 500)x),'refunds',(select jsonb_agg(r) from public.refunds r));end if;
 if not admin_mode and op='mine' then return coalesce((select jsonb_agg(jsonb_build_object('number',number,'total',total,'status',status,'tracking',tracking)) from public.trades where customer=(d->>'customer')::uuid),'[]');end if;
 if op='sweep' then
 for t in select * from public.trades where deadline<=now() and (status='quoted' or (status='pending_payment' and not claimed)) order by deadline limit 50 for update skip locked loop
 if t.kind='order' then perform public.move_trade(t,'release',a);end if;
 update public.trades set status=case when kind='order' then 'cancelled' else 'expired' end,updated=now() where id=t.id;
 insert into public.trade_events(trade,action,actor) values(t.id,'expired',a);
 end loop;return 'true';end if;
 if op in ('order','quote','convert') then
 if admin_mode then raise exception 'Use gated endpoint';end if;
 perform pg_advisory_xact_lock(hashtext(ticket_id::text));
 select * into t from public.trades where ticket=ticket_id;
 if found then
 if t.kind<>(case when op='quote' then 'quote' else 'order' end) or t.contact<>c or (select jsonb_agg(jsonb_build_array(x->>'sku',x->>'qty') order by x->>'sku') from jsonb_array_elements(t.lines)x) is distinct from (select jsonb_agg(jsonb_build_array(x->>'sku',x->>'qty') order by x->>'sku') from jsonb_array_elements(rows_in)x) then raise exception 'Request conflict';end if;
 return to_jsonb(t)-'ticket'-'contact'-'customer'; end if;
 if op='convert' then
 select * into strict orig from public.trades where id=(d->>'id')::uuid and status='accepted' and deadline>now() and kind='quote' for update;
 rows_in:=orig.lines;c:=orig.contact;fr:=orig.shipping;
 end if;
 if op<>'quote' and not exists(select from public.user_roles where user_id=a and role='OWNER') then raise exception 'Actor required';end if;
 if coalesce(jsonb_array_length(rows_in),0) not between 1 and 50 or jsonb_array_length(rows_in)<>(select count(distinct x->>'sku') from jsonb_array_elements(rows_in)x) or coalesce(c->>'email','') !~ '^[^ @]+@[^ @]+[.][^ @]+$' or coalesce(c->>'phone','') !~ '^[+0-9 -]{8,24}$' or length(trim(coalesce(c->>'name','')))<2 or length(trim(coalesce(c->>'address','')))<5 or (op='quote' and length(trim(coalesce(c->>'company','')))<2) then raise exception 'Invalid contact or lines';end if;
 for l in select value from jsonb_array_elements(rows_in) order by value->>'sku' loop
 perform pg_advisory_xact_lock(hashtext(l->>'sku'));
 select * into strict p from public.reviewed where sku=l->>'sku' and status='published';
 q:=(l->>'qty')::int;
 if q is null or q not between 1 and 999 or (op<>'quote' and not(p.checked and p.retail_ok)) then raise exception 'Not eligible';end if;
 unit:=case when op='quote' then null when op='convert' then (l->>'unit')::int else p.price end;
 amount:=amount+coalesce(unit,0)::bigint*q;
 lines_out:=lines_out||jsonb_build_object('sku',p.sku,'qty',q,'unit',unit);
 end loop;
 insert into public.trades(ticket,kind,status,contact,lines,total,shipping,deadline,parent_id,customer,terms)
 values(ticket_id,case when op='quote' then 'quote' else 'order' end,case when op='quote' then 'new' else 'pending_payment' end,c,lines_out,nullif(amount+fr,0),fr,case when op<>'quote' then now()+interval '30 minutes' end,orig.id,(d->>'customer')::uuid,orig.terms) returning * into t;
 if op<>'quote' then perform public.move_trade(t,'reserve',a);end if;
 if op='convert' then update public.trades set status='converted',updated=now() where id=orig.id;insert into public.trade_events(trade,action,actor) values(orig.id,'converted',a);end if;
 else
 if op in ('read','cancel','claim') and not admin_mode then select * into strict t from public.trades where ticket=ticket_id for update;
 else select * into strict t from public.trades where id=(d->>'id')::uuid for update;end if;
 if op='read' then return to_jsonb(t)-'ticket'-'contact'-'customer';end if;
 state:=t.status;
 if admin_mode and t.kind='quote' then
 if op='review' and state='new' then state:='under_review';
 elsif op='reject' and state in ('new','under_review','quoted') then state:='rejected';
 elsif op='accept' and state='quoted' and t.deadline>now() and length(trim(coalesce(d->>'proof','')))>=4 then state:='accepted';event:=jsonb_build_object('proof',d->>'proof');
 elsif op='offer' and state='under_review' then
 expire_at:=(d->>'deadline')::timestamptz;
 if expire_at is null or expire_at<=now() or length(trim(coalesce(d->>'terms','')))<4 then raise exception 'Terms required';end if;
 for l in select value from jsonb_array_elements(t.lines) loop
 offer:=d->'offers'->(l->>'sku');q:=(l->>'qty')::int; minimum:=(offer->>'minimum')::int;discount:=(offer->>'discount')::int;unit:=(offer->>'price')::int;
 if coalesce(minimum,0) not between 1 and q or coalesce(discount,-1) not between 0 and 99 or coalesce(unit,0)<1 then raise exception 'Invalid terms';end if;
 unit:=round(unit::numeric*(100-discount)/100);
 if unit<1 then raise exception 'Invalid net';end if;
 amount:=amount+unit::bigint*q;lines_out:=lines_out||(l||jsonb_build_object('unit',unit,'minimum',minimum,'discount',discount,'price',(offer->>'price')::int));
 end loop;
 t.lines:=lines_out;t.total:=amount+fr;t.shipping:=fr;t.deadline:=expire_at;t.terms:=d->>'terms';state:='quoted';
 else raise exception 'Invalid quote transition';end if;
 elsif t.kind='order' then
 if op='claim' and not admin_mode and state='pending_payment' and t.deadline>now() then
 if t.claimed and t.payment_url is null then raise exception 'Await reconciliation';end if;
 update public.trades set claimed=true where id=t.id;
 elsif op='attach' and t.claimed and not admin_mode and state='pending_payment' and t.payment_url is null and t.deadline>now() then t.payment_url:=d->>'url';
 elsif op='provider' and not admin_mode then
 if (d->>'amount')::bigint is distinct from t.total or (t.provider_id is not null and t.provider_id is distinct from (d->>'transaction')) or nullif(d->>'transaction','') is null then raise exception 'Mismatch';end if;
 t.provider_id:=d->>'transaction';event:=jsonb_build_object('transaction',t.provider_id,'status',d->>'status','amount',t.total);
 if d->>'status'='paid' and state='pending_payment' then state:='paid';
 elsif d->>'status' in ('expired','cancelled','denied') and state='pending_payment' then state:='cancelled';perform public.move_trade(t,'release',a);
 elsif d->>'status'='paid' and state='cancelled' then event:=event||'{"review":true}'::jsonb;
 end if;
 elsif op='cancel' and state='pending_payment' and not t.claimed then state:='cancelled';perform public.move_trade(t,'release',a);
 elsif admin_mode and op='processing' and state='paid' then state:=op;
 elsif admin_mode and op='ready_to_ship' and state='processing' then state:=op;
 elsif admin_mode and op='shipped' and state='ready_to_ship' and length(trim(coalesce(d->>'tracking','')))>=3 then state:=op;t.tracking:=d->>'tracking';perform public.move_trade(t,'fulfill',a);
 elsif admin_mode and op='delivered' and state='shipped' then state:=op;
 elsif admin_mode and op='refund' and state in ('paid','processing','ready_to_ship','shipped','delivered') and length(trim(coalesce(d->>'proof','')))>=4 and (d->>'amount')::bigint=t.total then
 insert into public.refunds values(d->>'proof',t.id,t.total,now(),a);
 if state in ('shipped','delivered') then if d->>'restock'='yes' then perform public.move_trade(t,'customer_return',a);end if;else perform public.move_trade(t,'release',a);end if;
 state:='refunded';event:=jsonb_build_object('receipt',d->>'proof','restock',d->>'restock');
 else raise exception 'Invalid transition';end if;
 else raise exception 'Invalid action';end if;
 update public.trades set status=state,lines=t.lines,total=t.total,shipping=t.shipping,terms=t.terms,deadline=t.deadline,payment_url=t.payment_url,provider_id=t.provider_id,tracking=t.tracking,updated=now() where id=t.id returning * into t;
 end if;
 insert into public.trade_events(trade,action,actor,detail) values(t.id,op,a,event);
 return to_jsonb(t)-'ticket'-'contact'-'customer';
end$$;
create function public.manage_trade(d jsonb) returns jsonb language sql security definer set search_path='' as $$select public.trade_core(d,true)$$;
create function public.service_trade(d jsonb) returns jsonb language sql security definer set search_path='' as $$select public.trade_core(d,false)$$;
revoke all on function public.trade_core(jsonb,boolean),public.move_trade(public.trades,text,uuid),public.service_trade(jsonb),public.manage_trade(jsonb) from public,anon,authenticated;
grant execute on function public.service_trade(jsonb) to service_role;
grant execute on function public.manage_trade(jsonb) to authenticated;
commit;
