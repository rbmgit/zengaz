# ZENGAZ DOKU Operations Runbook

## Current verified state

- Worker config keeps `PAYMENT_MODE=off`, `DOKU_METHODS=""`, and `DOKU_MERCHANT_APPROVED=false`.
- `POST /api/trade/notify` verifies the raw-body signature and queues a candidate in `payment_notifications`.
- The candidate stores the provider request ID, invoice, amount, transaction ID, body hash, candidate status, `reconcile_after`, `attempts`, and `reconciled` state.
- `POST /api/trade/sweep` requires `Authorization: Bearer <JOB_TOKEN>` and processes due candidates through the DOKU status API before the Supabase payment RPC.
- Duplicate notification request IDs are idempotent.
- Automatic expiry now releases only unclaimed orders and expired quotes. A claimed payment hold is fail-closed and requires provider reconciliation or a reviewed admin action.

## Prepared safe execution artifacts

- `ops/run-doku-sandbox.ps1` runs local tests, an ephemeral PostgreSQL migration/RPC suite, and optional Cloudflare dry-run. It refuses production hosts and does not perform a network smoke unless explicitly opted in.
- `ops/apply-doku-migration-staging.ps1` applies migration `007_doku_checkout.sql` only to a non-production target, prompts for the database password in the terminal, and verifies the created table, index, column, and service RPC grant.
- `ops/wrangler.staging.example.jsonc` is a no-secret staging template with indexing disabled and sandbox payment mode.
- `ops/backup-production.ps1` creates a password-prompted PostgreSQL custom-format backup without storing `PGPASSWORD`.
- `ops/verify-doku-status.ps1` performs only DOKU `GET /orders/v1/status/{invoice}` with locally supplied credentials; it never creates or captures a payment.
- `ops/validate-va-shipping-config.ps1` accepts only explicitly approved Virtual Account IDs and shipping lanes; it rejects QRIS and missing approval references.
- `ops/production-readonly-smoke.ps1` is dry-plan by default. Its optional execution path checks public pages and expects malformed `POST /api/trade/order` to fail closed with HTTP 503; it never submits a real order.

## Production endpoints and gates

- Register the DOKU production notification URL exactly as `https://zengaz.id/api/trade/notify`.
- The reconciliation scheduler must call `POST https://zengaz.id/api/trade/sweep` with `Authorization: Bearer <JOB_TOKEN>`; do not run it until the owner approves the scheduler and alert recipient.
- The current source keeps `PAYMENT_MODE=off` and `DOKU_METHODS=""`; no live payment configuration was changed here.
- Configure only the Virtual Account method IDs copied from the HANRE CO SUPPLY DOKU dashboard. The validator rejects QRIS while its dashboard status is `UPDATING`; no channel approval is inferred from the source allowlist.
- `SHIPPING_LANES` must contain owner-approved production lanes with a reference, future expiry, service, SKU list, and explicit `approved=true`. Empty or guessed lanes remain blocked.
- The DOKU Sandbox dashboard currently reports `Business not found`; sandbox API testing remains blocked until DOKU links the sandbox business/account or support confirms the correct sandbox merchant context.

## Scheduler audit

No Cloudflare Cron trigger or other scheduler is declared in `wrangler.workers.jsonc`. The sweep endpoint exists, but **no scheduled job is provisioned by this repository**.

Provision one protected scheduler on the isolated staging Worker first. Recommended request:

```text
POST https://<STAGING_HOST>/api/trade/sweep
Authorization: Bearer <JOB_TOKEN>
Content-Type: application/json
{}
```

Run every 1 minute for the sandbox test or at most every 5 minutes if the operational delay is acceptable. Never put `JOB_TOKEN` in a repository, URL, query string, or chat message. Use the scheduler's masked secret store.

## Queue and retry audit

- Candidate intake is fail-closed on signature, freshness, invoice, amount, currency, and transaction ID validation.
- Sweep reads only `reconciled=false` candidates whose `reconcile_after` has arrived.
- Successful provider status is reconciled through the database RPC and marks the notification reconciled.
- Failed status calls are deferred by `notification_retry` for 60 seconds.
- Current gap: retry delay is fixed and there is no max-attempt/dead-letter alert. Add monitoring before production activation so a provider outage cannot remain invisible.
- Monitor queue age, unreconciled count, attempts, provider 4xx/5xx, RPC failures, and claimed orders past deadline.

## Expiration and recovery policy

1. Unclaimed quotes/orders past deadline may be expired by sweep.
2. Claimed orders are never released solely because their local deadline elapsed.
3. A claimed order must be checked against DOKU status first.
4. `SUCCESS` is paid; `PENDING` remains held and requires review/retry; `EXPIRED`/terminal failure may be released through the reviewed provider flow.
5. Never replay a payment creation request after an uncertain provider response without first reconciling the deterministic invoice.

## Exact sandbox information required from the owner

Provide these through the approved secret/configuration channels, **not in chat**:

1. Written confirmation that the DOKU merchant is **HANRE CO SUPPLY** and is authorized to process ZENGAZ transactions.
2. DOKU sandbox `Client-Id` and `Secret-Key` for the sandbox account only. Do not use production credentials for sandbox.
3. Approved sandbox payment channels and the exact DOKU method identifiers to place in `DOKU_METHODS`.
4. DOKU sandbox webhook registration confirmation for `https://<STAGING_HOST>/api/trade/notify`.
5. DOKU sandbox finish URL confirmation for `https://<STAGING_HOST>/pesanan/`.
6. Isolated staging hostname/Worker name and isolated Supabase project URL, publishable key, and service-role key.
7. Synthetic staging catalog, stock, user accounts, and a non-production `TRADE_ACTOR`.
8. Staging `JOB_TOKEN`, Turnstile test configuration, and approved synthetic shipping lanes.
9. Merchant/category/shipping approval evidence, including whether QRIS is actually activated. QRIS remains excluded unless explicitly approved.

## Sandbox test matrix

- Create, redirect, and finish return without payment authority.
- Verified `SUCCESS`, `PENDING`, `FAILED`, `EXPIRED`, and duplicate notification.
- Signature tampering, stale timestamp, wrong invoice, wrong amount, wrong currency, and wrong transaction ID.
- Lost response after create: deterministic invoice status reconciliation without duplicate payment creation.
- Queue retry/backoff and provider outage visibility.
- Expiration of unclaimed orders; claimed pending order remains held.
- Refund/status reconciliation with exact external evidence.

Production activation remains blocked until the isolated sandbox evidence and all external approvals are recorded.
