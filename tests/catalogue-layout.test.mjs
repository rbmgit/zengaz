import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { card } from "../src/storefront.mjs";
import { esc } from "../src/format.mjs";
import { render } from "../src/render.mjs";

const css = fs.readFileSync("public/assets/site.css", "utf8");
const products = JSON.parse(fs.readFileSync("data/products.json", "utf8"));

function firstCard() {
  return card(
    {
      ...products[0],
      images: products[0].images.map((image) => ({ ...image })),
    },
    "h2",
  );
}

function regex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

test("product cards keep collection label, name, and price in a vertical hierarchy", () => {
  const html = firstCard();
  assert.match(
    html,
    /<small class="collectionLabel">Graphic<\/small><div class="names"><h2 class="productName">Green Astronaut<\/h2><span>Rp195\.000<\/span><\/div>/,
  );
  assert.doesNotMatch(html, /<div class="names">[\s\S]*<\/div><small>/);
  assert.doesNotMatch(
    css,
    /\.collectionLabel\s*\{[^}]*margin-top:\s*-/s,
  );
  assert.doesNotMatch(css, /\.names\s*\{[^}]*margin-top:\s*-/s);
  assert.doesNotMatch(css, /\.names\s*\{[^}]*grid-template-columns/s);
  assert.match(css, /\.names span\s*\{[^}]*display:\s*block/s);
});

test("catalogue spacing does not change editorial row spacing", () => {
  assert.doesNotMatch(
    css,
    /\.grid\s*,\s*\.editorial\s*\{[^}]*gap:\s*24px\s+var\(--gap\)/s,
  );
  assert.match(css, /\.editorial\s*\{[^}]*gap:\s*var\(--gap\)/s);
  assert.match(css, /\.editorial\s*\{\s*gap:\s*8px\s*;/s);
});

test("product card names wrap without horizontal overflow", () => {
  assert.match(css, /\.productName\s*\{[^}]*overflow-wrap:\s*anywhere/s);
  assert.match(
    css,
    /\.productName\s*\{[^}]*min-height:\s*calc\(2 \* 1\.15em\)/s,
  );
});

test("sold-out products keep their product link and show a truthful label", () => {
  const html = card(
    { ...products[0], available: false, retail: false },
    "h2",
  );
  assert.match(html, /href="\/product\/[^"]+\/"/);
  assert.match(html, /Stok Habis/);
});

test("available stock is not mislabeled as sold out while checkout is gated", () => {
  const product = {
    ...products[0],
    available: true,
    checked: true,
    verification: "verified",
    price_status: "approved",
    retail: false,
  };
  const html = render(`/product/${product.slug}`, [product]);
  assert.doesNotMatch(html, /Stok Habis/);
  assert.match(html, /Pembelian online belum dibuka/);
});

test("all product cards use the new semantic order", () => {
  for (const product of products) {
    const html = card(product, "h2");
    const photoIndex = html.indexOf('class="photo');
    const labelIndex = html.indexOf('class="collectionLabel"');
    assert.ok(
      photoIndex >= 0 && labelIndex >= 0 && photoIndex < labelIndex,
      `${product.name}: product photography must precede collection label`,
    );
    assert.match(
      html,
      new RegExp(
        `<small class="collectionLabel">${regex(esc(product.collection))}<\\/small>[\\s\\S]*<h2 class="productName">${regex(esc(product.name))}<\\/h2>[\\s\\S]*<span>Rp`,
      ),
    );
  }
});
