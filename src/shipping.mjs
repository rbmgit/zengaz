const textList = (value) => {
  if (Array.isArray(value))
    return value.map((x) => String(x).trim()).filter(Boolean);
  return String(value || "")
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
};
const lower = (value) => String(value || "").trim().toLowerCase();
const matches = (values, value) =>
  !values.length || values.some((x) => lower(x) === lower(value));
const matchesPrefix = (values, value) =>
  !values.length || values.some((x) => String(value || "").startsWith(String(x)));

function validRate(rate) {
  return (
    rate &&
    String(rate.carrier || "").trim() &&
    String(rate.service || "").trim() &&
    Number.isSafeInteger(Number(rate.flat_fee)) &&
    Number(rate.flat_fee) >= 0 &&
    Number.isSafeInteger(Number(rate.per_unit_fee ?? 0)) &&
    Number(rate.per_unit_fee ?? 0) >= 0 &&
    Number.isSafeInteger(Number(rate.min_units ?? 1)) &&
    Number(rate.min_units ?? 1) >= 1 &&
    Number.isSafeInteger(Number(rate.max_units ?? 999)) &&
    Number(rate.max_units ?? 999) >= Number(rate.min_units ?? 1)
  );
}

export function normalizeShippingConfig(input = {}) {
  const shipping = Array.isArray(input.shipping) ? input.shipping : [];
  return {
    ...input,
    shipping: shipping.map((zone) => ({
      ...zone,
      id: String(zone.id || crypto.randomUUID()),
      name: String(zone.name || "").trim(),
      active: zone.active !== false,
      priority: Number.isSafeInteger(Number(zone.priority)) ? Number(zone.priority) : 100,
      provinces: textList(zone.provinces),
      cities: textList(zone.cities),
      districts: textList(zone.districts),
      postcode_prefixes: textList(zone.postcode_prefixes),
      sku_allowlist: textList(zone.sku_allowlist),
      collection_allowlist: textList(zone.collection_allowlist),
      sku_blocklist: textList(zone.sku_blocklist),
      rates: (Array.isArray(zone.rates) ? zone.rates : [])
        .map((rate) => ({
          ...rate,
          id: String(rate.id || crypto.randomUUID()),
          carrier: String(rate.carrier || "").trim(),
          service: String(rate.service || "").trim(),
          flat_fee: Number(rate.flat_fee),
          per_unit_fee: Number(rate.per_unit_fee ?? 0),
          free_over:
            rate.free_over === "" || rate.free_over == null
              ? null
              : Number(rate.free_over),
          min_units: Number(rate.min_units ?? 1),
          max_units: Number(rate.max_units ?? 999),
          priority: Number(rate.priority ?? 100),
          active: rate.active !== false,
        }))
        .filter(validRate),
    })),
  };
}

export function shippingReady(input = {}) {
  return normalizeShippingConfig(input).shipping.some(
    (zone) => zone.active && zone.rates.some((rate) => rate.active),
  );
}

function matchesZone(zone, contact) {
  return (
    zone.active &&
    matches(zone.provinces, contact.province) &&
    matches(zone.cities, contact.city) &&
    matches(zone.districts, contact.district) &&
    matchesPrefix(zone.postcode_prefixes, contact.postcode)
  );
}

function allowedProduct(zone, line, products) {
  if (zone.sku_blocklist.includes(line.sku)) return false;
  if (zone.sku_allowlist.length && !zone.sku_allowlist.includes(line.sku)) return false;
  const product = products?.[line.sku] || {};
  if (
    zone.collection_allowlist.length &&
    !zone.collection_allowlist.some((x) => lower(x) === lower(product.collection))
  )
    return false;
  return true;
}

export function quoteShipping(input, { contact = {}, lines = [] } = {}) {
  const config = normalizeShippingConfig(input);
  const products = config.products || {};
  const zones = config.shipping
    .filter((zone) => matchesZone(zone, contact))
    .sort((a, b) => a.priority - b.priority);
  if (!zones.length) throw Error("Destination");
  const zone = zones.find((candidate) =>
    lines.every((line) => allowedProduct(candidate, line, products)),
  );
  if (!zone) throw Error("Product restriction");
  const units = lines.reduce((sum, line) => sum + line.qty, 0);
  const subtotal = lines.reduce(
    (sum, line) => sum + Number(products[line.sku]?.price || 0) * line.qty,
    0,
  );
  const rate = zone.rates
    .filter(
      (candidate) =>
        candidate.active &&
        units >= candidate.min_units &&
        units <= candidate.max_units,
    )
    .sort((a, b) => a.priority - b.priority)[0];
  if (!rate) throw Error("Service unavailable");
  const free = rate.free_over != null && subtotal >= rate.free_over;
  return {
    shipping: free ? 0 : rate.flat_fee + rate.per_unit_fee * units,
    carrier: rate.carrier,
    service: rate.service,
    zoneId: zone.id,
  };
}
