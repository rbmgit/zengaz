import test from "node:test";
import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import fs from "node:fs";
import { onRequest } from "../functions/[[path]].js";
import { flags, payload } from "../src/commerce.mjs";
import { provider, normalize } from "../src/payment.mjs";
const host = "https://stage.invalid",
  id = randomUUID(),
  env = {
    TRADE_ACTOR: randomUUID(),
    SUPABASE_URL: "https://db.invalid",
    SUPABASE_PUBLISHABLE_KEY: "test",
    SUPABASE_SERVICE_ROLE_KEY: "test",
    TURNSTILE_SITE_KEY: "site",
    TURNSTILE_SECRET_KEY: "secret",
    PRIVACY_APPROVED: "true",
    TEST_ELIGIBLE: "true",
    TEST_HOST: "stage.invalid",
    MIDTRANS_SANDBOX_KEY: "SB-Mid-server-test",
    TEST_POSTCODE: "12345",
    TEST_FREIGHT_IDR: "500",
    PAYMENT_MODE: "sandbox",
  };
const visit = (url, options = {}) =>
  onRequest({ request: new Request(url, options), env });
test("production lock, checkout shipping and input isolation", () => {
  assert.equal(flags(env, new URL(host)).retail, true);
  assert.equal(
    flags({ ...env, TEST_HOST: "zengaz.id" }, new URL("https://zengaz.id"))
      .retail,
    false,
  );
  assert.throws(() => provider({ ...env, PAYMENT_MODE: "live" }));
  const b = {
    ticket: id,
    email: "test@example.invalid",
    consent: "on",
    postcode: "12345",
    total: 1,
    shipping: 1,
    lines: [{ sku: "ZG-0001", qty: 1, price: 2, discount: 100 }],
  };
  const d = payload(b, "order", env);
  assert.equal(d.shipping, 500);
  assert.deepEqual(d.lines, [{ sku: "ZG-0001", qty: 1 }]);
  assert.equal(d.total, undefined);
  assert.throws(() => payload({ ...b, postcode: "11111" }, "order", env));
  assert.throws(() =>
    payload({ ...b, lines: [{ sku: "ZG-0001", qty: -1 }] }, "order", env),
  );
});
test("Snap sandbox contract with local responses, notification signature, independent status and replay", async (t) => {
  const d = {
    order_id: id,
    status_code: "200",
    gross_amount: "25000.00",
    currency: "IDR",
    transaction_status: "settlement",
    transaction_id: randomUUID(),
  };
  d.signature_key = createHash("sha512")
    .update(id + "20025000.00" + env.MIDTRANS_SANDBOX_KEY)
    .digest("hex");
  const events = [];
  t.mock.method(globalThis, "fetch", async (url, opt) => {
    if (url.includes("/snap/")) {
      assert.equal(
        JSON.parse(opt.body).transaction_details.gross_amount,
        25000,
      );
      return Response.json({
        redirect_url: "https://app.sandbox.midtrans.com/test",
      });
    }
    if (url.endsWith("/status")) return Response.json(d);
    events.push(JSON.parse(opt.body).d);
    return Response.json({});
  });
  const send = (body) =>
    visit(host + "/api/trade/notify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  await provider(env).create({
    id,
    total: 25000,
    deadline: new Date(Date.now() + 1800000),
  });
  assert.equal((await send({ ...d, gross_amount: "1" })).status, 403);
  assert.equal((await send({ ...d, transaction_id: "other" })).status, 409);
  assert.equal(events.length, 0);
  for (let i = 0; i < 2; i++)
    assert.equal(
      (await send({ ...d, transaction_status: "cancel" })).status,
      200,
    );
  assert.equal(events[0].status, "paid");
  assert.deepEqual(events[0], events[1]);
  assert.throws(() => normalize({ ...d, currency: "USD" }, id));
  assert.notEqual(
    normalize({ ...d, fraud_status: "challenge" }, id).status,
    "paid",
  );
});
test("index isolation, redirects, aliases, editorial injection, private pages and price suppression", async (t) => {
  const products = JSON.parse(fs.readFileSync("data/products.json"));
  const pages = [
    { kind: "redirect", id: "/old/", data: { target: "/collections/" } },
    {
      kind: "seo",
      id: "/about/",
      data: { noindex: true, title: "Brand & local" },
    },
    {
      kind: "article",
      id: "/panduan/approved/",
      data: {
        title: "Approved",
        links: ["/about/"],
        source: "https://example.invalid",
        body: "<script>bad()</script>",
      },
    },
  ];
  t.mock.method(globalThis, "fetch", async () =>
    Response.json({ products, pages }),
  );
  for (let path of [
    "/checkout/",
    "/keranjang/",
    "/pesanan/",
    "/akun/",
    "/penawaran/",
    "/collections/?sort=name",
  ]) {
    assert.match(
      (await visit(host + path)).headers.get("x-robots-tag"),
      /noindex/,
    );
  }
  for (let [p, d] of [
    ["/old/", "/collections/"],
    ["/produk/blue-astronaut", "/product/blue-astronaut/"],
    ["/koleksi/shark/", "/collections/shark/"],
  ]) {
    const res = await visit(host + p);
    assert.equal(res.status, 308);
    assert.equal(res.headers.get("location"), host + d);
    assert.equal((await visit(host + d)).status, 200);
  }
  assert.equal(
    (await visit("http://www.zengaz.id/collections")).headers.get("location"),
    "https://zengaz.id/collections/",
  );
  assert.equal((await visit(host + "/product/unknown/")).status, 404);
  const map = await (await visit(host + "/sitemap.xml")).text();
  assert.ok(!map.includes("/about/") && map.includes("/panduan/approved/"));
  assert.ok(
    !(await (await visit(host + "/panduan/approved/")).text()).includes(
      "<script>bad()",
    ),
  );
  assert.match(
    await (await visit(host + "/about/")).text(),
    /Brand &amp; local/,
  );
  const html = await (await visit(host + "/")).text();
  assert.doesNotMatch(
    html,
    /indikatif|sementara|data-price="\d|data-title="Neon Visor"/i,
  );
});
