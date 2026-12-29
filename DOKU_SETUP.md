# DOKU Checkout V6 — konfigurasi dan release gate

## Status saat ini

- Gateway source sudah dipindahkan dari Midtrans ke DOKU Checkout.
- `PAYMENT_MODE=off` tetap dipertahankan di `wrangler.workers.jsonc`; live payment tidak aktif.
- Worker: `zengaz`.
- Merchant yang harus dikonfirmasi: **HANRE CO SUPPLY**.
- Webhook production yang harus didaftarkan setelah owner memberi persetujuan: `https://zengaz.id/api/trade/notify`.
- Webhook staging: `https://<STAGING_HOST>/api/trade/notify`.
- Tidak ada credential atau nilai secret di repository ini.

## Implementasi source

- `src/payment.mjs` memakai DOKU Checkout API:
  - sandbox base `https://api-sandbox.doku.com`;
  - production base `https://api.doku.com`;
  - create endpoint `/checkout/v1/payment`;
  - status endpoint `/orders/v1/status/{invoice_number}`.
- Request signature memakai `Client-Id`, `Request-Id`, `Request-Timestamp`, `Request-Target`, `Digest`, dan HMAC-SHA256 Base64.
- Response signature dan digest diverifikasi sebelum response digunakan.
- Notification memakai raw request body, header signature DOKU, freshness window 10 menit, lalu menyimpan kandidat terverifikasi ke queue idempotent. Status transaksi authoritative diambil ulang oleh reconciliation sweep sebelum RPC payment dijalankan.
- Browser return hanya membaca status pesanan. Browser return tidak pernah mengubah order menjadi paid.
- Invoice provider deterministik: `ZG` + nomor order identity, contoh `ZG12345`.
- Status mapping:
  - `SUCCESS` → `paid`;
  - `PENDING`/`TIMEOUT` → `pending`;
  - `EXPIRED` → `expired` dan hold dilepas oleh lifecycle RPC;
  - `FAILED` tetap `pending` agar retry Checkout tidak mematikan order;
  - `REFUNDED` → `refunded` dan masuk rekonsiliasi.
- `supabase/migrations/007_doku_checkout.sql` menambahkan invoice provider dan `payment_notifications.request_id` unik untuk idempotensi delivery.
- `DOKU_METHODS` adalah allowlist non-secret. UI hanya menampilkan channel yang tercantum di allowlist dan sudah disetujui merchant. QRIS tidak boleh dicantumkan sebelum aktivasi QRIS benar-benar disetujui.

## Binding dan variable

### Production

Secrets yang diperlukan:

- `DOKU_CLIENT_ID`
- `DOKU_SECRET_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `TURNSTILE_SECRET_KEY`
- `JOB_TOKEN`

Bindings/non-secret yang diperlukan:

- `SUPABASE_URL`
- `SUPABASE_PUBLISHABLE_KEY`
- `TURNSTILE_SITE_KEY`
- `TRADE_ACTOR`
- `SHIPPING_LANES`
- `DOKU_METHODS`
- `PAYMENT_MODE=production`
- `MERCHANT_APPROVED=true`
- `DOKU_MERCHANT_APPROVED=true`
- `CATEGORY_APPROVED=true`
- `SHIPPING_APPROVED=true`
- `LEGAL_APPROVED=true`
- `OWNER_LIVE_APPROVAL=true`
- `PRIVACY_APPROVED=true`
- `INDEX_PUBLIC=true` hanya setelah release katalog disetujui.

### Isolated staging

Staging wajib memakai Supabase dan Worker/hostname terpisah serta data sintetis:

- `DOKU_SANDBOX_CLIENT_ID`
- `DOKU_SANDBOX_SECRET_KEY`
- `PAYMENT_MODE=sandbox`
- `TEST_ELIGIBLE=true`
- `TEST_HOST=<hostname tanpa protocol>`
- `INDEX_PUBLIC=false`
- `PRIVACY_APPROVED=true` setelah review
- `DOKU_METHODS` hanya channel yang aktif di merchant sandbox.

Jangan memakai production `DOKU_CLIENT_ID` atau `DOKU_SECRET_KEY` untuk sandbox.

## DOKU dashboard

Setelah merchant dan kategori disetujui secara tertulis:

1. Pastikan akun merchant adalah **HANRE CO SUPPLY** dan authorization untuk memproses transaksi ZENGAZ sudah dikonfirmasi.
2. Aktifkan hanya channel yang benar-benar disetujui. QRIS tetap tidak dicantumkan bila statusnya masih pending.
3. Daftarkan webhook HTTPS production ke `https://zengaz.id/api/trade/notify`.
4. Daftarkan webhook staging ke `https://<STAGING_HOST>/api/trade/notify` pada akun/lingkungan sandbox yang terisolasi.
5. Pastikan DOKU mengirim header `Client-Id`, `Request-Id`, `Request-Timestamp`, dan `Signature`.
6. Pastikan callback/finish URL Checkout menuju `https://zengaz.id/pesanan/` untuk production atau `https://<STAGING_HOST>/pesanan/` untuk staging.
7. Jangan mengaktifkan live payment sebelum semua test success, pending, failed/retry, expired, webhook replay, mismatch amount, signature tampering, dan refund reconciliation selesai.

