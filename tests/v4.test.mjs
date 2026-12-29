import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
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
    DOKU_SANDBOX_CLIENT_ID: "DOKU-CLIENT-test",
    DOKU_SANDBOX_SECRET_KEY: "doku-secret-test",
    DOKU_METHODS: "QRIS,VIRTUAL_ACCOUNT_BCA",
    SHIPPING_LANES: JSON.stringify([
      {
        mode: "sandbox",
        service: "Fixture",
        approved: true,
        reference: "test",
        until: "2099-01-01",
        province: "Test",
        city: "Test",
        district: "Test",
        postcode: "12345",
        maxUnits: 4,
        skus: ["ZG-0001"],
        fee: 500,
      },
    ]),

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
    name: "Test",
    address: "Test address",
    phone: "08123456789",
    province: "Test",
    city: "Test",
    district: "Test",
    method: "other_qris",
    expected: 195500,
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

test("index isolation, redirects, aliases, editorial injection, private pages and retail visibility", async (t) => {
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
  assert.doesNotMatch(html, /indikatif|sementara/i);
});

test("Live commerce requires every release gate, distinct host and live lanes", () => {
  const live = {
    ...env,
    PAYMENT_MODE: "production",
    DOKU_CLIENT_ID: "DOKU-CLIENT-fixture",
    DOKU_SECRET_KEY: "doku-secret-fixture",
    DOKU_MERCHANT_APPROVED: "true",
    MERCHANT_APPROVED: "true",
    CATEGORY_APPROVED: "true",
    SHIPPING_APPROVED: "true",
    LEGAL_APPROVED: "true",
    OWNER_LIVE_APPROVAL: "true",
    SHIPPING_LANES: env.SHIPPING_LANES.replace("sandbox", "production"),
  };
  const url = new URL("https://zengaz.id/");
  assert.equal(flags(live, url).retail, true);
  assert.equal(flags(live, new URL(host)).retail, false);
  for (const key of [
    "MERCHANT_APPROVED",
    "CATEGORY_APPROVED",
    "SHIPPING_APPROVED",
    "LEGAL_APPROVED",
    "OWNER_LIVE_APPROVAL",
    "PRIVACY_APPROVED",
    "DOKU_CLIENT_ID",
    "DOKU_SECRET_KEY",
    "DOKU_MERCHANT_APPROVED",
    "DOKU_METHODS",
    "SHIPPING_LANES",
  ])
    assert.equal(flags({ ...live, [key]: "" }, url).retail, false);
});
test("Privacy approval fail-closes every production trade flag", () => {
  const live = {
    ...env,
    PAYMENT_MODE: "production",
    DOKU_CLIENT_ID: "DOKU-CLIENT-fixture",
    DOKU_SECRET_KEY: "doku-secret-fixture",
    DOKU_MERCHANT_APPROVED: "true",
    MERCHANT_APPROVED: "true",
    CATEGORY_APPROVED: "true",
    SHIPPING_APPROVED: "true",
    LEGAL_APPROVED: "true",
    OWNER_LIVE_APPROVAL: "true",
    SHIPPING_LANES: env.SHIPPING_LANES.replace("sandbox", "production"),
    PRIVACY_APPROVED: "false",
  };
  const result = flags(live, new URL("https://zengaz.id/"));
  assert.equal(result.live, false);
  assert.equal(result.payments, false);
  assert.equal(result.retail, false);
  assert.equal(result.rfq, false);
});
test("support-page descriptions do not end mid-sentence", async () => {
  const { render } = await import("../src/render.mjs");
  const ps = JSON.parse(fs.readFileSync("data/products.json"));
  for (const path of [
    "/about/",
    "/partnership/",
    "/contact/",
    "/safety/",
    "/faq/",
    "/privacy/",
    "/terms/",
  ]) {
    const html = render(path, ps);
    const description = html.match(/name="description" content="([^"]+)"/)[1];
    assert.match(description, /[.!?…]$/, `${path} description is clipped`);
    assert.doesNotMatch(description, /[↗→]/, `${path} description contains a UI icon`);
  }
});
test("Only active freight rules for every SKU, location and permitted quantity qualify", () => {
  const b = {
    ticket: id,
    province: "Test",
    city: "Test",
    district: "Test",
    postcode: "12345",
    lines: [{ sku: "ZG-0001", qty: 1 }],
  };
  assert.equal(payload(b, "estimate", env).shipping, 500);
  for (const change of [
    { city: "Other" },
    { province: "" },
    { district: "Other" },
    { lines: [...b.lines, { sku: "ZG-0002", qty: 1 }] },
    { lines: [{ sku: "ZG-0001", qty: 5 }] },
  ])
    assert.throws(() => payload({ ...b, ...change }, "estimate", env));
  assert.throws(() =>
    payload(b, "estimate", {
      ...env,
      SHIPPING_LANES: env.SHIPPING_LANES.replace("2099", "2001"),
    }),
  );
});
test("Approved price and truthful Offer remain visible with commerce off", async () => {
  const { render } = await import("../src/render.mjs");
  const ps = JSON.parse(fs.readFileSync("data/products.json"));
  let p = ps[0];
  const route = "/product/" + p.slug + "/";
  assert.match(render(route, ps), /Rp195.000/);
  assert.match(render(route, ps), /"offers"/);
  assert.match(render(route, ps), /Minta penawaran grosir/);
  assert.doesNotMatch(render(route, ps), /Stok Habis/);
  p.available = false;
  assert.match(render(route, ps), /Stok Habis/);
  assert.match(render(route, ps), /schema.org\/OutOfStock/);
  delete p.available;
  Object.assign(p, {
    available: true,
    checked: true,
  });
  assert.match(render(route, ps), /"price":195000/);
  assert.match(render(route, ps), /schema.org\/InStock/);
  for (const path of ["/keranjang/", "/checkout/", "/pesanan/", "/akun/"])
    assert.match(render(path, ps), /noindex/);
});
