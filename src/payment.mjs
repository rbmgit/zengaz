const encoder = new TextEncoder();

export const channels = Object.freeze({
  QRIS: "QRIS",
  VIRTUAL_ACCOUNT_BCA: "BCA Virtual Account",
  VIRTUAL_ACCOUNT_BANK_MANDIRI: "Mandiri Virtual Account",
  VIRTUAL_ACCOUNT_BANK_SYARIAH_MANDIRI: "BSI Virtual Account",
  VIRTUAL_ACCOUNT_DOKU: "DOKU Virtual Account",
  VIRTUAL_ACCOUNT_BRI: "BRI Virtual Account",
  VIRTUAL_ACCOUNT_BNI: "BNI Virtual Account",
  VIRTUAL_ACCOUNT_BANK_PERMATA: "Permata Virtual Account",
  VIRTUAL_ACCOUNT_BANK_CIMB: "CIMB Virtual Account",
  VIRTUAL_ACCOUNT_BANK_DANAMON: "Danamon Virtual Account",
  VIRTUAL_ACCOUNT_BNC: "BNC Virtual Account",
  VIRTUAL_ACCOUNT_BTN: "BTN Virtual Account",
  VIRTUAL_ACCOUNT_BSS: "BSS Virtual Account",
  VIRTUAL_ACCOUNT_SINARMAS: "Sinarmas Virtual Account",
  EMONEY_SHOPEE_PAY: "ShopeePay",
  EMONEY_SHOPEEPAY: "ShopeePay",
  EMONEY_OVO: "OVO",
  EMONEY_DANA: "DANA",
  EMONEY_DOKU: "DOKU e-Wallet",
  EMONEY_LINKAJA: "LinkAja",
  DIRECT_DEBIT_BRI: "BRI Direct Debit",
  CREDIT_CARD: "Kartu kredit",
  ONLINE_TO_OFFLINE_ALFA: "Alfamart",
  ONLINE_TO_OFFLINE_INDOMARET: "Indomaret",
});

const gates = [
  "MERCHANT_APPROVED",
  "DOKU_MERCHANT_APPROVED",
  "CATEGORY_APPROVED",
  "SHIPPING_APPROVED",
  "LEGAL_APPROVED",
  "OWNER_LIVE_APPROVAL",
];
const validStatus = new Set([
  "PENDING",
  "SUCCESS",
  "FAILED",
  "EXPIRED",
  "REFUNDED",
  "TIMEOUT",
  "REDIRECT",
]);

export function enabled(env) {
  return Object.fromEntries(
    (env.DOKU_METHODS || "")
      .split(",")
      .map((x) => x.trim())
      .filter((key) => Object.hasOwn(channels, key))
      .map((key) => [key, channels[key]]),
  );
}

function credentials(env) {
  return env.PAYMENT_MODE === "production"
    ? {
        client: env.DOKU_CLIENT_ID,
        secret: env.DOKU_SECRET_KEY,
      }
    : {
        client: env.DOKU_SANDBOX_CLIENT_ID,
        secret: env.DOKU_SANDBOX_SECRET_KEY,
      };
}

function hasCredentials(env) {
  const c = credentials(env);
  return !!c.client && !!c.secret;
}

export function live(env) {
  return (
    env.PAYMENT_MODE === "production" &&
    hasCredentials(env) &&
    gates.every((key) => env[key] === "true")
  );
}

export function sandbox(env) {
  return (
    env.PAYMENT_MODE === "sandbox" &&
    env.TEST_ELIGIBLE === "true" &&
    !!env.TEST_HOST &&
    !["zengaz.id", "www.zengaz.id"].includes(env.TEST_HOST) &&
    hasCredentials(env)
  );
}

function bytesToBase64(bytes) {
  let value = "";
  for (let i = 0; i < bytes.length; i += 0x8000)
    value += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(value);
}

async function digest(raw) {
  return bytesToBase64(
    new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(raw))),
  );
}

export async function bodyHash(raw) {
  return digest(raw);
}

async function hmac(secret, component) {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return "HMACSHA256=" +
    bytesToBase64(
      new Uint8Array(
        await crypto.subtle.sign("HMAC", key, encoder.encode(component)),
      ),
    );
}

function header(headers, name) {
  if (typeof headers?.get === "function") return headers.get(name) || "";
  const wanted = name.toLowerCase();
  return (
    Object.entries(headers || {}).find(([key]) => key.toLowerCase() === wanted)?.[1] ||
    ""
  );
}

