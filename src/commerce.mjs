import { region } from "./regions.mjs";
import { bounded, limited, json, session } from "./gateway.mjs";
import { provider, live, sandbox as sandboxReady, enabled } from "./payment.mjs";
const idPattern =
  /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
export function flags(env, url) {
  const site = env.TURNSTILE_SITE_KEY;
  const permitted = !!(
    env.SUPABASE_URL &&
    env.SUPABASE_SERVICE_ROLE_KEY &&
    site &&
    env.TURNSTILE_SECRET_KEY &&
    env.PRIVACY_APPROVED === "true"
  );
  const methods = enabled(env);
  const production =
    permitted && live(env) && url.origin === "https://zengaz.id";
  const sandbox =
    permitted &&
    url.hostname === env.TEST_HOST &&
    env.INDEX_PUBLIC !== "true" &&
    sandboxReady(env);
  const payments = !!(
    (production || sandbox) &&
    env.TRADE_ACTOR
  );
  return {
    site,
    methods,
    payments,
    live: production,
    retail: !!(
      payments &&
      permitted &&
      Object.keys(methods).length &&
      lanes(env).length
    ),
    rfq: permitted && env.RFQ_ENABLED === "true",
  };
}
function lanes(env) {
  try {
    return JSON.parse(env.SHIPPING_LANES).filter(
      (l) =>
        l.approved === true &&
        l.mode === env.PAYMENT_MODE &&
        l.reference?.trim() &&
        Date.parse(l.until) > Date.now() &&
        l.service?.trim() &&
        Number.isInteger(l.fee) &&
        l.fee >= 0 &&
        l.fee < 1e8 &&
        Number.isInteger(l.maxUnits) &&
        Array.isArray(l.skus),
    );
  } catch {
    return [];
  }
}
function route(env, c, lines) {
  const lane = lanes(env).find(
    (l) =>
      l.postcode === c.postcode &&
      (!l.villageCodes || l.villageCodes.includes(c.villageCode)) &&
      ["province", "city", "district"].every(
        (k) => c[k] && l[k]?.trim().toLowerCase() === c[k].trim().toLowerCase(),
      ) &&
      lines.every((x) => l.skus.includes(x.sku)) &&
      lines.reduce((n, x) => n + x.qty, 0) <= l.maxUnits,
  );
  if (!lane) throw Error("Destination");
  return { shipping: lane.fee, service: lane.service };
}
export function payload(b, op, env) {
  const contact = {};
  for (const k of [
    "name",
    "phone",
    "email",
    "address",
    "postcode",
    "notes",
    "company",
    "province",
    "village",
    "villageCode",
    "city",
    "district",
  ])
    contact[k] = typeof b[k] === "string" ? b[k].trim().slice(0, 180) : "";
  if (
    (op !== "estimate" && b.consent !== "on") ||
    !Array.isArray(b.lines) ||
    !b.lines.length ||
    b.lines.length > 50 ||
    !idPattern.test(b.ticket) ||
    !/^\d{5}$/.test(contact.postcode) ||
    (op !== "estimate" && !/^\S+@\S+\.\S+$/.test(contact.email))
  )
    throw Error();
  if (
    op === "order" &&
    (!Number.isSafeInteger(b.expected) ||
      contact.name.length < 2 ||
      contact.address.length < 5 ||
      !/^([+]62|0)8[0-9]{7,12}$/.test(contact.phone.replace(/[ -]/g, "")))
  )
    throw Error();
  const lines = b.lines.map(({ sku, qty }) => {
    if (
      !/^(ZG|CL)-\d{4,}$/.test(sku) ||
      !Number.isInteger(qty) ||
      qty < 1 ||
      qty > 999
    )
      throw Error();
    return { sku, qty };
  });
  return {
    op,
    ticket: b.ticket,
    lines,
    contact,
    ...(op === "quote" ? { shipping: 0 } : route(env, contact, lines)),
    ...(op === "order"
      ? { method: "doku_checkout", expected: b.expected }
      : {}),
  };
}
export async function commerce(req, env, op) {
  const u = new URL(req.url),
    ok = flags(env, u),
    hook = op === "notify",
    job = op === "sweep";
  if (req.method !== "POST") return json({}, 405);
  if (!hook && !job && req.headers.get("origin") !== u.origin)
    return json({}, 403);
  if (!req.headers.get("content-type")?.startsWith("application/json"))
    return json({}, 415);
  if (
    !ok.retail &&
    !(
      ok.payments &&
      ["notify", "read", "sweep", "reconcile", "expire", "cancel"].includes(op)
    ) &&
    !(ok.rfq && ["quote", "read"].includes(op))
  )
    return json({}, 503);
  if (!hook && (await limited(req, env, "trade/" + op))) return json({}, 429);
  const key = env.SUPABASE_SERVICE_ROLE_KEY;
  const rpc = async (d) => {
    const r = await fetch(env.SUPABASE_URL + "/rest/v1/rpc/service_trade", {
      method: "POST",
      redirect: "error",
      headers: {
        apikey: key,
        authorization: "Bearer " + key,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ d: { ...d, actor: env.TRADE_ACTOR || null } }),
    });
    if (!r.ok) throw Error("Conflict");
    return r.json();
  };
  try {
    const raw = new TextDecoder().decode(await bounded(req, 20000)),
      b = JSON.parse(raw);
    if (["estimate", "order", "quote"].includes(op))
      await region(env, u.origin, b);
    if (op === "estimate") return json(await rpc(payload(b, op, env)));
    if (job) {
      if (
        !env.JOB_TOKEN ||
        req.headers.get("authorization") !== "Bearer " + env.JOB_TOKEN
      )
        return json({}, 403);
      return json(await rpc({ op }));
    }
    if (hook) {
      const pay = provider(env);
      const notification = b.response || b,
        order = notification.order || {},
        transaction = notification.transaction || {},
        invoice = String(order.invoice_number || ""),
        notificationTransaction = String(
          transaction.id ||
            transaction.transaction_id ||
            transaction.original_request_id ||
            "",
        );
      if (
        !/^ZG[0-9]+$/.test(invoice) ||
        !(await pay.verifyNotification({
          body: raw,
          headers: req.headers,
          target: "/api/trade/notify",
        }))
      )
        return json({}, 403);
      const event = await pay.status({ invoice });
      if (
        event.amount !== Number(order.amount) ||
        (notificationTransaction && event.transaction !== notificationTransaction)
      )
        return json({}, 409);
      await rpc({
        ...event,
        request_id: req.headers.get("Request-Id"),
        ...(event.provider_status === "FAILED"
          ? { status: "pending" }
          : {}),
      });
      return json({ ok: true });
    }
    if (["reconcile", "expire", "convert"].includes(op)) {
      const s = session(req, env),
        res = await s.call("/rest/v1/rpc/manage_trade", "POST", {
          d: { op: "list" },
        });
      if (!res.ok || !idPattern.test(b.id)) return s.reply({}, 403);
      const t = (await res.json()).trades.find((x) => x.id === b.id);
      if (!t) return s.reply({}, 404);
      if (op === "convert") {
        const lane = route(env, t.contact, t.lines),
          method = Object.keys(ok.methods)[0];
        if (t.shipping !== lane.shipping) return s.reply({}, 409);
        const ticket = crypto.randomUUID();
        await rpc({ op, id: b.id, ticket, method, ...lane });
        return s.reply({ url: ticket });
      }
      if (t.kind !== "order") return s.reply({}, 409);
      const event = await provider(env).status({
        invoice: t.provider_invoice || "ZG" + t.number,
        total: t.total,
      });
      if (op === "expire" && event.status === "pending")
        return s.reply({ status: "pending", attention: true }, 409);
      await rpc(event);
      return s.reply({ ok: true });
    }
    if (["quote", "order", "mine"].includes(op)) {
      const proof = await fetch(
        "https://challenges.cloudflare.com/turnstile/v0/siteverify",
        {
          method: "POST",
          body: new URLSearchParams({
            secret: env.TURNSTILE_SECRET_KEY,
            response: b["cf-turnstile-response"] || "",
          }),
        },
      ).then((r) => r.json());
      if (!proof.success || proof.hostname !== u.hostname || b.consent !== "on")
        return json({}, 403);
      const data = op === "mine" ? { op } : payload(b, op, env);
      if (op === "mine" || (op === "order" && b.password)) {
        const auth = await fetch(
          env.SUPABASE_URL + "/auth/v1/token?grant_type=password",
          {
            method: "POST",
            redirect: "error",
            headers: {
              apikey: env.SUPABASE_PUBLISHABLE_KEY,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ email: b.email, password: b.password }),
          },
        );
        if (!auth.ok) return json({}, 403);
        const grant = await auth.json();
        if (!grant.user?.email_confirmed_at) return json({}, 403);
        data.customer = grant.user.id;
        await fetch(env.SUPABASE_URL + "/auth/v1/logout?scope=local", {
          method: "POST",
          headers: {
            apikey: env.SUPABASE_PUBLISHABLE_KEY,
            authorization: "Bearer " + grant.access_token,
          },
        });
      }
      const result = await rpc(data);
      if (op !== "order" || result.status !== "pending_payment")
        return json(result);
      try {
        const t = await rpc({ op: "claim", ticket: b.ticket });
        if (t.payment_url) return json({ ...result, url: t.payment_url });
        const url = await provider(env).create(t);
        await rpc({ op: "attach", id: t.id, url });
        return json({ ...result, url });
      } catch {
        return json({ ...result, attention: true }, 202);
      }
    }
    if (!idPattern.test(b.ticket)) return json({}, 400);
    if (["read", "cancel"].includes(op))
      return json(await rpc({ op, ticket: b.ticket }));
    if (op === "pay") {
      const t = await rpc({ op: "claim", ticket: b.ticket });
      if (t.payment_url) return json({ url: t.payment_url });
      const url = await provider(env).create(t);
      await rpc({ op: "attach", url, id: t.id });
      return json({ url });
    }
    return json({}, 404);
  } catch {
    return json({}, hook ? 503 : 409);
  }
}
