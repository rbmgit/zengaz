import { esc, rup, slug } from "./format.mjs";
export { esc, rup, slug } from "./format.mjs";
import {
  header,
  footer,
  card,
  grid,
  home,
  lookbook,
  img,
  catalogue,
} from "./storefront.mjs";
import { icons as I } from "./icons.mjs";
export { card } from "./storefront.mjs";
const e = esc,
  root = "https://zengaz.id",
  art = "/assets/images/brand/",
  ig = "https://www.instagram.com/zengaz.id/",
  arrow = I.right,
  icon = (d) =>
    `<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7">${d}</svg>`;
const org = {
  "@type": "Organization",
  name: "ZENGAZ Indonesia",
  url: root + "/",
  logo: root + art + "logo.png",
  sameAs: [ig],
};
const absolute = (x) => (x.startsWith("/") ? root + x : x);
export function layout(title, body, path = "/", o = {}) {
  const url = root + path,
    desc = e(o.desc || title),
    head = e(title) + " | ZENGAZ Indonesia";
  const links = [["Beranda", "/"], ...(o.parent || []), [title, path]];
  const bc = {
    "@type": "BreadcrumbList",
    itemListElement: links.map(([name, p], i) => ({
      "@type": "ListItem",
      name,
      position: i + 1,
      item: root + p,
    })),
  };
  const schema = {
    "@context": "https://schema.org",
    "@graph": path === "/" ? [org] : [bc, ...(o.schema || [])],
  };
  return `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${head}</title><meta name="description" content="${desc}"><link rel="canonical" href="${e(url)}"><meta property="og:title" content="${head}"><meta property="og:description" content="${desc}"><meta property="og:type" content="website"><meta property="og:url" content="${e(url)}"><meta property="og:image" content="${e(absolute(o.image || art + "social.webp"))}"><meta name="twitter:card" content="summary_large_image"><link rel="preload" as="font" type="font/woff2" href="/assets/barlow.woff2" crossorigin><link rel="icon" href="/favicon.svg"><link rel="preload" as="font" type="font/woff2" href="/assets/archivo.woff2" crossorigin><link rel="stylesheet" href="/assets/site.css"><script defer src="/assets/site.js"></script>${o.noindex ? '<meta name="robots" content="noindex,nofollow">' : `<script type="application/ld+json">${JSON.stringify(schema).replaceAll("<", "\\u003c")}</script>`}</head><body id="atas">${header}<main id="main">${
    path === "/" || o.noindex
      ? ""
      : `<nav class="crumb" aria-label="Jejak halaman">${links
          .slice(0, -1)
          .map(([n, p]) => `<a href="${e(p)}">${e(n)}</a> / `)
          .join("")}${e(o.label || title)}</nav>`
  }${body}</main>${footer}</body></html>`;
}
const groups = (ps) => [...new Set(ps.map((p) => p.collection))];
const groupPath = (c) => "/collections/" + slug(c) + "/",
  prod = (p) => "/product/" + p.slug + "/";
const visible = (ps) =>
  ps.filter((p) => p.status === "published" && p.images?.length);
