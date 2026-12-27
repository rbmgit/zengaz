import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { render, routes, sitemap } from "../src/render.mjs";
import { onRequest } from "../functions/[[path]].js";
const ps = JSON.parse(fs.readFileSync("data/products.json"));
test("37 unique SKUs and slugs, 74 unique images", () => {
  assert.equal(ps.length, 37);
  assert.equal(new Set(ps.map((p) => p.sku)).size, 37);
  assert.equal(new Set(ps.map((p) => p.slug)).size, 37);
  let imgs = ps.flatMap((p) => p.images);
  assert.equal(imgs.length, 74);
  assert.equal(new Set(imgs.map((i) => i.src)).size, 74);
  for (let i of imgs)
    for (let k of ["src", "thumb", "standard"])
      assert.ok(fs.existsSync("public" + i[k]));
});
test("unconfirmed stock and preliminary prices retained", () => {
  assert.ok(
    ps.every(
      (p) =>
        p.stock === null &&
        p.price_status === "preliminary" &&
        p.official_model === null &&
        p.price >= 175000 &&
        p.price <= 225000,
    ),
  );
  assert.equal(ps.filter((p) => p.brand === "CLIC by ZENGAZ").length, 1);
});
test("all published routes render and draft hidden", () => {
  for (let route of routes(ps))
    assert.ok(render(route, ps).includes("<title>"));
  let data = structuredClone(ps);
  data[0].status = "draft";
  assert.equal(render("/product/" + data[0].slug, data), null);
  assert.ok(!sitemap(data).includes(data[0].slug));
});
test("unsafe product name escaped", () => {
  let data = structuredClone(ps);
  data[0].name = "<script>alert(1)</script>";
  assert.ok(
    !render("/product/" + data[0].slug, data).includes(
      "<script>alert(1)</script>",
    ),
  );
});
test("B2B fails closed without config, cross-origin rejected", async () => {
  let r = await onRequest({
    request: new Request("https://zengaz.id/api/inquiry", {
      method: "POST",
      headers: { origin: "https://zengaz.id" },
      body: "{}",
    }),
    env: {},
  });
  assert.equal(r.status, 503);
  r = await onRequest({
    request: new Request("https://zengaz.id/api/inquiry", {
      method: "POST",
      headers: { origin: "https://other.test" },
      body: "{}",
    }),
    env: {},
  });
  assert.equal(r.status, 403);
});
