import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { card } from "../src/storefront.mjs";

const css = fs.readFileSync("public/assets/site.css", "utf8");
const products = JSON.parse(fs.readFileSync("data/products.json", "utf8"));

function firstCard() {
  return card({
    ...products[0],
    images: products[0].images.map((image) => ({ ...image })),
  }, "h2");
}

test("product cards keep collection labels below the name and price row", () => {
  const html = firstCard();
  assert.match(html, /<div class="names"><h2 class="productName">Green Astronaut<\/h2><span>Rp195\.000<\/span><\/div><small>Graphic<\/small>/);
  assert.doesNotMatch(css, /\.tile > small\s*\{[^}]*margin-top:\s*-/s);
  assert.match(css, /\.tile > small\s*\{[^}]*margin-top:\s*\d+px/s);
});

test("product card names wrap without horizontal overflow", () => {
  assert.match(css, /\.productName\s*\{[^}]*overflow-wrap:\s*anywhere/s);
  assert.match(css, /\.names\s*\{[^}]*min-height:/s);
});

test("narrow product cards reserve the wrapped name and price rows", () => {
  assert.match(css, /@media \(max-width:\s*1150px\)\s*\{[\s\S]*?\.names\s*\{[^}]*min-height:\s*63px/s);
});
