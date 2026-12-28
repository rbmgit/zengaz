# Deployment Report

**Release:** ZENGAZ Indonesia V4.3
**Prepared:** 2026-12-28
**Worker:** `zengaz`
**Config:** `wrangler.workers.jsonc`
**Domain:** https://zengaz.id/
**Git commit:** `15d8222` (`ZENGAZ V4.3 - Global Brand Authority, SEO and UI Refinement`)

## Baseline

- Baseline deployment version: `ad95947c-8ebe-4bd8-92e6-a9f3f9d209ab` (captured from `wrangler deployments list`).
- Baseline product capture: `evidence/v43-product-baseline.json`, SHA-256 `446f23c710f4ba4533f609b34649f29f02e4547b21c000337cacc7fad3323aa7`.
- Baseline: 37 products and 74 image references.

## Pre-deploy verification

- `npm test`: 29 passed.
- `npm run build`: passed; 64 public routes generated.
- `npm run check:edge`: passed after the final editorial rebuild.
- `npx wrangler deploy --config wrangler.workers.jsonc --name zengaz --dry-run`: passed after the final editorial rebuild; 664 assets read.
- `npm test`: 29 passed after the final editorial rebuild.
- Lighthouse: 96–100 category scores across homepage, catalogue and a product page; homepage LCP 2,648 ms in local lab run.

## Deployment status

Deployed successfully on 2026-12-28 at 13:19:05 UTC. New Worker version: `c7a778f2-5c90-443a-bc5e-0d5c26ac8b6a`.

## Production verification

- Homepage: HTTP 200.
- Sitemap: HTTP 200; 64 `<loc>` entries; no private/admin URLs detected.
- Robots: HTTP 200 and points to the canonical sitemap.
- 37 product URLs: all HTTP 200; all exact product names, SKUs and approved prices present; zero identity failures.
- Five collection URLs and eight new editorial URLs: all HTTP 200.
- Browser QA at 390 px and 1440 px: 37 cards, zero label overlap, zero hidden collection labels and zero horizontal overflow.
- Editorial page structured data: Article JSON-LD present in the document head; canonical URL correct.
- Secret names after deployment: only `SUPABASE_PUBLISHABLE_KEY` and `SUPABASE_URL`; values were not exposed.
- API config via curl: HTTP 200 with `configured: true` and no secret values in the response.

## Git synchronization

The local commit is complete. Push to `origin/main` is currently blocked because the configured Git credential manager hangs after GitHub returns HTTP 401; no GitHub token or password was supplied to the agent. The remote remains at `3f58e4c` and no force-push was attempted.

Owner-side retry after authenticating GitHub:

```bash
cd D:/GITHUB/zengaz
git push origin main
git ls-remote origin refs/heads/main
```

## Safety gates

`INDEX_PUBLIC=true`, `B2B_ENABLED=false`, `PAYMENT_MODE=off`, `RFQ_ENABLED=false` are preserved in the worker config. No database reset, seed rerun, secret overwrite, new Worker or Pages deployment is authorized by this release.
