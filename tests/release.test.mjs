import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { routes, render, sitemap } from "../src/render.mjs";
import { onRequest } from "../functions/[[path]].js";
import { validImage, limited } from "../src/gateway.mjs";
const read = (f) => fs.readFileSync(f, "utf8"),
  ps = JSON.parse(read("data/products.json"));
const env = {
  SUPABASE_URL: "https://db.invalid",
  SUPABASE_PUBLISHABLE_KEY: "fixture",
  SUPABASE_SERVICE_ROLE_KEY: "server-fixture",
};
const domain = "https://zengaz.id";
const call = (path, config = env, opts = {}) =>
  onRequest({ request: new Request(domain + path, opts), env: config });
const post = (path, data = {}, cookie = "", origin = domain) =>
  call(path, env, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin,
      cookie,
      "cf-connecting-ip": "test",
    },
    body: JSON.stringify(data),
  });
const response = (d, code = 200) =>
  new Response(JSON.stringify(d), { status: code });
test("all canonical routes, JSON-LD, unique metadata, local assets and internal links", () => {
  const titles = new Set(),
    descriptions = new Set(),
    paths = routes(ps);
  let links = new Set();
  for (let path of paths) {
    let html = read("dist" + path + "/index.html"),
      canonical = domain + (path === "/" ? "/" : path + "/");
    assert.ok(html.includes('rel="canonical" href="' + canonical + '"'));
    assert.ok(html.includes('property="og:url" content="' + canonical + '"'));
    assert.ok(sitemap(ps).includes("<loc>" + canonical + "</loc>"));
    titles.add(html.match(/<title>(.*?)<\/title>/)[1]);
    descriptions.add(html.match(/name="description" content="([^"]+)"/)[1]);
    assert.ok(
      JSON.parse(html.match(/application\/ld\+json">([^<]+)/)[1])["@graph"]
        .length,
    );
    for (let [, url] of html.matchAll(/(?:src|href|data-src)="(\/[^"]+)"/g))
      links.add(url.split("?")[0]);
    for (let [, set] of html.matchAll(/srcset="([^"]+)"/g))
      for (let item of set.split(","))
        links.add(item.trim().split(" ")[0].split("?")[0]);
  }
  for (let path of links)
    assert.ok(
      fs.existsSync("dist" + path + (path.endsWith("/") ? "index.html" : "")),
      path,
    );
  console.log(
    paths.length,
    "routes,",
    links.size,
    "distinct local destinations",
  );
  assert.equal(titles.size, paths.length);
  assert.equal(descriptions.size, paths.length);
  assert.ok(!sitemap(ps).includes("/admin/"));
  for (let f of fs
    .readdirSync("dist/admin", { recursive: true })
    .filter((f) => f.endsWith(".html")))
    assert.ok(read("dist/admin/" + f).includes("noindex,nofollow"));
});
test("strict routing and inline structured data escaping", () => {
  assert.equal(render("/product/blue-astronaut/extra", ps), null);
  assert.equal(render("/collections/shark/extra", ps), null);
  const data = structuredClone(ps);
  data[0].seo_title = "</script><script>bad()</script>";
  data[0].name = data[0].seo_title;
  assert.ok(
    !render("/product/green-astronaut/", data).includes("<script>bad()"),
  );
  assert.ok(!render("/product/green-astronaut/", data).includes("ZL12"));
});

test("production JSON-LD covers the store, catalogue, breadcrumbs and every product offer", () => {
  const data = structuredClone(ps).map((p, i) => ({
    ...p,
    checked: true,
    indexable: true,
    price_status: "approved",
    available: i === 0,
  }));
  const graph = (html) =>
    JSON.parse(html.match(/application\/ld\+json">([^<]+)/)[1])["@graph"];
  const home = graph(render("/", data));
  assert.ok(home.some((x) => x["@type"] === "Organization"));
  assert.ok(home.some((x) => x["@type"] === "OnlineStore"));
  assert.ok(home.some((x) => x["@type"] === "WebSite"));
  assert.equal(
    home.find((x) => x["@type"] === "ItemList").itemListElement.length,
    37,
  );
  const catalogue = graph(render("/collections/", data));
  assert.ok(catalogue.some((x) => x["@type"] === "BreadcrumbList"));
  assert.equal(
    catalogue.find((x) => x["@type"] === "ItemList").itemListElement.length,
    37,
  );
  for (const p of data) {
    const product = graph(render("/product/" + p.slug + "/", data)).find(
      (x) => x["@type"] === "Product",
    );
    assert.equal(product.name, p.name);
    assert.equal(product.sku, p.sku);
    assert.equal(product.offers.price, p.price);
    assert.equal(product.offers.priceCurrency, "IDR");
    assert.equal(product.image.length, 2);
    assert.match(product.url, /^https:\/\/zengaz\.id\/product\//);
    assert.equal(
      product.offers.availability,
      p.available
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
    );
  }
});

test("Cloudflare Analytics CSP and versioned asset references stay narrow", async () => {
  const check = (path, config = env) =>
    onRequest({
      env: config,
      request: new Request(domain + path),
      next: async () => new Response("sample"),
    });
  const csp = (await check("/assets/site.css")).headers.get(
    "content-security-policy",
  );
  assert.match(csp, /script-src[^;]*static\.cloudflareinsights\.com\/beacon\.min\.js/);
  assert.match(csp, /connect-src[^;]*cloudflareinsights\.com/);
  assert.doesNotMatch(csp, /unsafe-inline|unsafe-eval/);
  assert.match(
    (await check("/assets/site.css")).headers.get("cache-control"),
    /31536000.*immutable/,
  );
  assert.equal(
    (
      await check("/assets/site.css?v=4.2.0", {
        ...env,
        INDEX_PUBLIC: "true",
      })
    ).headers.get("x-robots-tag"),
    null,
  );
  const home = render("/", ps);
  assert.match(home, /site\.css\?v=4\.2\.0/);
  assert.match(home, /site\.js\?v=4\.2\.0/);
  const firstCard = home.match(/<article class="product card"[\s\S]*?<\/article>/)?.[0];
  assert.ok(firstCard);
  const firstImage = firstCard.match(/<img[^>]*>/)?.[0];
  assert.match(firstImage, /fetchpriority="high"/);
  assert.doesNotMatch(firstImage, /loading="lazy"/);
});
test("credentials, methods, origin, invalid media, no bearer and denied routes", async () => {
  assert.ok(!(await (await call("/api/config")).text()).includes("fixture"));
  assert.equal((await call("/api/admin")).status, 405);
  assert.equal(
    (await post("/api/admin", {}, "", "https://example.invalid")).status,
    403,
  );
  assert.equal(
    (await post("/api/admin", { path: "products", verb: "GET" })).status,
    401,
  );
  assert.equal(
    (await post("/api/admin", { path: "inventory_balances", verb: "PATCH" }))
      .status,
    403,
  );
  assert.equal(
    (await post("/api/admin", { path: "rpc/attach_media", verb: "POST" }))
      .status,
    403,
  );
  assert.equal((await post("/api/upload")).status, 415);
  assert.equal(
    (await post("/api/admin", { x: "a".repeat(180000) })).status,
    413,
  );
  assert.equal((await call("/assets/seed.json")).status, 404);
  assert.equal((await call("/", {})).status, 503);
  assert.equal(validImage(new Uint8Array(36)), false);
  let good = fs.readFileSync("public/assets/images/products/01.webp");
  assert.ok(validImage(good));
  assert.ok(!validImage(good.slice(0, -1)));
});
test("simulated auth responses set HttpOnly cookies, refresh, and clear on signout", async (t) => {
  t.mock.method(globalThis, "fetch", async (url, o) => {
    if (url.includes("grant_type="))
      return response({
        access_token: "fixtureAccess",
        refresh_token: "fixtureRefresh",
      });
    if (url.includes("/logout")) return response({});
    return o.headers.authorization === "Bearer fixtureAccess"
      ? response({ id: "assigned" })
      : response({}, 401);
  });
  let r = await post("/api/login", {
    email: "demo@example.invalid",
    password: "test-only",
  });
  assert.equal(r.status, 200);
  assert.ok(!(await r.text()).includes("fixtureAccess"));
  assert.match(
    r.headers.get("set-cookie"),
    /HttpOnly; Secure; SameSite=Strict/,
  );
  r = await post("/api/me", {}, "__Host-zga=stale; __Host-zgr=fixtureRefresh");
  assert.equal((await r.json()).id, "assigned");
  assert.match(r.headers.get("set-cookie"), /fixtureRefresh/);
  r = await post("/api/logout", {}, "__Host-zga=fixtureAccess");
  assert.match(r.headers.get("set-cookie"), /Max-Age=0/);
});
test("worker SSR, staging noindex, canonical redirects and fail-closed outage", async (t) => {
  let mock = t.mock.method(globalThis, "fetch", async () => response(ps));
  assert.equal((await call("/collections")).status, 308);
  let r = await call("/collections/");
  assert.equal(r.status, 200);
  assert.match(r.headers.get("x-robots-tag"), /noindex/);
  assert.match(
    r.headers.get("content-security-policy"),
    /frame-ancestors 'none'/,
  );
  assert.match(await r.text(), /Blue Astronaut/);
  assert.equal((await call("/wrong")).status, 404);
  assert.ok(
    !(await call("/", { ...env, INDEX_PUBLIC: "true" })).headers.has(
      "x-robots-tag",
    ),
  );
  mock.mock.mockImplementation(async () => response({}, 502));
  assert.equal((await call("/")).status, 503);
});
test("per-isolate fallback limiter", async () => {
  let r = new Request(domain);
  for (let i = 0; i < 10; i++)
    assert.equal(await limited(r, {}, "test"), false);
  assert.equal(await limited(r, {}, "test"), true);
});
