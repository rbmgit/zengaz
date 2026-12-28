# Local release evidence • 27 December 2026

|Area|Result|Evidence|
|---|---|---|
|Build and preview|PASS. 55 canonical pages, five private routes, 19 admin paths, 404, two standalone previews and compiled Pages Function.|dist, previews, build/functions|
|Node|PASS. 18/18. Includes mappings, role and origin checks, metadata, response parity, sandbox payload and webhook verification.|tests/unit-results.txt|
|Chromium|PASS. 465/465 checks with zero recorded page exceptions. 407 width checks on 37 routes across 11 widths. Tests include navigation, quick view, gallery, offline shortlist, filters, sorting, CSV, pagination and admin validation.|tests/browser-results.json|
|Accessibility|24 axe scans on 12 templates at 1440 and 390 with no reported WCAG 2.0/2.1 A or AA violations in those scans.|tests/browser.py|
|Crawl|55 reachable canonical pages, 857 unique internal non-self page pairs, 165 image destinations fetched, 74 sitemap photographs, no orphan or broken canonical link detected.|tests/crawl.json|
|Regression|Actual screenshot comparisons and manual inspection of campaign, catalogue, detail, RFQ, guide and admin. 36 captures and two comparison sheets.|tests/visual-results.json and screenshots|
|Pages|Wrangler compile and nine unconfigured local requests passed. Expected 503 without bindings. Admin and API noindex confirmed.|tests/wrangler-local.txt|
|Database|All three migrations and seed applied in a disposable local PostgreSQL instance. Real roles and RLS with simulated Supabase identity and storage schemas.|tests/db-results.txt|
|End to end|Browser, Pages handler, local Auth, REST and Turnstile stand-ins, real SQL. Persisted product edits, withheld unreviewed fields, opening balance, SEO control and logout. Rendered a private quotation to PDF and checked extracted text. Rejected an unsupported postcode, accepted a synthetic eligible order, cancelled it and submitted RFQ.|tests/admin-integration.py and .mjs|
|Payment|Local adapter tests used synthetic IDs, key and HTTP responses. Checked signature tampering, amount and currency, status recheck, duplicate delivery, fraud challenge and production denial. Separate SQL tests cover duplicate events.|tests/v4.test.mjs and tests/transactions.mjs|

Widths in CSS pixels were 320, 360, 375, 390, 414, 430, 768, 1024, 1280, 1440 and 1920. The desktop hero starts at 76 and measures 511 in both frames. Mean absolute channel difference in that region was 2.351 on a scale of 255. Mobile starts at 62 and measures 385 versus the Reset reference of 429. This is the approved V3.1 refinement of 10.26%. Source images and lookbook were preserved. The intentional card changes show visual labels and a price enquiry. The first guide rendering had crowded headings. Reduced guide heading size and increased separation. Initial crawl revealed weak inbound coverage on FAQ and motif guide. Added contextual links and reran checks.

SQL tests cover owner, catalogue, warehouse, B2B, read-only, unassigned and anonymous boundaries. Tested conflicting debits, competing reservations, stale edits, stocktake, opposing transfers, batch rollback, media order, review invalidation, premature publication, scheduling, duplicate submissions, payment mismatch, hold protection, dispatch, returns, expiry, cancellation and quote conversion. All activity used test records. No migration was applied to any remote project.

## Lighthouse 13.9.1, simulated mobile on loopback
|Template|Performance|Accessibility|Best practices|SEO|LCP|CLS|TBT|
|---|---:|---:|---:|---:|---:|---:|---:|
|Homepage|98|100|100|100|2.339 s|0|30 ms|
|Catalogue|100|100|100|100|1.812 s|0|44.5 ms|
|Astronaut biru|100|100|100|100|1.812 s|0|0 ms|

Single local lab run per page. See tests/lighthouse-summary.json. Outstanding diagnostics include shared CSS, caching on the loopback server, image delivery and render blocking. The test does not reproduce Indonesian network conditions, database round trips, CDN behaviour or authenticated traffic. TBT is not field INP. These scores do not measure rankings.

## Not executed
Hosted Supabase Auth, MFA, actual Storage uploads and remote role policies, live Cloudflare Access, distributed throttling, production DNS and restore, external Turnstile, real gateway sandbox, merchant activation, settlement, courier acceptance, provider refund, existing-customer credential flow against hosted Auth, Search Console, Rich Results Test, field INP, native Excel print preview, physical devices, Safari, Firefox and assistive-technology certification remain untested. No ranking or legal certification is implied.

## Reproduce
Install Node 24 dependencies with npm ci. Run npm run build, npm run preview, npm test, npm run check:edge and bash tests/edge-local.sh. Use Python 3 with playwright and lxml, a Chromium executable in CHROME_PATH, and pdftotext. Run npm run test:browser, npm run test:visual, python tests/crawl.py and npm run test:metrics. For isolated SQL run BROWSER_DB=1 PG_BIN=/path/to/postgres/bin npm run test:db as a non-root local test user on an isolated host. Ports 5438, 5441, 8080, 8189 and 8311 must be free. Never run fixture scripts against an existing database.
