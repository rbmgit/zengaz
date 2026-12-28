# V4.1 test record · 28 December 2026

| Scope | Evidence | Result |
|---|---|---|
| Production build and preview | Node 24, esbuild, Wrangler 4.177 | Passed, 55 public routes plus private pages and admin |
| Source reconciliation | tests/prices.py and PRICE_RECONCILIATION.csv | 37 names, SKU and legacy ID mappings, 74 exact WebP photos, 222 price checks across six surfaces, all matched. One each totals Rp7.205.000 |
| Node | tests/unit-results.txt | 21 passed, zero failed |
| Chromium 158 | tests/browser-results.json | 465/465 checks, no script errors. 24 automated axe scans without reported violations under the configured rules |
| Commerce browser | tests/retail.txt | 37 Quick Views, two-item basket, quantity edits, remove, totals, disabled offline payment and 6 widths passed |
| SQL | tests/db-results.txt | 26 PASS lines including migrations, roles, rollback, racing requests, spoofed totals, releases, transaction replay, refunds, order progression and RFQ conversion |
| Local Worker | tests/wrangler-local.txt | Unconfigured runtime fails closed. Loopback network interface supplied to Wrangler due to sandbox restrictions |
| Visual comparison | tests/visual-results.json and screenshots/ | Against original approved screens, desktop hero 511px unchanged, mobile 429 to 385px as previously refined, desktop mean absolute channel difference 2.351 |
| SEO | tests/crawl.json | 55 reachable, 74 image entries, no broken local links found |

The submitted Creative Reset HTML in docs/approved has SHA-256 032af27edc3f830bd4292058d07d6161c25901068041df75e24528069efa4d44. The six per-SKU values are homepage, catalogue, detail, cart, checkout and the admin product dataset. Quick View was checked separately. SQL tests compare the actual public projection with that dataset. Admin order and invoice amounts used a synthetic order. No real stock was inferred.

## Browser and payment scope

Browser widths were 320, 360, 375, 390, 414, 430, 768, 1024, 1280, 1440 and 1920px. The populated preview checkout was checked separately at 320, 360, 390, 430, 768 and 1440px. Physical iOS and Android devices were not tested.

Real isolated PostgreSQL ran the migrations with local Auth and Storage schemas. The mobile browser exercised the actual Pages request handler and database RPCs with simulated Supabase HTTP, Auth, Turnstile and Snap responses. Tested persistence, invalid route, destination carryover, total, mocked other_qris session, spoofed browser return, signed fixture notifications sent twice, private receipt, owner invoice, movement, note and processing. The separate mocked provider test used bca_va and rejected forged and mismatched notifications.

**NOT EXECUTED** — real Midtrans sandbox sessions, QRIS scans, VA or wallet settlement, real callbacks, merchant activation, hosted Supabase Auth and Storage, carrier acceptance, Cloudflare deployment, Search Console and real-user measurements. No sandbox credentials were provided. The optional sandbox runner exited without contacting Midtrans.

## Lighthouse 13.9.1 local simulated mobile

| Page | Performance | Accessibility | Best practices | SEO | LCP | CLS |
|---|---:|---:|---:|---:|---:|---:|
| Home | 98 | 96 | 100 | 100 | 2.41 s | 0 |
| Catalogue | 100 | 100 | 100 | 100 | 1.81 s | 0 |
| Blue Astronaut | 100 | 100 | 100 | 100 | 1.80 s | 0 |

Single local runs on static output. Field INP and hosted latency are unknown. See tests/lighthouse-summary.json for details.

## Reproduction

Use npm ci, npm run build, npm run preview, npm run check:edge and npm test. Install Python Playwright, Chromium, lxml and pdftotext. Run python tests/prices.py, python tests/crawl.py, npm run test:browser, python tests/retail.py, npm run test:visual and npm run test:metrics. Set CHROME_PATH if using an external browser. For npm run test:db use a non-root user, unused local port 5438 and PG_BIN pointing to initdb and postgres. Set BROWSER_DB=1 for browser integration on port 5441. The test cluster is disposable. No production connection is required. Run bash tests/edge-local.sh only on an unconfigured copy.
