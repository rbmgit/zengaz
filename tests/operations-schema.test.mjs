import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const migration = fs.readFileSync("supabase/migrations/008_commerce_operations.sql", "utf8");
const commerce = fs.readFileSync("src/commerce.mjs", "utf8");
const worker = fs.readFileSync("worker.mjs", "utf8");

test("commerce migration keeps public checkout closed by default and creates operational ledgers", () => {
  assert.match(migration, /create table if not exists public\.commerce_controls/);
  assert.match(migration, /checkout_public boolean not null default false/);
  assert.match(migration, /create table if not exists public\.payment_webhook_logs/);
  assert.match(migration, /create table if not exists public\.payment_reconciliation_runs/);
  assert.match(migration, /create or replace function public\.public_commerce_config/);
  assert.match(migration, /doku_verified_at timestamptz/);
  assert.match(migration, /op='mark_doku_verified'/);
  assert.match(migration, /grant execute on function public\.public_commerce_config\(\) to service_role/);
  assert.match(migration, /private_view or exists\(select 1 from public\.reviewed/);
  assert.match(migration, /payment_test_ticket uuid/);
  assert.match(migration, /c\.payment_test_ticket is distinct from/);
});

test("owner payment test is locked to one database claim", () => {
  assert.match(migration, /op='claim_test_order'/);
  assert.match(migration, /if not c\.payment_test_enabled or nullif\(d->>'ticket',''\) is null then raise exception 'Payment test unavailable'/);
  assert.match(migration, /payment_test_used=true/);
  assert.match(commerce, /role.*OWNER/);
  assert.match(commerce, /!ok\.live/);
  assert.match(commerce, /test_claim_id/);
  assert.match(commerce, /mark_doku_verified/);
  assert.match(commerce, /managed\.unavailable/);
  assert.match(commerce, /op === "owner-test" \? "order" : op/);
  assert.match(commerce, /quoteShipping\(managed/);
  assert.match(commerce, /claim_test_order.*ticket/s);
  assert.match(commerce, /COMMERCE_CONFIG_DB === "true" && !log/);
});

test("scheduler uses the existing fail-closed sweep endpoint", () => {
  assert.match(worker, /api\/trade\/sweep/);
  assert.match(worker, /!env\.JOB_TOKEN \|\| !env\.COMMERCE_ORIGIN/);
  assert.match(worker, /JOB_TOKEN/);
});
