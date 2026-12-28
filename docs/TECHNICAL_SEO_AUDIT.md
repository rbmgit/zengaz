# Technical SEO Audit

**Audit date:** 2026-12-28
**Domain:** https://zengaz.id/

## Implemented and verified

- Static server-rendered HTML remains the public delivery model.
- Canonical URLs, Open Graph URLs and sitemap locations are generated from the same route projection.
- Public routes use indexable metadata; admin and utility routes remain noindex/nofollow.
- `robots.txt` points to `https://zengaz.id/sitemap.xml`.
- Sitemap generation excludes private paths and draft products.
- Product pages retain exact names, SKUs, approved prices and local image paths.
- New editorial routes are included in the public route projection and sitemap.
- Worker security headers and payment gates remain covered by the existing regression suite.

## Test evidence

- `npm test`: 29 tests passed after the final source build.
- `npm run build`: passed; 64 public routes generated.
- `npm run check:edge`: passed after the final editorial rebuild.
- Worker dry-run after the final editorial rebuild: passed with `INDEX_PUBLIC=true`, `B2B_ENABLED=false`, `PAYMENT_MODE=off`, `RFQ_ENABLED=false`.
- Local responsive DOM audit: 37 cards at 320, 360, 390, 430, 768, 1024, 1280, 1440 and 1920 px; zero name/label overlap, zero hidden labels, zero horizontal overflow and square image dimensions at each width.

## Open verification items

- Lighthouse lab measurements must be refreshed after the final build.
- Google Search Console data was not available in this run; no ranking, indexing or CTR improvement is claimed.
- Owner actions remain required for domain verification and sitemap submission in Search Console.
