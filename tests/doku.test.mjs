import test from "node:test";
import assert from "node:assert/strict";
import { createHash, createHmac, randomUUID } from "node:crypto";
import { provider, normalize, enabled, live } from "../src/payment.mjs";
import { commerce, flags } from "../src/commerce.mjs";

const secret = "doku-secret-fixture";
const client = "DOKU-CLIENT-FIXTURE";
const invoice = "ZG12345";
const base = {
  PAYMENT_MODE: "sandbox",
  TEST_ELIGIBLE: "true",
  TEST_HOST: "stage.invalid",
  DOKU_SANDBOX_CLIENT_ID: client,
  DOKU_SANDBOX_SECRET_KEY: secret,
  DOKU_METHODS: "VIRTUAL_ACCOUNT_BCA,EMONEY_SHOPEE_PAY",
};
const b64 = (bytes) => Buffer.from(bytes).toString("base64");
const digest = (raw) =>
  b64(createHash("sha256").update(raw).digest());
const requestSignature = ({ id, timestamp, target, body }) =>
  "HMACSHA256=" +
  b64(
    createHmac("sha256", secret)
      .update(
        [
          `Client-Id:${client}`,
          `Request-Id:${id}`,
          `Request-Timestamp:${timestamp}`,
          `Request-Target:${target}`,
          `Digest:${digest(body)}`,
        ].join("\n"),
      )
      .digest(),
  );
const responseSignature = ({ id, timestamp, target, body }) =>
  "HMACSHA256=" +
  b64(
    createHmac("sha256", secret)
      .update(
        [
          `Client-Id:${client}`,
          `Request-Id:${id}`,
          `Response-Timestamp:${timestamp}`,
          `Request-Target:${target}`,
          ...(body ? [`Digest:${digest(body)}`] : []),
        ].join("\n"),
      )
      .digest(),
  );
function signedResponse(body, request, target, method = "POST") {
  const raw = JSON.stringify(body);
  const timestamp = new Date().toISOString();
  return new Response(raw, {
    headers: {
      "Content-Type": "application/json",
      "Client-Id": client,
      "Request-Id": request.id,
      "Response-Timestamp": timestamp,
      Signature: responseSignature({
        id: request.id,
        timestamp,
        target,
        body: method === "POST" ? raw : "",
      }),
    },
  });
}

test("DOKU channels use the explicit approved allowlist", () => {
  assert.deepEqual(Object.keys(enabled(base)), [
    "VIRTUAL_ACCOUNT_BCA",
    "EMONEY_SHOPEE_PAY",
  ]);
  assert.deepEqual(enabled({ ...base, DOKU_METHODS: "QRIS,UNKNOWN" }), {
    QRIS: "QRIS",
  });
  assert.deepEqual(
    enabled({
      ...base,
      DOKU_METHODS:
        "VIRTUAL_ACCOUNT_BSS,VIRTUAL_ACCOUNT_SINARMAS",
    }),
    {
      VIRTUAL_ACCOUNT_BSS: "BSS Virtual Account",
      VIRTUAL_ACCOUNT_SINARMAS: "Sinarmas Virtual Account",
    },
  );
});

test("DOKU Checkout create signs the documented request and validates the signed response", async (t) => {
  let request;
  t.mock.method(globalThis, "fetch", async (url, options) => {
    request = {
      url,
      id: options.headers["Request-Id"],
      timestamp: options.headers["Request-Timestamp"],
      target: new URL(url).pathname,
      body: options.body,
      signature: options.headers.Signature,
    };
    const response = {
      message: ["SUCCESS"],
      response: {
        order: { invoice_number: invoice, amount: 370100, currency: "IDR" },
        payment: { url: "https://sandbox.doku.com/checkout-link-v2/fixture" },
      },
    };
    return signedResponse(response, request, request.target);
  });
  const url = await provider(base).create({
    invoice,
    number: 12345,
    total: 370100,
    deadline: new Date(Date.now() + 28 * 60 * 1000),
    lines: [{ sku: "ZG-0006", qty: 2, unit: 185000, name: "Fixture" }],
    contact: {
      name: "Test Customer",
      email: "test@example.invalid",
      phone: "08123456789",
      address: "Jalan Test 1",
      city: "Tegal",
      province: "Jawa Tengah",
      postcode: "52411",
    },
    service: "Fixture",
    shipping: 100,
  });
  assert.equal(url, "https://sandbox.doku.com/checkout-link-v2/fixture");
  assert.equal(request.url, "https://api-sandbox.doku.com/checkout/v1/payment");
  assert.equal(request.signature, requestSignature(request));
  const body = JSON.parse(request.body);
  assert.equal(body.order.invoice_number, invoice);
  assert.equal(body.order.amount, 370100);
  assert.equal(body.customer.id, invoice);
  assert.equal(body.customer.phone, "628123456789");
  assert.deepEqual(body.payment.payment_due_date, 25);
  assert.deepEqual(body.payment.payment_method_types, [
    "VIRTUAL_ACCOUNT_BCA",
    "EMONEY_SHOPEE_PAY",
  ]);
  assert.equal(body.shipping_address.postal_code, "52411");
  assert.equal(body.shipping_address.country_code, "IDN");
  assert.equal(body.billing_address.postal_code, "52411");
});

