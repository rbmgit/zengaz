import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { guides } from "../src/content.mjs";
import { routes, render } from "../src/render.mjs";

const products = JSON.parse(fs.readFileSync("data/products.json", "utf8"));
const editorialSlugs = [
  "sejarah-zengaz",
  "zengaz-worldwide",
  "filosofi-desain",
  "inovasi-teknologi",
  "koleksi-desain",
  "identifikasi-model",
  "kolaborasi-internasional",
  "sustainability-zengaz",
];

test("brand knowledge guides are distinct, routed, and renderable", () => {
  const found = editorialSlugs.map((slug) => guides.find((guide) => guide.slug === slug));
  assert.ok(found.every(Boolean));
  assert.equal(new Set(found.map((guide) => guide.slug)).size, editorialSlugs.length);
  for (const guide of found) {
    assert.ok(guide.title.length > 20);
    assert.ok(guide.body.length > 240);
    assert.ok(guide.source.startsWith("https://"));
    const route = "/panduan/" + guide.slug;
    assert.ok(routes(products).includes(route));
    assert.match(render(route, products), new RegExp(`<h1>${guide.title.replace(/[.*+?^${}()|[\\]\\\\]/g, "\\\\$&")}`));
  }
});
