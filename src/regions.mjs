import index from "./region-index.mjs";
// Bind the submitted village code to an immutable tree. Trust neither labels nor the client postcode.
export async function region(env, origin, b) {
  const code = b.villageCode;
  if (typeof code !== "string" || !/^\d\d\.\d\d\.\d\d\.\d{4}$/.test(code))
    throw Error("Village");
  const province = code.slice(0, 2);
  const entry = index[province];
  if (!entry || b.province !== entry[0]) throw Error("Province");
  const r = await env.ASSETS.fetch(
    new Request(new URL("/assets/regions/" + province + ".json", origin)),
  );
  if (!r.ok) throw Error("Dataset");
  const bytes = await r.arrayBuffer();
  const digest = Array.from(
    new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
    (n) => n.toString(16).padStart(2, "0"),
  ).join("");
  if (digest !== entry[1]) throw Error("Dataset revision");
  const tree = JSON.parse(new TextDecoder().decode(bytes));
  let parent = province;
  for (const [end, label] of [
    [5, "city"],
    [8, "district"],
    [13, "village"],
  ]) {
    const row = tree[parent]?.find(([id]) => id === code.slice(0, end));
    if (!row || b[label] !== row[1] || (end === 13 && row[2] !== b.postcode))
      throw Error("Region mismatch");
    parent = row[0];
  }
}
