import fs from "node:fs";
import assert from "node:assert/strict";
import { onRequest } from "../functions/[[path]].js";
export async function capture(client) {
  const before = globalThis.fetch;
  const folder = "evidence/responses";
  fs.mkdirSync(folder, { recursive: true });
  const data = (await client.query("select public.site_v4() d")).rows[0].d;
  const out = {};
  // Disposable database, real SQL anonymous role. Only the PostgREST transport is adapted.
  globalThis.fetch = async (u) => {
    assert.equal(u, "https://local.invalid/rest/v1/rpc/site_v4");
    return Response.json(data);
  };
  const get = async (path, staging = false) => {
    const base = staging ? "https://stage.invalid" : "https://zengaz.id";
    const request = new Request(base + path);
    const response = await onRequest({
      request,
      env: {
        SUPABASE_URL: "https://local.invalid",
        SUPABASE_PUBLISHABLE_KEY: "fixture",
        INDEX_PUBLIC: staging ? "false" : "true",
      },
      next: async () =>
        new Response(fs.readFileSync("dist" + path + "index.html")),
    });
    const body = await response.text();
    const key = staging ? "staging" + path : path;
    const file =
      key.replaceAll("/", "_").replace(/[?=]/g, "-") +
      (path.endsWith(".xml") || path.endsWith(".txt") ? "" : ".html");
    fs.writeFileSync(folder + "/" + file, body);
    out[key] = {
      file,
      status: response.status,
      headers: Object.fromEntries(response.headers),
      bytes: Buffer.byteLength(body),
    };
    return body;
  };
  try {
    const xml = await get("/sitemap.xml");
    await get("/robots.txt");
    for (const [, p] of xml.matchAll(/<loc>https:\/\/zengaz\.id([^<]+)/g)) {
      const body = await get(p);
      assert.equal(out[p].status, 200);
      assert(!out[p].headers["x-robots-tag"] && !body.includes("noindex"));
    }
    for (const p of [
      "/admin/",
      "/checkout/",
      "/keranjang/",
      "/akun/",
      "/pesanan/",
      "/penawaran/",
      "/collections/?sort=name",
    ]) {
      await get(p);
      assert.match(out[p].headers["x-robots-tag"], /noindex/);
    }
    for (const p of [
      "/collections",
      "/produk/blue-astronaut/",
      "/koleksi/shark/",
    ]) {
      await get(p);
      assert.equal(out[p].status, 308);
    }
    await get("/missing-42/");
    assert.equal(out["/missing-42/"].status, 404);
    await get("/", true);
    await get("/robots.txt", true);
    assert.match(out["staging/"].headers["x-robots-tag"], /noindex/);
    fs.writeFileSync("evidence/headers.json", JSON.stringify(out, null, 2));
    console.log(
      "PASS local production-host Worker HTML, headers, XML, redirects, 404 and staging separation",
      Object.keys(out).length,
    );
  } finally {
    globalThis.fetch = before;
  }
}
