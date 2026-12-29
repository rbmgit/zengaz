import pg from "pg";
import fs from "node:fs";
import assert from "node:assert/strict";
import { randomUUID as uuid } from "node:crypto";
// Local disposable cluster only. Create a fresh database, never use an existing application.
const cfg = {
  host: "127.0.0.1",
  port: Number(process.env.LOCAL_DB_PORT || 5438),
  user: "postgres",
  database: "postgres",
};
const a = new pg.Client(cfg);
await a.connect();
const name = "test_" + uuid().replaceAll("-", "");
await a.query("create database " + name);
await a.end();
const session = async () => {
  let c = new pg.Client({ ...cfg, database: name });
  await c.connect();
  return c;
};
const db = await session();
const sql = async (q, args = []) => (await db.query(q, args)).rows;
await sql(`create role anon;create role authenticated;create role service_role bypassrls;
create schema auth;create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
grant usage on schema auth to authenticated,anon;
create schema storage;create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
create table storage.objects(bucket_id text);alter table storage.objects enable row level security;`);
for (const f of [
  "migrations/001_schema.sql",
  "seed.sql",
  "migrations/002_v3.sql",
  "migrations/003_v4.sql",
  "migrations/004_retail.sql","migrations/005_seo.sql",
  "migrations/006_inventory_opening.sql",
  "migrations/007_global.sql",
  "migrations/007_doku_checkout.sql",
  "migrations/008_commerce_operations.sql"
]) {
  try {
    await sql(fs.readFileSync("supabase/" + f, "utf8"));
    console.log("PASS", f);
  } catch (e) {
    console.error("Error", e.message, e.where, e.position);
    process.exit(1);
  }
}
const users = {};
for (let role of [
  "OWNER",
  "WAREHOUSE_OPERATOR",
  "CATALOGUE_ADMIN",
  "READ_ONLY",
  "B2B_ADMIN",
  "UNASSIGNED",
]) {
  const id = (users[role] = uuid());
  await sql("insert into auth.users values($1)", [id]);
  if (role !== "UNASSIGNED")
    await sql("insert into user_roles values($1,$2)", [id, role]);
}
const connect = async (role) => {
  let c = await session();
  await c.query("set role authenticated");
  await c.query("select set_config('request.jwt.claim.sub',$1,false)", [
    users[role],
  ]);
  return (q, ...args) => c.query(q, args).then((r) => r.rows);
};
const owner = await connect("OWNER"),
  op = await connect("WAREHOUSE_OPERATOR"),
  cat = await connect("CATALOGUE_ADMIN");
const service = await session();
await service.query("set role service_role");
await service.query("select set_config('request.jwt.claim.role','service_role',false)");
const serviceCommerce =
  (await service.query("select public.public_commerce_config() data")).rows[0].data;
assert.equal(serviceCommerce.doku_verified_at, null);
assert.equal(serviceCommerce.payment_test_enabled, false);
assert.ok(
  (
    await service.query("select public.manage_commerce($1) data", [
      JSON.stringify({ op: "start_reconciliation", actor: "test" }),
    ])
  ).rows[0].data.id,
);
const webhookRequestId = uuid();
await service.query("select public.manage_commerce($1)", [
  JSON.stringify({
    op: "record_webhook",
    request_id: webhookRequestId,
    invoice: "ZG-TEST",
    status: "accepted",
  }),
]);
const acceptedWebhook =
  (
    await owner("select manage_commerce($1) data", { op: "read" })
  )[0].data.webhooks.find((x) => x.request_id === webhookRequestId);
assert.equal(
  acceptedWebhook.processed_at,
  null,
);
await service.query("select public.manage_commerce($1)", [
  JSON.stringify({
    op: "record_webhook",
    request_id: webhookRequestId,
    invoice: "ZG-TEST",
    status: "processed",
  }),
]);
assert.ok(
  (
    await owner("select manage_commerce($1) data", { op: "read" })
  )[0].data.webhooks.find((x) => x.request_id === webhookRequestId)
    .processed_at,
);
assert.equal(
  (await owner("select to_regclass('public.shipping_zones') name"))[0].name,
  "shipping_zones",
);
assert.equal(
  (await owner("select to_regclass('public.payment_webhook_logs') name"))[0].name,
  "payment_webhook_logs",
);
const commerceInitial =
  (await owner("select manage_commerce($1) data", { op: "read" }))[0].data;
