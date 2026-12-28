# ZENGAZ Indonesia V4.2

Extract the entire archive. Open START.html for the public and admin previews. In the public preview select a campaign design or use **Lihat cepat** in Koleksi, change quantity and try **Tambah ke Keranjang** or **Beli Sekarang**. The preview lets you explore without a stock assertion. It cannot submit orders or take payments. Use only synthetic form data. A standalone preview keeps the selection while navigating inside the tab. The hosted app persists the bag in localStorage.

**Price evidence** — PRICE_RECONCILIATION.csv compares IDs, photos through the associated test, names and IDR values with docs/approved/ZENGAZ_Homepage.html. The original HTML is reference material only. PRODUCT_MAPPING.csv, original photos, slugs and SKUs are retained. New work is summarized in CHANGELOG.md.

**Project map**

- Source in src/, public/, functions/, scripts/, data/ and supabase/. The V4.2 SQL upgrade is 005_seo.sql, applied after 004_retail.sql.
- Generated dist/ contains static routes and assets. build/functions/ is the compiled QA Worker. Pages builds the Functions source from the repository. Publish only the site through the procedure in DEPLOYMENT.md.
- previews/, screenshots/ and tests/ hold the offline pages and evidence. The screenshots of checkout show no real shipping charges.
- seo/ retains the V4 strategy and research. SEO_REGRESSION.md and tests/crawl.json describe the current release. docs/v40 and older version folders are historical evidence. Their payment and price instructions are superseded.

Use Node 24 with npm ci, npm run build, npm run preview, npm test and npm run check:edge. npm run dev serves static content and local admin samples. Supabase is required by the runtime Worker. A bare Worker without bindings returns HTTP 503. See PRODUCTION_READINESS.md and MIDTRANS_SETUP.md before configuring anything.

## V4.2 review files

Open ZENGAZ_V4.2_SEO.html to inspect actual production-host handler responses and the URL audit without a connection. See screenshots/audit for all public pages. The simulated checkout images use test fixtures. See TEST_REPORT.md for the exact boundaries. Open START.html for the public and admin previews. Select a design, add it to the bag, then open Checkout. Search for Jawa Tengah, Kabupaten Tegal, Slawi, Slawi Wetan to exercise the dependent selection. The offline flow stops before payment.
