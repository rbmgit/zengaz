# Release status

**Local candidate verified. Production activation blocked.** No deployment, hosted database operation, merchant activation or financial transaction occurred.

The approved catalogue is reconciled. The hosted Worker requires configured Supabase even with payments off. Existing V4.0 databases require migrations 004 and 005. Existing V4.1 databases require 005 after backup, drift checks and rehearsal. Confirm staging Auth, storage, RLS and real account permissions. Rehearse rollback with independent storage and database backups.

Before payment testing provide a merchant-approved isolated DOKU sandbox account with its Client ID and Secret Key in secret storage, confirmed channel list, isolated Supabase credentials and owner actor, a protected HTTPS staging host with the notification route reachable, Turnstile keys and approved test scope. Provide a carrier-confirmed service table and product evidence. Never send credentials through chat. See DOKU_SETUP.md.

Before launch confirm merchant and product-category acceptance for the actual lighter products, carrier acceptance including fuel state and packaging, serviceable routes and current tariffs, actual inventory, customer support, business identity, age requirements, legal and privacy review, refund and return terms. Check search platform eligibility separately. Test real sandbox outcomes, reversal reconciliation, webhook retries, stock consistency and monitoring. Require explicit approval for deployment and separately for live activation.

Operational limits include carrier rules maintained by the merchant, manual tracking entry, private tracking code held in the checkout tab, no transactional email service, manual review for partial refunds or ambiguous payment session creation, and no scheduled task provisioned by this archive. A lost guest code requires secure customer support verification. Confirm distributed throttling, backup restore, administrator MFA, alerting, audit retention and provider reconciliation procedures. Never release a claimed hold simply because its local deadline elapsed.

## Address and search dependencies

The offline and hosted picker uses @nusawilayah/data version 2025.2.5 with the package's 2025 administrative hierarchy. Read docs/NUSAWILAYAH.md and public/assets/regions/LICENSE.txt. Postal codes are best-effort. Confirm the carrier's exact village, postcode and eligible service separately. Shipping rules can restrict villageCodes to an array of official dotted IDs. Province, city including Kabupaten or Kota, district and postcode must match the dataset. The browser fills the postal code from the village. The server checks the same hierarchy and file digest before quoting shipping or placing a new order. A valid region alone never establishes a rate. To refresh, extract a reviewed package and run python scripts/regions.py PATH_TO_PACKAGE, rebuild, test and release all trees and their hashes together. Do not cache stale region files across updates.

Existing customers' saved free-text quote destinations may need carrier confirmation before quote conversion. Pending transactions should be reconciled through the existing provider controls. Production search visibility, mobile field latency, a third-party design review and merchant approval are still unverified.
