# V3.1 FINAL · 27 December 2026

- Integrated the approved Creative Reset layout with V3.0 catalogue projection, admin, inventory and existing product routes. Added /lookbook/ for the same four approved photographs and the corresponding designs.
- Retired the rejected public carousel and intervening featured and collection panels. Eight curated cards now lead directly into all 37 designs. The featured flag is still available through the featured-first sort. The existing brand story is on /about/.
- Preserved the 1440px composition and independently placed mobile photographs. Shortened the mobile hero by about 10%. Increased target studio photo height from 65% to 71.5%, with a cap for irregular source shapes. Added explicit 44px photo controls, a scrollable category strip with a directional control, clearer labels, and footer links to the verified channels and existing information pages.
- Preserved URL filters, exact legacy ID and SKU search, share links, keyboard and touch gallery navigation, high-resolution zoom, unpublished filtering, the gated partnership form and the current catalogue pricing lifecycle. Indicative prices stay qualified. No product offers were added.
- Added locally hosted Barlow Condensed beside Archivo, separate WebP cutouts at 128, 256 and 512 pixels, an additional 432px lookbook size and a minified public script. Kept authenticated pages and data uncached. Preserved the same-origin content security policy.
- Added release-specific tests for static and edge parity, indexing, draft removal, visual comparison, responsive geometry, CLIC identity and the local admin-to-storefront path. The production profile enables indexing on the canonical domain only. No live deployment or schema changes.

# V3.0 · 27 December 2026

- Unified the V2.1 legacy and secondary storefront rendering paths. One route set handles build and SSR. The original navy, magenta, cyan, logos, URLs, legacy IDs, SKUs, photo pair order and all 37 original indicative prices remain.
- Integrated six supplied artworks, a manually controlled three-frame hero, all five featured flags, collection links, a brand story, partnership and social sections. Added larger zoom derivatives from 74 originals. Kept the white 75th PNG outside the active catalogue.
- Added mobile filters, precise legacy ID matching, keyboard, touch and zoom controls, shareable queries, per-page metadata, breadcrumbs and JSON-LD. The older homepage anchors still exist.
- Added product batching, CSV preview, price review, specifications, SEO editing, media sequencing, collection creation, role management, warehouse creation, count approvals, stock dashboards and linked compensating transactions. The ledger and original SQL migration remain intact.
- Replaced sessionStorage bearer tokens with server-managed HttpOnly cookies. Removed client direct upload grants, the deployed seed endpoint and automatic live fallback to static fixtures. Added bounded server validation and a dedicated private upload bucket.
- Removed the stale duplicate templates and the unconfirmed email, country count and blanket feature statements from the live experience. The source archive audit records historic context. The existing public Instagram and global links remain.
- Moved direct owner count overrides to reviewed stocktake sessions. A separate owner must approve. Existing adjustments remain available to owners with a reason.
- Supersedes docs/v21/CHANGELOG.md. Version 3 is a staging candidate.
