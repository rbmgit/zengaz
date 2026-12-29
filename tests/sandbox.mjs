// Opt-in DOKU transport smoke test. Full checkout and webhook tests need staged application.
import { provider, enabled } from "../src/payment.mjs";
import fs from "node:fs";
const e = process.env;
if (
  e.PAYMENT_MODE !== "sandbox" ||
  e.TEST_ELIGIBLE !== "true" ||
  !e.DOKU_SANDBOX_CLIENT_ID ||
  !e.DOKU_SANDBOX_SECRET_KEY ||
  !e.TEST_HOST ||
  ["www.zengaz.id", "zengaz.id"].includes(e.TEST_HOST) ||
  e.RUN_SANDBOX !== "yes"
) {
  console.log("NOT EXECUTED — isolated DOKU sandbox configuration required");
  process.exit(2);
}
const p = JSON.parse(fs.readFileSync("data/products.json")).find(
  (x) => x.sku === e.SANDBOX_SKU,
);
if (!p || !Object.hasOwn(enabled(e), e.SANDBOX_METHOD))
  throw Error("Choose a sandbox SKU and enabled DOKU method");
const number = Date.now();
const url = await provider(e).create({
  number,
  total: p.price,
  deadline: new Date(Date.now() + 1800000),
  lines: [{ sku: p.sku, qty: 1, unit: p.price, name: p.name }],
  contact: {
    name: "DOKU Sandbox Fixture",
    email: "sandbox@example.invalid",
    phone: "08123456789",
    address: "Sandbox address",
    city: "Sandbox",
    province: "Sandbox",
    postcode: "12345",
  },
  shipping: 0,
});
console.log("PASS DOKU sandbox Checkout session creation only", new URL(url).hostname, number);
