# Operating V4.2

Sign in at /admin/ on the configured site. The standalone admin uses local data only. Existing catalogue, stocktake, media, collection, user, SEO and editorial procedures are preserved. See docs/v40/ADMIN_GUIDE.md for background on those modules.

## Products and availability

The original 37 names and prices are already approved. The verification panel shows these as signed off on an exact match. No additional price review is needed for those values. Record model and specification evidence, inspect both images, SKU and collection, then enter actual main warehouse movements and confirm availability. Only verified products with remaining sellable stock qualify. Changes to a price after release follow the existing owner approval and audit process.

## Orders and payments

The owner can open orders and payments, inspect the contact and lines, print the invoice or PDF, check payment history, movement IDs and tracking, and save internal notes. Notes are audit events and are excluded from the customer invoice. The list shows 200 recent trades with 500 recent events and 1,000 recent trade movements. The database retains history beyond the view. Use an authorized export for older records.

- Menunggu Pembayaran holds the ordered units. Use reconcile to query the payment provider and expire only with a confirmed reason. Never infer payment from a screenshot or the customer’s browser.
- Dibayar → Diproses → Siap Dikirim → Dikirim → Selesai. Confirm carrier acceptance before shipping and enter the tracking number. The shipment consumes the hold and physical stock in one database transaction.
- Verified expiry, cancellation or denial releases the pending hold. An unclaimed order can be cancelled before payment. A claimed payment with no returned URL requires review against the provider before a release. Never duplicate the order to repair it.
- A verified full refund releases an unshipped hold. Returned shipments require a physical inspection before any separate audited stock return. Partial refunds require review. The legacy refund action records an already completed external full refund with evidence. It does not send funds. Reconcile the provider and avoid double entries.

For wholesale, use Penawaran, record terms for each SKU and acceptance evidence. Conversion requires an active approved lane at the same fee and eligible products. A converted quote uses the first enabled payment channel. Share private access codes only with their intended recipient.

## V4.2 SEO

Use SEO → Atur halaman for a canonical path including both slashes. Set title, description, main product alt text, canonical override, noindex and sitemap exclusion as appropriate. Publish and check raw HTML. The sitemap switch alone does not block indexing. A noindex or alternate canonical also excludes that path from the sitemap. The homepage cannot be noindexed by the owner editor. Use Editorial to review and publish authored content with its title and description. Use URL produk to change the effective product slug. Use lowercase letters, digits and single hyphens. The original and superseded URLs redirect to the current design without changing SKU, ID or photography. Avoid reverting a permanent redirect already cached by customers. Alihkan URL lama handles unused paths. The sitemap check reads actual server responses and flags metadata issues. Run it against the configured app, then confirm external results through Search Console. The offline workspace cannot write to the database.
