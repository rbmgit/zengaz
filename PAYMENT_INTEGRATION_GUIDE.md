# DOKU Checkout integration guide

This repository uses DOKU Checkout as the primary payment provider. The implementation is disabled by default with `PAYMENT_MODE=off`; do not enable live payment from source changes alone.

## Runtime flow

1. `POST /api/trade/estimate` calls the Supabase trade RPC. The RPC recalculates product prices, shipping, total, eligibility, and available stock.
2. `POST /api/trade/order` creates one pending order with a unique generated number and atomically reserves stock. The client total is only an expected-value check.
3. The Worker claims the order and creates a DOKU Checkout session using invoice `ZG<number>`, integer IDR amount, line items, customer data, shipping data, and the allowlisted `DOKU_METHODS`.
4. The browser redirects to the DOKU-hosted URL. A browser return only opens `/pesanan/` and reads the order; it has no payment authority.
5. DOKU posts to `/api/trade/notify`. The Worker validates the raw-body HMAC signature and freshness, validates the candidate invoice, amount, currency and transaction ID, then queues an idempotent notification candidate. The protected sweep later calls DOKU status using the server credential before sending the provider event to Supabase.
6. Supabase updates the order and inventory once. A duplicate DOKU `Request-Id` returns the original order status without repeating the movement.
7. `POST /api/trade/sweep` with `Authorization: Bearer JOB_TOKEN` processes due notification candidates and expires only unclaimed eligible orders. Claimed orders remain held until provider reconciliation or an explicit reviewed admin action.

## Endpoints

- Create: `https://api-sandbox.doku.com/checkout/v1/payment` in sandbox, `https://api.doku.com/checkout/v1/payment` in production.
- Status: `/orders/v1/status/{invoice_number}`.
- Production notification URL: `https://zengaz.id/api/trade/notify`.
- Staging notification URL: `https://<STAGING_HOST>/api/trade/notify`.
- Finish URL: `https://zengaz.id/pesanan/` in production or `https://<STAGING_HOST>/pesanan/` in staging.

## Signature boundary

Request signing uses DOKU's documented headers and canonical component:

```text
Client-Id:{client_id}
Request-Id:{request_id}
Request-Timestamp:{timestamp}
Request-Target:{path}
Digest:{base64(sha256(raw_json_body))}
```

Notification verification uses the exact raw request body. Parsed/re-serialized JSON is not used for verification. The provider response is also signature-checked before its JSON is accepted.

## Status policy

- `SUCCESS`: paid.
- `PENDING` and `TIMEOUT`: pending.
- `FAILED`: pending for Checkout because a customer may retry another method.
- `EXPIRED`: local expiry/release after the provider status is verified.
- `REFUNDED`: refund reconciliation state.

Neither a customer return nor a client-provided status can mark an order paid.

## Channel policy

`DOKU_METHODS` is a comma-separated allowlist of DOKU method type identifiers. The UI renders only identifiers in the allowlist. The server sends the same allowlist to DOKU Checkout. Do not put QRIS in the list until QRIS is actually activated for the merchant. Never present a channel merely because the provider documentation lists it.

## Required test evidence

Run locally:

```powershell
npm test
npm run build
npm run check:edge
node --test tests/doku.test.mjs
```

Run only against isolated staging, with synthetic products, stock and users:

```powershell
$env:PAYMENT_MODE = "sandbox"
$env:TEST_ELIGIBLE = "true"
$env:RUN_SANDBOX = "yes"
node tests/sandbox.mjs
```

The real DOKU sandbox transport, webhook delivery, QRIS/VA/wallet settlement and merchant approval remain external gates until they are executed and evidenced on the isolated staging target.

See `DOKU_SETUP.md` for bindings, dashboard configuration, PowerShell commands, approval gates and the production readiness checklist.
