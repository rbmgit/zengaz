# Performance Report

**Report date:** 2026-12-28

## Scope

This report separates measured laboratory data from targets. No real-user field data was available in this run.

## Targets

- Lighthouse Performance: 90+
- Lighthouse SEO: 95+
- Lighthouse Accessibility: 95+
- Lighthouse Best Practices: 95+
- LCP below 2.5 seconds
- CLS below 0.1
- INP below 200 milliseconds

## Measured laboratory results

Measurements were taken against the final built output served locally with Lighthouse 13.9.1 in headless Chromium. These are laboratory results, not field data.

| Route | Performance | Accessibility | Best Practices | SEO | LCP | CLS | TBT |
|---|---:|---:|---:|---:|---:|---:|---:|
| `/` | 96 | 100 | 100 | 100 | 2,648 ms | 0 | 0 ms |
| `/collections/` | 99 | 100 | 100 | 100 | 1,956 ms | 0 | 26 ms |
| `/product/blue-astronaut/` | 100 | 100 | 100 | 100 | 1,804 ms | 0 | 5 ms |

The homepage LCP is above the 2.5-second target by approximately 148 ms in this single local run. It is not real-user data and should be rechecked after deployment from the production edge.

## Current implementation observations

- Product image `width` and `height` attributes are server-rendered.
- Product cards use local responsive image variants and lazy loading where defined by the existing renderer.
- CSS and public scripts are minified during `npm run build`.
- Lighthouse evidence files: `evidence/lighthouse-v43/home.json`, `evidence/lighthouse-v43/collections.json`, `evidence/lighthouse-v43/product-blue-astronaut.json`.
- The existing metrics helper uses the Windows-incompatible local Node server; the run above used the built `dist` output through a Python static server instead.
