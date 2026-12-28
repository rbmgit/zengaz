# Google Search Console Owner Setup

This project does not fabricate Search Console metrics. The admin module shows `Belum terhubung` until an owner authorizes a real property.

## Owner action

1. In Google Search Console, verify the **Domain property** `zengaz.id` using the DNS TXT method.
2. Submit `https://zengaz.id/sitemap.xml`.
3. Confirm that the property scope is `sc-domain:zengaz.id` (not a different host or protocol property).
4. If API integration is approved, create the minimum Google Cloud OAuth consent and Search Console API access required by the owner. Do not paste client secrets, refresh tokens, or service credentials into the repository or browser chat.
5. Give the integration only the minimum Search Console permission needed to read performance and indexing data.
6. Record the owner-approved redirect URI and secret storage location in the deployment secret manager before implementation of the OAuth callback.

## Evidence required before reporting SEO metrics

- Search Console property name and verified scope.
- Date range and search type (Web/Image/Discover) for every report.
- Impressions, clicks, CTR, and average position copied from the authorized property.
- Indexing coverage or URL Inspection evidence from the same property.
- Timestamp and export/source reference.

Until these steps are completed, ranking, indexing, impression, click, CTR, and average-position fields must remain unavailable (`—`) in admin. The live sitemap check in the admin module is only a technical availability check; it is not Google indexing evidence.
