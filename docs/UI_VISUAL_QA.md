# UI Visual QA

**QA date:** 2026-12-28

## Catalogue regression

The production defect was traced to `.tile > small { margin-top: -11px; }` combined with the product name/price row. The negative margin pulled collection labels into the name line. The source fix uses a separate block label, positive spacing, a grid name/price row and a responsive minimum row height.

## Responsive matrix

| Width | Cards | Label overlap | Hidden labels | Horizontal overflow | Image mismatch | Card-height range |
|---:|---:|---:|---:|---:|---:|---:|
| 320 | 37 | 0 px | 0 | 0 | 0 | 270.97–270.97 px |
| 360 | 37 | 0 px | 0 | 0 | 0 | 289.14–289.14 px |
| 390 | 37 | 0 px | 0 | 0 | 0 | 302.75–302.75 px |
| 430 | 37 | 0 px | 0 | 0 | 0 | 320.92–320.92 px |
| 768 | 37 | 0 px | 0 | 0 | 0 | 373.88–373.88 px |
| 1024 | 37 | 0 px | 0 | 0 | 0 | 451.75–451.77 px |
| 1280 | 37 | 0 px | 0 | 0 | 0 | 397.22–397.23 px |
| 1440 | 37 | 0 px | 0 | 0 | 0 | 432.06–432.08 px |
| 1920 | 37 | 0 px | 0 | 0 | 0 | 536.61–536.63 px |

## Evidence

- Pre-fix screenshots: `evidence/v43-baseline-catalogue-mobile.png` and `evidence/v43-baseline-catalogue-desktop.png`.
- Regression tests: `tests/catalogue-layout.test.mjs`.
- Production photography was not replaced or recompressed.

## Remaining QA

Full page-by-page browser QA for checkout, admin and authenticated flows still requires owner-authenticated sessions. No claim of authenticated admin PASS is made here.
