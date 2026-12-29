import { display, collections, guides, article } from "./content.mjs";
import { privatePaths, basket } from "./basket.mjs";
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
  assetVersion = "4.2.1",
  staticAsset = (x) =>
    x + (x.includes("?") ? "&" : "?") + "v=" + assetVersion,
  arrow = I.right,
  icon = (d) =>
    `<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7">${d}</svg>`;
const org = {
  "@type": "Organization",
  name: "ZENGAZ Indonesia",
  "@id": root + "/#organization",
  url: root + "/",
  logo: root + art + "logo.png",
  sameAs: [ig],
};
const store = {
  "@type": "OnlineStore",
  "@id": root + "/#store",
  name: "ZENGAZ Indonesia",
  url: root + "/",
  logo: root + art + "logo.png",
  parentOrganization: { "@id": root + "/#organization" },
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
    "@graph":
      path === "/"
        ? [
            org,
            store,
            {
              "@type": "WebSite",
              name: org.name,
              url: org.url,
              publisher: { "@id": root + "/#store" },
              inLanguage: "id-ID",
            },
            ...(o.schema || []),
          ]
        : [bc, ...(o.schema || [])],
  };
  return `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${head}</title><meta name="description" content="${desc}"><link rel="canonical" href="${e(url)}"><meta property="og:title" content="${head}"><meta property="og:description" content="${desc}"><meta property="og:type" content="website"><meta property="og:url" content="${e(url)}"><meta property="og:image" content="${e(absolute(o.image || art + "social.webp"))}"><meta name="twitter:card" content="summary_large_image"><link rel="preload" as="font" type="font/woff2" href="${staticAsset("/assets/barlow.woff2")}" crossorigin><link rel="icon" href="${staticAsset("/favicon.svg")}"><link rel="preload" as="font" type="font/woff2" href="${staticAsset("/assets/archivo.woff2")}" crossorigin><link rel="stylesheet" href="${staticAsset("/assets/site.css")+"-g27"}">${privatePaths.includes(path.replace(/\/$/, "")) ? `<script defer src="${staticAsset("/assets/checkout.js")}"></script>` : ""}<script defer src="${staticAsset("/assets/site.js")}"></script>${o.noindex ? '<meta name="robots" content="noindex,nofollow">' : `<script type="application/ld+json">${JSON.stringify(schema).replaceAll("<", "\\u003c")}</script>`}</head><body id="atas">${header}<main id="main">${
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
const itemList = (items) => ({
  "@type": "ItemList",
  itemListElement: items.map((p, i) => ({
    "@type": "ListItem",
    position: i + 1,
    url: root + prod(p),
    name: p.name,
  })),
});
const excerpt = (html, max = 155) => {
  const text = html
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .replace(/[↗→]/g, "")
    .trim();
  if (text.length < max)
    return /[.!?]$/.test(text) ? text : text + ".";
  return text.slice(0, max - 1).replace(/\s+\S*$/, "").trim() + "…";
};
const visible = (ps) =>
  ps.filter((p) => p.status === "published" && p.images?.length).map(display);
function detail(p, ps) {
  const stock = Object.hasOwn(p, "stock_available") ? p.stock_available : p.available;
  const verified =
      p.checked && !!p.official_model && p.verification === "verified",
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
    `Korek ${p.brand} ${p.name}, ${p.collection} (${p.sku}). ${p.description}`;
  const body = `<section class="detail"><div class="gallery"><div class="stage" tabindex="0" role="group" aria-label="Galeri foto, gunakan panah kiri atau kanan">${img(p.images[0], p, true)}<button id="zoom" aria-label="Perbesar foto">${icon('<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M10 6v8M6 10h8"/>')}</button>${p.images.length < 2 ? "" : `<button id="prev" aria-label="Foto sebelumnya">${arrow}</button><button id="next" aria-label="Foto berikutnya">${arrow}</button>`}</div><div class="thumbs">${p.images.map((i, n) => `<button class="thumb" aria-pressed="${n === 0}" data-src="${e(staticAsset(i.src))}" data-label="${e(p.name + " — " + i.label)}"><img src="${e(staticAsset(i.thumb || i.src))}" width="64" height="64" alt="${e(p.name + " — " + i.label)}"></button>`).join("")}</div><dialog id="lightbox" aria-label="Detail foto"><button id="closeZoom">Tutup ×</button><div><img alt="Foto diperbesar"></div></dialog></div>
