import {nav,globalPage,extend,assets} from "../src/global.mjs";
import { commerce, flags } from "../src/commerce.mjs";
import { routes } from "../src/render.mjs";
import { privatePaths } from "../src/basket.mjs";
import { render, sitemap, layout } from "../src/render.mjs";
import { gateway, media, json, limited, bounded } from "../src/gateway.mjs";
const defaults = {
  "Content-Type": "text/html; charset=utf-8",
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Frame-Options": "DENY",
  "Content-Security-Policy":
    "default-src 'self'; img-src 'self'; script-src 'self' https://challenges.cloudflare.com https://static.cloudflareinsights.com/beacon.min.js; style-src 'self'; connect-src 'self' https://challenges.cloudflare.com https://cloudflareinsights.com; frame-src https://challenges.cloudflare.com; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'",
};
export async function onRequest(ctx) {
  const { request, env } = ctx,
    u = new URL(request.url),
    p = u.pathname.replace(/\/$/, "") || "/";
  const configured = !!(env.SUPABASE_URL && env.SUPABASE_PUBLISHABLE_KEY);
  const index = env.INDEX_PUBLIC === "true" && u.origin === "https://zengaz.id";
  const security = {
    ...defaults,
    ...(index ? {} : { "X-Robots-Tag": "noindex, nofollow" }),
  };
  if (
    ["www.zengaz.id", "zengaz.id"].includes(u.hostname) &&
    u.origin !== "https://zengaz.id"
  ) {
    u.protocol = "https:";
    u.host = "zengaz.id";
    u.port = "";
    if (!p.startsWith("/assets/") && !p.startsWith("/api/") && !p.includes("."))
      u.pathname = p === "/" ? "/" : p + "/";
    return Response.redirect(u.href, 308);
  }
  if (
    u.pathname.endsWith("/index.html") &&
    !u.pathname.startsWith("/assets/")
  ) {
    u.pathname = u.pathname.slice(0, -10);
    return Response.redirect(u.href, 308);
  }
  if (p.startsWith("/api/trade/")) return commerce(request, env, p.slice(11));
  if (
    (u.search && !p.startsWith("/assets/") && p !== "/favicon.svg") ||
    privatePaths.includes(p)
  )
    security["X-Robots-Tag"] = "noindex, follow";
  if (p === "/api/config")
    return json({
      configured,
      turnstile:
        configured &&
        env.B2B_ENABLED === "true" &&
        env.TURNSTILE_SECRET_KEY &&
        env.SUPABASE_SERVICE_ROLE_KEY
          ? env.TURNSTILE_SITE_KEY
          : "",
    });
  if (
    [
      "/api/login",
      "/api/logout",
      "/api/me",
      "/api/admin",
      "/api/upload",
    ].includes(p)
  )
    return gateway(request, env, p);
  if (p === "/api/inquiry") {
    if (request.method !== "POST") return json({ error: "Method" }, 405);
    if (request.headers.get("origin") !== u.origin)
      return json({ error: "Origin" }, 403);
    if (
      !configured ||
      !env.SUPABASE_SERVICE_ROLE_KEY ||
      !env.TURNSTILE_SECRET_KEY ||
      env.B2B_ENABLED !== "true"
    )
      return json({ error: "Not configured" }, 503);
    if (await limited(request, env, "inquiry")) return json({}, 429);
    if (
      request.headers.get("content-type")?.split(";")[0] !== "application/json"
    )
      return json({}, 415);
    if (Number(request.headers.get("content-length") || 0) > 10000)
      return json({ error: "Too large" }, 413);
    try {
      const raw = new TextDecoder().decode(await bounded(request, 10000));
      if (raw.length > 10000) return json({ error: "Too large" }, 413);
      const d = JSON.parse(raw);
      if (d.website || d.consent !== "on")
        return json({ error: "Invalid" }, 400);
      const data = { consent: true };
      for (const k of [
        "name",
        "business",
        "type",
        "city",
        "phone",
        "email",
        "message",
        "requirement",
      ]) {
        let v = typeof d[k] === "string" ? d[k].trim() : "";
        if (
          (!v && k !== "requirement") ||
          v.length > (k === "message" ? 2000 : 200)
        )
          return json({ error: "Invalid" }, 400);
        data[k] = v;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email))
        return json({ error: "Email" }, 400);
      let t = await fetch(
        "https://challenges.cloudflare.com/turnstile/v0/siteverify",
        {
          method: "POST",
          body: new URLSearchParams({
            secret: env.TURNSTILE_SECRET_KEY,
            response: d["cf-turnstile-response"] || "",
            remoteip: request.headers.get("CF-Connecting-IP") || "",
          }),
        },
      ).then((r) => r.json());
      if (!t.success || t.hostname !== u.hostname)
        return json({ error: "Verification" }, 403);
      let r = await fetch(env.SUPABASE_URL + "/rest/v1/partnership_inquiries", {
        method: "POST",
        headers: {
          apikey: env.SUPABASE_SERVICE_ROLE_KEY,
          Authorization: "Bearer " + env.SUPABASE_SERVICE_ROLE_KEY,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });
      return r.ok
        ? json({ ok: true }, 201)
        : json({ error: "Unavailable" }, 503);
    } catch (e) {
      return json(
        { error: "Invalid request" },
        e.message === "size" ? 413 : 400,
      );
    }
  }
  if (p.startsWith("/api/") || p === "/assets/seed.json") return json({}, 404);
  if (!["GET", "HEAD"].includes(request.method)) return json({}, 405);
  const isGlobal=p==="/global-catalogue"||p.startsWith("/global-catalogue/");
  const globalAsset=p.startsWith("/assets/g27/");
  if (p==="/local-global.json" || ((isGlobal||globalAsset)&&env.GLOBAL_PUBLIC!=="true")) return json({},404);
  let models=[];
  if(configured && env.GLOBAL_PUBLIC==="true" && (globalAsset||(!p.startsWith("/assets/")&&!p.startsWith("/admin")&&!p.includes(".")||p==="/sitemap.xml"))){
    try{
      const res=await fetch(env.SUPABASE_URL+"/rest/v1/rpc/global_published",{method:"POST",headers:{apikey:env.SUPABASE_PUBLISHABLE_KEY,"Content-Type":"application/json"},body:"{}"});
      if(res.ok) models=(await res.json())||[];
    }catch{if(isGlobal||globalAsset)return json({},503)}
  }
  if(globalAsset){
    if(!models.some(m=>assets(m).some(x=>p==="/assets/g27/"+x+".webp")))return json({},404);
    const file=await ctx.next();
    return new Response(file.body,{status:file.status,headers:{...security,"Content-Type":"image/webp","Cache-Control":"private, max-age=300"}});
  }
  if (p.startsWith("/assets/images/products/live/")) return media(request, env);
  if (
    p.startsWith("/assets/") ||
    p === "/favicon.svg" ||
    p === "/admin" ||
    p.startsWith("/admin/")
  ) {
    const response = await ctx.next();
    const r = new Response(response.body, response);
    for (const [k, v] of Object.entries(security))
      if (k !== "Content-Type") r.headers.set(k, v);
    if (p.startsWith("/admin"))
      r.headers.set("X-Robots-Tag", "noindex, nofollow");
    else if (response.ok)
      r.headers.set(
        "Cache-Control",
        /^\/assets\//.test(p) || p === "/favicon.svg"
          ? "public, max-age=31536000, immutable"
          : "public, max-age=0, must-revalidate",
      );
    return r;
  }
  if (p === "/robots.txt")
    return new Response(
      index
        ? "User-agent: *\nAllow: /\nSitemap: https://zengaz.id/sitemap.xml\n"
        : "User-agent: *\nDisallow: /\n",
      { headers: { "Content-Type": "text/plain" } },
    );
  if (!configured) return json({ error: "Configuration required" }, 503);
  try {
    const r = await fetch(env.SUPABASE_URL + "/rest/v1/rpc/site_v4", {
      method: "POST",
      headers: {
        apikey: env.SUPABASE_PUBLISHABLE_KEY,
        "Content-Type": "application/json",
      },
      body: "{}",
    });
    if (!r.ok) throw Error();
    const data = await r.json(),
      ps = Array.isArray(data) ? data : data.products;
    if (!Array.isArray(ps)) throw Error();
    // Stable order across SQL and build, including CL-0037.
    ps.sort((a, b) =>
      (a.legacy_id || "~" + a.sku).localeCompare(
        b.legacy_id || "~" + b.sku,
        "en",
        { numeric: true },
      ),
    );
    const aliases = new Map();
    for (const item of ps) {
      const paths = (data.paths || []).filter((r) => r.sku === item.sku);
      const current = paths.find((r) => r.active);
      if (!current) continue;
      for (const s of [item.slug, ...paths.map((x) => x.slug)])
        if (s !== current.slug)
          aliases.set("/product/" + s + "/", "/product/" + current.slug + "/");
      item.slug = current.slug;
    }
    const resolvePath = (x) => aliases.get(x) || x;
    ps.flags = flags(env, u, data.commerce || null);
    for (const x of ps) {
      x.retail = !!(ps.flags.retail && x.available && x.checked && x.price);
      x.offerEligible =
        x.retail && ps.flags.live && env.SEARCH_OFFERS_APPROVED === "true";
    }
    ps.meta = {};
    ps.articles = [];
    for (const x of data.pages || [])
      if (x.kind === "article")
        ps.articles.push({
          ...x.data,
          slug: x.id.split("/")[2],
          updated: x.updated,
        });
    const valid = new Set(
      routes(ps).map((path) => (path === "/" ? path : path + "/")),
    );
    for (const a of ps.articles)
      a.links = a.links.map(resolvePath).filter((l) => valid.has(l));
    const here = p === "/" ? "/" : p + "/";
    const redirected = resolvePath(here.replace(/^\/produk\//, "/product/"));
    if (redirected !== here && valid.has(redirected))
      return Response.redirect(u.origin + redirected + u.search, 308);
    for (const x of data.pages || []) {
      if (x.kind === "seo") {
        x.id = resolvePath(x.id);
        if (x.data.canonical) x.data.canonical = resolvePath(x.data.canonical);
      }
      if (x.kind === "redirect") x.data.target = resolvePath(x.data.target);

      if (
        x.kind === "seo" &&
        valid.has(x.id) &&
        (!x.data.canonical || valid.has(x.data.canonical))
      )
        ps.meta[x.id] = x.data;
      if (
        x.kind === "redirect" &&
        x.id === here &&
        !valid.has(here) &&
        !privatePaths.includes(p) &&
        valid.has(x.data.target)
      )
        return Response.redirect(u.origin + x.data.target, 308);
    }
    for (const [k, v] of Object.entries(ps.meta))
      if (
        v.canonical &&
        v.canonical !== k &&
        (ps.meta[v.canonical]?.canonical || ps.meta[v.canonical]?.noindex)
      )
        delete v.canonical;
    const alias = here
      .replace(/^\/produk\//, "/product/")
      .replace(/^\/koleksi\//, "/collections/");
    if (alias !== here && valid.has(alias))
      return Response.redirect(u.origin + alias + u.search, 308);
    if (!Array.isArray(ps)) throw Error();
    if (p === "/sitemap.xml")
      return new Response(extend(sitemap(ps),models), {
        headers: { ...security, "Content-Type": "application/xml" },
      });
    let html = isGlobal ? globalPage(p+"/",models) : render(p, ps);
    if(html && !isGlobal && models.length)html=nav(html);
    if (!html)
      return new Response(
        layout(
          "404",
          '<section class="page"><h1>404.</h1><a href="/collections/">Lihat koleksi</a></section>',
          "/404",
          { noindex: true },
        ),
        { status: 404, headers: security },
      );
    if (p !== "/" && u.pathname !== p + "/") {
      u.pathname = p + "/";
      return Response.redirect(u.href, 308);
    }
    if (html.includes('name="robots" content="noindex'))
      security["X-Robots-Tag"] = "noindex, nofollow";
    if (/^[\w-]{10,160}$/.test(env.SEARCH_CONSOLE_VERIFICATION || ""))
      html = html.replace(
        "</head>",
        '<meta name="google-site-verification" content="' +
          env.SEARCH_CONSOLE_VERIFICATION +
          '"></head>',
      );
    return new Response(request.method === "HEAD" ? null : html, {
      headers: security,
    });
  } catch {
    return json({ error: "Catalogue unavailable" }, 503);
  }
}
