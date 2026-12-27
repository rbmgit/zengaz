import { esc as e, rup } from "./format.mjs";
export const privatePaths = [
  "/penawaran",
  "/keranjang",
  "/checkout",
  "/pesanan",
  "/akun",
];
export function basket(path, ps, flags) {
  const rfq = path === "/penawaran",
    account = path === "/akun",
    receipt = path === "/pesanan",
    cart = path === "/keranjang";
  const title = [
    "Penawaran grosir",
    "Keranjang",
    "Ringkasan pesanan",
    "Status pesanan",
    "Pesanan akun",
  ][privatePaths.indexOf(path)];
  const input = (k, title, type = "text", required = true) =>
    `<label>${title}<input name="${k}" type="${type}" maxlength="180" ${required ? "required" : ""}></label>`;
  const enabled = rfq ? flags.rfq : flags.retail;
  return `<section class="prose checkout" id="basket" data-mode="${path.slice(1)}"><p class="eyebrow">ZENGAZ / INDONESIA</p><h1>${title}<span>.</span></h1>
${
  account || receipt
    ? ""
    : `<div id="items">${ps
        .filter((p) => rfq || p.retail)
        .map(
          (p) =>
            `<div class="line" hidden data-key="${e(p.sku)}" data-unit="${e(p.price)}"><img width="74" height="74" loading="lazy" src="${e(p.images[0].thumb || p.images[0].src)}" alt=""><div><strong>${e(p.name)}</strong><br>${e(p.sku)} ${rfq ? "" : rup(p.price)}</div><input type="number" min="1" max="999" aria-label="Jumlah ${e(p.sku)}"><button aria-label="Hapus ${e(p.sku)}">×</button></div>`,
        )
        .join(
          "",
        )}</div><p id="sum"></p><a href="/collections/">Pilih desain lain ↗</a>`
}
${
  cart
    ? '<p><a href="/checkout/">Lanjutkan →</a></p>'
    : receipt
      ? '<form id="submitTrade"><label>Kode akses privat<input name="ticket" autocomplete="off" required></label><button class="go">Periksa</button></form>'
      : enabled
        ? `<form id="submitTrade">
${account ? "" : (rfq ? input("company", "Nama toko atau perusahaan") : "") + input("name", "Nama kontak") + input("phone", "WhatsApp", "tel") + input("address", "Alamat tujuan") + input("postcode", "Kode pos") + input("notes", "Catatan (opsional)", "text", false)}
${input("email", "Email", "email")}${rfq ? "" : input("password", account ? "Kata sandi" : "Kata sandi akun (kosongkan untuk tamu)", "password", account)}
<label><input type="checkbox" name="consent" required> Saya dewasa dan menyetujui <a href="/terms/">ketentuan</a> serta <a href="/privacy/">privasi</a>.</label><div class="cf-turnstile" data-sitekey="${e(flags.site)}"></div>
<button class="go">${rfq ? "Kirim permintaan" : account ? "Lihat pesanan" : "Buat pesanan uji"}</button></form>`
        : '<p>Hubungi <a href="https://www.instagram.com/zengaz.id/">@zengaz.id</a> untuk harga dan ketersediaan. Sertakan kode desain, jumlah, dan kota tujuan.</p>'
}
${rfq ? '<button id="copyList" class="go">Salin daftar untuk Instagram</button>' : flags.retail ? '<p><a href="/pesanan/">Lacak pesanan</a> · <a href="/akun/">Akun</a></p>' : ""}
<p id="feedback" role="status"></p><div id="receipt"></div></section>`;
}
