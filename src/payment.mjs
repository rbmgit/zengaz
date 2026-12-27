// Provider boundary. Only the sandbox transport exists.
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
          refund: "refund_review",
        }[state] || "review",
  };
}
export function provider(env) {
  const key = env.MIDTRANS_SANDBOX_KEY;
  if (env.PAYMENT_MODE !== "sandbox" || !key?.startsWith("SB-Mid-server-"))
    throw Error("Disabled");
  async function send(url, body) {
    const r = await fetch(url, {
      redirect: "error",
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
      const minutes = Math.min(
        25,
        Math.floor((Date.parse(t.deadline) - Date.now()) / 60000) - 1,
      );
      if (!(minutes >= 1)) throw Error("Expired");
      const d = await send(
        "https://app.sandbox.midtrans.com/snap/v1/transactions",
        {
          transaction_details: { order_id: t.id, gross_amount: t.total },
          expiry: { unit: "minutes", duration: minutes },
        },
      );
      if (new URL(d.redirect_url).origin !== "https://app.sandbox.midtrans.com")
        throw Error("Unexpected host");
      return d.redirect_url;
    },
    async status(id, expire = false) {
      const base =
        "https://api.sandbox.midtrans.com/v2/" + encodeURIComponent(id);
      if (expire) await send(base + "/expire", {});
      return normalize(await send(base + "/status"), id);
    },
  };
}
