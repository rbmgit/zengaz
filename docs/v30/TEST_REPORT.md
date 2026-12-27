# Test report · 27 December 2026 · V3.0

## Executed

| Area | Outcome | Evidence |
|---|---|---|
| Node 24.24 build | PASS · 50 public routes, 12 admin routes, 404, sitemap, robots and two offline HTML previews | dist, previews |
| Pages Functions | PASS · Wrangler 4.177.0 compiled the Worker. Local Pages dev smoke checked seven endpoints without credentials. | build/functions/index.js, tests/wrangler-local.txt |
| Node test runner | PASS · 11 of 11, including the five preserved baseline tests | tests/unit-results.txt |
| Browser | PASS · 264 of 264 checks, zero recorded page exceptions | tests/browser-results.json, screenshots/ |
| Accessibility | No violations returned in 10 axe-core 4.14.1 scans with wcag2a, wcag2aa, wcag21a and wcag21aa tags | tests/browser-results.json |
| Database | PASS · PostgreSQL 17.12, original schema and seed followed by 002. Real SQL with local role and Storage schema substitutes. | tests/db-results.txt, tests/db.mjs |
| Admin write path | PASS · Chromium → Pages request handler → simulated Auth/REST adapter → real PostgreSQL. Product name, SEO title and opening balance survived reload. Logout cleared cookies. | tests/admin-integration.mjs, tests/admin-integration.py |
| SEO and links | PASS · 50 unique titles and descriptions, canonical/OG URLs, JSON-LD parse, sitemap, draft exclusion, 293 distinct local asset and link destinations | tests/release.test.mjs |

The responsive suite exercised the homepage, catalogue, Blue Astronaut detail, six informational and business pages, and all 12 admin sections at 320, 360, 375, 390, 414, 430, 768, 1024, 1280, 1440 and 1920 CSS pixels. All 231 document width assertions passed. Browser actions cover navigation, hero, load more, search, empty results, price persistence, collection filters, sorting, photo swap, detail, keyboard arrows, CDP touch swipe, high-resolution zoom, Escape, admin search, pagination, editing, bulk changes, CSV validation/preview/export, opening and rejected negative stock. The file previews were exercised separately. Ten PNGs show local HTTP pages and demo admin at 1440×960 and 390×844. Layout assertions do not rule out all possible visual overlap. Automated scans do not establish WCAG compliance.

The role matrix used authenticated connections with separate identity settings for OWNER, WAREHOUSE_OPERATOR, CATALOGUE_ADMIN, READ_ONLY, B2B_ADMIN and unassigned, plus an anonymous connection. Checked table visibility, denied ledger writes, restricted helper RPCs, role assignment/revocation, price approval, stale edits, draft projection, failed batch rollback and image ordering. Concurrent independent connections competed for stock and submitted duplicate requests. Tests covered matching and mismatched retries, reserve and fulfill limits, failed transfer rollback, opposite transfers, reversal linkage, independent review, stale count and repeated approval rejection. Fixtures and transaction quantities exist only in disposable tests. SQL execution did not use a managed Supabase project.

The Pages smoke used a loopback network-interface fallback because the environment could not enumerate network interfaces. Wrangler used placeholder request metadata. It served a 503 without catalogue credentials, a noindex admin shell, CSS and disallow-all robots. The server handler tests also exercised mocked SSR, unauthorized API calls, cookie refresh, origin, MIME and body validation, basic rate limiting and error handling. The local smoke preceded the final CSS and gallery loading optimization. The final Worker was compiled again.

## Lighthouse mobile lab

Lighthouse 13.9.1, Headless Chromium 158, simulated throttling, one recorded final run per route against loopback HTTP with static catalogue data. No live CDN or Supabase latency.

| Page | Performance | Accessibility | Best practices | SEO | LCP | CLS | Total blocking |
|---|---:|---:|---:|---:|---:|---:|---:|
| Home | 99 | 100 | 100 | 100 | 1.89 s | 0 | 5.5 ms |
| Collections | 100 | 100 | 100 | 100 | 1.88 s | 0 | 49.5 ms |
| Blue Astronaut | 100 | 100 | 100 | 100 | 1.59 s | 0 | 0 ms |

See tests/lighthouse-summary.json for values and remaining diagnostics. The previous home measurement was 2.56 seconds and 734,852 bytes. Mobile hero compression and preload, smaller CSS and on-demand alternate images reduced final measured transfer to 508,127 bytes. Further investigate cache policy, network dependency tree and image delivery on staging. Performance varies by run. Total blocking time is a separate lab measure. **Field INP, LCP and CLS were NOT EXECUTED.**

## NOT EXECUTED

Live Supabase Auth, real JWT validation and expiry, MFA, actual PostgREST and Storage policies, deployed concurrent user sessions, production uploads, malware scanning, real Turnstile and inquiry delivery, external links, distributed WAF, DNS, TLS, production migration, live database restore, real devices, manual screen reader review, Search Console and Google indexing. No production certification. The historical V2.1 evidence is in docs/v21, separate from this release.

## Reproduction

Use Node 24, npm ci, Python with Playwright, Chromium and a disposable PostgreSQL 17 installation. Run each browser and Lighthouse suite separately because they start port 8080. Set CHROME_PATH to the browser executable. The run used a separate headless Chromium binary after the preinstalled browser launcher failed. Use an isolated, unprivileged local machine for the database script. It starts a trust-authenticated localhost-only cluster on 5438, creates a new database, runs tests and removes the temporary cluster. The optional integration adapter binds 5441. Do not point tests at an existing database.

```sh
npm run build
npm run preview
npm test
npm run check:edge
python -m pip install playwright==1.62.0
export CHROME_PATH=/path/to/chromium
npm run test:browser
BROWSER_DB=1 PG_BIN=/path/to/postgresql/bin npm run test:db
npm run test:metrics
```

The two shell-driven suites require Bash. For Pages smoke on a development machine, run npx wrangler pages dev dist with no bindings and compare tests/wrangler-local.txt. The measured results attest to this build in the stated local environment.
