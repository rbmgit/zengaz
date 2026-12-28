import http from "node:http";
import { onRequest } from "../functions/[[path]].js";
import { spawn } from "node:child_process";
import fs from "node:fs";
import { randomUUID } from "node:crypto";
// Isolated fixture. Only used by db.mjs, with the PostgreSQL authenticated role already set.
// Substitute Supabase network endpoints, exercise the real Pages handler and SQL RPCs.
export async function integration(owner, uid, service) {
  const access = randomUUID(),
    secret = randomUUID(),
    origin = "http://127.0.0.1:5441";
  const env = { ASSETS:{fetch:async req=>new Response(fs.readFileSync("dist"+new URL(req.url).pathname))},
    SUPABASE_URL: "https://invalid.test",
    SUPABASE_PUBLISHABLE_KEY: "local",
    TEST_HOST: "127.0.0.1",
    MIDTRANS_METHODS: "other_qris,bca_va",
    SHIPPING_LANES: JSON.stringify([
      {
        mode: "sandbox",
        service: "Fixture",
        approved: true,
        reference: "test",
        until: "2099-01-01",
        province:"Jawa Tengah",
        city:"Kabupaten Tegal",
        district:"Slawi",
        postcode:"52411",
        maxUnits: 4,
        skus: ["ZG-0006"],
        fee: 100,
      },
    ]),

    TRADE_ACTOR: uid,
    TEST_ELIGIBLE: "true",
    PAYMENT_MODE: "sandbox",
    MIDTRANS_SANDBOX_KEY: "SB-Mid-server-fixture",
    PRIVACY_APPROVED: "true",
    RFQ_ENABLED: "true",
    TURNSTILE_SECRET_KEY: "local",
    TURNSTILE_SITE_KEY: "local",
    SUPABASE_SERVICE_ROLE_KEY: "fixture",
  };
  const res = (d, status = 200) => new Response(JSON.stringify(d), { status });
  let payment;
  globalThis.fetch = async (url, opt) => {
    if (url === "https://app.sandbox.midtrans.com/snap/v1/transactions") {
      const b = JSON.parse(opt.body);
      payment = b.transaction_details;
      if (
        payment.gross_amount !== 370100 ||
        b.enabled_payments[0] !== "other_qris"
      )
        throw Error("payload");
      return res({
        redirect_url:
          "https://app.sandbox.midtrans.com/test/" + payment.order_id,
      });
    }
    if (
      payment &&
      url ===
        "https://api.sandbox.midtrans.com/v2/" + payment.order_id + "/status"
    )
      return res({
        ...payment,
        gross_amount: "370100.00",
        status_code: "200",
        transaction_id: "fixture-payment",
        transaction_status: "settlement",
        currency: "IDR",
      });

    const path = new URL(url).pathname;
    if (path === "/turnstile/v0/siteverify")
      return res({ success: true, hostname: "127.0.0.1" });
    if (path === "/rest/v1/rpc/service_trade") {
      const client = await service();
      try {
        return res(await client(JSON.parse(opt.body).d));
      } catch (e) {
        console.log(e.message);
        return res({}, 409);
      }
    }
    if (path === "/rest/v1/rpc/site_v4")
      return res((await owner("select site_v4() as results"))[0].results);
    if (path === "/auth/v1/token")
      return JSON.parse(opt.body).password === secret
        ? res({ access_token: access, refresh_token: randomUUID() })
        : res({}, 401);
    if (opt.headers.authorization !== "Bearer " + access) return res({}, 401);
    if (path === "/auth/v1/user") return res({ id: uid });
    if (path === "/auth/v1/logout") return res({});
    if (path.endsWith("/manage_trade") || path.endsWith("/manage_site")) {
      const routine = path.endsWith("/manage_trade")
        ? "manage_trade"
        : "manage_site";
      return res(
        (
          await owner("select " + routine + "($1) as x", JSON.parse(opt.body).d)
        )[0].x,
      );
    }
    if (path === "/rest/v1/rpc/save_product") {
      let { item, price_reason } = JSON.parse(opt.body);
      try {
        await owner("select save_product($1,$2)", item, price_reason);
        return res(null);
      } catch (e) {
        console.error(e.message);
        return res({ code: e.code, message: e.message }, 400);
      }
    }
    if (path === "/rest/v1/rpc/record_movement") {
      const { item } = JSON.parse(opt.body);
      return res(
        (await owner("select record_movement($1) as result", item))[0].result,
      );
    }
    const table = path.split("/").pop();
    if (table === "products")
      return res(
        (
          await owner(
            "select to_jsonb(p) || jsonb_build_object('product_images',(select jsonb_agg(i) from public.product_images i where i.sku=p.sku)) data from products p order by sku",
          )
        ).map((r) => r.data),
      );
    if (table === "user_roles")
      return res(
        await owner("select role from user_roles where user_id=$1", uid),
      );
    if (
      [
        "warehouses",
        "collections",
        "inventory_balances",
        "inventory_movements",
        "stocktake_sessions",
        "price_history",
        "partnership_inquiries",
      ].includes(table)
    )
      return res(await owner("select * from " + table));
    return res({}, 404);
  };
  const server = http.createServer(async (req, out) => {
    try {
      const url = new URL(req.url, origin);
      if (
        url.pathname.startsWith("/api/") ||
        [
          "/",
          "/collections/","/about/","/sitemap.xml","/collections/shark/","/product/blue-astronaut/","/product/test-path/","/test-old/",
          "/product/floral-pop/",
          "/checkout/",
          "/pesanan/",
          "/keranjang/",
          "/penawaran/",
          "/product/neon-symmetry/",
        ].includes(url.pathname)
      ) {
        const parts = [];
        for await (let b of req) parts.push(b);
        const request = new Request(url, {
          method: req.method,
          headers: req.headers,
          body: req.method === "POST" ? Buffer.concat(parts) : undefined,
        });
        const r = await onRequest({ request, env });
        let h = Object.fromEntries(r.headers);
        h["set-cookie"] = r.headers.getSetCookie();
        out.writeHead(r.status, h);
        out.end(Buffer.from(await r.arrayBuffer()));
        return;
      }
      if (!/^\/(assets|admin)\/[a-zA-Z0-9_.\/-]*$/.test(url.pathname)) {
        out.writeHead(404);
        out.end();
        return;
      }
      const f =
        "dist" +
        url.pathname +
        (url.pathname.endsWith("/") ? "index.html" : "");
      out.setHeader(
        "content-type",
        {
          js: "text/javascript",
          css: "text/css",
          html: "text/html; charset=utf-8",
          woff2: "font/woff2",
          webp: "image/webp",
          png: "image/png",
        }[f.split(".").pop()] || "application/octet-stream",
      );
      out.end(fs.readFileSync(f));
    } catch (e) {
      console.error(e.message);
      out.writeHead(500);
      out.end();
    }
  });
  await new Promise((resolve) => server.listen(5441, "127.0.0.1", resolve));
  let code = await new Promise((resolve) =>
    spawn("python", ["tests/admin-integration.py"], {
      stdio: "inherit",
      env: { ...process.env, TEST_SECRET: secret },
    }).once("exit", resolve),
  );
  server.close();
  if (code !== 0) throw Error("Browser DB test failed");
}
