import { gzipSync } from "node:zlib";
import fs from "node:fs";
const dir=process.argv.includes("--global")?"review":"dist";
const read = (f) => fs.readFileSync(dir+"/" + f, "utf8");
const assets = {};
for (let file of fs.readdirSync(dir+"/assets", { recursive: true })) {
  let f = file.split("\\").join("/");
  if (!/\.(webp|png|woff2)$/.test(f) || /-800.webp$/.test(f)) continue;
  let mime = f.endsWith("woff2")
    ? "font/woff2"
    : f.endsWith("png")
      ? "image/png"
      : "image/webp";
  assets["/assets/" + f] =
    "data:" +
    mime +
    ";base64," +
    fs.readFileSync(dir+"/assets/" + f).toString("base64");
}
fs.mkdirSync("previews", { recursive: true });
for (let mode of ["public", "admin"]) {
  let admin = mode === "admin",
    name = admin ? "admin" : "site",
    home = admin ? "/admin/" : "/",
    pages = {};
  for (let file of fs.readdirSync(dir, { recursive: true })) {
    let f = file.split("\\").join("/");
    if (!f.endsWith("index.html") || f.startsWith("admin/") !== admin) continue;
    pages["/" + f.slice(0, -10)] = read(f)
      .replace(/<link [^>]*>/g, "")
      .replace(/<script[^>]*src="\/assets\/[^>]+><\/script>/g, "");
  }
  let config = {
    pages,
    home,
    assets: Object.fromEntries(
      Object.entries(assets).filter(
        ([k]) =>
          !k.includes("-zoom") &&
          (!k.includes("/reset/") || k.endsWith("-512.webp")) &&
          (!admin ||
            k.includes("/g27/") || k.includes("-400") ||
            k.includes("logo") ||
            k.includes("woff2")),
      ),
    ),
    css: (read("assets/" + name + ".css")+(admin?"":read("assets/global27.css"))).replaceAll("?v=4.2.1",""),
    globalScript:admin?"":read("assets/global27.js"),
    catalog:admin&&dir==="review"?JSON.parse(read("local-global.json")):[],
    script:
      (admin ? "" : read("assets/checkout.js") + ";") +
      read("assets/" + name + ".js"),
    regionFiles: admin
      ? {}
      : Object.fromEntries(
          fs
            .readdirSync(dir+"/assets/regions")
            .filter((n) => n.endsWith(".json"))
            .map((n) => [
              n.split(".")[0],
              gzipSync(read("assets/regions/" + n)).toString("base64"),
            ]),
        ),
    seed: admin ? JSON.parse(fs.readFileSync("data/products.json")) : [],
  };
  function app({ pages, home, assets, css, script, seed, regionFiles, globalScript, catalog }) {
    let frame = document.querySelector("iframe");
    window.previewAssets = assets;
    window.previewSeed = seed; window.catalog=catalog;
    window.regionFiles = regionFiles;
    function show() {
      let [path, q = ""] = location.hash.slice(1).split("?");
      if (!Object.hasOwn(pages, path)) path = home;
      let doc = new DOMParser().parseFromString(pages[path], "text/html");
      let style = doc.createElement("style");
      style.textContent = css
        .replaceAll("/assets/barlow.woff2", assets["/assets/barlow.woff2"])
        .replaceAll("/assets/archivo.woff2", assets["/assets/archivo.woff2"]);
      doc.head.append(style);
      for (let el of doc.querySelectorAll("source")) {
        if (matchMedia(el.media).matches)
          el.parentNode.querySelector("img").src = el.getAttribute("srcset");
        el.remove();
      }
      for (const tree of [
        doc,
        ...Array.from(doc.querySelectorAll("template"), (t) => t.content),
      ])
        for (let el of tree.querySelectorAll("img,[data-src]")) {
          el.removeAttribute("srcset");
          for (let a of ["src","data-src"])if(el.hasAttribute(a))el.setAttribute(a,el.getAttribute(a).split("?")[0]);
          for (let attr of ["src", "data-src"])
            if (el.getAttribute(attr)?.includes("/reset/"))
              el.setAttribute(
                attr,
                assets[el.getAttribute(attr).replace("-256.", "-512.")],
              );
            else if (assets[el.getAttribute(attr)])
              el.setAttribute(attr, assets[el.getAttribute(attr)]);
        }
      let code = doc.createElement("script");
      window.route = path;
      window.query = q;
      code.type = "module";
      code.textContent =
        `window.previewPath=parent.route;window.previewQuery=parent.query;window.previewAssets=parent.previewAssets;window.previewSeed=parent.previewSeed;window.catalog=parent.catalog;
document.addEventListener('click',ev=>{let h=ev.target.closest('a')?.getAttribute('href');if(ev.defaultPrevented||ev.target.closest('[data-quick]')||ev.target.closest('.seek')&&document.querySelector('#products'))return;if(h?.startsWith('#')){ev.preventDefault();document.getElementById(h.slice(1))?.scrollIntoView();return}if(!h?.startsWith('/'))return;ev.preventDefault();if(h==='/'&&parent.route.startsWith('/admin/'))parent.location.href='public-preview.html';else if(h===parent.location.hash.slice(1))window.scrollTo(0,0);else parent.location.hash=h});` +
        script+(path.startsWith('/global-catalogue/')?';(()=>{'+globalScript+'})();':'');
      doc.body.append(code);
      frame.srcdoc = "<!doctype html>" + doc.documentElement.outerHTML;
    }
    addEventListener("hashchange", show);
    show();
  }
  fs.writeFileSync(
    "previews/" + mode + "-preview.html",
    `<!doctype html><html lang="id"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>${admin?"Admin":"Koleksi korek"} | ZENGAZ Indonesia · Pratinjau lokal</title><meta name="description" content="Pratinjau lokal ZENGAZ Indonesia. Transaksi dinonaktifkan."><style>body{margin:0}iframe{display:block;width:100%;height:100dvh;border:0}</style><iframe title="ZENGAZ"></iframe><script>(${app.toString()})(${JSON.stringify(config).replaceAll("<", "\\u003c")})</script></html>`,
  );
}