<div class="info"><a class="eyebrow" href="${g}">${e(p.collection)} ↗</a><h1>${e(p.name)}</h1><small>${e(p.brand)} &nbsp; / &nbsp; ${e(p.sku)}</small><p class="price">${p.price ? rup(p.price) : ""}</p><p>${e(p.description)}</p><div class="trade"><small>${stock === true ? (p.retail ? "Tersedia" : "Stok tersedia · Pembelian online belum dibuka") : stock === false ? "Stok Habis" : "Belum tersedia secara online"}</small><label>Jumlah <input id="qty" required type="number" value="1" min="1" max="999"></label><button data-buy="${e(p.sku)}" class="go" ${p.retail ? "" : "disabled"}>Beli Sekarang</button><button data-cart="${e(p.sku)}" ${p.retail ? "" : "disabled"}>Tambah ke Keranjang</button><button data-rfq="${e(p.sku)}">Minta penawaran grosir ↗</button></div><button id="share" class="button go">Bagikan desain ${arrow}</button>
<details open><summary>Detail produk</summary>${
    verified
      ? `<p>Model · ${e(p.official_model)}</p>${Object.entries(
          p.specifications || {},
        )
          .map(([k, v]) => `<p>${e(k)} · ${e(v)}</p>`)
          .join("")}`
      : `<p>${e(collections[p.collection] || p.collection)}</p><a href="/panduan/membaca-motif/">Panduan membandingkan motif ↗</a>`
  }</details><details open><summary>Keselamatan</summary><p>Untuk orang dewasa. Jauhkan dari jangkauan anak-anak dan sumber panas. <a href="/safety/">Baca panduan</a> · <a href="/panduan/merawat-desain/">Perawatan desain</a>.</p></details></div></section><section class="section"><h2>Desain lainnya<span>.</span></h2>${grid(related)}</section>`;
  return layout(
    p.seo_title || "Korek " + p.name + " · " + p.collection,
    body,
    prod(p),
    {
      desc,
      noindex: !p.indexable,
      label: p.name,
      image: p.images[0].src,
      parent: [
        ["Koleksi", "/collections/"],
        [p.collection, g],
      ],
      schema: [
        {
          "@type": "Product",
          name: p.name,
          ...(p.price
            ? {
                offers: {
                  "@type": "Offer",
                  price: p.price,
                  priceCurrency: "IDR",
                  ...(p.available === true
                    ? { availability: "https://schema.org/InStock" }
                    : p.available === false
                      ? { availability: "https://schema.org/OutOfStock" }
                      : {}),
                  url: root + prod(p),
                  seller: { "@id": root + "/#store" },
                },
              }
            : {}),
          sku: p.sku,
          brand: { "@type": "Brand", name: p.brand },
          image: p.images.map((i) => absolute(i.src)),
          description: desc,
          url: root + prod(p),
        },
      ],
    },
  );
}
function page(path, all) {
  let ps = visible(all);
  path = path.replace(/\/$/, "") || "/";
  if (privatePaths.includes(path))
    return layout(
      privatePaths.indexOf(path) === 0 ? "Penawaran grosir" : path.slice(1),
      basket(path, ps, all.flags || {}),
      path + "/",
      { noindex: true },
    );
  const library = [...guides, ...(all.articles || [])];
  if (path === "/panduan")
    return layout(
      "Panduan desain dan pemesanan",
      `<section class="prose"><h1>Panduan<span>.</span></h1>${library.map((a) => `<h2><a href="/panduan/${e(a.slug)}/">${e(a.title)} ↗</a></h2><p>${e(a.description)}</p>`).join("")}<a href="/faq/">Pertanyaan umum →</a></section>`,
      "/panduan/",
      {
        desc: "Baca panduan motif korek api ZENGAZ, cara melihat pasangan foto dan menyiapkan permintaan penawaran toko.",
      },
    );
  const a = library.find((x) => path === "/panduan/" + x.slug);
  if (a)
    return layout(a.title, article(a), path + "/", {
      desc: a.description,
      parent: [["Panduan", "/panduan/"]],
      schema: [
        {
          "@type": "Article",
          headline: a.title,
          description: a.description,
          publisher: org,
          ...(a.author
            ? { author: { "@type": "Person", name: a.author } }
            : {}),
          ...(a.updated ? { dateModified: a.updated } : {}),
          ...(a.image ? { image: absolute(a.image) } : {}),
        },
      ],
    });
  if (path === "/")
    return layout("Not Just a Lighter. A Statement.", home(ps), "/", {
      desc: "Jelajahi katalog korek ZENGAZ Indonesia, dari grafis berwarna hingga tekstur metalik. Temukan desain pilihan dan informasi kemitraan.",
      schema: [itemList(ps)],
    });
  if (/^\/product\/[^/]+$/.test(path)) {
    let p = ps.find((x) => x.slug === path.split("/")[2]);
    return p ? detail(p, ps) : null;
  }
  const paged = path.match(/^\/collections\/page\/([1-9][0-9]*)$/);
  if (paged || /^\/collections(\/[^/]+)?$/.test(path)) {
    let s = paged ? "" : path.split("/")[2],
      c = groups(ps).find((c) => slug(c) === s);
    if (s && !c) return null;
    const n = paged ? Number(paged[1]) : 1,
      total = Math.ceil(ps.length / 48);
    if (paged && (n < 2 || n > total)) return null;
    const selection = c
      ? ps.filter((p) => p.collection === c)
      : ps.slice((n - 1) * 48, n * 48);
    const pagination =
      !c && total > 1
        ? `<nav class="group-links" aria-label="Halaman katalog">${Array.from({ length: total }, (_, i) => `<a href="${i ? "/collections/page/" + (i + 1) + "/" : "/collections/"}" ${i + 1 === n ? 'aria-current="page"' : ""}>${i + 1}</a>`).join("")}</nav>`
        : "";

    return layout(
      c
        ? "Korek ZENGAZ · Koleksi " + c
        : "Katalog korek ZENGAZ" + (paged ? " · Halaman " + n : ""),
      catalogue(selection, false, c, groups(ps), collections[c]) + pagination,
      path + "/",
      {
        schema: [itemList(selection)],
        desc: paged
          ? "Halaman " +
            n +
            " katalog korek ZENGAZ. Mulai dari " +
            selection[0].name +
            "."
          : c
            ? collections[c] ||
              `Bandingkan desain koleksi ${c} dari ZENGAZ Indonesia.`
            : "Jelajahi koleksi korek api ZENGAZ Indonesia. Cari motif, kode produk dan foto dari dua sudut.",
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
    `<section class="prose"><h1>${e(t)}<span>.</span></h1>${inner}<p><a href="/collections/">Jelajahi koleksi →</a></p></section>${path === "/about" ? `<div class="about-art"><img width="1350" height="1090" src="${staticAsset(art + "edit-5.webp")}" srcset="${staticAsset(art + "small-5.webp")} 640w, ${staticAsset(art + "edit-5.webp")} 1350w" sizes="(max-width:700px) 91vw, 40vw" alt="Motif ilustrasi dan grafis ZENGAZ"><a href="/lookbook/">Lihat lookbook ${arrow}</a></div>` : ""}`;

  if (path === "/partnership") {
    title = "Kemitraan";
    body = `<section class="b2b-hero"><p class="eyebrow">BUSINESS / INDONESIA</p><h1>KEMITRAAN<span>.</span></h1><p>Jelajahi peluang kemitraan dan pengembangan bisnis bersama ZENGAZ.</p></section><section class="page b2b"><div><h2>Untuk calon mitra</h2><p>Kami membuka komunikasi untuk retailer, wholesaler dan calon mitra bisnis.</p><p>Ketentuan, harga grosir, dan ketersediaan dibahas setelah konfirmasi.</p><p><a href="/penawaran/">Minta penawaran grosir ↗</a></p><a href="/panduan/permintaan-grosir/">Panduan untuk toko</a></div><form id="b2b" method="post"><p id="paused">Untuk membahas kerja sama, hubungi <a href="https://www.instagram.com/zengaz.id/">@zengaz.id ↗</a>. Sertakan nama toko, kota, dan jenis koleksi yang diminati.</p><fieldset disabled><h2>Ajukan kemitraan</h2>${[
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
        '<p>ZENGAZ Indonesia mempertemukan desain grafis dan benda sehari-hari dalam koleksi korek api. Pada <a href="/collections/shark/">seri Shark</a>, sambungan tutup membentuk mulut hiu. Di <a href="/collections/graphic/">Graphic</a>, bidang yang sama menjadi ruang untuk potret, kota, dan pola kecil.</p><p>Rangkaian global <a href="https://zengaz.com/collections/jet-lighters-1">ZENGAZ Jet Lighters</a> memuat berbagai model. Nama motif di katalog Indonesia membantu membedakan desain. Untuk mengenali model, cocokkan kode pada kemasan.</p><p>Lihat <a href="/lookbook/">foto kampanye</a> untuk menemukan motif dalam suasana berbeda. Setiap desain memiliki kode yang bisa digunakan saat menghubungi <a href="/contact/">ZENGAZ Indonesia</a>.</p>',
      ],
      faq: [
        "Pertanyaan umum",
        '<h2>Bagaimana cara memesan?</h2><p>Pilih desain yang tersedia, tentukan jumlah dan masukkan ke keranjang. Periksa tujuan pengiriman sebelum membayar. Untuk pembelian grosir, buat <a href="/penawaran/">daftar penawaran toko</a>.</p><h2>Apakah semua desain bisa dikirim?</h2><p>Pengiriman bergantung pada kondisi produk, tujuan dan persetujuan pengangkut. Konfirmasikan sebelum memesan.</p><h2>Bagaimana cara menyimpan korek?</h2><p>Jauhkan dari panas dan anak-anak. Ikuti label kemasan dan <a href="/safety/">panduan keselamatan</a>.</p><a href="/panduan/">Panduan lain</a>',
      ],
      contact: [
        "Kontak",
        '<p>Ikuti informasi ZENGAZ Indonesia melalui Instagram.</p><p><a href="' +
          ig +
          '">@zengaz.id ↗</a></p><p>Untuk bisnis, lihat <a href="/partnership/">kemitraan</a>. Baca juga <a href="/faq/">pertanyaan umum</a>.</p>',
      ],
      safety: [
        "Keselamatan produk",
        "<p>Produk ditujukan bagi orang dewasa. Jauhkan dari anak-anak, panas berlebihan, api terbuka dan bahan mudah terbakar. Jangan arahkan api ke tubuh atau wajah. Ikuti petunjuk produsen pada kemasan. Jangan membongkar atau memodifikasi produk.</p><p>Jangan gunakan produk rusak atau bocor. Untuk penyimpanan koleksi, baca <a href=\'/panduan/merawat-desain/\'>panduan menjaga motif</a>. Informasi ini bersifat umum dan tidak menggantikan petunjuk resmi setiap model.</p>",
      ],
      privacy: [
        "Kebijakan privasi",
        '<p>Nama, kontak, tujuan dan rincian permintaan digunakan untuk menanggapi pertanyaan, menyiapkan penawaran dan menangani pesanan. Data diproses melalui Cloudflare dan Supabase. Pembayaran diproses melalui DOKU Checkout. Informasi tujuan dibagikan kepada penyedia pengiriman untuk memenuhi pesanan. Akses operasional dibatasi menurut tugas.</p><p>Daftar pilihan disimpan di peramban ini. Hapus pilihan dan data situs pada perangkat bersama. Jangan sertakan data kartu atau dokumen identitas. Hubungi <a href="/contact/">kami</a> untuk koreksi, akses atau penghapusan.</p>',
      ],
      terms: [
        "Ketentuan penggunaan",
        '<p>Katalog ditujukan bagi orang dewasa. Permintaan penawaran tidak mengikat. Harga eceran tercantum dalam rupiah. Periksa ongkos kirim dan total sebelum membayar melalui DOKU Checkout. Untuk pembelian grosir, harga dan jumlah minimum mengikuti penawaran tertulis. Pengiriman memerlukan persetujuan pengangkut.</p><p>Untuk pembatalan, pengembalian atau keluhan, kirim nomor referensi melalui <a href="/contact/">kontak kami</a>. Jangan mengirim balik produk sebelum memperoleh petunjuk pengiriman yang aman. Hak konsumen sesuai ketentuan yang berlaku tetap dilindungi.</p>',
      ],
    };
    let p = pages[path.slice(1)];
    if (!p) return null;
    [title, body] = [p[0], textPage(p[0], p[1])];
  }
  return layout(title, body, path + "/", {
    desc: excerpt(body),
  });
}
export const routes = (ps) => [
  "/",
  "/collections",
  ...Array.from(
    { length: Math.max(0, Math.ceil(visible(ps).length / 48) - 1) },
    (_, i) => "/collections/page/" + (i + 2),
  ),
  "/about",
  "/lookbook",
  "/partnership",
  "/contact",
  "/safety",
  "/faq",
  "/panduan",
  ...[...guides, ...(ps.articles || [])].map((a) => "/panduan/" + a.slug),
  "/privacy",
  "/terms",
  ...groups(visible(ps)).map((c) => "/collections/" + slug(c)),
  ...visible(ps).map((p) => "/product/" + p.slug),
];
export function render(path, ps) {
  const k = path.replace(/\/$/, "") + "/",
    opt = ps.meta?.[k] || {};
  let h = page(path, ps);
  if (!h) return null;
  if (opt.title)
    h = h
      .replace(/<title>.*?<\/title>/, () => `<title>${e(opt.title)}</title>`)
      .replace(
        /property="og:title" content="[^"]*"/,
        () => `property="og:title" content="${e(opt.title)}"`,
      );
  if (opt.description)
    h = h.replace(
      /((?:name="description"|property="og:description") content=")[^"]*"/g,
      (_, a) => a + e(opt.description) + '"',
    );
  if (opt.noindex || (opt.canonical && opt.canonical !== k))
    h = h.replace(
      "</head>",
      '<meta name="robots" content="noindex,follow"></head>',
    );
  if (opt.canonical)
    h = h
      .replace(
        /property="og:url" content="[^"]*"/,
        () => `property="og:url" content="${root + e(opt.canonical)}"`,
      )
      .replace(
        /rel="canonical" href="[^"]+"/,
        () => `rel="canonical" href="${root + e(opt.canonical)}"`,
      );
  if (opt.alt && k.startsWith("/product/"))
    h = h.replace(
      /(id="mainPhoto"[^>]+alt=")[^"]*"/,
      (_, a) => a + e(opt.alt) + '"',
    );
  return h;
}
export const sitemap = (ps) => {
  const items = visible(ps);
  return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">${routes(
    ps,
  )
    .map((path) => {
      const k = path === "/" ? "/" : path + "/",
        m = ps.meta?.[k],
        p = items.find((x) => prod(x) === k),
        a = ps.articles?.find((x) => path === "/panduan/" + x.slug);
      if (
        m?.omitSitemap ||
        m?.noindex ||
        (m?.canonical && m.canonical !== k) ||
        (p && !p.indexable)
      )
        return "";
      return `<url><loc>${root + k}</loc>${a?.updated ? "<lastmod>" + e(a.updated) + "</lastmod>" : ""}${(p?.images || []).map((i) => `<image:image><image:loc>${e(absolute(i.src))}</image:loc></image:image>`).join("")}</url>`;
    })
    .join("")}</urlset>`;
};
