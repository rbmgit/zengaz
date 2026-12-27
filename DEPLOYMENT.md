# Deployment, recovery and rollback

**No deployment was performed.** The application uses Cloudflare Pages with Functions and Supabase PostgreSQL, Auth and Storage. The production profile enables indexing on the canonical domain only. Keep staging separate. Do not upload the release ZIP or the dist folder alone as a live site.

## Upgrade from V3.0

No additional SQL is required for a complete V3.0 installation. Both migrations and seed are retained byte-for-byte. Verify versions and back up the project before staging. Do not rerun the seed or recreate the first owner on an initialized database. Point a separate staging Pages project or preview branch at a nonproduction Supabase project. Keep the currently active site and DNS intact until deployment is approved.

Use the extracted project directory as the Pages root, Node 24, npm ci with development dependencies and npm run build. Output directory is dist. Functions are in functions/ with imports from src/. Do not use START.html, previews, an individual index.html or build/functions as the Pages output directory. The project must not be published through a static-only file upload.

## 1 · Rebuild and inspect

Use Node 24 and Git. Check the archive for private information and put it in a private repository. Consider storing originals separately in protected storage if repository limits require it. The normal build only reads public/, src/ and data/products.json. SQL, originals, audit reports and previews must stay outside dist/.

```sh
npm ci
npm run build
npm test
npm run check:edge
npm run preview
```

Check the diff against the release. npm ci installs QA and bundling tools. The storefront runtime has no external JavaScript dependency. npm run dev uses fixture data, and does not exercise the Worker.

## 2 · Isolated staging database

1. Use a separate staging Supabase project with Auth and Storage. Disable self-registration. Use restricted test accounts with verified emails. Do not import production personal data into a casual preview.
2. Empty project only, run these files once in this order using a privileged migration session. Use version tracking. The second migration builds collection records from the products present at upgrade time.
   - supabase/migrations/001_schema.sql
   - supabase/seed.sql
   - supabase/migrations/002_v3.sql
3. Existing V2.1 projects require an encrypted backup, a restored rehearsal copy and a verified schema diff. Apply only unapplied migrations. In particular, do not rerun 001 or seed a live database. Confirm no duplicate normalized collection slugs, conflicting bucket or policy names or previously customized function signatures. Do not run a database reset. If tooling seeds after all migrations, populate collections by calling add_collection for each distinct product category as an authorized owner before opening the admin.
4. Check 37 products, 74 images, five collections, zero balances and zero movements on an initial seed. Compare the existing balances, movement IDs and hashes with the backup on an upgrade. Check that new bucket zg-private is private. Review existing catalogue bucket contents separately.
5. Create the first owner in Supabase Auth. Substitute its actual UUID locally, once, with the privileged migration connection.

```sql
insert into public.user_roles(user_id,role)
values ('<AUTH_USER_UUID>'::uuid,'OWNER');
select count(*) from public.products;
select count(*) from public.product_images;
select count(*) from public.collections;
select count(*) from public.inventory_balances;
select count(*) from public.inventory_movements;
```

Assign the four other roles through Pengguna. Test with independent accounts. Run the Supabase advisors, inspect grants including project defaults, enable database backups, configure alerts and review network exposure. Use an independent operator and owner for count approval.

## 3 · Cloudflare Pages

Use a Git-connected Pages project with the repository root, build command npm run build and output dist. Keep functions/ beside dist. wrangler.jsonc uses a proposed project name, confirm the actual account and name before connecting. config/ contains reference profiles. The local compile check creates build/functions/index.js for inspection only.

| Binding | Value and scope |
|---|---|
| SUPABASE_URL | HTTPS project base URL without trailing slash |
| SUPABASE_PUBLISHABLE_KEY | Project publishable key for Auth and data requests |
| SUPABASE_SERVICE_ROLE_KEY | Encrypted, server-only Supabase service_role JWT for private media and B2B. Never expose it or use it as a publishable key. Verify the gateway accepts this type of key. |
| TURNSTILE_SITE_KEY, TURNSTILE_SECRET_KEY | Host-specific key pair for approved inquiry forms. Store the secret encrypted. |
| INDEX_PUBLIC | false for preview and true in the production profile. Indexing requires the exact https://zengaz.id origin. Do not publish that profile until launch authorization and all checks are complete. |
| B2B_ENABLED | false until the privacy notice, retention, access and delivery tests pass. Enable separately per environment. |
| SEARCH_CONSOLE_VERIFICATION | Optional verification token, separate from the DNS option |

Set separate runtime secrets for preview and production. Keep actual credentials out of .env.example, Git and the front end. Check effective bindings on each deployment. Use Cloudflare Access on staging. Apply WAF limits for login, uploads, inquiry and authenticated requests. Test handling of 429 responses and verify Auth provider limits. Configure HTTPS, redirect approved alternate hosts to https://zengaz.id preserving path and query, and restrict public Pages aliases. The application only indexes the intended production host with the flag on.

## 4 · Acceptance

- Confirm that /api/config exposes only readiness and the public Turnstile key. A missing catalogue configuration returns 503. Verify /, /collections/, product, category, sitemap, robots, invalid paths, noindex and draft removal.
- Verify all five roles with real JWTs. Test refresh in multiple tabs, revocation, blocked origins, unauthenticated data requests, wrong roles, price review, media attachment and retrieval before and after publishing. Test private Storage and legacy public media. Verify an inquiry in staging with test data and valid owner consent.
- Compare two inventory sessions with the SQL ledger after concurrent transfers, duplicated requests, stocktake and compensating entries. Confirm restore capability and rollback compatibility. Review PRODUCTION_READINESS.md.
- After a separate production approval, repeat backup, migration review and tests. Switch custom domain and indexing only when authorized. Recheck sitemap and headers before Search Console submission.

## 5 · Backup and rollback

Before any existing deployment, record the current Git commit, Pages deployment ID, migration versions, environment names, bucket policies and encrypted secret references. Take a provider-managed backup plus a separately stored encrypted logical export. Example for application tables only, with connection credentials supplied through a secure local client profile.

```sh
pg_dump --format=custom --no-owner --schema=public --file=application.dump
pg_restore --list application.dump
```

The application dump alone excludes Auth accounts, Storage bytes, roles and other managed schemas. Back up all object bytes and a checksum manifest separately. Arrange a supported full restore including identity mappings and managed schemas. Restore to an isolated compatible project. Reconcile users, SKU references, sequence values, ledger totals and object checksums. A fresh managed project may already have roles and policies, so review the restore list before importing and avoid applying conflicting DDL. Rehearse the restored app and record recovery time.

If the release fails, disable inquiry and indexing, put writes into maintenance, and roll back to a known compatible Pages build. V2.1 direct uploads and stocktake calls are incompatible with V3 policy changes. Keep those paths closed during any UI rollback. Prefer a reviewed forward migration for SQL fixes. For disaster recovery restore into a separate project, reconcile intervening ledger events and media then switch only with approval. Never overwrite live stock history or use blanket destructive down migrations.