assert.equal(commerceInitial.checkout_public, false);
assert.equal(commerceInitial.payment_test_used, false);
await owner("select manage_commerce($1)", {
  op: "save_controls",
  payment_test_enabled: true,
});
const paymentTestTicket = uuid();
const firstClaim =
  (await owner("select manage_commerce($1) data", {
    op: "claim_test_order",
    ticket: paymentTestTicket,
  }))[0].data;
const retryClaim =
  (await owner("select manage_commerce($1) data", {
    op: "claim_test_order",
    ticket: paymentTestTicket,
  }))[0].data;
assert.equal(retryClaim.claim_id, firstClaim.claim_id);
await assert.rejects(
  owner("select manage_commerce($1)", {
    op: "claim_test_order",
    ticket: uuid(),
  }),
  /Payment test unavailable/,
);
await assert.rejects(
  op("select manage_commerce($1)", { op: "read" }),
  /Forbidden/,
);
await (await import("./global-db.mjs")).testGlobal(owner,op,cat,sql)
const action = (query, kind, quantity, params = {}) =>
  query("select record_movement($1) id", {
    kind,
    quantity,
    request_id: uuid(),
    sku: "ZG-0001",
    warehouse_id: "main",
    ...params,
  });
const count = async (table, query) =>
  (await query("select * from " + table)).length;
assert.equal(await count("products", owner), 37);
assert.equal(await count("product_images", owner), 74);
assert.equal(await count("inventory_balances", owner), 0);
const openingBatch = uuid();
const opening =
  (await owner("select initialize_opening_inventory($1) result", openingBatch))[0]
    .result;
