# ZENGAZ Release and Rollback Checklist

## Preconditions

- [ ] Branch is `integration/zengaz-v6-doku`, not `main` or `master`.
- [ ] `git status --short` is empty and the exact commit is reviewed.
- [ ] GitHub remote is configured and points to the intended private repository.
- [ ] Secret scan passes; no credential values are tracked.
- [ ] Latest Git bundle and source archive are verified.
- [ ] Production database backup is complete, hashed, and `pg_restore --list` succeeds.
- [ ] A separate isolated staging Worker/hostname and Supabase project exist.
- [ ] Staging uses synthetic data and sandbox DOKU credentials only.
- [ ] Staging migrations, RLS, RPC grants, notification queue, retry, expiry, and rollback tests pass.
- [ ] A protected scheduler calls `/api/trade/sweep` with a masked `JOB_TOKEN`.

## Production release gate

1. Obtain explicit owner approval for this exact commit and exact Worker target.
2. Keep `PAYMENT_MODE=off` during catalogue-only deployment.
3. Confirm current production deployment identifier and rollback target.
4. Confirm production secrets exist by name only; never print values.
5. Confirm production Supabase schema compatibility from the authorized backup/preflight.
6. Deploy the Worker only after the above checks pass.
7. Verify the deployed public hostname with a cache-busted request, expected HTML marker, headers, and private-route behavior.
8. Keep DOKU live payment disabled until merchant, category, shipping, channel, webhook, sandbox, legal, privacy, and owner approvals are all recorded separately.

## Payment activation gate

Payment activation is a separate approval from catalogue deployment. Before changing `PAYMENT_MODE`:

- [ ] Production DOKU credentials are confirmed for HANRE CO SUPPLY.
- [ ] Production webhook `https://zengaz.id/api/trade/notify` is registered.
- [ ] Approved channels only are listed in `DOKU_METHODS`; QRIS is excluded unless activated.
- [ ] Production shipping lanes are approved and tested.
- [ ] Reconciliation scheduler is live, monitored, and alerting.
- [ ] Duplicate, pending, failed, expired, mismatch, tamper, refund, and lost-response evidence is archived.
- [ ] Owner gives explicit live-payment approval.

## Rollback procedure

1. Freeze new payment intake first: disable payment methods or return to `PAYMENT_MODE=off`. Do not delete orders or payment notifications.
2. Record the current Worker deployment ID, queue counts, claimed orders, pending orders, and scheduler status.
3. If the issue is Worker-only, redeploy the last verified Worker version with payments disabled while preserving the database.
4. Reconcile every claimed/pending order through DOKU status before releasing inventory. Do not infer payment from a browser return or screenshot.
5. Do not run a destructive SQL down migration. If schema recovery is required, use a reviewed forward migration or restore into a separate Supabase project first.
6. Restore database backup only into an isolated target unless the owner explicitly authorizes a production recovery operation.
7. Verify order state, inventory holds, payment notification idempotency, webhook behavior, and public runtime after rollback.
8. Reopen intake only after a fresh owner-approved verification report.

## One owner-input checklist

- [ ] Provide the exact GitHub repository URL and confirm permission to push `integration/zengaz-v6-doku`; no force-push and no `main` overwrite.
- [ ] When ready, run `ops/backup-production.ps1` locally and enter the production database password into the terminal prompt; never send it in chat.
- [ ] Provide DOKU sandbox credentials through the approved secret channel, plus the merchant ID, approved method IDs, webhook registration, and sandbox account confirmation for HANRE CO SUPPLY. Resolve the DOKU Sandbox `Business not found` account-link issue before sandbox network testing.
- [ ] Provide the exact production Virtual Account method IDs shown as active for HANRE CO SUPPLY. QRIS remains excluded while its status is `UPDATING`.
- [ ] Provide one existing production invoice for the non-mutating DOKU status check; credentials must be entered locally, not into chat.
- [ ] Provide the isolated staging hostname/Worker, Supabase project, staging `JOB_TOKEN`, and synthetic test data/actor.
- [ ] Provide owner-approved `SHIPPING_LANES` JSON with lane references and expiry; no shipping lane is inferred.
- [ ] Approve a protected scheduler for `POST https://zengaz.id/api/trade/sweep` and name the operator who will receive queue/reconciliation alerts.
- [ ] Approve the exact production Worker target, migration, and commit before any deployment; separately approve the restricted read-only smoke and live payment activation.

