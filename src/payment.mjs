export const channels = {
  other_qris: "QRIS",
  bca_va: "BCA Virtual Account",
  echannel: "Mandiri Bill Payment",
  bni_va: "BNI Virtual Account",
  bri_va: "BRI Virtual Account",
  permata_va: "Permata Virtual Account",
  cimb_va: "CIMB Virtual Account",
  bsi_va: "BSI Virtual Account",
  gopay: "GoPay",
  shopeepay: "ShopeePay",
};
export function enabled(env) {
  return Object.fromEntries(
    Object.entries(channels).filter(([key]) =>
      (env.MIDTRANS_METHODS || "")
        .split(",")
        .map((x) => x.trim())
        .includes(key),
    ),
  );
}
export function live(env) {
  return (
    env.PAYMENT_MODE === "production" &&
    !!env.MIDTRANS_PRODUCTION_KEY?.startsWith("Mid-server-") &&
    [
      "MERCHANT_APPROVED",
      "CATEGORY_APPROVED",
      "SHIPPING_APPROVED",
      "LEGAL_APPROVED",
      "OWNER_LIVE_APPROVAL",
    ].every((k) => env[k] === "true")
  );
}
const encoder = new TextEncoder();
export async function signatureOK(d, key) {
  if (
    !key ||
    !/^\d{3}$/.test(d.status_code) ||
    !/^[a-f0-9]{128}$/.test(d.signature_key)
  )
    return false;
  const expected = new Uint8Array(
    await crypto.subtle.digest(
      "SHA-512",
      encoder.encode(d.order_id + d.status_code + d.gross_amount + key),
    ),
  );
  let diff = 0;
  for (let i = 0; i < expected.length; i++)
    diff |= expected[i] ^ parseInt(d.signature_key.slice(i * 2, i * 2 + 2), 16);
  return diff === 0;
}
export function normalize(d, id) {
  if (
    d.order_id !== id ||
    d.currency !== "IDR" ||
    !/^\d{1,9}(\.00)?$/.test(d.gross_amount) ||
    !d.transaction_id
  )
    throw Error("Invalid status");
  const state = d.transaction_status;
  const paid =
    ["settlement", "capture"].includes(state) &&
    String(d.status_code) === "200" &&
    (d.fraud_status === "accept" ||
      (!d.fraud_status && state === "settlement"));
  return {
    op: "provider",
    id,
    transaction: d.transaction_id,
    amount: Number(d.gross_amount),
    status: paid
      ? "paid"
      : {
          expire: "expired",
          cancel: "cancelled",
          deny: "denied",
          pending: "pending",
          refund: "refunded",
          partial_refund: "refund_review",
          failure: "denied",
        }[state] || "review",
  };
}
export function provider(env) {
  const prod = live(env),
    key = prod ? env.MIDTRANS_PRODUCTION_KEY : env.MIDTRANS_SANDBOX_KEY;
  if (
    !prod &&
    (env.PAYMENT_MODE !== "sandbox" ||
      !key?.startsWith("SB-Mid-server-") ||
      env.TEST_ELIGIBLE !== "true")
  )
    throw Error("Disabled");
  const suffix = prod ? "midtrans.com" : "sandbox.midtrans.com",
    app = "https://app." + suffix;
  async function send(url, body) {
    const r = await fetch(url, {
      redirect: "error",
      signal: AbortSignal.timeout(10000),
      method: body ? "POST" : "GET",
      headers: {
        Authorization: "Basic " + btoa(key + ":"),
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!r.ok) throw Error("Provider");
    return r.json();
  }
  return {
    verify: (d) => signatureOK(d, key),
    async create(t) {
      if (!Object.hasOwn(enabled(env), t.method)) throw Error("Method");

      const minutes = Math.min(
        25,
        Math.floor((Date.parse(t.deadline) - Date.now()) / 60000) - 1,
      );
      if (!(minutes >= 1)) throw Error("Expired");
      const d = await send(app + "/snap/v1/transactions", {
        enabled_payments: [t.method],
        callbacks: {
          finish:
            "https://" + (prod ? "zengaz.id" : env.TEST_HOST) + "/pesanan/",
        },
        transaction_details: { order_id: t.id, gross_amount: t.total },
        expiry: { unit: "minutes", duration: minutes },
      });
      if (new URL(d.redirect_url).origin !== app)
        throw Error("Unexpected host");
      return d.redirect_url;
    },
    async status(id, expire = false) {
      const base = "https://api." + suffix + "/v2/" + encodeURIComponent(id);
      if (expire) await send(base + "/expire", {});
      return normalize(await send(base + "/status"), id);
    },
  };
}
