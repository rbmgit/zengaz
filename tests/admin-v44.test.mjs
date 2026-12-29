import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const admin = fs.readFileSync("public/assets/admin.js", "utf8");
const build = fs.readFileSync("scripts/build.mjs", "utf8");

test("SEO workspace exposes a truthful Search Console readiness module", () => {
  assert.match(admin, /gsc:\s*["']Search Console["']/);
  assert.match(admin, /key === ["']gsc["']/);
  assert.match(admin, /function\s+searchConsole\s*\(/);
  assert.match(admin, /sitemap\.xml/);
  assert.match(admin, /Belum terhubung/);
});

test("SEO editor persists keyword mapping fields", () => {
  assert.match(admin, /field\("primary_keyword"/);
  assert.match(admin, /field\("keyword_cluster"/);
  assert.match(admin, /field\("search_intent"/);
});

test("generated admin route includes Search Console", () => {
  assert.match(build, /["']gsc["']/);
});

test("admin labels trade contacts and catalogue coverage truthfully", () => {
  assert.match(admin, /customers:\s*["']Kontak trade["']/);
  assert.match(admin, /Belum ada model customer/);
  assert.match(admin, /analytics:\s*["']Kualitas katalog["']/);
  assert.match(admin, /Bukan business analytics/);
});

test("inventory admin exposes the guarded owner opening batch", () => {
  assert.match(admin, /Inisialisasi stok awal · 37 × 1/);
  assert.match(admin, /initialize_opening_inventory/);
});

test("admin navigation is grouped without numerical prefixes", () => {
  assert.match(admin, /const navGroups\s*=\s*\[/);
  assert.match(admin, /OVERVIEW/);
  assert.match(admin, /PENJUALAN/);
  assert.match(admin, /KATALOG/);
  assert.match(admin, /PERSEDIAAN/);
  assert.match(admin, /PENGATURAN/);
  assert.doesNotMatch(admin, /String\(i \+ 1\)\.padStart/);
});

test("owner overview declares live commerce metrics", () => {
  assert.match(admin, /Total revenue/);
  assert.match(admin, /Revenue hari ini/);
  assert.match(admin, /Revenue bulan ini/);
  assert.match(admin, /Pending pembayaran/);
  assert.match(admin, /Pesanan perlu diproses/);
  assert.match(admin, /trades\.filter/);
});

test("owner admin exposes managed shipping and checkout controls", () => {
  assert.match(admin, /shipping:\s*["']Pengiriman & Checkout["']/);
  assert.match(admin, /function\s+shippingWorkspace\s*\(/);
  assert.match(admin, /manage_commerce/);
  assert.match(admin, /checkout_public/);
  assert.match(admin, /postcode_prefixes/);
  assert.match(admin, /payment_test_enabled/);
  assert.match(admin, /doku_verified_at/);
  assert.match(admin, /ownerTestTicket/);
  assert.match(admin, /ownerTestTicket \|\| \(ownerTestTicket = crypto\.randomUUID\(\)\)/);
});

test("payment admin exposes webhook and reconciliation monitoring", () => {
  assert.match(admin, /webhooks/);
  assert.match(admin, /reconciliations/);
  assert.match(admin, /webhooks\.slice/);
  assert.match(admin, /reconciliation|Rekonsiliasi/);
});