function detail(p, ps) {
  const verified = p.verification === "verified",
    g = groupPath(p.collection),
    related = ps
      .filter((x) => x.sku !== p.sku)
      .sort(
        (a, b) =>
          Number(b.collection === p.collection) -
          Number(a.collection === p.collection),
      )
      .slice(0, 4);
  const desc =
    p.seo_description ||
    `Referensi desain ${p.name} untuk korek ${p.brand} dari koleksi ${p.collection}. Lihat foto produk, detail desain ${p.sku} dan informasi keselamatan.`;
  const body = `<section class="detail"><div class="gallery"><div class="stage" tabindex="0" role="group" aria-label="Galeri foto, gunakan panah kiri atau kanan">${img(p.images[0], p, true)}<button id="zoom" aria-label="Perbesar foto">${icon('<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M10 6v8M6 10h8"/>')}</button>${p.images.length < 2 ? "" : `<button id="prev" aria-label="Foto sebelumnya">${arrow}</button><button id="next" aria-label="Foto berikutnya">${arrow}</button>`}</div><div class="thumbs">${p.images.map((i, n) => `<button class="thumb" aria-pressed="${n === 0}" data-src="${e(i.src)}" data-label="${e(p.name + " — " + i.label)}"><img src="${e(i.thumb || i.src)}" width="64" height="64" alt="${e(i.label)}"></button>`).join("")}</div><dialog id="lightbox" aria-label="Detail foto"><button id="closeZoom">Tutup ×</button><div><img alt="Foto diperbesar"></div></dialog></div>
<div class="info"><a class="eyebrow" href="${g}">${e(p.collection)} ↗</a><h1>${e(p.name)}</h1><small>${e(p.brand)} &nbsp; / &nbsp; ${e(p.sku)}</small><p class="price">${rup(p.price)}${p.price_status === "approved" ? "" : " <small>Harga indikatif</small>"}</p>${p.stock != null ? `<p>${e(p.stock)}</p>` : ""}<p>${e(p.description?.startsWith("Varian ") && p.description.includes("nama sementara") ? "Nama desain ini digunakan sebagai referensi katalog. Lihat kedua foto untuk membandingkan detailnya." : p.description)}</p><button id="share" class="button go">Bagikan desain ${arrow}</button>
<details open><summary>Detail produk</summary>${
    verified
      ? `<p>Model · ${e(p.official_model)}</p>${Object.entries(
          p.specifications || {},
        )
          .map(([k, v]) => `<p>${e(k)} · ${e(v)}</p>`)
          .join("")}`
      : "<p>Model dan spesifikasi menunggu konfirmasi pemasok.</p>"
  }</details><details open><summary>Keselamatan</summary><p>Untuk orang dewasa. Jauhkan dari jangkauan anak-anak dan sumber panas. <a href="/safety/">Baca panduan</a>.</p></details></div></section><section class="section"><h2>Desain lainnya<span>.</span></h2>${grid(related)}</section>`;
  return layout(p.seo_title || "Desain " + p.name, body, prod(p), {
    desc,
    label: p.name,
    image: p.images[0].src,
    parent: [
      ["Koleksi", "/collections/"],
      [p.collection, g],
    ],
    schema: [
      {
        "@type": "Product",
        name: verified ? p.name : p.brand + " · " + p.sku,
        sku: p.sku,
        brand: { "@type": "Brand", name: p.brand },
        image: p.images.map((i) => absolute(i.src)),
        description: desc,
        url: root + prod(p),
      },
    ],
  });
}
export function render(path, all) {
  let ps = visible(all);
  path = path.replace(/\/$/, "") || "/";
  if (path === "/")
    return layout("Not Just a Lighter. A Statement.", home(ps), "/", {
      desc: "Jelajahi katalog korek ZENGAZ Indonesia, dari grafis berwarna hingga tekstur metalik. Temukan desain pilihan dan informasi kemitraan.",
    });
  if (/^\/product\/[^/]+$/.test(path)) {
    let p = ps.find((x) => x.slug === path.split("/")[2]);
    return p ? detail(p, ps) : null;
  }
  if (/^\/collections(\/[^/]+)?$/.test(path)) {
    let s = path.split("/")[2],
      c = groups(ps).find((c) => slug(c) === s);
    if (s && !c) return null;
    return layout(
      c ? "Koleksi " + c : "Katalog korek ZENGAZ",
      catalogue(c ? ps.filter((p) => p.collection === c) : ps, false, c),
      path + "/",
      {
        desc: c
          ? `Lihat desain ${c} di katalog ZENGAZ Indonesia. Bandingkan foto dan harga setiap desain.`
          : "Telusuri katalog ZENGAZ lighter berdasarkan desain, koleksi, SKU, dan harga. Buka setiap desain untuk melihat tampilan kedua.",
        parent: c ? [["Koleksi", "/collections/"]] : [],
      },
    );
  }
  if (path === "/lookbook")
    return layout("Lookbook", lookbook(ps), "/lookbook/", {
      desc: "Lihat desain korek ZENGAZ dalam foto kampanye Indonesia dan temukan koleksi yang muncul di setiap foto.",
    });
  let title, body;
  const textPage = (t, inner) =>
    `<section class="prose"><h1>${e(t)}<span>.</span></h1>${inner}<p><a href="/collections/">Jelajahi koleksi →</a></p></section>${path === "/about" ? `<div class="about-art"><img width="1350" height="1090" src="${art}edit-5.webp" srcset="${art}small-5.webp 640w, ${art}edit-5.webp 1350w" sizes="(max-width:700px) 91vw, 40vw" alt="Motif ilustrasi dan grafis ZENGAZ"><a href="/lookbook/">Lihat lookbook ${arrow}</a></div>` : ""}`;

  if (path === "/partnership") {
    title = "Kemitraan";
    body = `<section class="b2b-hero"><p class="eyebrow">BUSINESS / INDONESIA</p><h1>KEMITRAAN<span>.</span></h1><p>Jelajahi peluang kemitraan dan pengembangan bisnis bersama ZENGAZ.</p></section><section class="page b2b"><div><h2>Untuk calon mitra</h2><p>Kami membuka komunikasi untuk retailer, wholesaler dan calon mitra bisnis.</p><p>Ketentuan, harga grosir, dan ketersediaan dibahas setelah konfirmasi.</p><a href="/contact/">Kontak ↗</a></div><form id="b2b" method="post"><p id="paused">Formulir belum aktif. Hubungi kami melalui halaman kontak.</p><fieldset disabled><h2>Ajukan kemitraan</h2>${[
      ["name", "Nama lengkap", "text"],
      ["business", "Nama usaha", "text"],
      ["type", "Jenis usaha", "text"],
      ["city", "Kota / wilayah", "text"],
      ["phone", "Telepon", "tel"],
      ["email", "Email", "email"],
      ["requirement", "Estimasi kebutuhan (opsional)", "text"],
    ]
      .map(
        ([n, l, t]) =>
          `<label>${l}<input name="${n}" type="${t}" maxlength="200" ${n === "requirement" ? "" : "required"}></label>`,
      )
      .join(
        "",
      )}<label>Pesan<textarea name="message" required maxlength="2000"></textarea></label><label class="check"><input name="consent" type="checkbox" required> Saya menyetujui penggunaan data sesuai <a href="/privacy/">kebijakan privasi</a>.</label><label class="trap" aria-hidden="true">Website<input name="website" tabindex="-1" autocomplete="off"></label><div id="captcha"></div><button class="button" type="submit" disabled>Kirim permintaan ↗</button><p id="form-status" role="status"></p></fieldset></form></section>`;
  } else {
    const pages = {
      about: [
        "Tentang ZENGAZ",
        "<p>ZENGAZ adalah merek jet lighter dengan fokus pada desain ekspresif. Di katalog ZENGAZ jet lighter, nama desain membantu membedakan motif dan warna.</p><p>Identitas #NeverBurnOut menyatukan pilihan desain yang beragam. Informasi model dan fitur tiap produk hanya diterbitkan setelah verifikasi.</p>",
      ],
      contact: [
        "Kontak",
        '<p>Ikuti informasi ZENGAZ Indonesia melalui Instagram.</p><p><a href="' +
          ig +
          '">@zengaz.id ↗</a></p><p>Untuk bisnis, gunakan <a href="/partnership/">formulir kemitraan</a>.</p>',
      ],
      safety: [
        "Keselamatan produk",
        "<p>Produk ditujukan bagi orang dewasa. Jauhkan dari anak-anak, panas berlebihan, api terbuka dan bahan mudah terbakar. Jangan arahkan api ke tubuh atau wajah. Ikuti petunjuk produsen pada kemasan. Jangan membongkar atau memodifikasi produk.</p><p>Jangan gunakan produk rusak atau bocor. Informasi ini bersifat umum dan tidak menggantikan petunjuk resmi setiap model.</p>",
      ],
      privacy: [
        "Kebijakan privasi",
        "<p>Data formulir kemitraan digunakan untuk menanggapi permintaan bisnis. Akses dibatasi kepada petugas yang berwenang. Data tidak ditampilkan secara publik.</p><p>Analitik opsional hanya diaktifkan setelah konfigurasi dan pengaturan persetujuan. Untuk permintaan akses atau penghapusan data, gunakan halaman kontak.</p><p>Naskah awal — pemilik wajib mengesahkan identitas pengendali, masa retensi dan kebijakan penyedia layanan sebelum formulir produksi diaktifkan.</p>",
      ],
      terms: [
        "Ketentuan penggunaan",
        "<p>Katalog ini bersifat informasi dan tidak menyediakan checkout, pembayaran atau pengiriman. Nama desain internal dan harga awal belum menjadi penawaran yang mengikat. Ketersediaan dan spesifikasi harus dikonfirmasi.</p><p>Tidak ada klaim sertifikasi, garansi lokal, atau hak distribusi eksklusif tanpa dokumentasi pendukung.</p>",
      ],
    };
    let p = pages[path.slice(1)];
    if (!p) return null;
    [title, body] = [p[0], textPage(p[0], p[1])];
  }
  return layout(title, body, path + "/", {
    desc: body
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 152),
  });
}
export const routes = (ps) => [
  "/",
  "/collections",
  "/about",
  "/lookbook",
  "/partnership",
  "/contact",
  "/safety",
  "/privacy",
  "/terms",
  ...groups(visible(ps)).map((c) => "/collections/" + slug(c)),
  ...visible(ps).map((p) => "/product/" + p.slug),
];
export const sitemap = (ps) =>
  `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${routes(
    ps,
  )
    .map(
      (p) =>
        `<url><loc>https://zengaz.id${p === "/" ? "/" : p + "/"}</loc></url>`,
    )
    .join("")}</urlset>`;