function equal(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length)
    return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function requestComponent({ client, requestId, timestamp, target, bodyDigest }) {
  return [
    `Client-Id:${client}`,
    `Request-Id:${requestId}`,
    `Request-Timestamp:${timestamp}`,
    `Request-Target:${target}`,
    ...(bodyDigest ? [`Digest:${bodyDigest}`] : []),
  ].join("\n");
}

function responseComponent({
  client,
  requestId,
  timestamp,
  target,
  bodyDigest,
}) {
  return [
    `Client-Id:${client}`,
    `Request-Id:${requestId}`,
    `Response-Timestamp:${timestamp}`,
    `Request-Target:${target}`,
    ...(bodyDigest ? [`Digest:${bodyDigest}`] : []),
  ].join("\n");
}

function rootOf(data) {
  return data?.response || data || {};
}
function orderOf(data) {
  const root = rootOf(data);
  return root.order || data?.order || {};
}
function transactionOf(data) {
  const root = rootOf(data);
  return root.transaction || data?.transaction || {};
}
function paymentOf(data) {
  const root = rootOf(data);
  return root.payment || data?.payment || {};
}
function numberValue(x) {
  const n = Number(x);
  return Number.isSafeInteger(n) ? n : NaN;
}
function dokuPhone(value) {
  const phone = String(value || "").replace(/[^0-9+]/g, "");
  if (phone.startsWith("+62")) return "62" + phone.slice(3);
  if (phone.startsWith("0")) return "62" + phone.slice(1);
  return phone;
}
function messageOK(data) {
  const message = rootOf(data).message || data?.message;
  return (Array.isArray(message) ? message : [message])
    .some((x) => String(x).toUpperCase() === "SUCCESS");
}

export function normalize(data, invoice, expected) {
  const order = orderOf(data),
    transaction = transactionOf(data),
    payment = paymentOf(data),
    actualInvoice = String(order.invoice_number || ""),
    amount = numberValue(order.amount),
    currency = order.currency || "IDR",
    status = String(transaction.status || order.status || "").toUpperCase(),
    checkoutUrl = String(
      payment.url || payment.payment_url || rootOf(data).payment_url || "",
    ),
    transactionId = String(
      transaction.id ||
        transaction.transaction_id ||
        transaction.original_request_id ||
        "",
    );
  if (
    actualInvoice !== invoice ||
    currency !== "IDR" ||
    !Number.isSafeInteger(amount) ||
    (expected !== undefined && amount !== expected) ||
    !validStatus.has(status) ||
    !transactionId
  )
    throw Error("Invalid status");
  const mapped = {
    SUCCESS: "paid",
    PENDING: "pending",
    EXPIRED: "expired",
    FAILED: "pending",
    REFUNDED: "refunded",
    TIMEOUT: "pending",
    REDIRECT: "pending",
  }[status];
  return {
    op: "provider",
    invoice,
    transaction: transactionId,
    amount,
    status: mapped,
    provider_status: status,
    ...(checkoutUrl ? { url: checkoutUrl } : {}),
  };
}

