// Opt-in provider transport smoke test. Full checkout and webhook tests need the staged application.
import { provider, enabled } from "../src/payment.mjs";
import fs from "node:fs";
const e = process.env;
if (
  e.PAYMENT_MODE !== "sandbox" ||
  e.TEST_ELIGIBLE !== "true" ||
  !e.MIDTRANS_SANDBOX_KEY?.startsWith("SB-Mid-server-") ||
  !e.TEST_HOST ||
  ["www.zengaz.id", "zengaz.id"].includes(e.TEST_HOST) ||
  e.RUN_SANDBOX !== "yes"
) {
  console.log("NOT EXECUTED — isolated sandbox configuration required");
  process.exit(2);
}
const p = JSON.parse(fs.readFileSync("data/products.json")).find(
  (x) => x.sku === e.SANDBOX_SKU,
);
if (!p || !Object.hasOwn(enabled(e), e.SANDBOX_METHOD))
  throw Error("Choose a sandbox SKU and enabled method");
const id = crypto.randomUUID();
const url = await provider(e).create({
  id,
  method: e.SANDBOX_METHOD,
  total: p.price,
  deadline: new Date(Date.now() + 1800000),
});
console.log(
  "PASS sandbox Snap session creation only",
  new URL(url).hostname,
  id,
);
