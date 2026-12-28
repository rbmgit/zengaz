import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { region } from "../src/regions.mjs";
import { render, routes, sitemap } from "../src/render.mjs";
import { onRequest } from "../functions/[[path]].js";
const ps = JSON.parse(fs.readFileSync("data/products.json"));
test("address hierarchy, wrong parent, fabricated location, wrong postcode, wrong dataset", async () => {
  const env = {
    ASSETS: {
      fetch: async (r) =>
        new Response(fs.readFileSync("dist" + new URL(r.url).pathname)),
    },
  };
  const body = {
    province: "Jawa Tengah",
    city: "Kabupaten Tegal",
    district: "Slawi",
    village: "Slawi Wetan",
    postcode: "52411",
    villageCode: "33.28.10.1010",
  };
  const check = (b) => region(env, "https://zengaz.id", b);
  await check(body);
  for (const k of Object.keys(body))
    await assert.rejects(check({ ...body, [k]: "invalid" }));
  await assert.rejects(check({ ...body, postcode: "52419" }));
  await assert.rejects(check({ ...body, villageCode: "33.28.10.2004" }));
  await assert.rejects(check({ ...body, city: "Kota Tegal" }));
  await assert.rejects(
    region(
      { ASSETS: { fetch: async () => Response.json({}) } },
      "https://zengaz.id",
      body,
    ),
  );
});
test("all 38 offline trees match the server index and every parent exists", async () => {
  const data = (await import("../src/region-index.mjs")).default;
  assert.equal(Object.keys(data).length, 38);
  let cities = 0,
    districts = 0,
    villages = 0;
  for (const [p, [name, hash]] of Object.entries(data)) {
    const bytes = fs.readFileSync("dist/assets/regions/" + p + ".json");
    assert.equal(
      Buffer.from(await crypto.subtle.digest("SHA-256", bytes)).toString("hex"),
      hash,
    );
    const tree = JSON.parse(bytes);
    for (const [c] of tree[p]) {
      cities++;
      for (const [d] of tree[c]) {
        districts++;
        for (const [v, label, z] of tree[d]) {
          assert(v.startsWith(d + ".") && label && /^\d{5}$/.test(z));
          villages++;
        }
      }
    }
  }
  assert.deepEqual([cities, districts, villages], [514, 7285, 83762]);
});
test("collection progression for larger catalogues is server rendered and self canonical", () => {
  const sample = [
    ...ps,
    ...ps
      .slice(0, 12)
      .map((p, i) => ({ ...p, sku: "FIXTURE" + i, slug: "fixture-" + i })),
  ];
  assert(routes(sample).includes("/collections/page/2"));
  assert(
    render("/collections/", sample).includes('href="/collections/page/2/"'),
  );
  assert(
    render("/collections/page/2/", sample).includes(
      'rel="canonical" href="https://zengaz.id/collections/page/2/"',
    ),
  );
  assert(sitemap(sample).includes("/collections/page/2/"));
  assert.equal(render("/collections/page/3/", sample), null);
  assert.equal(render("/collections/page/1/", sample), null);
});
test("private commerce scripts absent from public HTML, default document consolidates", async () => {
  for (const k of routes(ps))
    assert(!render(k, ps).includes("/assets/checkout.js"));
  assert(render("/checkout/", ps).includes("/assets/checkout.js"));
  const r = await onRequest({
    env: {},
    request: new Request("https://zengaz.id/collections/index.html"),
  });
  assert.equal(r.status, 308);
  assert.equal(r.headers.get("location"), "https://zengaz.id/collections/");
});
