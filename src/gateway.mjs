export const json = (x, status = 200) =>
  new Response(JSON.stringify(x), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
const hits = new Map();
export async function limited(req, env, group) {
  const key = group + "-" + (req.headers.get("cf-connecting-ip") || "local");
  if (env.THROTTLE) return !(await env.THROTTLE.limit({ key })).success;
  const now = Date.now();
  if (hits.size >= 5000)
    for (const [k, x] of hits) if (x.until <= now) hits.delete(k);
  if (hits.size >= 5000 && !hits.has(key)) return true;
  let x = hits.get(key);
  if (!x || x.until <= now) {
    x = { until: now + 60000, n: 0 };
    hits.set(key, x);
  }
  return ++x.n > (group === "admin" ? 180 : 10);
}
export async function bounded(request, max) {
  if (Number(request.headers.get("content-length") || 0) > max)
    throw Error("size");
  let stream = request.body?.getReader(),
    data = new Uint8Array(max),
    n = 0;
  if (!stream) return data.slice(0, 0);
  for (;;) {
    let { done, value } = await stream.read();
    if (done) break;
    if (n + value.length > max) {
      await stream.cancel();
      throw Error("size");
    }
    data.set(value, n);
    n += value.length;
  }
  return data.slice(0, n);
}
// Canvas WebP, one lossy frame, no ancillary metadata, no animation.
export function validImage(bytes) {
  const tag = (i) => String.fromCharCode(...bytes.slice(i, i + 4));
  if (
    bytes.length < 30 ||
    bytes.length > 2000000 ||
    tag(0) !== "RIFF" ||
    tag(8) !== "WEBP" ||
    tag(12) !== "VP8 "
  )
    return false;
  const d = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
  const size = d.getUint32(16, true),
    w = d.getUint16(26, true) & 16383,
    h = d.getUint16(28, true) & 16383;
  return (
    d.getUint32(4, true) + 8 === bytes.length &&
    size + (size % 2) + 20 === bytes.length &&
    bytes[23] === 157 &&
    bytes[24] === 1 &&
    bytes[25] === 42 &&
    w > 0 &&
    h > 0 &&
    w <= 1600 &&
    h <= 1600
  );
}
const tables =
  "products user_roles inventory_balances inventory_movements warehouses partnership_inquiries price_history site_settings audit_logs stocktake_sessions stocktake_items collections product_images".split(
    " ",
  );
const commands =
  "global_save global_workspace manage_trade manage_site manage_commerce save_product batch_products manage_access add_collection add_warehouse record_movement initialize_opening_inventory promote_image submit_count review_count reverse_move".split(
    " ",
  );
export function session(request, env) {
  const url = env.SUPABASE_URL,
    key = env.SUPABASE_PUBLISHABLE_KEY;
  const get = (n) =>
    request.headers
      .get("cookie")
      ?.match(new RegExp("(?:^|; *)__Host-zg" + n + "=([^; ]+)"))?.[1] || "";
  let access = get("a"),
    refresh = get("r"),
    changed = false;
  const send = (path, method = "GET", data, token = access) =>
    fetch(url + path, {
      method,
      headers: {
        apikey: key,
        ...(token ? { authorization: "Bearer " + token } : {}),
        "Content-Type": "application/json",
      },
      body: data === undefined ? undefined : JSON.stringify(data),
      redirect: "error",
    });
  const grant = async (kind, data) => {
    const r = await send("/auth/v1/token?grant_type=" + kind, "POST", data, "");
    if (!r.ok) return false;
    let v = await r.json();
    if (!v.access_token || !v.refresh_token) return false;
    access = v.access_token;
    refresh = v.refresh_token;
    changed = true;
    return true;
  };
  const reply = (x, status = 200) => {
    const res = json(x, status);
    if (changed)
      for (const [n, v, ttl] of [
        ["a", access, 3600],
        ["r", refresh, 28800],
      ])
        res.headers.append(
          "Set-Cookie",
          `__Host-zg${n}=${v}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${v ? ttl : 0}`,
        );
    return res;
  };
  async function call(...args) {
    if (
      !access &&
      (!refresh || !(await grant("refresh_token", { refresh_token: refresh })))
    )
      return json({}, 401);
    let r = await send(...args);
    if (
      r.status === 401 &&
      refresh &&
      (await grant("refresh_token", { refresh_token: refresh }))
    )
      r = await send(...args);
    return r;
  }
  return {
    call,
    reply,
    grant,
    clear() {
      access = refresh = "";
      changed = true;
    },
  };
}
export async function gateway(request, env, p) {
  const u = new URL(request.url),
    method = request.method;
  if (method !== "POST") return json({}, 405);
  if (request.headers.get("origin") !== u.origin) return json({}, 403);
  if (!env.SUPABASE_URL || !env.SUPABASE_PUBLISHABLE_KEY) return json({}, 503);
  if (
    await limited(
      request,
      env,
      p === "/api/login" ? "login" : p === "/api/upload" ? "media" : "admin",
    )
  )
    return json({}, 429);
  const s = session(request, env);
  try {
    if (p === "/api/upload") {
      const filename = crypto.randomUUID() + ".webp",
        code = u.searchParams.get("sku"),
        caption = u.searchParams.get("label");
      if (!env.SUPABASE_SERVICE_ROLE_KEY) return json({}, 503);
      if (request.headers.get("content-type") !== "image/webp")
        return json({}, 415);
      if (
        !/^(ZG|CL)-[0-9]{4,}$/.test(code) ||
        !caption?.trim() ||
        caption.length > 120
      )
        return json({}, 400);
      let user = await s.call("/auth/v1/user");
      if (!user.ok) return s.reply({}, 401);
      const { id } = await user.json();
      const role = await s.call(
        "/rest/v1/user_roles?select=role&user_id=eq." + encodeURIComponent(id),
      );
      if (
        !role.ok ||
        !["OWNER", "CATALOGUE_ADMIN"].includes((await role.json())[0]?.role)
      )
        return s.reply({}, 403);
      let bytes = await bounded(request, 2000000);
      if (!validImage(bytes)) return s.reply({}, 415);
      const key = env.SUPABASE_SERVICE_ROLE_KEY,
        headers = { apikey: key, authorization: "Bearer " + key },
        path = env.SUPABASE_URL + "/storage/v1/object/zg-private/" + filename;
      const upload = await fetch(path, {
        method: "POST",
        body: bytes,
        headers: { ...headers, "Content-Type": "image/webp" },
      });
      if (!upload.ok) return s.reply({}, 503);
      const attach = await fetch(
        env.SUPABASE_URL + "/rest/v1/rpc/attach_media",
        {
          method: "POST",
          headers: { ...headers, "Content-Type": "application/json" },
          body: JSON.stringify({ account: id, code, filename, caption }),
        },
      );
      if (!attach.ok) {
        await fetch(path, { method: "DELETE", headers });
        return s.reply({}, 503);
      }
      return s.reply({ ok: true });
    }
    if (
      request.headers.get("content-type")?.split(";")[0] !== "application/json"
    )
      return json({}, 415);
    const data = JSON.parse(
      new TextDecoder().decode(await bounded(request, 160000)),
    );
    if (p === "/api/login") {
      if (
        typeof data.email !== "string" ||
        typeof data.password !== "string" ||
        data.email.length > 320 ||
        data.password.length > 1024
      )
        return json({}, 400);
      return (await s.grant("password", {
        email: data.email,
        password: data.password,
      }))
        ? s.reply({ ok: true })
        : json({}, 401);
    }
    if (p === "/api/logout") {
      let ok = false;
      try {
        ok = (await s.call("/auth/v1/logout?scope=local", "POST")).ok;
      } finally {
        s.clear();
      }
      return s.reply({ ok }, ok ? 200 : 401);
    }
    if (p === "/api/me") {
      let r = await s.call("/auth/v1/user");
      return r.ok ? s.reply({ id: (await r.json()).id }) : s.reply({}, 401);
    }
    if (p !== "/api/admin") return json({}, 404);
    let { path, verb, body } = data;
    if (
      typeof path !== "string" ||
      path.length > 1500 ||
      !/^[a-z_/]+(?:\?[^#\s]*)?$/.test(path)
    )
      return json({}, 400);
    let [table] = path.split("?");
    if (!(
      (verb === "GET" && tables.includes(table)) ||
      (verb === "POST" &&
        path.startsWith("rpc/") &&
        commands.includes(path.slice(4))) ||
      (verb === "PATCH" &&
        /^(site_settings\?key=eq\.stock_visibility|partnership_inquiries\?id=eq\.[0-9a-f-]{36})$/.test(
          path,
        ))
    ))
      return json({}, 403);
    let r = await s.call(
      "/rest/v1/" + path,
      verb,
      verb === "GET" ? undefined : body,
    );
    if (!r.ok) {
      let err = await r.json().catch(() => ({}));
      return s.reply(
        {
          error:
            err.code === "P0001"
              ? String(err.message).slice(0, 150)
              : "Operasi ditolak",
        },
        r.status,
      );
    }
    let t = await r.text();
    return s.reply(t ? JSON.parse(t) : null);
  } catch (e) {
    if (p === "/api/logout") s.clear();
    return s.reply(
      {},
      e.message === "size" ? 413 : e instanceof SyntaxError ? 400 : 503,
    );
  }
}
export async function media(request, env) {
  const p = new URL(request.url).pathname,
    name = p.split("/").pop();
  if (!/^[0-9a-f-]{36}\.webp$/.test(name) || !env.SUPABASE_SERVICE_ROLE_KEY)
    return json({}, 404);
  const key = env.SUPABASE_SERVICE_ROLE_KEY,
    headers = { apikey: key, authorization: "Bearer " + key };
  const r = await fetch(
    env.SUPABASE_URL +
      "/rest/v1/product_images?select=sku,products!inner(status)&src=eq." +
      encodeURIComponent(p),
    { headers },
  );
  if (!r.ok) return json({}, 503);
  const row = (await r.json())[0];
  if (!row) return json({}, 404);
  if (row.products.status !== "published") {
    let auth = await session(request, env).call(
      "/rest/v1/product_images?select=sku&src=eq." + encodeURIComponent(p),
    );
    if (!auth.ok || !(await auth.json()).length) return json({}, 404);
  }
  const blob = await fetch(
    env.SUPABASE_URL + "/storage/v1/object/authenticated/zg-private/" + name,
    { headers },
  );
  return blob.ok
    ? new Response(blob.body, {
        headers: {
          "Content-Type": "image/webp",
          "Cache-Control": "private, no-store",
          "X-Content-Type-Options": "nosniff",
          "X-Robots-Tag": "noindex",
        },
      })
    : json({}, 404);
}