assert.equal(opening.status, "initialized");
assert.equal(opening.sku_count, 37);
assert.equal(opening.units, 37);
assert.equal(
  (await owner(
    "select count(*)::int count, coalesce(sum(sellable),0)::int units from inventory_balances where warehouse_id='main'",
  ))[0].count,
  37,
);
assert.equal(
  (await owner(
    "select coalesce(sum(sellable),0)::int units from inventory_balances where warehouse_id='main'",
  ))[0].units,
  37,
);
assert.equal(
  (await owner(
    "select count(*)::int count from inventory_movements where warehouse_id='main' and kind='opening'",
  ))[0].count,
  37,
);
assert.equal(
  (await owner(
    "select count(*)::int count from audit_logs where table_name='inventory_initialization' and record_key=$1",
    openingBatch,
  ))[0].count,
  1,
);
await assert.rejects(
  owner("select initialize_opening_inventory($1)", uuid()),
  /existing inventory balances|existing opening movements/,
);
await sql("delete from audit_logs where table_name='inventory_initialization'");
await sql("delete from inventory_movements where kind='opening'");
await sql("delete from inventory_balances");
assert.equal(await count("inventory_balances", owner), 0);
const ps = JSON.parse(fs.readFileSync("data/products.json"));
for (let p of (await owner("select public_catalogue() data"))[0].data) {
  let match = ps.find((x) => x.sku === p.sku);
  for (let k of [
    "slug",
    "legacy_id",
    "name",
    "collection",
    "price",
    "price_status",
    "stock",
  ])
    assert.equal(p[k], ["stock"].includes(k) ? undefined : match[k]);
  assert.deepEqual(
    p.images.map((i) => i.src),
    match.images.map((i) => i.src),
  );
}
await sql(
  "insert into partnership_inquiries(name,business,type,city,phone,email,message,consent) values('test','test','test','test','test','test','test',true)",
);
for (let role in users) {
  let q = await connect(role);
  assert.equal(
    await count("products", q),
    ["B2B_ADMIN", "UNASSIGNED"].includes(role) ? 0 : 37,
  );
  assert.equal(
    await count("partnership_inquiries", q),
    ["OWNER", "B2B_ADMIN"].includes(role) ? 1 : 0,
  );
  await assert.rejects(
    q("update inventory_balances set sellable=0"),
    /permission denied/,
  );
  await assert.rejects(q("select movement_v21('{}')"), /permission denied/);
  await assert.rejects(
    q("select attach_media($1,'ZG-0001','photo','x')", users.OWNER),
    /permission denied/,
  );
  await assert.rejects(
    q("select manage_access($1,'OWNER')", users[role]),
    /Forbidden/,
  );
  if (role !== "OWNER") {
    await assert.rejects(action(q, "opening", 5), /Forbidden|Owner/);
    await assert.rejects(
      q("select manage_access($1,'OWNER')", users.OWNER),
      /Forbidden/,
    );
    await assert.rejects(
      q("select review_count($1,true)", uuid()),
      /Forbidden/,
    );
    await assert.rejects(
      q("select reverse_move(1,$1,'reason')", uuid()),
      /Forbidden/,
    );
    await assert.rejects(
      q(
        "select batch_products($1,'test')",
        JSON.stringify([{ sku: "ZG-0001", price: 2 }]),
      ),
      /Invalid batch|Price permission|Owner price approval required/,
    );
  }
  if (!["OWNER", "CATALOGUE_ADMIN"].includes(role))
    await assert.rejects(q("select save_product('{}')"), /Forbidden/);
  if (!["OWNER", "WAREHOUSE_OPERATOR"].includes(role))
    await assert.rejects(action(q, "incoming", 1), /Forbidden/);
  console.log("PASS role", role);
}
const anon = await session();
await anon.query("set role anon");
await assert.rejects(
  anon.query("select public.public_commerce_config() data"),
  /permission denied/,
);
await (await import("./edge-evidence.mjs")).capture(anon)
await assert.rejects(anon.query("select * from products"), /permission denied/);
await assert.rejects(
  anon.query("select record_movement('{}')"),
  /permission denied/,
);
assert.equal(
  (await anon.query("select public_catalogue() x")).rows[0].x.length,
  37,
);
console.log("PASS anonymous projection and source mapping");
let p = (
  await owner("select to_jsonb(t) as row from products t where sku='ZG-0001'")
)[0].row;
await cat("select save_product($1)", {
  ...p,
  operation: "update",
  seo_title: "Test",
  minimum_stock: 3,
  specifications: { a: "b" },
});
await assert.rejects(
  cat("select save_product($1)", { ...p, operation: "update" }),
  /Stale/,
);
await owner(
  "select batch_products($1,'Correction')",
  JSON.stringify([{ sku: p.sku, price: 210000, status: "draft" }]),
);
assert.equal(
  (await op("select * from products where sku=$1", p.sku))[0].seo_title,
  "Test",
);
assert.equal(await count("price_history", owner), 1);
assert.equal(
  (await anon.query("select public_catalogue() x")).rows[0].x.length,
  36,
);
await assert.rejects(
  owner(
    "select batch_products($1,'test')",
    JSON.stringify([
      { sku: p.sku, price: 123 },
      { sku: "ZG-0002", price: -5 },
    ]),
  ),
);
assert.equal(await count("price_history", owner), 1);
await owner("select promote_image($1,2)", p.sku);
assert.equal(
  (await owner("select position from product_images where id=2"))[0].position,
  0,
);
console.log(
  "PASS product persistence, draft isolation, price audit, stale edit, batch rollback and media order",
);
await action(owner, "opening", 10);
let races = await Promise.allSettled([
  action(owner, "outgoing", 7),
  action(op, "outgoing", 7),
]);
assert.equal(races.filter((x) => x.status === "fulfilled").length, 1);
let retry = uuid(),
  other = await connect("WAREHOUSE_OPERATOR");
let [m, n] = await Promise.all([
  action(op, "incoming", 4, { request_id: retry }),
  action(other, "incoming", 4, { request_id: retry }),
]);
assert.deepEqual(m, n);
await assert.rejects(
  action(op, "incoming", 2, { request_id: retry }),
  /mismatch/,
);
const balance = async (w = "main") =>
  (
    await op(
      "select * from inventory_balances where sku='ZG-0001' and warehouse_id=$1",
      w,
    )
  )[0];
assert.equal((await balance()).sellable, 7);
await action(op, "reserve", 5);
await assert.rejects(action(op, "damage", 3));
await assert.rejects(action(op, "release", 6));
await action(op, "fulfill", 2);
assert.equal((await balance()).reserved, 3);
await owner("select add_warehouse('second','Test')");
await action(owner, "opening", 0, { warehouse_id: "second" });
await assert.rejects(action(op, "transfer", 4, { destination_id: "second" }));
assert.equal((await balance("second")).sellable, 0);
let id = (await action(op, "transfer", 2, { destination_id: "second" }))[0].id;
assert.equal((await balance("second")).sellable, 2);
let rev = uuid();
for (let i = 0; i < 2; i++)
  await owner("select reverse_move($1,$2,'correction')", id, rev);
