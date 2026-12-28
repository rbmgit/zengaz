# V4.2 test record · 28 December 2026

## Verified locally

| Test | Outcome | File |
|---|---|---|
| Production build and Pages Functions compilation | Passed, 56 public routes plus private and admin | dist/ and build/functions/ |
| Price and photo reconciliation | 37/37 exact names, SKUs, IDs, 222 price comparisons and 74 exact standard WebP files. Zero discrepancies. One each Rp7.205.000 | PRICE_RECONCILIATION.csv |
| Node unit and contract tests | 25 passed, 0 failed | tests/unit-results.txt |
| Playwright | 465/465 checks, no script errors, 24 axe runs with no reported violations under the configured rules | tests/browser-results.json |
| Browser commerce | 37 Quick Views matched, two-product bag and controls, six checkout widths and offline region search and reset | tests/retail.txt |
| Separate layout acceptance run | 12 widths from 320 to 1920px. No document overflow. Desktop alignment and sticky positioning, mobile summary, action height and payment lock passed | evidence/checkout-review.json |
| Page renders | 120 V4.1 renders and 122 V4.2 renders. Final captures cover all 56 public and 5 private pages at 390 and 1440px | screenshots/audit/ |
| SQL, roles, transactions and browser integration | 29 PASS lines including migrations 001–005, owner and non-owner access, webhook replay, refunds, product, stock and SEO controls | tests/db-results.txt |
| API responses | 71 local responses including non-indexable, staging, error and redirect cases | evidence/headers.json |
| Unconfigured Pages | Closed safely. Wrangler used a loopback network interface shim because interface enumeration was unavailable | tests/wrangler-local.txt |
| Structured address data | All 38 province files checked by hash and parent ancestry, 514 cities/regencies, 7,285 districts, 83,762 villages. Invalid parent and postcode combinations rejected | tests/v42.test.mjs |
| Public HTML | All 56 routes rendered with JS disabled, 56 unique titles and descriptions, matching static and Worker metadata and destination sets | evidence/SEO_URLS.csv |

## Measured performance

Single simulated mobile run on the local production build, Lighthouse 13.9.1 and Chromium 158. Full raw results in evidence/lighthouse. Performance, accessibility, best practices and SEO appear in that order.

| Route | Scores | LCP | CLS | Transferred bytes |
|---|---|---:|---:|---:|
| / | 97 / 100 / 100 / 100 | 2.48 s | 0 | 649633 |
| /collections/ | 99 / 100 / 100 / 100 | 1.88 s | 0 | 474174 |
| /product/blue-astronaut/ | 100 / 100 / 100 / 100 | 1.80 s | 0 | 256886 |

Remaining lab diagnostics include unused styles, caching, image delivery and render-blocking resources. The homepage LCP is close to 2.5 seconds. Hosted database and network latency may raise it. No field INP, real-user monitoring, native mobile hardware, Search Console or live Google indexing data was measured.

## Issues found and corrected

The previous checkout used the campaign heading and reversed columns. V4.2 uses 28–36px headings and the correct column order. The first responsive implementation retained the collapsed state after resize. The viewport listener now restores it. The first mobile Lighthouse run reported small navigation targets. Increasing the search hit area resolved the reported issue. The first comparison against PostgreSQL found different related links on seven designs because CL-0037 sorted first. The final Worker sorts by stable legacy ID. Rechecks passed.

Visual review used browser captures, reference comparisons and a separate automated layout review. No external designer signed off. The approved desktop hero remains 511px, with mean absolute channel error 2.351 on the locked crop. The mobile hero retains the prior 385px refinement from the original 429px. See tests/visual-results.json.

## Limits

PostgreSQL ran locally. Supabase Auth, PostgREST, Storage schemas, Turnstile and provider transport were adapted or simulated. The buyer tests use staged records, a synthetic freight amount and fake provider responses. The simulated screenshots contain test-only records from a destroyed cluster. No payment was initiated. Actual sandbox QRIS, bank and wallet settlement, public webhooks, live payment, hosted Supabase, carrier approval, Cloudflare deployment and restoration drills were NOT EXECUTED. No applicable credentials were provided.

## Reproduce

Install Node 24, npm ci, Python Playwright, Chromium, lxml, pdftotext and disposable PostgreSQL. Run npm run build, npm run preview, npm test, npm run check:edge and python tests/prices.py. Set CHROME_PATH to an installed Chromium binary and PG_BIN to initdb/postgres. Use BROWSER_DB=1 npm run test:db as a non-root user. The test creates a temporary database on loopback and captures Worker HTML through an anonymous SQL session. Run python tests/proof.py, python tests/proof-report.py, python tests/crawl.py, python tests/screens.py, python tests/layout-review.py, python tests/retail.py, npm run test:browser, npm run test:visual and npm run test:metrics. Run bash tests/edge-local.sh only on an unconfigured copy. The standalone admin keeps sample changes local.
