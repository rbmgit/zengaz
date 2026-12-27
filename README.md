# ZENGAZ Indonesia · 3.1 FINAL

**NOT JUST A LIGHTER. A STATEMENT.** Indonesian storefront, 37 designs, 74 product photographs, five editorial collections and a 12-section admin workspace.

## Open locally

Extract the entire ZIP. Double-click **START.html** to select the storefront or admin preview. Both previews are self-contained HTML files. Browser sharing, downloads and access to Instagram depend on device and connection. The admin preview uses local memory and clears edits on navigation or reload. It contains no live customer data.

Use Node 24 with npm for a source rebuild and full-resolution gallery zoom. To serve the included build directly, run only the last command.

```sh
npm ci
npm run build
npm run dev
```

Open http://127.0.0.1:8080/ and http://127.0.0.1:8080/admin/. This server is exclusively for local previews. It enables demo mode and serves a local fixture. Stop with Ctrl+C. Serving the prebuilt dist uses Node alone. The release build uses esbuild to minify the public script. For a release, read PRODUCTION_READINESS.md and DEPLOYMENT.md first. No live infrastructure has been altered.

## Project map

| Path | Purpose |
|---|---|
| src/render.mjs, src/storefront.mjs, src/format.mjs, src/icons.mjs, src/admin.html | Shared static and edge HTML, admin shell |
| src/gateway.mjs, functions/[[path]].js | Cloudflare Pages server code, authenticated gateway, private uploads, public SSR, Turnstile |
| public/ | Source CSS, browser JS, self-hosted Archivo and Barlow Condensed, favicon, optimized photography and campaign derivatives |
| originals/photos, originals/art | Full supplied PNGs, kept outside the web root. The matching number in each folder refers to different source material. |
| data/, PRODUCT_*.csv | Internal baseline, IDs, verification state and photo mappings. Never serve these directories. |
| supabase/ | Ordered SQL and initial catalogue, no stock balances |
| scripts/ | Build, local server, offline bundler, optional ImageMagick conversion and the approved outline masks for the responsive hero |
| tests/ | Test source and saved outputs. See TEST_REPORT.md. |
| dist/ | Generated static HTML and assets. Production uses Pages Functions with this directory. |
| build/functions/ | Compiled Worker for inspection. Pages builds from functions/. |
| previews/, screenshots/ | Generated interactive files and real browser captures |
| docs/audit/ | Source manifests, asset contact sheets and comparison evidence |
| docs/v21/, docs/v30/, docs/LEGACY_AUDIT.md | Historical evidence only. Older test scripts and migration helpers refer to the old project layout. |
| docs/LICENSE, docs/LICENSE-Barlow | Font licenses. No license to redistribute the brand or artwork is granted here. |

Rebuild previews after changing any source with `npm run build && npm run preview`. The offline bundle uses the 800px source for zoom to limit size. The HTTP build uses 1262px derivatives. External links and live submission are separate. No checkout or sales tracking is included.


## Release notes

The approved Creative Reset references are in docs/approved. The live renderer and static builder share the same HTML components. The hero and campaign are mapped to SKUs. If a product is withdrawn, its placement is omitted. A replacement photo or new SKU needs a reviewed art placement. Cataloguing an uploaded photograph does not automatically replace a campaign cutout.

The normal build reuses the included WebPs. Run `npm run hero` only when intentionally regenerating the responsive derivatives from the matching full-resolution gallery files and the existing campaign crops. The outline coordinates are specific to those photos. Run `npm run build` and `npm run preview` afterward. Keep the prebuilt HTML, Functions output and demos separate from editable source.

Only the Pages project should serve production. Use the project root for the build and Functions and dist for static output. Public traffic needs the Supabase catalogue connection. The production profile permits indexing on https://zengaz.id. The default and preview profiles remain closed. See DEPLOYMENT.md before doing anything with the active domain.
