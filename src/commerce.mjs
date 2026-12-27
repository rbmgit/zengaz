import { bounded, limited, json, session } from "./gateway.mjs";
import { provider } from "./payment.mjs";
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
  const retail =
    permitted &&
    url.hostname === env.TEST_HOST &&
    env.INDEX_PUBLIC !== "true" &&
    !["zengaz.id", "www.zengaz.id"].includes(url.hostname) &&
    env.PAYMENT_MODE === "sandbox" &&
    !!env.MIDTRANS_SANDBOX_KEY?.startsWith("SB-Mid-server-") &&
    !!env.TEST_POSTCODE &&
    !!env.TRADE_ACTOR &&
    env.TEST_ELIGIBLE === "true";
  return { retail, site, rfq: permitted && env.RFQ_ENABLED === "true" };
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
  ])
    contact[k] = typeof b[k] === "string" ? b[k].trim().slice(0, 180) : "";
  if (
    b.consent !== "on" ||
    !Array.isArray(b.lines) ||
    !b.lines.length ||
    b.lines.length > 50 ||
    !idPattern.test(b.ticket) ||
    !/^\d{5}$/.test(contact.postcode) ||
    !/^\S+@\S+\.\S+$/.test(contact.email)
  )
    throw Error();
  if (
    op === "order" &&
    (contact.postcode !== env.TEST_POSTCODE ||
      !/^\d{1,7}$/.test(env.TEST_FREIGHT_IDR))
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
    shipping: op === "order" ? Number(env.TEST_FREIGHT_IDR) : 0,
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
  if (!ok.retail && !(ok.rfq && ["quote", "read"].includes(op)))
    return json({}, 503);
  if (!hook && (await limited(req, env, "trade"))) return json({}, 429);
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
    const b = JSON.parse(new TextDecoder().decode(await bounded(req, 20000)));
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
      if (!idPattern.test(b.order_id) || !(await pay.verify(b)))
        return json({}, 403);
      const event = await pay.status(b.order_id);
      if (
        event.amount !== Number(b.gross_amount) ||
        event.transaction !== b.transaction_id
      )
        return json({}, 409);
      await rpc(event);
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
        if (
          t.contact.postcode !== env.TEST_POSTCODE ||
          t.shipping !== Number(env.TEST_FREIGHT_IDR)
        )
          return s.reply({}, 409);
        const ticket = crypto.randomUUID();
        await rpc({ op, id: b.id, ticket });
        return s.reply({ url: ticket });
      }
      if (t.kind !== "order") return s.reply({}, 409);
      await rpc(await provider(env).status(b.id, op === "expire"));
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
      return json(await rpc(data));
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
