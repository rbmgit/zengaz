import { icons as I } from "./icons.mjs";
import { esc as e, rup, slug } from "./format.mjs";
const brand = "/assets/images/brand/",
  reset = "/assets/images/reset/",
  assetVersion = "4.2.1",
  ig = "https://www.instagram.com/zengaz.id/";
const asset = (x) =>
  x + (x.includes("?") ? "&" : "?") + "v=" + assetVersion;
const logo = (white) =>
  `<a class="logo" href="/"><img width="202" height="36" src="${asset(brand + "logo" + (white ? "-white" : "") + ".png")}" alt="ZENGAZ"><span>INDONESIA</span></a>`;
const close = `<button class="close" type="button" aria-label="Tutup">${I.close}</button>`;
const nav = `<a href="/collections/">Koleksi</a><a href="/lookbook/">Lookbook</a><a href="/partnership/">Kemitraan</a>`;
export const header = `<a class="skip" href="#main">Lewati navigasi</a><header id="top">${logo(false)}<nav aria-label="Utama">${nav}</nav>
<div class="tools"><a href="/collections/?search=1" class="seek" aria-label="Cari desain">${I.search}<span>Cari desain</span></a>
<a class="bag" href="/keranjang/" aria-label="Keranjang"><svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M4 7h16l1 15H3L4 7ZM8 10V6a4 4 0 0 1 8 0v4"/></svg><span id="bagCount">0</span></a><a class="ig" href="${ig}" aria-label="Instagram ZENGAZ Indonesia">${I.ig}</a>
<button id="menu" class="hamburger" aria-haspopup="dialog" aria-controls="nav" aria-label="Buka menu">${I.menu}</button></div></header>
<dialog id="nav" aria-label="Navigasi"><div class="heading">Menu ${close}</div><nav>${nav}<a href="/pesanan/">Lacak pesanan</a><a href="/penawaran/">Daftar grosir</a><a href="/about/">Tentang ZENGAZ</a><a href="/contact/">Kontak</a><a href="${ig}">@zengaz.id ${I.out}</a></nav></dialog>`;
export const footer = `<footer id="kontak">
<div id="kemitraan"><h2><a href="/partnership/">KEMITRAAN</a></h2><p>Tertarik menghadirkan ZENGAZ di tokomu?</p><a href="${ig}">Hubungi kami di Instagram ${I.out}</a></div>
<div class="foot">${logo(true)}<nav aria-label="Informasi"><a href="/collections/">Koleksi</a><a href="/lookbook/">Lookbook</a><a href="/about/" id="tentang">Tentang ZENGAZ</a><a href="/contact/">Kontak</a><a href="/safety/">Keselamatan</a></nav>
<a href="#top" class="top" aria-label="Kembali ke atas">${I.up}</a></div>
<div class="legal"><span>© ZENGAZ Indonesia</span><div><a href="/pesanan/">Lacak pesanan</a><a href="/panduan/">Panduan</a><a href="/privacy/">Privasi</a><a href="/terms/">Ketentuan</a><a href="https://zengaz.com/">ZENGAZ Global ↗</a></div><span>Khusus dewasa. Jauhkan dari jangkauan anak-anak.</span></div>
</footer>`;

const sku = (n) => (n === 37 ? "CL-" : "ZG-") + String(n).padStart(4, "0");
const groupList = (ps) => [...new Set(ps.map((p) => p.collection))];
const design = (ps, n) => ps.find((p) => p.sku === sku(n));
const product = (p) => "/product/" + e(p.slug) + "/";
const classFor = (i) =>
  "pic-" +
  Number(
    i.src.match(/products\/(?:zengaz-[a-z0-9-]+-)?([0-9]+)\.webp$/)?.[1] || 0,
  );
export function img(i, p, main = false, alternate = false, priority = false) {
  const sizes = main
    ? "(max-width:700px) 92vw, 44vw"
    : "(max-width:700px) 45vw, (max-width:1090px) 32vw, 23vw";
  return `<img ${main ? 'id="mainPhoto" fetchpriority="high"' : priority ? 'fetchpriority="high"' : 'loading="lazy"'} src="${e(asset(i.src))}" ${alternate ? 'fetchpriority="low"' : ""} ${i.thumb && i.standard ? `srcset="${e(asset(i.thumb))} 400w, ${e(asset(i.standard))} 800w" sizes="${sizes}"` : ""} width="800" height="800" alt="${e(p.brand + " " + p.name + " — " + i.label)}">`;
}
const price = (p) => (p.price ? rup(p.price) : "");
const stockValue = (p) => Object.hasOwn(p, "stock_available") ? p.stock_available : p.available;
const stockState = (p) =>
  stockValue(p) === false && p.price
    ? '<small class="stockState">Stok Habis</small>'
    : "";
