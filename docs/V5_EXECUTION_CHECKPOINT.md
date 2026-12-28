# ZENGAZ V5 execution checkpoint

Updated: 2026-12-28

## Verified

- Repository: `D:/GITHUB/zengaz`
- Production domain: `https://zengaz.id`
- Worker target: `zengaz`
- Public catalogue: 37 cards and 37 unique product routes
- Current public availability: 0 available, 37 unavailable
- Production admin: unauthenticated (`/api/me` 401, `/api/admin` 401)
- Product baseline: `docs/V5_PRODUCT_BASELINE.json` (37 SKUs, 74 images)
- Local automated suite: 38/38 PASS on the latest completed run
- Local build: 64 public routes + admin
- Edge compilation: PASS
- Payment mode remains off in checked configuration

## Not performed

- No production database write
- No Owner account creation
- No inventory opening movement
- No production inventory readback
- No payment activation
- No destructive test or database reset

## Blocking dependency

A verified Supabase production privileged session and an active Owner email are required to create the first `OWNER` mapping and perform the requested read-only inventory preflight. The preflight must be shown to the owner before any inventory migration is approved.

## Next safe sequence

1. Create/invite the first Supabase Auth user through the production Dashboard.
2. Add exactly one `OWNER` row for the verified Auth UUID in a privileged session.
3. Authenticate through `https://zengaz.id/admin/` and verify Owner access.
4. Read all 37 `inventory_balances`, existing `opening` movements, reservations, damaged quantities, and audit records.
5. Present the preflight and obtain explicit approval.
6. Only then run an atomic, idempotent opening movement batch, read back all rows, and verify totals.
