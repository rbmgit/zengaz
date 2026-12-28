# Release decision • V4.0

**Ready for controlled local review. Ready for deployment to isolated staging after provisioning. Public production and live sales are blocked.**

|Status|Scope|
|---|---|
|IMPLEMENTED|Approved storefront and visual catalogue, grouped search, price suppression, enquiries, editorial and SEO management, guest basket, conditional test checkout, order ledger, private offers, print views, sandbox provider adapter.|
|TESTED|Local build, Pages compiler, 18 Node tests, 465 browser checks, 24 accessibility scans, 55-URL crawl, disposable PostgreSQL and controlled network substitutes.|
|NOT TESTED|Hosted integrations, actual processor sandbox, field user metrics, Search Console, shipping, full rollback and regulatory clearance.|
|AWAITING VERIFICATION|Commercial names, identity of each model, prices, stock, fuel, seller identity, intellectual property, privacy, delivery and returns.|
|BLOCKED|Live retail, data intake by default, production payments, merchant feed and public deployment.|
|READY FOR DEPLOYMENT|Isolated staging candidate only. Use separate bindings and synthetic fixtures. No deployment performed.|

## Owner release sequence
1. Approve identity, motif mapping, photographs, contact, safety and public notices. Draft any doubtful records. Recheck SEO and the sitemap for the final cohort.
2. Rehearse migration and recovery. Secure Auth, Storage, database privileges and Pages. Verify real HTTP responses, monitoring, exclusions and DNS before any catalogue launch.
3. Decide separately whether to open RFQs. Validate retention, contact access, consent, bot controls and authorized wholesale workflow. Keep customer records out of exports and demos.
4. Obtain written underwriting and carrier approval for actual products. Complete legal review, age policy and real tax, freight, returns and support rules. Run the processor sandbox end to end and reconcile late, failed and duplicate transactions before considering live integration. A separate reviewed implementation and authorization are required.

## Known limits
The test lane is one exact postcode with a fixed test freight amount and one main warehouse. No carrier API, automatic invoicing for tax, account creation, recovery, outbound quote delivery, automated refunds or production payment transport. Existing confirmed accounts can opt in on sandbox orders. Customer history is per authenticated ID. The dashboard contacts list is per transaction. Print views use browser PDF creation. Financial operations are owner-only. There is no automatically installed scheduler. Check claimed holds and exception states manually. Review newer editorial drafts carefully because saving a published record as draft withdraws it. Slug changes use new editorial paths and approved redirects. Checkout credentials and remote integrations require testing. Traffic analytics are planned and inactive.
