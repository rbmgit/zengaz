# V3.1 FINAL · Release decision

**GO for isolated staging and owner review. HOLD public launch.** No production database, customer records or live Cloudflare resources were changed. The archive supplies locally tested software and a release build. It cannot establish a right to market any specific lighter.

## Integration gates

- The design is approved. Only deployment to a separately configured and access-controlled staging project should be considered next. Approval of the artwork does not confirm names, prices, stock, regulatory eligibility or release authorization.
- V3.1 adds no migration to an existing complete V3.0 installation. Preserve the installed schema and ledger. Check migration history before taking any SQL action.
- A static preview can show seed data without any account. Production Pages Functions require the public Supabase URL and publishable key and return 503 if catalogue configuration is missing. Authenticated tools, private images and inquiries require further setup in DEPLOYMENT.md.
- The production profile opts into indexing on the canonical hostname. Before moving that hostname, exercise staging with real Auth, RLS, media, origin checks, backup restore and concurrent users. Leave inquiry handling disabled until policy and delivery have been validated.
- Use TEST_REPORT.md for local evidence and limitations. Production performance, real Auth cookies, Cloudflare network policy and Search Console are pending.

## Owner verification

- [ ] Verify legal operator name, current business contact, official domain and control of the linked Instagram account. Confirm rights to use each logo, design, six campaign artworks, source photos and portraits, including commercial web use. Confirm any trademark or distribution scope with documents before claiming it. No exclusive or official distributor status was added.
- [ ] Confirm each internal name and SKU against supplier records. The internal list contains 36 ZENGAZ and one CLIC by ZENGAZ, 29 probable model associations, eight unverified and zero verified. Confirm name, variant, warnings, approved photos and any specifications per item. Verify candidate pages from the original catalogue separately. Those supplier PDFs were not among the four input archives.
- [ ] Approve prices explicitly. All 37 inherited prices remain indicative, Rp175,000–Rp225,000. Review the seeded published state in private staging. Draft any design lacking launch approval. Validate stock, damaged quantities and reserved units per warehouse before enabling public quantity or status display.
- [ ] Require written product compliance review by a qualified Indonesian professional or competent conformity body. Confirm the applicable classification, current amendments and effective rules, documentation for local or imported goods, certification coverage, markings, labelling, Indonesian warnings and any exception. Do not infer compliance from a photograph, product name or general brand profile.
- [ ] Review all product presentation with an adult audience in mind. Do not promote handling by children. See /safety/ and verify manufacturer-specific instructions and restrictions. No checkout, payment, delivery, reviews or simulated sales data are present.
- [ ] Finalize privacy, consent and terms in Indonesian. Identify the actual controller, purpose, lawful basis, providers, international transfers, retention schedules, rights request channel, incident response and deletion process. Keep B2B and additional tracking off until reviewed.
- [ ] Approve backups, restore rehearsal, isolated migration, role tests, session policy, rate limiting, restricted uploads and staging acceptance in DEPLOYMENT.md. Test iOS Safari, Android and lower-speed mobile networks. Assign an owner for monitoring and rollback. Explicitly authorize any production change separately.

## Regulatory review pointers

These are checks for legal review, not a certification or binding legal opinion.

1. [Permenperin 51/2024, official text](https://peraturan.go.id/files/permenperin-no-51-tahun-2024.pdf), especially Articles 2–6. It sets mandatory SNI ISO 9994:2018 for in-scope lighters, lists tariff classifications, includes refillable and non-refillable types and provides limited exceptions. Determine evidence for each model, including applicable SNI certificate and marking authorization. The package does not establish a classification, exception or certificate for any SKU.
2. [UU 8/1999 on consumer protection](https://peraturan.go.id/files/uu8-1999.pdf). Review information accuracy, product safety, warnings and representations including prices, availability and warranty.
3. [UU 27/2022 on personal data protection](https://peraturan.go.id/files/Salinan%2BUU%2BNomor%2B27%2BTahun%2B2022.pdf). Review the B2B form and staff access, retention, consent records, processor terms and any cross-border processing before collecting data.
4. [UU 28/2014 on copyright](https://dgip.go.id/unduhan/download/uu-nomor-28-tahun-2014-tentang-hak-cipta-34-2014) and [UU 20/2016 on marks, explanatory text](https://www.peraturan.go.id/files/uu20-2016pjl.pdf). Check applicable amendments, trademark scope, licensing and consents for commercial portraits. Confirm jurisdiction and effective dates with counsel.

## Operational limits

No remote data, real financial activity or visitor analytics were available. Analytics summarizes catalogue completeness. Product pagination and filtered export operate on the returned dataset. PostgREST result limits require server pagination before growing beyond the configured response cap. Movement history pages by 200, price and audit views show the latest 200 and count review shows the latest 100. Reservations are aggregate balances. The approval session counts sellable units, with damaged inventory tracked by movements. New media retains a WebP derivative and requires separate master archiving. Offline simulations are intentionally limited. Security, legal and hosted QA gates remain open.
