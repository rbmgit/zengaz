# PostgreSQL upgrade
Use a separate rehearsal database. Record applied versions and compare schema, checks, role grants and Storage policy names before execution. Take a restorable database snapshot and a separate copy of object storage, Auth settings and project configuration. Do not run reset or seed on existing data.

- Empty Supabase staging only. Run 001_schema.sql, then supabase/seed.sql, then 002_v3.sql and 003_v4.sql from supabase/migrations. The V3 collection backfill depends on seeded products. The disposable fixture simulates Auth and Storage, and is not a hosted migration.
- Existing V3.1 with 001 and 002 applied. Apply only 003_v4.sql once in a privileged migration transaction after rehearsal. Review the previous generated products_status_check constraint name and custom grants first. This migration expands its allowed states and retains the rows. A failed transaction should be rolled back before correction.
- Existing customized database. Resolve drift with a reviewed forward migration. Do not force the file through on error. Use the migration history mechanism already in operation.

Create the first owner only in an empty protected project after creating the Auth user. Substitute a verified UUID in a privileged session.

```sql
insert into public.user_roles(user_id,role) values ('<verified-uuid>'::uuid,'OWNER');
select status,count(*) from public.products group by status;
select count(*),count(distinct src) from public.product_images;
select count(*),max(id) from public.inventory_movements;
select sku from public.inventory_balances where reserved<0 or reserved>sellable;
select jsonb_array_length(public.public_catalogue());
```

Compare actual movement IDs, balances per warehouse and product identifiers before and after. An empty seed has 37 products, 74 images, five groups and no inventory balances. Existing sites may differ. Check anon cannot read raw_catalogue31, reviews, customers or trades. Verify owner-only functions, editorial scheduling, one rejected order, one duplicate, and one cancellation with synthetic data. Refresh the API schema cache if needed. Release application traffic only after these checks.