export function provider(env) {
  const prod = env.PAYMENT_MODE === "production";
  if (prod ? !live(env) : !sandbox(env)) throw Error("Disabled");
  const { client, secret } = credentials(env);
  const base = prod ? "https://api.doku.com" : "https://api-sandbox.doku.com";
  const checkoutOrigin = prod
    ? "https://jokul.doku.com"
    : "https://sandbox.doku.com";
  const finish = "https://" + (prod ? "zengaz.id" : env.TEST_HOST) + "/pesanan/";

  async function request(target, method, body) {
    const requestId = crypto.randomUUID();
    const timestamp = new Date().toISOString();
    const raw = body === undefined ? "" : JSON.stringify(body);
    const bodyDigest = raw ? await digest(raw) : "";
    const signature = await hmac(
      secret,
      requestComponent({
        client,
        requestId,
        timestamp,
        target,
        bodyDigest,
      }),
    );
    const response = await fetch(base + target, {
      method,
      redirect: "error",
      signal: AbortSignal.timeout(10000),
      headers: {
        "Client-Id": client,
        "Request-Id": requestId,
        "Request-Timestamp": timestamp,
        Signature: signature,
        Accept: "application/json",
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      },
      body: body === undefined ? undefined : raw,
    });
    const responseRaw = await response.text();
    if (!response.ok) {
      const error = Error(response.status === 404 ? "Provider not found" : "Provider");
      error.code = response.status === 404 ? "PROVIDER_NOT_FOUND" : "PROVIDER";
      throw error;
    }
    const responseTimestamp = header(response.headers, "Response-Timestamp"),
      responseClient = header(response.headers, "Client-Id"),
      responseId = header(response.headers, "Request-Id"),
      responseSignature = header(response.headers, "Signature");
    const responseAge = Date.now() - Date.parse(responseTimestamp);
    if (
      !responseTimestamp ||
      !Number.isFinite(responseAge) ||
      Math.abs(responseAge) > 10 * 60 * 1000 ||
      responseClient !== client ||
      responseId !== requestId
    )
      throw Error("Provider response");
    const expected = await hmac(
      secret,
      responseComponent({
        client,
        requestId,
        timestamp: responseTimestamp,
        target,
        bodyDigest: method === "POST" ? await digest(responseRaw) : "",
      }),
    );
    if (!equal(expected, responseSignature)) throw Error("Provider response");
    let data;
    try {
      data = JSON.parse(responseRaw);
    } catch {
      throw Error("Provider response");
    }
    return data;
  }

  return {
    async verifyNotification({ body, headers, target = "/api/trade/notify" }) {
      const requestId = header(headers, "Request-Id"),
        timestamp = header(headers, "Request-Timestamp"),
        receivedClient = header(headers, "Client-Id"),
        receivedSignature = header(headers, "Signature");
      if (
        !body ||
        !requestId ||
        !timestamp ||
        receivedClient !== client ||
        !receivedSignature
      )
        return false;
      const age = Date.now() - Date.parse(timestamp);
      if (!Number.isFinite(age) || Math.abs(age) > 10 * 60 * 1000) return false;
      const expected = await hmac(
        secret,
        requestComponent({
          client,
          requestId,
          timestamp,
          target,
          bodyDigest: await digest(body),
        }),
      );
      return equal(expected, receivedSignature);
    },
    async create(t) {
      const invoice = String(t.invoice || "ZG" + t.number || "");
      if (!/^ZG[0-9]+$/.test(invoice) || !Number.isSafeInteger(t.total))
        throw Error("Invalid order");
      const minutes = Math.min(
        25,
        Math.floor((Date.parse(t.deadline) - Date.now()) / 60000) - 1,
      );
      if (!(minutes >= 1)) throw Error("Expired");
      const contact = t.contact || {};
      const lineItems = [
        ...(t.lines || []).map((line) => ({
          id: line.sku,
          name: line.name || line.sku,
          quantity: line.qty,
          price: line.unit,
          sku: line.sku,
        })),
        ...(t.shipping > 0
          ? [
              {
                id: "SHIPPING",
                name: t.service || "Shipping",
                quantity: 1,
                price: t.shipping,
                sku: "SHIPPING",
              },
            ]
          : []),
      ];
      if (
        lineItems.reduce((sum, line) => sum + line.price * line.quantity, 0) !==
        t.total
      )
        throw Error("Invalid order");
      const body = {
        order: {
          amount: t.total,
          invoice_number: invoice,
          currency: "IDR",
          callback_url: finish,
          callback_url_result: finish,
          language: "ID",
          auto_redirect: true,
          disable_retry_payment: false,
          line_items: lineItems,
        },
        payment: {
          payment_due_date: minutes,
          type: "SALE",
          payment_method_types: Object.keys(enabled(env)),
        },
        customer: {
          id: invoice,
          name: contact.name,
          email: contact.email,
          phone: dokuPhone(contact.phone),
          address: contact.address,
          postcode: contact.postcode,
          state: contact.province,
          city: contact.city,
          country: "ID",
        },
        shipping_address: {
          first_name: contact.name,
          address: contact.address,
          city: contact.city,
          postal_code: contact.postcode,
          phone: dokuPhone(contact.phone),
          country_code: "IDN",
        },
        billing_address: {
          first_name: contact.name,
          address: contact.address,
          city: contact.city,
          postal_code: contact.postcode,
          phone: dokuPhone(contact.phone),
          country_code: "IDN",
        },
      };
      const data = await request("/checkout/v1/payment", "POST", body),
        order = orderOf(data),
        payment = paymentOf(data),
        url = payment.url;
      if (
        !messageOK(data) ||
        String(order.invoice_number) !== invoice ||
        numberValue(order.amount) !== t.total ||
        (order.currency || "IDR") !== "IDR" ||
        !url
      )
        throw Error("Invalid provider response");
      const redirect = new URL(url);
      if (redirect.origin !== checkoutOrigin) throw Error("Unexpected host");
      return redirect.href;
    },
    async status(t) {
      const invoice = String(
        typeof t === "string" ? t : t.invoice || "ZG" + t.number || "",
      );
      const expected = typeof t === "object" ? t.total : undefined;
      if (!/^ZG[0-9]+$/.test(invoice)) throw Error("Invalid order");
      return normalize(
        await request("/orders/v1/status/" + encodeURIComponent(invoice), "GET"),
        invoice,
        expected,
      );
    },
  };
}
