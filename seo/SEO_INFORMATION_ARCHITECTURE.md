# Route ownership and redirects
The homepage owns local brand navigation. /collections/ owns broad discovery. Graphic, Shark, Metal & Texture, Slim and CLIC by ZENGAZ each have one stable group page. /product/{slug}/ owns one SKU and its two photographs. Keep the internal English path even when the visible label is Indonesian. The lookbook owns campaign discovery. /about/ identifies the local catalogue. /contact/ directs individual questions and /partnership/ owns trade enquiries.

The /panduan/ hub leads to /panduan/membaca-motif/ and /panduan/permintaan-grosir/. /faq/ answers price, shipping and storage questions. /safety/, /privacy/ and /terms/ cover separate support needs. Owner review precedes launch. Do not create city pages or pages for each spelling or colour query.

|Source|Destination|Rule|
|---|---|---|
|Existing product and collection URLs|Same URL|Retained|
|/produk/{slug}/|/product/{slug}/|308 only for existing destination|
|/koleksi/ and children|/collections/ and equivalent children|308 for valid paths|
|Known HTML path without slash|Same path with slash|308|
|www or HTTP brand host|https://zengaz.id|308, preserve query|
|Owner-defined historic path|Existing public route|308, no active source override|

Queries keep the clean canonical with a noindex HTTP header. Avoid publishing links to result permutations. Site search links work for humans. Staging uses Access plus blanket robots disallow and noindex. Production allows crawling of noindex pages. Draft, archived and unknown products return 404, with no indexable HTML. No permanently removed URL was proven, so no 410 list was created. Recheck compound redirects at the CDN.