## PowerShell commands

Jalankan dari root repository. Perintah `secret put` akan meminta nilai secara interaktif; jangan menaruh nilai secret di command history, file konfigurasi, atau chat.

```powershell
$ErrorActionPreference = "Stop"
Set-Location "C:\Users\JOMOK\Pictures\zengaz"

npm ci
npm test
npm run build
npm run check:edge

# Jalankan hanya untuk secret yang memang belum ada pada Worker target.
npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY --name zengaz --config wrangler.workers.jsonc
npx wrangler secret put TURNSTILE_SECRET_KEY --name zengaz --config wrangler.workers.jsonc
npx wrangler secret put TRADE_ACTOR --name zengaz --config wrangler.workers.jsonc
npx wrangler secret put JOB_TOKEN --name zengaz --config wrangler.workers.jsonc
npx wrangler secret put DOKU_CLIENT_ID --name zengaz --config wrangler.workers.jsonc
npx wrangler secret put DOKU_SECRET_KEY --name zengaz --config wrangler.workers.jsonc

# Sandbox wajib memakai target Worker/akun terisolasi, bukan production zengaz.
npx wrangler secret put DOKU_SANDBOX_CLIENT_ID --name zengaz-staging --config wrangler.workers.jsonc
npx wrangler secret put DOKU_SANDBOX_SECRET_KEY --name zengaz-staging --config wrangler.workers.jsonc

# Verifikasi artefak deploy tanpa mengubah production.
npx wrangler deploy --config wrangler.workers.jsonc --name zengaz --dry-run

# Deploy production hanya setelah owner approval eksplisit dan semua gate di report terpenuhi.
# npx wrangler deploy --config wrangler.workers.jsonc --name zengaz
```

`DOKU_METHODS`, `SHIPPING_LANES`, approval gates, dan `PAYMENT_MODE` adalah konfigurasi non-secret. Ubah melalui dashboard/konfigurasi Worker yang menjadi target, lalu baca kembali konfigurasi target sebelum test. Jangan mengaktifkan `PAYMENT_MODE=production` dengan asumsi default.

## Test matrix wajib

- Checkout session dibuat dengan jumlah server-side dan invoice unik.
- Harga dan shipping berasal dari RPC authoritative, bukan browser.
- DOKU response signature gagal-closed bila header atau digest tidak valid.
- Notification signature gagal-closed bila raw body berubah atau timestamp terlalu lama.
- Notification hanya memasukkan kandidat setelah signature dan payload checks; status DOKU pada reconciliation sweep tetap menjadi sumber paid.
- Delivery dengan `Request-Id` sama tidak menggandakan event, status, hold, atau inventory movement.
- Return URL tidak mengubah status order.
- `FAILED` tidak membatalkan Checkout order yang masih dapat retry.
- `EXPIRED` melepas reservation satu kali.
- Amount, currency, invoice, dan transaction ID mismatch ditolak.
- Refund hanya dapat direkonsiliasi oleh flow admin dengan bukti DOKU; tidak ada refund otomatis yang diinventasikan.
- `npm test`, build, edge compile, isolated PostgreSQL migration, authenticated staging E2E, dan live webhook test harus disimpan sebagai evidence terpisah.

## Outstanding external approvals

- Konfirmasi tertulis bahwa HANRE CO SUPPLY berwenang memproses transaksi ZENGAZ.
- Persetujuan kategori produk dan jalur pengiriman.
- Aktivasi channel DOKU yang akan dicantumkan di `DOKU_METHODS`; QRIS masih pending bila belum disetujui.
- DOKU sandbox credentials untuk environment staging terisolasi.
- Supabase service-role, Turnstile, actor, shipping lanes, dan scheduler token pada target environment.
- DOKU dashboard webhook/callback registration.
- Owner approval untuk deployment dan approval terpisah untuk live payment.

Sampai item di atas diverifikasi, status release adalah **blocked for production activation**, bukan production-ready.

## Official references

- https://developers.doku.com/accept-payments/doku-checkout/api
- https://developers.doku.com/accept-payments/doku-checkout/api#2-create-payment
- https://developers.doku.com/accept-payments/doku-checkout/api#3-get-payment-status
- https://developers.doku.com/accept-payments/doku-checkout/api#4-payment-notification
- https://developers.doku.com/accept-payments/doku-checkout/api#5-signature
- https://developers.doku.com/accept-payments/doku-checkout/api#supported-payment-methods