test("DOKU status maps only SUCCESS to paid and validates amount, invoice, and currency", async (t) => {
  let request;
  t.mock.method(globalThis, "fetch", async (url, options) => {
    request = {
      id: options.headers["Request-Id"],
      timestamp: options.headers["Request-Timestamp"],
      target: new URL(url).pathname,
    };
    return signedResponse(
      {
        message: ["SUCCESS"],
        response: {
          order: { invoice_number: invoice, amount: 370100, currency: "IDR" },
          transaction: { status: "SUCCESS", transaction_id: "DOKU-TXN-1" },
        },
      },
      request,
      request.target,
      "GET",
    );
  });
  const event = await provider(base).status({
    invoice,
    total: 370100,
  });
  assert.deepEqual(event, {
    op: "provider",
    invoice,
    transaction: "DOKU-TXN-1",
    amount: 370100,
    status: "paid",
    provider_status: "SUCCESS",
  });
  assert.equal(request.target, "/orders/v1/status/" + invoice);
  assert.equal(
    normalize(
      {
        order: { invoice_number: invoice, amount: 370100, currency: "IDR" },
        transaction: { status: "PENDING", transaction_id: "DOKU-TXN-1" },
      },
      invoice,
    ).status,
    "pending",
  );
  assert.equal(
    normalize(
      {
        order: { invoice_number: invoice, amount: 370100, currency: "IDR" },
        transaction: { status: "FAILED", transaction_id: "DOKU-TXN-1" },
      },
      invoice,
      370100,
    ).status,
    "pending",
  );
  assert.throws(() =>
    normalize(
      {
        order: { invoice_number: invoice, amount: 1, currency: "IDR" },
        transaction: { status: "SUCCESS", transaction_id: "DOKU-TXN-1" },
      },
      invoice,
      370100,
    ),
  );
});

test("DOKU notification HMAC rejects tampering and production remains gated", async () => {
  const p = provider({
    ...base,
    PAYMENT_MODE: "production",
    DOKU_CLIENT_ID: client,
    DOKU_SECRET_KEY: secret,
    MERCHANT_APPROVED: "true",
    DOKU_MERCHANT_APPROVED: "true",
    CATEGORY_APPROVED: "true",
    SHIPPING_APPROVED: "true",
    LEGAL_APPROVED: "true",
    OWNER_LIVE_APPROVAL: "true",
    PRIVACY_APPROVED: "true",
  });
  const body = JSON.stringify({
    order: { invoice_number: invoice, amount: 370100, currency: "IDR" },
    transaction: { status: "SUCCESS", transaction_id: randomUUID() },
  });
  const requestId = randomUUID();
  const timestamp = new Date().toISOString();
  const headers = {
    "Client-Id": client,
    "Request-Id": requestId,
    "Request-Timestamp": timestamp,
    Signature: requestSignature({
      id: requestId,
      timestamp,
      target: "/api/trade/notify",
      body,
    }),
  };
  assert.equal(
    await p.verifyNotification({
      body,
      headers,
      target: "/api/trade/notify",
    }),
    true,
  );
  assert.equal(
    await p.verifyNotification({
      body: body.replace("370100", "1"),
      headers,
      target: "/api/trade/notify",
    }),
    false,
  );
  assert.equal(
    live({
      ...base,
      PAYMENT_MODE: "production",
      DOKU_CLIENT_ID: client,
      DOKU_SECRET_KEY: secret,
      MERCHANT_APPROVED: "true",
      DOKU_MERCHANT_APPROVED: "false",
      CATEGORY_APPROVED: "true",
      SHIPPING_APPROVED: "true",
      LEGAL_APPROVED: "true",
      OWNER_LIVE_APPROVAL: "true",
    }),
    false,
  );
  assert.equal(
    flags({ ...base, DOKU_SANDBOX_CLIENT_ID: "", DOKU_SANDBOX_SECRET_KEY: "" }, new URL("https://stage.invalid")).payments,
    false,
  );
});

