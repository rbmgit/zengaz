import { region } from "./regions.mjs";
import { bounded, limited, json, session } from "./gateway.mjs";
import { quoteShipping, shippingReady } from "./shipping.mjs";
import {
  provider,
  live,
  sandbox as sandboxReady,
  enabled,
  normalize,
  bodyHash,
} from "./payment.mjs";
const idPattern =
  /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
export function flags(env, url, managed = null) {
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
  const managedReady = managed
    ? managed.unavailable !== true &&
      managed.checkout_public === true &&
      managed.shipping_ready === true
    : lanes(env).length > 0;
  return {
    site,
    methods,
    payments,
    live: production,
    retail: !!(
      payments &&
      permitted &&
      Object.keys(methods).length &&
      managedReady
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
export function payload(b, op, env, managed = null) {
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
    ["order", "owner-test"].includes(op) &&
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
  if (managed?.unavailable && op !== "quote")
    throw Error("Commerce configuration unavailable");
  const managedShipping =
    op === "quote"
      ? { shipping: 0 }
      : managed && (managed.shipping_ready ?? shippingReady(managed))
        ? quoteShipping(managed, { contact, lines })
        : route(env, contact, lines);
  return {
    op: op === "owner-test" ? "order" : op,
    ticket: b.ticket,
    lines,
    contact,
    ...managedShipping,
    ...(["order", "owner-test"].includes(op)
      ? { method: "doku_checkout", expected: b.expected }
      : {}),
  };
}
async function managedConfig(env) {
  if (env.COMMERCE_CONFIG_DB !== "true" || !env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY)
    return null;
  try {
    const r = await fetch(env.SUPABASE_URL + "/rest/v1/rpc/public_commerce_config", {
      method: "POST",
      headers: {
        apikey: env.SUPABASE_PUBLISHABLE_KEY || env.SUPABASE_SERVICE_ROLE_KEY,
        authorization: "Bearer " + env.SUPABASE_SERVICE_ROLE_KEY,
        "Content-Type": "application/json",
      },
      body: "{}",
    });
    if (!r.ok) return { unavailable: true };
    const value = await r.json();
    return value && typeof value === "object" && !Array.isArray(value)
      ? value
      : { unavailable: true };
  } catch {
    return { unavailable: true };
  }
}
export async function commerce(req, env, op) {
  const u = new URL(req.url),
    managed = await managedConfig(env),
    ok = flags(env, u, managed),
    hook = op === "notify",
    job = op === "sweep",
    ownerTest = op === "owner-test";
  if (req.method !== "POST") return json({}, 405);
  if (!hook && !job && req.headers.get("origin") !== u.origin)
    return json({}, 403);
  if (!req.headers.get("content-type")?.startsWith("application/json"))
    return json({}, 415);
  if (
    !ok.retail &&
    !(
      ok.payments &&
      ["notify", "read", "sweep", "reconcile", "expire", "cancel", "owner-test"].includes(op)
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
  const commerceRpc = async (d) => {
    if (env.COMMERCE_CONFIG_DB !== "true") return null;
    const r = await fetch(env.SUPABASE_URL + "/rest/v1/rpc/manage_commerce", {
      method: "POST",
      redirect: "error",
      headers: {
        apikey: env.SUPABASE_PUBLISHABLE_KEY || key,
        authorization: "Bearer " + key,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ d }),
    });
    return r.ok ? r.json() : null;
  };
  const reconcileClaim = async (t) => {
    if (!t.claim_recovered) return null;
    try {
      const event = await provider(env).status({
        invoice: t.provider_invoice || "ZG" + t.number,
        total: t.total,
      });
      if (event.url) {
        await rpc({ op: "attach", id: t.id, url: event.url });
        return event.url;
      }
      await rpc({
        ...event,
        request_id: crypto.randomUUID(),
        reconcile: "true",
      });
      throw Error("Await reconciliation");
    } catch (error) {
      if (error.code === "PROVIDER_NOT_FOUND") return null;
      throw error;
    }
  };
  const createPayment = async (t) => {
    if (t.payment_url) return t.payment_url;
    const recovered = await reconcileClaim(t);
    if (recovered) return recovered;
    const url = await provider(env).create(t);
    await rpc({ op: "attach", id: t.id, url });
    return url;
  };
  const markDokuVerified = async (event) => {
    if (event?.status !== "paid") return true;
    const result = await commerceRpc({
      op: "mark_doku_verified",
      invoice: event.invoice,
    });
    return env.COMMERCE_CONFIG_DB !== "true" || !!result;
  };
  try {
    const raw = new TextDecoder().decode(await bounded(req, 20000)),
      b = JSON.parse(raw);
    if (["estimate", "order", "quote", "owner-test"].includes(op))
      await region(env, u.origin, b);
    if (op === "estimate")
      return json(await rpc(payload(b, op, env, managed)));
    if (ownerTest) {
      if (!ok.live || !managed?.shipping_ready || managed.payment_test_enabled !== true)
        return json({}, 409);
      const owner = session(req, env),
        user = await owner.call("/auth/v1/user");
      if (!user.ok) return owner.reply({}, 401);
      const account = await user.json(),
        role = await owner.call(
          "/rest/v1/user_roles?select=role&user_id=eq." +
            encodeURIComponent(account.id) +
            "&role=eq.OWNER",
        );
      if (!role.ok || !(await role.json()).some((x) => x.role === "OWNER"))
        return owner.reply({}, 403);
      const data = payload(b, op, env, managed);
      const claim = await owner.call(
        "/rest/v1/rpc/manage_commerce",
        "POST",
        { d: { op: "claim_test_order", ticket: b.ticket } },
      );
      if (!claim.ok) return owner.reply({}, claim.status === 409 ? 409 : 503);
      const claimed = await claim.json();
      data.customer = account.id;
      data.test_claim_id = claimed.claim_id;
      const result = await rpc(data);
      if (result.status !== "pending_payment") return owner.reply(result);
      try {
        const t = await rpc({ op: "claim", ticket: b.ticket });
        const url = await createPayment(t);
          return owner.reply({ ...result, url, owner_test: true });
      } catch {
        return owner.reply({ ...result, attention: true, owner_test: true }, 202);
      }
    }
    if (job) {
      if (
        !env.JOB_TOKEN ||
        req.headers.get("authorization") !== "Bearer " + env.JOB_TOKEN
      )
        return json({}, 403);
      const run = await commerceRpc({ op: "start_reconciliation", actor: "scheduler" });
      try {
        const swept = await rpc({ op });
        let reconciled = 0,
          retried = 0;
        for (const notification of swept.notifications || []) {
          try {
            const event = await provider(env).status({
              invoice: notification.invoice,
              total: notification.amount,
            });
            await rpc({
              ...event,
              request_id: notification.request_id,
              body_hash: notification.body_hash,
              reconcile: "true",
            });
            if (!(await markDokuVerified(event)))
              throw Error("Verification ledger unavailable");
            reconciled++;
          } catch {
            await rpc({
              op: "notification_retry",
              request_id: notification.request_id,
            });
            retried++;
          }
        }
        if (run?.id)
          await commerceRpc({
            op: "finish_reconciliation",
            id: run.id,
            status: "completed",
            reconciled,
            retried,
          });
        return json({ ok: true, reconciled });
      } catch (error) {
        if (run?.id)
          await commerceRpc({
            op: "finish_reconciliation",
            id: run.id,
            status: "error",
            error: String(error?.message || error).slice(0, 500),
          });
        throw error;
      }
    }
    if (hook) {
      const pay = provider(env);
      const notification = b.response || b,
        order = notification.order || {},
        invoice = String(order.invoice_number || ""),
        requestId = req.headers.get("Request-Id") || crypto.randomUUID(),
        digest = await bodyHash(raw),
        signatureValid =
          /^ZG[0-9]+$/.test(invoice) &&
          (await pay.verifyNotification({
          body: raw,
          headers: req.headers,
          target: "/api/trade/notify",
          }));
      const log = await commerceRpc({
        op: "record_webhook",
        provider: "DOKU",
        request_id: requestId,
        invoice,
        signature_valid: signatureValid,
        body_hash: digest,
        status: signatureValid ? "accepted" : "rejected",
      });
      if (env.COMMERCE_CONFIG_DB === "true" && !log) return json({}, 503);
      if (!signatureValid)
        return json({}, 403);
      const candidate = normalize(b, invoice, Number(order.amount));
      await rpc({
        ...candidate,
        op: "notification",
        request_id: requestId,
        body_hash: digest,
      });
      if (!(await markDokuVerified(candidate))) return json({}, 503);
      const processedLog = await commerceRpc({
        op: "record_webhook",
        provider: "DOKU",
        request_id: requestId,
        invoice,
        signature_valid: true,
        body_hash: digest,
        status: "processed",
      });
      if (env.COMMERCE_CONFIG_DB === "true" && !processedLog)
        return json({}, 503);
      return json({ ok: true, queued: true });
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
        const lane = managed?.unavailable
          ? (() => {
              throw Error("Commerce configuration unavailable");
            })()
          : managed
            ? quoteShipping(managed, { contact: t.contact, lines: t.lines })
            : route(env, t.contact, t.lines),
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
      const data = op === "mine" ? { op } : payload(b, op, env, managed);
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
        const url = await createPayment(t);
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
      const url = await createPayment(t);
      return json({ url });
    }
    return json({}, 404);
  } catch {
    return json({}, hook ? 503 : 409);
  }
}
