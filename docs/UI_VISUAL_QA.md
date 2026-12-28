# UI Visual QA

**Release:** ZENGAZ Indonesia V4.3.1 — Premium Catalogue Layout Correction
**QA date:** 2026-12-28

## Root cause and correction

The previous catalogue rendered the product name and price in one row, then pulled the collection label below it with a negative-margin rule. The root cause was the combination of:

- `.tile > small { margin-top: -11px; }`
- a two-column `.names` layout for product name and price
- inconsistent reserved height across responsive cards

V4.3.1 replaces that structure with a deliberate vertical hierarchy:

1. Original square product image.
2. Separate muted `.collectionLabel`.
3. Product name with a stable two-line area.
4. Retail price on its own block line.
5. Existing compare toggle and quick-view action preserved.

The mobile category rail now uses native horizontal scrolling without gradient masks or negative-margin clipping.

## Responsive matrix — local built output

All measurements were taken against the rendered catalogue in Chromium after `npm run build`.

| Width | Cards | Card width | Card height | Gutters | Row gap | Image ratio | Label/name/price order | Price alignment |
|---:|---:|---:|---:|---:|---:|---|---|---:|
| 320 | 37 | 138 px | 259.78 px | 16 px | 24 px | Square | Pass | 0 px |
| 360 | 37 | 158 px | 279.78 px | 16 px | 24 px | Square | Pass | 0 px |
| 375 | 37 | 165.5 px | 287.28 px | 16 px | 24 px | Square | Pass | 0 px |
| 390 | 37 | 173 px | 294.78 px | 16 px | 24 px | Square | Pass | 0 px |
| 414 | 37 | 185 px | 306.78 px | 16 px | 24 px | Square | Pass | 0 px |
| 430 | 37 | 193 px | 314.78 px | 16 px | 24 px | Square | Pass | 0 px |
| 768 | 37 | 233.69 px | 358.27 px | 23.03 px outer | 24 px | Square | Pass | 0 px |
| 1024 | 37 | 311.56 px | 436.16 px | 30.72 px outer | 24 px | Square | Pass | ≤0.02 px |
| 1440 | 37 | 313.63 px | 438.22 px | 63.36 px | 24 px | Square | Pass | ≤0.02 px |
| 1920 | 37 | 418.17 px | 542.77 px | 84.47 px | 24 px | Square | Pass | ≤0.02 px |

Across the required widths:

- Product cards: 37 at every viewport.
- Horizontal document overflow: none.
- Label/name/price overlap: none.
- Hidden or zero-height collection labels: none.
- Product images: all square.
- Mobile category rail: `overflow-x: auto`, no mask image, scrollable at 320–430 px.
- Compare toggle: verified on the first product card.
- Quick view: verified opens the existing `#quick` dialog.

## Production browser verification

The deployed Worker was checked at 390 px and 1440 px after a hard reload and lazy-image settlement.

- Production cards: 37.
- 390 px: two columns, 16 px side gutters, 24 px row gap, square images, correct vertical hierarchy.
- 1440 px: four columns, square images, aligned price rows, correct vertical hierarchy.
- Production document overflow: none.
- Production category mask: `none`.
- Production compare toggle: works.
- Production quick view: opens.

## Evidence

### Before

- `evidence/v43-baseline-catalogue-mobile.png`
- `evidence/v43-baseline-catalogue-desktop.png`

### After — local build

- `evidence/v431-after-catalogue-mobile-390.png`
- `evidence/v431-after-catalogue-desktop-1440.png`

### After — production Worker

- `evidence/v431-live-catalogue-mobile-390.png`
- `evidence/v431-live-catalogue-desktop-1440.png`

### Automated regression

- `tests/catalogue-layout.test.mjs`
- `npm test`: 29 passed.
- Product baseline comparison: 37 products, 74 images, zero discrepancies.

## Scope boundary

No product names, SKUs, prices, collections, images, public routes, Supabase configuration, authentication logic, admin logic, or payment settings were changed. Authenticated admin and checkout-session QA still requires an owner-authenticated session; no authenticated PASS is claimed here.
