# ZENGAZ Indonesia V3.1 FINAL · 27 December 2026

## Results on the packaged revision

| Test | Observed result | Evidence |
|---|---|---|
| Build | PASS · 51 public routes, 12 admin routes, 404, sitemap and robots. Both offline HTML previews generated. | dist, previews |
| Node | PASS · 15 of 15. Includes metadata, links, exact SKU identity, private headers, draft withdrawal, image validation, access controls and simulated session refresh. | tests/unit-results.txt |
| Browser | PASS · 297 of 297 checks with no recorded page exceptions. | tests/browser-results.json |
| Layout | PASS · 242 document width checks across 22 routes and 11 widths. An additional 11 lead-image and headline checks passed. | tests/browser.py |
| axe-core 4.14.1 | 18 scans with no reported violations using WCAG 2.0 and 2.1 A and AA tags. Manual accessibility certification is out of scope. | tests/browser-results.json |
| Visual regression | PASS · compared the actual 1440 × 960 and 390 × 844 storefront captures with the approved originals. Full-page captures reviewed separately. | docs/approved, screenshots, tests/visual-results.json |
| SEO | PASS · 51 distinct titles and descriptions, JSON-LD parsing, Open Graph and canonical URLs, sitemap and 319 distinct local destinations. Seed HTML compared with the request handler rendering the same projection on every public route. | tests/release.test.mjs, tests/integration31.test.mjs |
| Worker | PASS · Wrangler 4.177.0 compiled the Pages Function. Nine loopback requests checked the intentionally unconfigured runtime including 503 without Supabase, noindex, admin, API, photo, font and cache headers. | build/functions/index.js, tests/wrangler-local.txt |
| PostgreSQL 17.12 | PASS · disposable cluster, both original migrations and seed. Real SQL roles, permission denials, history and concurrent operations. | tests/db-results.txt, tests/db.mjs |
| Local admin integration | PASS · Chromium → Pages handler → local Auth and REST substitutes → PostgreSQL. Admin product name, SEO title and opening balance survived reload. Logout cleared cookies. The storefront and product metadata reflected the edit without changing the slug. | tests/admin-integration.mjs and .py, tests/db-results.txt |
| V3.0 preservation | 405 files checked byte-for-byte against the V3.0 baseline, including admin source and HTML, server gateway and handler, SQL, data, mappings, original artwork and original product derivatives. | tests/unchanged-v3.json |

## Visual comparison and corrections

The side-by-side PNGs in screenshots show the approved image at left and the release at right. Both desktop hero panels start at 76px and measure 511px tall. Mean absolute channel difference across that panel is 2.351 on a 0–255 scale, including resized WebPs. This metric supplements visual inspection. It is not a claim of pixel equivalence. The 390px mobile panel starts at 62px and changes from 429px to 385px, a 10.26% reduction. The different mobile geometry is intentional. The product grid targets 71.5% frame height instead of 65% for closed studio views, preserving aspect ratio. The approved eight designs and four lookbook placements are unchanged.

Early checks exposed desktop-only art intercepting a phone tap, a category arrow overlapping text, insufficient breadcrumb link distinction, a CLIC identifier missed by a ZG-only test and insufficient clearance around the mobile headline. Corrected and rerun. The final build has 30 individual browser screenshots and two comparison sheets. The full homepage shows the initial eight cards. The remaining designs are accessible from the expansion control and the full catalogue.

Widths in CSS pixels were 320, 360, 375, 390, 414, 430, 768, 1024, 1280, 1440 and 1920. Tests exercised navigation, keyboard dismissal, quick views, image changes, exact legacy ID and SKU search, category scrolling, CLIC, sorting, price limits, URL reload, empty results, all four campaign links, touch swipe via Chromium input events, zoom, the two standalone previews and 12 admin areas. The admin demo checks include CSV duplicate rejection, preview, import, export, pagination, bulk edit and negative inventory rejection. These demo actions are temporary. Persistence was checked separately in the PostgreSQL integration run.

## Data and authorization scope

Local SQL exercised OWNER, WAREHOUSE_OPERATOR, CATALOGUE_ADMIN, B2B_ADMIN, READ_ONLY, unassigned and anonymous sessions. Checks included restricted tables, helper calls, grants and revocation, public projection, draft removal, stale edits, price approval, batch rollback, image ordering, conflicting stock debits, duplicate and mismatched retries, reservation limits, reversal linkage, transfer rollback, opposing transfers and independent stocktake review. The test cluster emulated Supabase Auth identity and Storage schemas. Handler tests used local responses for sign-in, HttpOnly cookies, refresh, rejection and sign-out. The local integration fixture supplied temporary test identities. No production identity or credentials were used.

## Performance lab

Lighthouse 13.9.1, Headless Chromium 158, mobile simulated throttling against the loopback server with local seed data. Final run using the delivered assets.

| Route | Performance | Accessibility | Best practices | SEO | LCP | CLS | Total blocking time |
|---|---:|---:|---:|---:|---:|---:|---:|
| Home | 98 | 100 | 100 | 100 | 2.41 s | 0 | 13 ms |
| Catalogue | 100 | 100 | 100 | 100 | 1.81 s | 0 | 8.1 ms |
| Blue Astronaut | 100 | 100 | 100 | 100 | 1.66 s | 0 | 0 ms |

See tests/lighthouse-summary.json. The earlier concurrent run in tests/lighthouse-concurrent.json recorded a slower CPU warning and a home LCP of 2.59s, exceeding the target. The earlier pre-optimization run in tests/lighthouse-before31.json measured 941,965 bytes on the homepage. The final run measured 631,113 bytes. Lazy loading and timing affect captured bytes. Validate caching, image sizing, real request dependencies and latency on staging. Total blocking time is a lab metric, separate from INP.

## NOT EXECUTED

- Hosted Supabase Auth, MFA, live JWT expiry and multi-session refresh, hosted role enforcement, PostgREST, private Storage, live upload and distributed concurrency.
- Real Turnstile, production inquiry delivery, external link availability, Cloudflare edge network and WAF, custom DNS and TLS, Search Console, indexing, backups, live migration, live restore or deployment.
- Physical phones, Safari and Firefox, screen-reader walkthrough, field LCP, CLS and INP.

Local Wrangler used a loopback network-interface fallback in the isolated runner and default request metadata. The QA harness used the available shared dependency tree and a clean offline npm lockfile dry run. A fresh network install was not executed. The optional hero regeneration used Sharp 0.35.6 in the runner. The lockfile pins 0.35.5 for reproducibility with Wrangler. The regular build consumes the supplied WebPs without regenerating them.

## Reproduce

Use Node 24, Python with Playwright and Chromium. Run serially from the release folder. Set CHROME_PATH to your local browser binary. The local PostgreSQL test requires an unprivileged, isolated test host, available port 5438 and PG_BIN pointing to the PostgreSQL bin directory. It starts a temporary trust-authenticated localhost-only database. The optional test adapter binds 5441. Never point it to shared infrastructure.

```sh
npm ci
npm run build
npm run preview
npm test
npm run check:edge
python -m pip install playwright==1.62.0
npm run test:browser
npm run test:visual
BROWSER_DB=1 npm run test:db
bash tests/edge-local.sh
npm run test:metrics
```

The edge smoke expects an unconfigured local copy. Run it before adding .dev.vars. The default browser and Lighthouse suites both use port 8080. Browser runs regenerate screenshots, and the visual comparison uses the included reference PNGs. Historical V3.0 reports are isolated in docs/v30.

