# Deployment Report

**Release:** ZENGAZ Indonesia V4.4 — Production audit hardening
**Prepared:** 2026-12-28
**Worker:** `zengaz`
**Config:** `wrangler.workers.jsonc`
**Domain:** https://zengaz.id/

## Baseline

- Rollback deployment version: `ad95947c-8ebe-4bd8-92e6-a9f3f9d209ab`.
- Previous V4.3 deployment version: `c7a778f2-5c90-443a-bc5e-0d5c26ac8b6a`.
- Product baseline: `evidence/v43-product-baseline.json`.
- Baseline: 37 products and 74 image references.

## V4.3.1 implementation

- Rebuilt product card hierarchy as image → collection label → product name → retail price.
- Removed the catalogue card grid name/price row and the negative-margin collection-label behavior.
- Reserved a consistent two-line product-name area.
- Set mobile catalogue gutters to 16 px and row gaps to 24 px.
- Kept square product photography, compare toggles and quick view.
- Reworked mobile collection navigation to use native horizontal scrolling without gradient masks or negative-margin clipping.
- No product data, SEO routes, Supabase configuration, authentication or commerce gates were changed.

## Pre-deploy verification

- `node --test tests/catalogue-layout.test.mjs`: 3 passed.
- `npm test`: 29 passed.
- `npm run build`: passed; 64 public routes generated.
- `npm run check:edge`: passed; Worker compiled successfully.
- `npx wrangler deploy --config wrangler.workers.jsonc --name zengaz --dry-run`: passed; 664 assets read.
- Product baseline comparison: 37 products, 74 images, zero discrepancies.
- Local browser visual matrix: 320, 360, 375, 390, 414, 430, 768, 1024, 1440 and 1920 px; 37 cards at every viewport, no overflow, square images and correct hierarchy.

## Deployment status

Deployed successfully on 2026-12-28. New Worker version: `dded6186-fb68-4e19-aa1c-2abfd9b5b874`.

- Worker preview: `https://zengaz.ninjagrain.workers.dev/`
- Existing Worker name preserved: `zengaz`.
- Existing production domain preserved: `https://zengaz.id/`.
- No Pages deployment or new Worker was created.

## Production verification

- 66 live URLs checked from the 64-URL sitemap plus root/robots/sitemap: all HTTP 200.
- Homepage: HTTP 200.
- Sitemap: HTTP 200; 64 `<loc>` entries; no private/admin URLs detected.
- Robots: HTTP 200 and points to the canonical sitemap.
- 37 product URLs: all HTTP 200; exact product names, SKUs and approved prices present; zero identity failures.
- Production browser at 390 px: 37 cards, 16 px side gutters, two columns, 24 px row gap, square images and correct vertical hierarchy.
- Production browser at 1440 px: 37 cards, four columns, square images, aligned price rows and correct vertical hierarchy.
- Production document overflow: none.
- Production category mask: `none`.
- Production compare toggle: verified.
- Production quick view: verified opens the existing `#quick` dialog.
- Secret names preserved; values were not exposed.
- Commerce gates preserved: `PAYMENT_MODE=off`, `B2B_ENABLED=false`, `RFQ_ENABLED=false`.
- `PRIVACY_APPROVED=false` now fail-closes production and sandbox trade flags even if other payment credentials are present.
- Support-page descriptions end at a word-safe boundary, include terminal punctuation, and omit UI arrow glyphs.
- Admin navigation labels unsupported customer/analytics functionality as `Kontak trade` and `Kualitas katalog` rather than implying unavailable models or metrics.

## Evidence

- Before mobile: `evidence/v43-baseline-catalogue-mobile.png`.
- Before desktop: `evidence/v43-baseline-catalogue-desktop.png`.
- After local mobile: `evidence/v431-after-catalogue-mobile-390.png`.
- After local desktop: `evidence/v431-after-catalogue-desktop-1440.png`.
- After production mobile: `evidence/v431-live-catalogue-mobile-390.png`.
- After production desktop: `evidence/v431-live-catalogue-desktop-1440.png`.
- Detailed QA: `docs/UI_VISUAL_QA.md`.

## Git synchronization

The V4.3.1 implementation is verified locally and deployed independently of GitHub synchronization. The repository still contains pre-existing owner changes in `build/functions/index.js`, `package-lock.json`, `wrangler.workers.jsonc` and `supabase/.temp/`; these are intentionally not included in the V4.3.1 commit.

GitHub push remains blocked by the configured credential manager hanging after GitHub returns HTTP 401. No token or password was supplied and no force-push was attempted.

Owner-side retry after authenticating GitHub:

```bash
cd D:/GITHUB/zengaz
git push origin main
git ls-remote origin refs/heads/main
```

## Safety gates

`INDEX_PUBLIC=true`, `B2B_ENABLED=false`, `PAYMENT_MODE=off`, `RFQ_ENABLED=false` remain preserved in `wrangler.workers.jsonc`. No database reset, seed rerun, secret overwrite, new Worker or Pages deployment was performed.
