# V2.1 — design preservation retest

- Build: 50 public routes and 12 admin routes. Node tests 5/5 pass. V2.1 Chromium offline checks 23/23 pass (`tests/v21-browser-results.json`), including original hero color, 15 initial products, all 37 in full catalogue, 10 screen widths, search by SKU/name, price filters, sorting, mobile photo switch, gallery and dialog.
- SHA-256 comparison: original V1 logo-white.png, logo.png and hero-5/27/63.webp identical to V2.1 copies. Original CSS retained as prefix with functional additions. Homepage and collection pages server-render old layout; secondary pages retain V2 layout with matched palette.
- Admin backend and demo unchanged from V2; historical tests below apply to V2 only. Production database, deployment and security not tested.

# Actual test report — 2026-12-07

## Executed
- Node 22.16: `npm run build` generated 50 public routes and 12 admin routes. `npm test`: 5/5 pass (37 distinct SKUs/slugs and 74 assets; preliminary prices/unknown stock; all published routes and draft removal; HTML escaping; B2B configuration/origin failure).
- Chromium via Playwright, standalone offline preview (srcdoc): all checks in `tests/browser-results.json` passed. Tested homepage at 320/360/375/390/414/768/1024/1280/1440/1920 widths for horizontal overflow, mobile menu, 37-product count, partial search, empty state, price filter and sorting, gallery switch, zoom dialog, Escape, admin demonstration overview/search/edit, opening stock and negative-stock prevention, no JS page errors. Screenshots are real captures of this offline preview. Browser policy blocked direct local HTTP navigation, including test domain. The local Node server was separately confirmed returning HTTP 200 by curl on port 8765. Do not interpret offline testing as live integration testing.
- Source syntax checks: Node `--check` on JS modules. No dependencies installed.

## Implemented, external configuration / testing needed
Cloudflare Pages SSR and dynamic sitemap, live Supabase Auth/REST, SQL migration/RLS, stock transaction RPC (including aggregate reservations/transfers/idempotency), price history, media upload, B2B API/Turnstile and inquiry admin, settings and audit logs. No PostgreSQL instance, project credentials or live site deployment supplied. Database execution, concurrency, rollback, live persistence, JWT/roles, media uploads, form delivery, WAF and end-to-end security have **not** been tested. No Lighthouse or real Core Web Vitals scores measured. No claim of WCAG compliance or production readiness. Direct browser test source retained in `tests/browser.py` for running in a normal environment (run PORT=8765 npm run dev first).

## Incomplete / remaining before go-live
- Stocktake session/approval workflow (schema and per-SKU count adjustment only), per-reservation records, warehouse creation UI, low-stock threshold editing, full stock physical/reserved/damaged dashboard, reversal linkage.
- CSV import validation/preview, bulk edit, pagination/sort in admin, separate normalized brands/collections, variant parent grouping, user management UI, configurable pricing permission, private wholesale/cost fields, per-product SEO editing and specification editor, image reorder/replace/archive and original upload preservation, asset protection for drafts.
- GA4, Search Console metadata integration, Cloudflare analytics, consent manager, events and analytics reports; no fake metrics. Structured data, dynamic legacy redirects, mobile filter drawer, enhanced pinch/desktop zoom and standalone preview URL filters/share not fully implemented.
- B2B assignment UI, communication history, notifications, inquiry CSV, follow-up automation, full legal/privacy review. Public admin shell is not itself auth-protected; only data and operations require authenticated roles. Session refresh/HttpOnly cookies, rate limiting, secure server-side image validation/scanning and formal security review remain.
- Missing original PNGs/high resolution and supplier-confirmed per-SKU model/specs, actual stock, approved pricing, business identity/contact and authorization. No payment/checkout by design.

Release status: functional local catalogue and admin demonstration; backend implementation candidate, not production-certified. Do not launch as live operational ERP until the above integration and security gates pass.
