# ZENGAZ production Owner bootstrap runbook

This runbook creates the first authenticated Owner without putting a password in source code, GitHub, SQL files, terminal arguments, or chat.

## Preconditions

- Target Supabase project: `xhmqfxehudzlgcbtyois`.
- Confirm the Dashboard project URL matches the production `SUPABASE_URL` secret before using it.
- Do not create a new project, reset the database, run seed data, or change Worker secrets.
- Use an active owner email. The password must be entered only in the Supabase invite/reset flow.

## 1. Create the Auth identity

In Supabase Dashboard → **Authentication → Users**:

1. Choose **Invite user**.
2. Enter the owner's active email.
3. Send the invite.
4. The owner opens the invite and chooses a password privately.
5. Copy the resulting Auth user UUID. Do not copy or record the password.

Invitation is preferred over a manually supplied initial password because the password is never handled by this repository or chat.

## 2. Read-only duplicate check

In the production SQL Editor, run this first and review the result:

```sql
select id, email, created_at, last_sign_in_at
from auth.users
where lower(email) = lower('<OWNER_EMAIL>');

select ur.user_id, ur.role
from public.user_roles ur
join auth.users u on u.id = ur.user_id
where lower(u.email) = lower('<OWNER_EMAIL>');

select count(*) filter (where role = 'OWNER') as owner_roles,
       count(*) as total_roles
from public.user_roles;
```

Stop if the email already has a role or an Owner role already exists. Preserve the existing account and use the existing Owner instead of creating a duplicate.

## 3. Add the Owner role

Only after the duplicate check is reviewed and approved, run this one-row insert with the verified Auth UUID:

```sql
begin;
insert into public.user_roles(user_id, role)
values ('<VERIFIED_AUTH_USER_UUID>'::uuid, 'OWNER');
commit;
```

Read back the exact row:

```sql
select ur.user_id, u.email, ur.role
from public.user_roles ur
join auth.users u on u.id = ur.user_id
where ur.user_id = '<VERIFIED_AUTH_USER_UUID>'::uuid;
```

Do not grant PostgreSQL table privileges, disable RLS, or insert a fake profile row. ZENGAZ authorization is role-backed through `public.user_roles` and authenticated RPC checks.

## 4. Verify the application session

1. Open `https://zengaz.id/admin/` in a fresh browser session.
2. Sign in with the invited email and the password chosen through Supabase.
3. Confirm the dashboard loads as Owner.
4. Confirm `/api/me` is no longer `401` and the Owner-only navigation is visible.
5. Do not test by changing products, inventory, orders, payments, or settings yet.

## 5. Inventory preflight gate

Before any opening stock write, read and save the result of:

```sql
select count(*) as product_count,
       count(distinct sku) as distinct_skus
from public.products;

select count(*) as balance_rows,
       coalesce(sum(sellable), 0) as sellable,
       coalesce(sum(reserved), 0) as reserved,
       coalesce(sum(damaged), 0) as damaged
from public.inventory_balances
where warehouse_id = 'main';

select sku, sellable, reserved, damaged, updated_at
from public.inventory_balances
where warehouse_id = 'main'
order by sku;

select id, request_id, sku, warehouse_id, kind, quantity, reference, actor, created_at
from public.inventory_movements
where warehouse_id = 'main'
  and kind = 'opening'
order by id;

select table_name, action, actor, record_key, created_at
from public.audit_logs
where table_name in ('inventory_movements', 'inventory_initialization')
order by created_at desc;
```

Do not run the opening batch until the preflight is presented to the owner and explicitly approved. Any existing balances, opening movements, reservations, damaged units, or SKU mismatch must be reported and reconciled rather than overwritten.
