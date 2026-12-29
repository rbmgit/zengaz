# ZENGAZ Owner Operations Guide

Production controls remain fail-closed until the owner completes the launch checklist.

## Admin URLs

- Admin root: `https://zengaz.id/admin/`
- Shipping and checkout controls: `https://zengaz.id/admin/shipping/`
- Owner-only checkout test: `https://zengaz.id/admin/checkout-test/`
- Payments, webhook logs, reconciliation: `https://zengaz.id/admin/payments/`
- Orders: `https://zengaz.id/admin/orders/`
- General settings: `https://zengaz.id/admin/settings/`
- Customer checkout: `https://zengaz.id/checkout/`

All admin routes require the authenticated `OWNER` role. The owner-only checkout test is not public and does not enable public checkout.

## Initial production setup

1. Apply `ops/apply-commerce-migration-production.ps1` from a PowerShell terminal using the existing verified production backup as rollback reference:
   `powershell -NoProfile -File .\ops\apply-commerce-migration-production.ps1 -HostName <Supabase-DB-host> -Port 5432 -Database postgres -UserName postgres -BackupPath E:\ZENGAZ_BACKUP\production\zengaz-production-20261229-184044\zengaz-production.dump -ConfirmProduction`
   Use the exact database host shown by the Supabase project; do not substitute a guessed hostname.
2. Confirm DOKU merchant, product-category, carrier, legal, and privacy approvals outside the repository.
3. Configure the production DOKU secrets and `JOB_TOKEN` in the approved secret manager/Cloudflare environment. Never place values in Git or chat.
4. Verify the DOKU Checkout notification URL is exactly `https://zengaz.id/api/trade/notify`.
5. Open `/admin/shipping/` and create the minimum legitimate shipping policy:
   - one active zone;
   - destination scope or wildcard scope;
   - one active carrier/service rate;
   - flat fee and/or per-unit fee;
   - optional free-shipping threshold and quantity bounds;
   - SKU/category restrictions only where required by the carrier or product policy.
6. Keep **Buka checkout publik** disabled until the owner test and approvals pass.

## First authorized payment test

1. Confirm the approved product has stock and an approved retail price.
2. Open `/admin/checkout-test/` while authenticated as `OWNER`.
3. Enter the real shipping address and expected server-calculated total.
4. Submit once. The system creates one test claim for one ticket and prevents a different second test order.
5. If the provider response is temporarily lost, retry the same test ticket only; the database claim is recoverable for that same ticket and does not authorize a second order.
6. Complete payment only after the owner explicitly authorizes it.
7. Verify all of the following:
   - DOKU Checkout URL was created;
   - DOKU verification status is recorded in `/admin/shipping/`;
   - webhook appears in `/admin/payments/`;
   - order payment state changes correctly;
   - reconciliation run completes;
   - inventory and order status are correct.

## Public checkout activation

Only after the first authorized test and all approvals succeed:

1. Open `/admin/shipping/`.
2. Confirm shipping status is ready and the carrier policy is valid.
3. Confirm DOKU verification and webhook logs are present.
4. Enable **Buka checkout publik**.
5. Verify `/checkout/` from an anonymous browser: only approved active payment methods and shipping behavior may appear.

The public toggle cannot bypass environment gates such as `PAYMENT_MODE`, `DOKU_METHODS`, merchant approval, privacy approval, or production host checks.

## Daily operations

- Orders: `/admin/orders/`
- Payment/reconciliation health: `/admin/payments/`
- Shipping edits: `/admin/shipping/`
- Product and stock management: existing product/inventory admin sections.

Do not edit JSON or source code for ordinary shipping-rate, zone, carrier, or SKU restriction changes.

## Emergency checkout shutdown

Preferred path:

1. Open `/admin/shipping/`.
2. Disable **Buka checkout publik**.
3. Verify anonymous `/checkout/` no longer submits orders.
4. Keep webhook, order read, reconciliation, and expiry paths available.

If the admin is unavailable, use the existing Cloudflare deployment controls to set the payment gates back to their fail-closed values and deploy the approved configuration:

- `PAYMENT_MODE=off`
- `DOKU_METHODS=""`
- `DOKU_MERCHANT_APPROVED=false`
- `PRIVACY_APPROVED=false`

Do not delete orders, payment notifications, or inventory records during an incident.

## Rollback

1. Disable public checkout first.
2. Preserve webhook and reconciliation access.
3. Roll the Worker back to the last verified deployment version through Cloudflare.
4. Do not reverse migration 008 with ad-hoc SQL. It is additive and preserves existing trades.
5. Restore the production database backup only through an explicitly approved recovery procedure, using an isolated restore rehearsal first.
6. Re-run the read-only production smoke and verify order/payment data before reopening checkout.
