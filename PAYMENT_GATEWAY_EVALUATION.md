# Payment gateway decision — DOKU Checkout V6

**Decision:** DOKU Checkout is the selected primary payment gateway for ZENGAZ. The adapter is implemented locally, but production activation remains blocked until merchant authorization, category approval, channel activation, isolated sandbox evidence and owner approval are recorded.

## Merchant gate

- Merchant configured for the target integration: **HANRE CO SUPPLY**.
- Authorization to process ZENGAZ transactions must be confirmed in writing before live mode.
- Product category, lighter restrictions, fuel state, packaging, shipment method and carrier acceptance remain external underwriting/compliance decisions.
- No payment channel is promised merely because it appears in DOKU documentation.

## Implemented integration

- DOKU Checkout create: `/checkout/v1/payment`.
- DOKU transaction status: `/orders/v1/status/{invoice_number}`.
- Sandbox base: `https://api-sandbox.doku.com`.
- Production base: `https://api.doku.com`.
- Notification URL: `https://zengaz.id/api/trade/notify` in production.
- Checkout return URL: `https://zengaz.id/pesanan/` in production.
- Request and response signatures are verified with the documented DOKU HMAC-SHA256 scheme.
- Notification raw body is verified, then status is re-read from DOKU before the Supabase lifecycle RPC is called.
- `Request-Id` is stored in `payment_notifications` to make replay processing idempotent.
- `PAYMENT_MODE=off` is the repository and production Worker default.

## Channel policy

`DOKU_METHODS` is an explicit comma-separated allowlist. Only approved and active merchant channels may be entered. QRIS remains excluded until the merchant confirms activation. Candidate identifiers include DOKU's documented QRIS, virtual-account and electronic-wallet method types; the actual list must come from the merchant dashboard and approval record.

## Evidence required before activation

- Isolated staging Worker and Supabase project.
- DOKU sandbox credentials stored as Worker secrets, never in source or chat.
- Synthetic stock, users and orders only.
- Successful Checkout creation and hosted redirect.
- Pending, retry-after-failed, expired and verified-success flows.
- Invalid signature, stale timestamp, amount mismatch, invoice mismatch and transaction mismatch rejection.
- Duplicate notification replay with exactly one effective inventory movement.
- Manual refund/reconciliation evidence from DOKU dashboard.
- Database migration executed on the approved isolated PostgreSQL target.
- Owner approval for deployment, followed by separate owner approval for live payment.

See `DOKU_SETUP.md` and `PAYMENT_INTEGRATION_GUIDE.md` for the execution checklist.

## Official references

- https://developers.doku.com/accept-payments/doku-checkout/api
- https://developers.doku.com/accept-payments/doku-checkout/api#2-create-payment
- https://developers.doku.com/accept-payments/doku-checkout/api#3-get-payment-status
- https://developers.doku.com/accept-payments/doku-checkout/api#4-payment-notification
- https://developers.doku.com/accept-payments/doku-checkout/api#5-signature
- https://developers.doku.com/accept-payments/doku-checkout/api#supported-payment-methods