export function card(p, heading = "h3", priority = false) {
  const [first, alt] = p.images;
  const terms = [
    p.name,
    p.slug.replaceAll("-", " "),
    p.brand,
    p.sku,
    p.legacy_id,
    p.collection,
    p.checked && p.verification === "verified" ? p.official_model : "",
  ]
    .join(" ")
    .toLowerCase();
  return `<article class="product card" data-ready="${p.retail ? "yes" : "no"}" data-available="${stockValue(p) === true ? "yes" : "no"}" data-featured="${p.featured ? 1 : 0}" data-id="${e(p.legacy_id)}" data-sku="${e(p.sku)}" data-price="${e(p.price)}" data-collection="${e(p.collection)}" data-title="${e(p.name)}" data-name="${e(terms)}"><a class="tile" href="${product(p)}"><div class="photo ${classFor(first)}">${img(first, p, false, false, priority)}${alt ? `<template>${img(alt, p, false, true)}</template>` : ""}</div>
 <small class="collectionLabel">${e(p.collection)}</small><div class="names"><${heading} class="productName">${e(p.name)}</${heading}><span>${price(p)}</span>${stockState(p)}</div></a>
 ${alt ? `<button class="switch" title="Ganti foto" aria-label="Ganti foto ${e(p.name)}" aria-pressed="false">${I.turn}</button>` : ""}${heading === "h2" ? `<a class="peek" data-quick="${e(p.sku)}" href="${product(p)}" aria-label="Lihat cepat ${e(p.name)}">Lihat cepat</a>` : ""}</article>`;
}
export const grid = (ps, id = "", heading = "h3") =>
  `<div class="grid" ${id}>${ps.map((p, i) => card(p, heading, i === 0)).join("")}</div>`;
const opts = (arr) =>
  arr.map(([k, v]) => `<option value="${e(k)}">${e(v)}</option>`).join("");