assert.equal((await balance()).sellable, 5);
assert.equal((await balance("second")).sellable, 0);
await assert.rejects(owner("select reverse_move($1,$2,'repeat')", id, uuid()));
console.log(
  "PASS concurrent debits, duplicate retries, mismatched UUID, reserve/fulfill, rollback and reversal",
);
const submit = async (q) => {
  let k = uuid();
  await q(
    "select submit_count($1,'main',$2)",
    k,
    JSON.stringify([{ sku: p.sku, counted: 8 }]),
  );
  return k;
};
await assert.rejects(
  owner("select review_count($1,true)", await submit(owner)),
  /Independent/,
);
let k = await submit(op);
await action(op, "incoming", 1);
await assert.rejects(owner("select review_count($1,true)", k), /Stale/);
await owner("select review_count($1,false)", k);
k = await submit(op);
await owner("select review_count($1,true)", k);
assert.equal((await balance()).sellable, 8);
await assert.rejects(owner("select review_count($1,true)", k));
console.log(
  "PASS independent stocktake, stale rejection, approval and duplicate review guard",
);
await owner("select manage_access($1,'READ_ONLY')", users.UNASSIGNED);
let temporary = await connect("UNASSIGNED");
assert.equal(await count("products", temporary), 37);
await owner("select manage_access($1,'REVOKE')", users.UNASSIGNED);
assert.equal(await count("products", temporary), 0);
await owner(
  "select batch_products($1,'test')",
  JSON.stringify([{ sku: "ZG-0001", price: 215000 }]),
);
const current = (
  await owner("select to_jsonb(t) as row from products t where sku='ZG-0001'")
)[0].row;
assert.equal(current.price_status, "preliminary");
await assert.rejects(
  cat("select save_product($1)", {
    ...current,
    operation: "update",
    price_status: "approved",
  }),
  /Owner/,
);
await owner("select save_product($1)", {
  ...current,
  operation: "update",
  price_status: "approved",
});
assert.equal(
  (await cat("select price_status from products where sku='ZG-0001'"))[0]
    .price_status,
  "approved",
);
await action(op, "transfer", 2, { destination_id: "second" });
await Promise.all([
  action(op, "transfer", 1, { destination_id: "second" }),
  action(other, "transfer", 1, {
    warehouse_id: "second",
    destination_id: "main",
  }),
]);
assert.equal((await balance()).sellable, 6);
assert.equal((await balance("second")).sellable, 2);
console.log(
  "PASS live SQL role grant and revocation, price approval and opposite transfers",
);
await (
  await import("./transactions.mjs")
).exercise({ sql, users, owner, op, cat, connect, action, session });
await sql("update products set price=185000 where sku='ZG-0006'");
await owner("select manage_site($1)", {
  kind: "verify",
  version: (
    await sql("select to_jsonb(p) x from products p where sku='ZG-0006'")
  )[0].x.updated_at,
  id: "ZG-0006",
  evidence: "fixture",
  data: {
    name: true,
    images: true,
    collection: true,
    sku: true,
    price: true,
    availability: true,
    specs: true,
  },
});
const ownerTestProduct = (
  await owner("select to_jsonb(t) as row from products t where sku='ZG-0001'")
)[0].row;
await owner("select save_product($1)", {
  ...ownerTestProduct,
  operation: "update",
  status: "published",
  price_status: "approved",
});
await owner("select record_movement($1) id", {
  kind: "incoming",
  quantity: 1,
  request_id: uuid(),
  sku: "ZG-0006",
  warehouse_id: "main",
});
const worker = await session();
await worker.query("set role service_role");
const ownerTestTrade =
  (
    await worker.query("select service_trade($1) x", [
      JSON.stringify({
        op: "order",
        actor: users.OWNER,
        ticket: uuid(),
        method: "doku_checkout",
        service: "REG",
        shipping: 0,
        expected: 185000,
        customer: users.OWNER,
        contact: {
          name: "Owner Test",
          phone: "08123456789",
          email: "owner@example.invalid",
          address: "Jalan Test 1",
          postcode: "40132",
        },
        lines: [{ sku: "ZG-0006", qty: 1 }],
      }),
    ])
  ).rows[0].x;
assert.equal(ownerTestTrade.status, "pending_payment");
console.log("PASS owner test order reaches service_trade order creation");
if (process.env.BROWSER_DB === "1")
  await (
    await import("./admin-integration.mjs")
  ).integration(
    owner,
    users.OWNER,
    async () => async (d) =>
      (await worker.query("select service_trade($1) as x", [d])).rows[0].x,
  );
process.exit(0);
