# Crawl and render review
V3.1 rendered 51 public paths. It lacked an image namespace, varied product descriptions, an editorial route and filter-specific index controls. V4 adds four indexable destinations, server-side private route isolation, path aliases and image entries. The Pages handler reads one site_v4 response with the same rendering functions as the seed build. Unconfigured origin returns 503, never a fallback with obsolete retail data.

Use one XML sitemap at this scale. It includes canonical successful pages only, with two image entries per mapped SKU. Omit dates without reliable content history. Database articles use their effective publication or revision time. Static products and articles have no synthetic lastmod. Submit only the production URL.

The admin crawler reads sitemap pages in sequence, detects missing and repeated titles, missing descriptions, HTTP and redirect issues, inbound coverage and references outside the sitemap. Inspect those references before classifying them as broken. The offline crawler also asserts description uniqueness, images and reachability. Global navigation creates many repeated anchors. Distinguish those from recommendation links before inferring page importance.

Follow-up checks are live CDN caching, international host redirects, mobile field INP, Search Console canonical selection, eligible image indexing, Rich Results Test and private endpoint policy after configuration. Capture real results before changing strategy.