test("commerce notification verifies raw HMAC, queues a candidate, and sends an idempotent event", async (t) => {
  const requestId = randomUUID();
  const transactionId = randomUUID();
  const timestamp = new Date().toISOString();
  const body = JSON.stringify({
    order: { invoice_number: invoice, amount: 370100, currency: "IDR" },
    transaction: { status: "SUCCESS", transaction_id: transactionId },
  });
  const events = [];
  t.mock.method(globalThis, "fetch", async (url, options) => {
    const parsed = new URL(url);
    if (parsed.hostname === "api-sandbox.doku.com") {
      const response = {
        message: ["SUCCESS"],
        response: {
          order: { invoice_number: invoice, amount: 370100, currency: "IDR" },
          transaction: { status: "SUCCESS", transaction_id: transactionId },
        },
      };
      const request = {
        id: options.headers["Request-Id"],
        target: parsed.pathname,
      };
      return signedResponse(response, request, request.target, "GET");
    }
    if (parsed.pathname === "/rest/v1/rpc/service_trade") {
      events.push(JSON.parse(options.body).d);
      return Response.json({});
    }
    throw Error("unexpected fixture URL");
  });
  const env = {
    ...base,
    TRADE_ACTOR: randomUUID(),
    SUPABASE_URL: "https://db.invalid",
    SUPABASE_SERVICE_ROLE_KEY: "service-fixture",
    TURNSTILE_SITE_KEY: "site",
    TURNSTILE_SECRET_KEY: "turnstile",
    PRIVACY_APPROVED: "true",
    SHIPPING_LANES: "[]",
  };
  const response = await commerce(
    new Request("https://stage.invalid/api/trade/notify", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Client-Id": client,
        "Request-Id": requestId,
        "Request-Timestamp": timestamp,
        Signature: requestSignature({
          id: requestId,
          timestamp,
          target: "/api/trade/notify",
          body,
        }),
      },
      body,
    }),
    env,
    "notify",
  );
  assert.equal(response.status, 200);
  assert.equal(events.length, 1);
  assert.equal((await response.json()).queued, true);
  assert.equal(events[0].op, "notification");
  assert.equal(events[0].invoice, invoice);
  assert.equal(events[0].status, "paid");
  assert.equal(events[0].request_id, requestId);
});

test("commerce sweep rechecks queued DOKU notifications and marks reconciliation", async (t) => {
  const notificationId = randomUUID();
  const transactionId = randomUUID();
  const events = [];
  t.mock.method(globalThis, "fetch", async (url, options) => {
    const parsed = new URL(url);
    if (parsed.hostname === "api-sandbox.doku.com") {
      const response = {
        message: ["SUCCESS"],
        response: {
          order: { invoice_number: invoice, amount: 370100, currency: "IDR" },
          transaction: { status: "SUCCESS", transaction_id: transactionId },
        },
      };
      const request = {
        id: options.headers["Request-Id"],
        target: parsed.pathname,
      };
      return signedResponse(response, request, request.target, "GET");
    }
    if (parsed.pathname === "/rest/v1/rpc/service_trade") {
      const event = JSON.parse(options.body).d;
      events.push(event);
      return Response.json(
        event.op === "sweep"
          ? {
              notifications: [
                {
                  request_id: notificationId,
                  invoice,
                  amount: 370100,
                  body_hash: "fixture-hash",
                },
              ],
            }
          : {},
      );
    }
    throw Error("unexpected fixture URL");
  });
  const env = {
    ...base,
    JOB_TOKEN: "job-fixture",
    TRADE_ACTOR: randomUUID(),
    SUPABASE_URL: "https://db.invalid",
    SUPABASE_SERVICE_ROLE_KEY: "service-fixture",
    TURNSTILE_SITE_KEY: "site",
    TURNSTILE_SECRET_KEY: "turnstile",
    PRIVACY_APPROVED: "true",
    SHIPPING_LANES: "[]",
  };
  const response = await commerce(
    new Request("https://stage.invalid/api/trade/sweep", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        authorization: "Bearer job-fixture",
      },
      body: "{}",
    }),
    env,
    "sweep",
  );
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true, reconciled: 1 });
  assert.equal(events.length, 2);
  assert.equal(events[1].request_id, notificationId);
  assert.equal(events[1].reconcile, "true");
  assert.equal(events[1].status, "paid");
});
