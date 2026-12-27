import { render, sitemap, layout } from "../src/render.mjs";
import { gateway, media, json, limited, bounded } from "../src/gateway.mjs";
const defaults = {
  "Content-Type": "text/html; charset=utf-8",
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Frame-Options": "DENY",
  "Content-Security-Policy":
    "default-src 'self'; img-src 'self'; script-src 'self' https://challenges.cloudflare.com; style-src 'self'; connect-src 'self' https://challenges.cloudflare.com; frame-src https://challenges.cloudflare.com; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'",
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
        /\.(webp|woff2|png)$/.test(p)
          ? "public, max-age=86400"
          : "public, max-age=0, must-revalidate",
      );
    return r;
  }
  if (p === "/robots.txt")
    return new Response(
      index
        ? "User-agent: *\nDisallow: /admin/\nDisallow: /api/\nSitemap: https://zengaz.id/sitemap.xml\n"
        : "User-agent: *\nDisallow: /\n",
      { headers: { "Content-Type": "text/plain" } },
    );
  if (!configured) return json({ error: "Configuration required" }, 503);
  try {
    const r = await fetch(env.SUPABASE_URL + "/rest/v1/rpc/public_catalogue", {
      method: "POST",
      headers: {
        apikey: env.SUPABASE_PUBLISHABLE_KEY,
        "Content-Type": "application/json",
      },
      body: "{}",
    });
    if (!r.ok) throw Error();
    const ps = await r.json();
    if (!Array.isArray(ps)) throw Error();
    if (p === "/sitemap.xml")
      return new Response(sitemap(ps), {
        headers: { ...security, "Content-Type": "application/xml" },
      });
    let html = render(p, ps);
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
    if (p !== "/" && !u.pathname.endsWith("/")) {
      u.pathname += "/";
      return Response.redirect(u.href, 308);
    }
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
