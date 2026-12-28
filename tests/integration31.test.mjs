import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { render, routes, sitemap } from "../src/render.mjs";
import { onRequest } from "../functions/[[path]].js";
const ps = JSON.parse(fs.readFileSync("data/products.json"));
const env = {
  SUPABASE_URL: "https://local.invalid",
  SUPABASE_PUBLISHABLE_KEY: "fixture",
  INDEX_PUBLIC: "true",
};
const visit = (path, origin = "https://zengaz.id") =>
  onRequest({ request: new Request(origin + path), env });
test("production pages are identical to Worker output for the same projection", async (t) => {
  t.mock.method(globalThis, "fetch", async () => Response.json(ps));
  for (const path of routes(ps)) {
    const p = path === "/" ? path : path + "/";
    const res = await visit(p);
    const html = await res.text();
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("x-robots-tag"), null);
    assert.ok(
      !html.includes("noindex") &&
        !html.includes("data:image/") &&
        !html.includes('style="'),
    );
    assert.equal(html, fs.readFileSync("dist" + p + "index.html", "utf8"));
    if (p.startsWith("/product/")) assert.ok(html.includes('"@type":"Product"'));
  }
  assert.equal(await (await visit("/sitemap.xml")).text(), sitemap(ps));
  assert.match(
    await (await visit("/robots.txt")).text(),
    /Allow: \//,
  );
  assert.match(
    (await visit("/api/config")).headers.get("x-robots-tag"),
    /noindex/,
  );
  assert.match(
    (await visit("/", "https://stage.invalid")).headers.get("x-robots-tag"),
    /noindex/,
  );
  assert.match(
    await (await visit("/robots.txt", "https://stage.invalid")).text(),
    /Disallow: \/\n/,
  );
});
test("withdrawing a design removes catalogue, campaign, links, detail and sitemap entry", () => {
  const list = structuredClone(ps);
  list[17].status = "draft";
  for (const path of ["/", "/lookbook/", "/collections/"]) {
    const html = render(path, list);
    assert.ok(
      !html.includes("ZG-0018") &&
        !html.includes("/product/shark-cyan/") &&
        !html.includes("edit-1.webp"),
    );
  }
  assert.equal(render("/product/shark-cyan/", list), null);
  assert.ok(!sitemap(list).includes("shark-cyan"));
});
test("original order of the eight approved highlights, no duplicate cards", () => {
  const html = render("/", ps);
  const keys = [...html.matchAll(/data-sku="(?:ZG|CL)-(\d+)"/g)].map((v) =>
    Number(v[1]),
  );
  assert.deepEqual(keys.slice(0, 8), [3, 12, 33, 31, 18, 14, 6, 1]);
  assert.equal(new Set(keys).size, 37);
  assert.equal(keys.length, 37);
  assert.deepEqual(
    [...html.matchAll(/data-sku="([^"]+)"/g)].map((m) => m[1]).sort(),
    ps.map((p) => p.sku).sort(),
  );
  assert.equal(keys.indexOf(37), 14);
});
test("canonical robots, CSS revalidation and protected admin responses", async () => {
  const check = (path) =>
    onRequest({
      env,
      request: new Request("https://zengaz.id" + path),
      next: async () => new Response("sample"),
    });
  for (const path of ["/admin/", "/admin/products/"]) {
    const res = await check(path);
    assert.match(res.headers.get("x-robots-tag"), /noindex/);
    assert.equal(res.headers.get("cache-control"), "no-store");
  }
  assert.equal(
    (await check("/assets/site.css")).headers.get("cache-control"),
    "public, max-age=31536000, immutable",
  );
  assert.match(
    (await check("/assets/barlow.woff2")).headers.get("cache-control"),
    /max-age=31536000/,
  );
});
