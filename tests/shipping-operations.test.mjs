import test from "node:test";
import assert from "node:assert/strict";
import {
  quoteShipping,
  shippingReady,
  normalizeShippingConfig,
} from "../src/shipping.mjs";
import { flags, payload } from "../src/commerce.mjs";

const config = {
  checkout_public: false,
  shipping: [
    {
      id: "nationwide",
      name: "Indonesia",
      active: true,
      priority: 100,
      provinces: [],
      cities: [],
      districts: [],
      postcode_prefixes: [],
      sku_allowlist: [],
      collection_allowlist: ["Core"],
      sku_blocklist: ["ZG-9999"],
      rates: [
        {
          id: "regular",
          carrier: "JNE",
          service: "REG",
          flat_fee: 18000,
          per_unit_fee: 2000,
          free_over: 250000,
          min_units: 1,
          max_units: 10,
          priority: 10,
          active: true,
        },
      ],
    },
  ],
  products: {
    "ZG-0001": { collection: "Core", price: 100000 },
    "ZG-0002": { collection: "Limited", price: 100000 },
    "ZG-9999": { collection: "Core", price: 100000 },
  },
};

test("shipping quote selects a matching carrier rate and calculates unit fees", () => {
  const result = quoteShipping(config, {
    contact: { province: "Jawa Barat", city: "Bandung", district: "Coblong", postcode: "40132" },
    lines: [{ sku: "ZG-0001", qty: 2 }],
  });
  assert.deepEqual(result, {
    shipping: 22000,
    carrier: "JNE",
    service: "REG",
    zoneId: "nationwide",
  });
});

test("shipping quote applies free shipping threshold from authoritative product prices", () => {
  const result = quoteShipping(config, {
    contact: { postcode: "40132" },
    lines: [{ sku: "ZG-0001", qty: 3 }],
  });
  assert.equal(result.shipping, 0);
});

test("shipping quote rejects product and destination restrictions without a fallback", () => {
  assert.throws(
    () =>
      quoteShipping(config, {
        contact: { postcode: "40132" },
        lines: [{ sku: "ZG-0002", qty: 1 }],
      }),
    /Product restriction/,
  );
  assert.throws(
    () =>
      quoteShipping(
        {
          ...config,
          shipping: config.shipping.map((zone) => ({
            ...zone,
            provinces: ["Papua"],
          })),
        },
        { contact: { province: "Jawa Barat", postcode: "40132" }, lines: [{ sku: "ZG-0001", qty: 1 }] },
      ),
    /Destination/,
  );
});

test("shipping configuration readiness requires an active zone and active rate", () => {
  assert.equal(shippingReady(config), true);
  assert.equal(
    shippingReady({ ...config, shipping: config.shipping.map((z) => ({ ...z, rates: [] })) }),
    false,
  );
});

test("shipping config normalizes admin form values and drops invalid rates", () => {
  const normalized = normalizeShippingConfig({
    shipping: [
      {
        id: "z1",
        name: "Nationwide",
        active: true,
        provinces: "Jawa Barat, Jawa Tengah",
        rates: [
          {
            id: "r1",
            carrier: "JNE",
            service: "REG",
            flat_fee: "18000",
            per_unit_fee: "1000",
            min_units: "1",
            max_units: "10",
            active: true,
          },
          { id: "bad", carrier: "", service: "", flat_fee: -1, active: true },
        ],
      },
    ],
  });
  assert.deepEqual(normalized.shipping[0].provinces, ["Jawa Barat", "Jawa Tengah"]);
  assert.equal(normalized.shipping[0].rates.length, 1);
  assert.equal(normalized.shipping[0].rates[0].flat_fee, 18000);
});

test("managed commerce config controls public checkout without removing payment approvals", () => {
  const env = {
    PAYMENT_MODE: "production",
    DOKU_CLIENT_ID: "client",
    DOKU_SECRET_KEY: "secret",
    DOKU_METHODS: "VIRTUAL_ACCOUNT_BRI",
    DOKU_MERCHANT_APPROVED: "true",
    MERCHANT_APPROVED: "true",
    CATEGORY_APPROVED: "true",
    SHIPPING_APPROVED: "true",
    LEGAL_APPROVED: "true",
    OWNER_LIVE_APPROVAL: "true",
    PRIVACY_APPROVED: "true",
    SUPABASE_URL: "db",
    SUPABASE_SERVICE_ROLE_KEY: "key",
    TURNSTILE_SITE_KEY: "site",
    TURNSTILE_SECRET_KEY: "secret",
    TRADE_ACTOR: "actor",
  };
  const managed = { checkout_public: false, shipping_ready: true };
  assert.equal(flags(env, new URL("https://zengaz.id"), managed).payments, true);
  assert.equal(flags(env, new URL("https://zengaz.id"), managed).retail, false);
  assert.equal(
    flags(env, new URL("https://zengaz.id"), { ...managed, checkout_public: true }).retail,
    true,
  );
});

test("managed config outage fails closed instead of falling back to legacy shipping", () => {
  const env = { PAYMENT_MODE: "production", SHIPPING_LANES: "[]" };
  const managed = { unavailable: true };
  assert.equal(flags(env, new URL("https://zengaz.id"), managed).retail, false);
  assert.throws(
    () =>
      payload(
        {
          ticket: "11111111-1111-4111-8111-111111111111",
          consent: "on",
          name: "Owner Test",
          phone: "08123456789",
          email: "owner@example.invalid",
          address: "Jalan Test 1",
          postcode: "40132",
          lines: [{ sku: "ZG-0001", qty: 1 }],
          expected: 100000,
        },
        "order",
        env,
        managed,
      ),
    /configuration unavailable/,
  );
});

test("managed shipping replaces restrictive postcode JSON for authoritative payload calculation", () => {
  const env = { PAYMENT_MODE: "production" };
  const managed = {
    shipping: [
      {
        id: "nationwide",
        name: "Nationwide",
        active: true,
        priority: 1,
        provinces: [],
        cities: [],
        districts: [],
        postcode_prefixes: [],
        sku_allowlist: [],
        collection_allowlist: [],
        sku_blocklist: [],
        rates: [{ id: "reg", carrier: "JNE", service: "REG", flat_fee: 18000, per_unit_fee: 0, min_units: 1, max_units: 10, active: true }],
      },
    ],
    products: { "ZG-0001": { collection: "Core", price: 100000 } },
  };
  const result = payload(
    {
      ticket: "11111111-1111-4111-8111-111111111111",
      consent: "on",
      name: "Owner Test",
      phone: "08123456789",
      email: "owner@example.invalid",
      address: "Jalan Test 1",
      province: "Jawa Barat",
      city: "Bandung",
      district: "Coblong",
      postcode: "40132",
      lines: [{ sku: "ZG-0001", qty: 1 }],
      expected: 118000,
    },
    "order",
    env,
    managed,
  );
  assert.equal(result.op, "order");
  assert.equal(result.shipping, 18000);
  assert.equal(result.service, "REG");
});

test("quote intake does not require a retail shipping lane", () => {
  const result = payload(
    {
      ticket: "11111111-1111-4111-8111-111111111111",
      consent: "on",
      email: "owner@example.invalid",
      postcode: "40132",
      lines: [{ sku: "ZG-0001", qty: 1 }],
    },
    "quote",
    {},
  );
  assert.equal(result.shipping, 0);
});
