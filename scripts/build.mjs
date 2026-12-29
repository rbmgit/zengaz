import { display } from "../src/content.mjs";
import { privatePaths } from "../src/basket.mjs";
import { transformSync } from "esbuild";
import fs from "node:fs";
import path from "node:path";
import { render, routes, sitemap, layout } from "../src/render.mjs";
const ps = JSON.parse(fs.readFileSync("data/products.json"));
fs.rmSync("dist", { recursive: true, force: true });
fs.cpSync("public", "dist", { recursive: true });
// Collapse formatting whitespace in the two static stylesheets.
for (const key of ["admin", "site"]) {
  const filename = "dist/assets/" + key + ".css";
  const css = fs
    .readFileSync(filename, "utf8")
    .split("\n")
    .map((x) => x.trim())
    .join(" ")
    .replace(/\s*([{};,])\s*/g, "$1");
  fs.writeFileSync(filename, css);
}
// Leave the audited admin bundle untouched.
for (const js of ["dist/assets/site.js", "dist/assets/checkout.js"]) {
  fs.writeFileSync(
    js,
    transformSync(fs.readFileSync(js, "utf8"), {
      minify: true,
      target: "es2021",
      charset: "utf8",
    }).code,
  );
}
for (const p of ps)
  display(p).images.forEach((x, i) =>
    fs.copyFileSync("public" + p.images[i].src, "dist" + x.src),
  );
for (const p of [...routes(ps), ...privatePaths]) {
  const f = path.join("dist", p, "index.html");
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, render(p, ps));
}
fs.writeFileSync("dist/sitemap.xml", sitemap(ps));
fs.writeFileSync(
  "dist/robots.txt",
  "User-agent: *\nAllow: /\nSitemap: https://zengaz.id/sitemap.xml\n",
);
fs.writeFileSync(
  "dist/404.html",
  layout(
    "Halaman tidak ditemukan",
    '<section class="page"><h1>404.</h1><p>Halaman tidak ditemukan.</p><a class="button" href="/collections/">Lihat koleksi</a></section>',
    "/404",
    { noindex: true },
  ),
);
fs.mkdirSync("dist/admin", { recursive: true });
let a = fs.readFileSync("src/admin.html", "utf8");
for (const r of [
  "",
  "products",
  "global",
  "collections",
  "inventory",
  "stock-movements",
  "media",
  "partnerships",
  "analytics",
  "users",
  "settings",
  "audit-logs",
  "stocktake",
  "verification",
  "seo",
  "gsc",
  "editorial",
  "orders",
  "payments",
  "quotes",
  "customers",
]) {
  let dir = path.join("dist/admin", r);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(dir + "/index.html", a);
}
console.log("Built", routes(ps).length, "public routes + admin");