const order = [
  3, 12, 33, 31, 18, 14, 6, 1, 19, 4, 32, 24, 15, 23, 37, 5, 34, 7, 20, 22,
].map(sku);
function curated(ps) {
  const rank = (p) =>
    order.includes(p.sku) ? order.indexOf(p.sku) : order.length;
  return [...ps].sort((a, b) => rank(a) - rank(b));
}
export function catalogue(
  ps,
  home = false,
  category = "",
  allGroups,
  description,
) {
  const groups = groupList(ps);
  const query = `<label class="search">Cari desain<input type="search" id="q" autocomplete="off" placeholder="Nama, koleksi, atau SKU"></label>`;
  const heading = home ? "h2" : "h1";
  const title = home ? "FIND YOUR STYLE" : e(category || "Semua desain");
  const tabs = `<div class="cats" id="categories" role="group" aria-label="Koleksi"><button data-group="" aria-pressed="true">Semua</button>${groups.map((g) => `<button data-group="${e(g)}" aria-pressed="false">${e(g)}</button>`).join("")}</div><button class="scroll-tab" aria-controls="categories" aria-label="Geser kategori ke kanan">${I.chev}</button>`;
  return `<section id="koleksi" class="catalogue ${home ? "home" : "index"}">
 <div class="bar"><${heading}>${title}<span>.</span></${heading}>${category ? '<a href="/collections/">Semua koleksi ↗</a>' : tabs}
 <button id="showfilters" aria-haspopup="dialog" aria-controls="drawer">${I.filter} Filter</button></div>
 ${description ? `<p class="seriesIntro">${e(description)} <a href="/panduan/membaca-motif/">Panduan motif ↗</a></p>` : ""}
 ${home ? "" : `<div class="find">${query}<button id="copy">Bagikan tautan ${I.out}</button></div>`}
 <dialog id="drawer" aria-labelledby="refine"><div class="heading"><h3 id="refine">Cari &amp; filter</h3>${close}</div><form method="dialog">${home ? query : ""}
 <label>Koleksi<select id="collection"><option value="">Semua koleksi</option>${opts(groups.map((c) => [c, c]))}</select></label>
 <label ${ps.some((p) => p.price) ? "" : "hidden"}>Harga maksimum<select id="price"><option value="">Semua harga</option>${opts([...new Set(ps.map((p) => p.price).filter(Boolean))].sort((a, b) => a - b).map((n) => [n, "≤ " + rup(n)]))}</select></label>
 <label>Urutkan<select id="sort"><option value="">Pilihan ZENGAZ</option><option value="featured">Unggulan dahulu</option>${ps.some((p) => p.price) ? `<option value="low">Harga terendah</option><option value="high">Harga tertinggi</option>` : ""}<option value="name">Nama A–Z</option></select></label>
 <div class="apply"><button class="reset" type="button" id="reset">Atur ulang</button><button class="go" id="apply">Lihat hasil</button></div></form></dialog>
 <div id="result" hidden><span id="count" role="status">${ps.length} desain</span>${home ? `<button id="copy" aria-label="Bagikan tautan">${I.out}</button>` : ""}<button id="clear" class="reset">Atur ulang ${I.close}</button></div>
 ${grid(home ? curated(ps) : ps, 'id="products"', home ? "h3" : "h2")}<div id="empty" class="empty" hidden>Tidak ada desain yang cocok.</div>
 <div class="bottom">${home ? `<button id="more" hidden>Lihat semua desain ${I.more}</button>` : ""}<small><a href="/penawaran/">Minta penawaran grosir ↗</a></small></div>
 ${
   !home
     ? `<nav class="group-links" aria-label="Halaman koleksi">${(
         allGroups || groups
       )
         .filter((g) => g !== category)
         .map((g) => `<a href="/collections/${slug(g)}/">${e(g)}</a>`)
         .join("")}</nav>`
     : ""
 }</section>${home ? "" : quick}`;
}
const poseHeight = {
  1: 426,
  12: 423,
  14: 408,
  18: 403,
  19: 413,
  3: 428,
  31: 418,
  32: 430,
  33: 411,
  4: 425,
};
const poses = [18, 14, 3, 31, 32, 4, 1, 12, 19, 33];
function poster(ps) {
  const layout = poses
    .map((n) => {
      const p = design(ps, n);
      if (!p) return "";
      const src = reset + n + "-";
      const desktop = [32, 12, 19, 33].includes(n);
      return `<a class="object pose-${n}${desktop ? " desktop" : ""}" data-quick="${p.sku}" href="${product(p)}" aria-label="Lihat ${e(p.name)}"><img width="256" height="${poseHeight[n]}" src="${asset(src + "256.webp")}" srcset="${asset(src + "128.webp")} 128w, ${asset(src + "256.webp")} 256w, ${asset(src + "512.webp")} 512w" sizes="(max-width:700px) 22vw, 15vw" ${desktop ? 'loading="lazy"' : n === 18 || n === 14 ? 'fetchpriority="high"' : ""} alt=""></a>`;
    })
    .join("");
  return `<section class="poster" aria-labelledby="title"><div class="art">${layout}</div><div class="headline"><h1 id="title">NOT JUST A LIGHTER.<em>A STATEMENT.</em></h1><a class="go" href="#koleksi">Jelajahi koleksi ${I.down}</a></div></section>`;
}
const scenes = [
  [1, 18],
  [6, 12],
  [3, 3],
  [4, 6],
];
const quick = `<dialog id="quick" aria-labelledby="name">${close}<div class="quickart"><img alt=""></div><div class="info"><small id="code"></small><h3 id="name"></h3><p id="cost"></p><div class="trade"><small id="quickStock"></small><label>Jumlah <input id="quickQty" type="number" required min="1" max="999" value="1"></label><button id="quickBuy" class="go" disabled>Beli Sekarang</button><button id="quickCart" disabled>Tambah ke Keranjang</button></div><button id="flip" class="go">${I.turn} <span>Ganti foto</span></button><a id="details" href="/collections/">Lihat detail ${I.right}</a></div></dialog>`;
export function lookbook(ps, home = false) {
  const h = home ? "h2" : "h1",
    entries = scenes.filter(([, id]) => design(ps, id));
  const story = entries
    .map(([n, id]) => {
      const p = design(ps, id);
      return `<a class="story s${n}" href="${product(p)}" data-quick="${p.sku}" aria-label="Lihat ${e(p.name)}"><img width="${[1, 4].includes(n) ? 1215 : 1134}" height="${n === 4 ? 1120 : n === 1 ? 1215 : 1134}" src="${asset(brand + "edit-" + n + ".webp")}" srcset="${asset(brand + "compact-" + n + ".webp")} 432w, ${asset(brand + "small-" + n + ".webp")} 640w, ${asset(brand + "edit-" + n + ".webp")} ${[1, 4].includes(n) ? 1215 : 1134}w" sizes="(max-width:700px) 52vw, 28vw" ${home ? 'loading="lazy"' : ""} alt="${e(p.name)}"><span class="spot">${I.more}</span></a>`;
    })
    .join("");
  return `<section id="lookbook"><div class="bar"><${h}>LOOKBOOK<span>.</span></${h}><a href="${ig}">${I.ig} @zengaz.id ${I.out}</a></div>
 <div class="editorial">${story}</div></section>${home ? "" : `<section class="section"><h2>Dalam foto<span>.</span></h2>${grid(entries.map(([, id]) => design(ps, id)))}</section>`}${quick}`;
}
export const home = (ps) =>
  poster(ps) + catalogue(ps, true) + lookbook(ps, true);
