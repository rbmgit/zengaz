# Midtrans Snap · hosted payment

Use an isolated staging Pages project, a separate Supabase database and a dedicated sandbox merchant account. Use secret bindings in the Cloudflare dashboard. Do not paste keys into chat, repository files, browser JavaScript, public variables or screenshots. Hosted Snap redirects use the Server Key. This implementation does not load Snap.js or require a Client Key.

## Required staging inputs

1. Finish DATABASE_MIGRATION_GUIDE.md. Bind SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, SUPABASE_SERVICE_ROLE_KEY and TRADE_ACTOR, a valid dedicated owner UUID for audited automated stock movements. Keep service credentials private. Use synthetic data. Configure TURNSTILE_SITE_KEY and TURNSTILE_SECRET_KEY for the exact host, PRIVACY_APPROVED=true after review and INDEX_PUBLIC=false.
2. Set TEST_HOST to the exact staging hostname without protocol or port, TEST_ELIGIBLE=true only after test eligibility review, PAYMENT_MODE=sandbox and MIDTRANS_SANDBOX_KEY to the sandbox Server Key. Leave production secrets absent. Configure Snap Finish URL to https://STAGING_HOST/pesanan/ and payment notifications to https://STAGING_HOST/api/trade/notify. Substitute the host. Permit Midtrans HTTPS POSTs to this endpoint through Access, with the normal signature check intact. Other staging pages stay private. Review CSP and Turnstile in the hosted environment.
3. Set MIDTRANS_METHODS to a comma-separated subset enabled in the merchant dashboard. QRIS uses other_qris and requires the relevant QRIS activation and Snap configuration. Bank choices are bca_va, bni_va, bri_va, permata_va, cimb_va, bsi_va and echannel for Mandiri Bill Payment. Wallet options are gopay and shopeepay. Check eligibility per channel and device. The customer chooses a method and the server passes that method to enabled_payments. Never promise every channel.
4. Bind SHIPPING_LANES to a JSON array. Each entry needs mode matching PAYMENT_MODE, approved boolean true, carrier evidence reference, service label, province, city, district, five-digit string postcode, integer fee in IDR, positive integer maxUnits, skus array and until as a future ISO timestamp with timezone. Use the carrier's actual rate for the whole shipment within the approved limit. Verify fuel state, packaging, route and quantity with the carrier. Avoid overlapping entries. First matching rule wins. Location names ignore case and outer spaces. No match means no sale. No automatic courier API or label purchase is assumed.
5. Confirm product evidence and main warehouse balances. Use the entire app to test each channel. The optional isolated transport smoke command is `node tests/sandbox.mjs` with RUN_SANDBOX=yes, SANDBOX_SKU and SANDBOX_METHOD plus the sandbox variables. It creates a provider session outside application orders. Run only in a separate transport-test merchant sandbox with notifications isolated. It never settles an order. Use the staging website for the full test.

## Acceptance sequence

Open an eligible product, add to bag and confirm shipping. Enter synthetic guest data, verify the total and complete Turnstile. Select QRIS, then on another order an enabled VA. Verify hosted instructions and complete with the provider sandbox simulator. Confirm the private receipt, trade_events, order, holds and admin invoice. Re-send a notification and confirm one effective movement. Test denied, expired, interrupted, mismatched, cancelled and refund cases. Retain scrubbed evidence. No receipt upload is used.

POST /api/trade/order reserves a unique numbered order. The provider order_id is its UUID. The browser receives the hosted URL. POST /api/trade/notify verifies the signature and requests the authoritative transaction status with the server credential. Currency, amount, order and transaction must match. Only a verified successful state permits fulfillment. A redirect alone is insufficient. Use a secret JOB_TOKEN for scheduled POST /api/trade/sweep with Authorization Bearer, application/json and an empty JSON object. Schedule it externally, monitor failures and reconcile claimed orders separately.

## Production is disabled

After separate written approval and all launch checks, use production-only secrets and notification and finish URLs on https://zengaz.id. Production requires PAYMENT_MODE=production, MIDTRANS_PRODUCTION_KEY, approved production routes and channels, MERCHANT_APPROVED, CATEGORY_APPROVED, LEGAL_APPROVED, SHIPPING_APPROVED and OWNER_LIVE_APPROVAL all true. Remove sandbox bindings. Keep SEARCH_OFFERS_APPROVED=false pending platform review. To freeze new orders without interrupting existing notifications, empty SHIPPING_LANES and retain the provider bindings until reconciliation is complete.

## Provider references

- [Snap transaction parameters](https://docs.midtrans.com/reference/request-body-json-parameter)
- [Other QRIS](https://docs.midtrans.com/reference/other-qris)
- [Bank transfer](https://docs.midtrans.com/reference/payment-bank-transfer)
- [HTTP notifications](https://docs.midtrans.com/reference/handling-notifications)
- [Transaction status](https://docs.midtrans.com/reference/get-transaction-status)
