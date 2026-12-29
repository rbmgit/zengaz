import { esc as e, rup } from "./format.mjs";
const asset = (x) => x + (x.includes("?") ? "&" : "?") + "v=4.2.1";
export const privatePaths = [
  "/penawaran",
  "/keranjang",
  "/checkout",
  "/pesanan",
  "/akun",
];
export function basket(path, ps, flags) {
  const [rfq, cart, checkout, receipt, account] = privatePaths.map(
    (p) => path === p,
  );
  const enabled = rfq ? flags.rfq : flags.retail;
  const input = (k, label, type = "text", ac = "off", required = true) =>
    `<label>${label}<input type="${type}" autocomplete="${ac}" maxlength="180" name="${k}" ${required ? "required" : ""} ${k === "phone" ? 'inputmode="tel" pattern="[+0-9 &#45;]{9,20}" placeholder="08…"' : ""} ${k === "name" ? 'minlength="2"' : ""}></label>`;
  const address = `<div class="regions">${["Provinsi", "Kota / Kabupaten", "Kecamatan", "Desa / Kelurahan"].map((name, i) => `<div class="region"><label for="loc${i}">${name}</label><button id="loc${i}" type="button" aria-haspopup="dialog" disabled>Pilih ${name.toLowerCase()}</button><input type="hidden" name="${["province", "city", "district", "village"][i]}"></div>`).join("")}
 <input type="hidden" name="villageCode"><label>Kode pos<input name="postcode" inputmode="numeric" readonly placeholder="Otomatis"></label>
 <div id="regionTip" role="status">Pilih wilayah sesuai alamat tujuan.</div></div>`;
  const consent = `<label class="consent"><input type="checkbox" name="consent" required><span>Saya dewasa dan menyetujui <a href="/terms/">ketentuan</a> serta <a href="/privacy/">kebijakan privasi</a>.</span></label>${enabled ? `<div class="cf-turnstile" data-sitekey="${e(flags.site)}" data-size="flexible"></div>` : ""}`;
  const estimate = `<button id="estimate" type="button" disabled>Cek ongkos kirim</button><div id="amount" role="status">${enabled ? "Pilih alamat untuk menghitung biaya pengiriman." : "Pengiriman belum tersedia."}</div>`;
  const contact = `<div class="pair">${input("name", "Nama lengkap", "text", "name") + input("phone", "WhatsApp", "tel", "tel")}</div>${input("email", "Email", "email", "email")}`;
  const street = `<label>Alamat lengkap<textarea name="address" required minlength="5" maxlength="180" rows="2" autocomplete="street-address" placeholder="Jalan, nomor rumah, RT/RW"></textarea></label>${input("notes", "Catatan pengiriman (opsional)", "text", "off", false)}`;
  const stage = (n, t) => `<h2><span>${n}</span>${t}</h2>`;
  const items = `<details class="selection" open><summary>${rfq ? "Pilihan grosir" : cart ? "Produk pilihan" : "Ringkasan pesanan"}<span id="brief"></span></summary><div id="items">${ps
    .filter((p) => rfq || p.price)
    .map(
      (p) =>
        `<div class="line" hidden data-ready="${p.retail ? "yes" : "no"}" data-key="${e(p.sku)}" data-unit="${e(p.price)}"><img width="74" height="74" loading="lazy" src="${e(asset(p.images[0].thumb || p.images[0].src))}" alt=""><div><strong><a href="/product/${e(p.slug)}/">${e(p.name)}</a></strong><small>${e(p.sku)}</small>${rfq ? "" : rup(p.price)}</div><input type="number" inputmode="numeric" min="1" max="999" aria-label="Jumlah ${e(p.sku)}"><button aria-label="Hapus ${e(p.sku)}">×</button></div>`,
    )
    .join(
      "",
    )}</div><p id="sum"></p>${rfq ? "" : `<div class="totals"><span>Pengiriman</span><span id="freight">—</span><strong>Total</strong><strong id="grand">—</strong></div>`}<a href="/collections/">Pilih desain lain ↗</a></details>`;
  const methods = enabled ? Object.entries(flags.methods || {}) : [];
  const payment = `${enabled ? '<input type="hidden" name="method" value="doku_checkout">' : ""}<div class="payList">${methods.map(([, v]) => `<span>${e(v)}</span>`).join("") || '<div class="closedPay">Pembayaran online belum dibuka.</div>'}</div>${enabled ? `<small>${flags.live ? "Pembayaran melalui DOKU Checkout." : "DOKU Checkout Sandbox · transaksi uji tanpa dana nyata."} Metode yang tampil mengikuti aktivasi merchant.</small>` : ""}`;
  const form = (body) =>
    `<form id="submitTrade" data-active="${enabled ? "yes" : "no"}" method="post">${body}</form>`;
  const title = [
    "Penawaran grosir",
    "Keranjang",
    "Checkout",
    "Lacak pesanan",
    "Pesanan akun",
  ][privatePaths.indexOf(path)];
  let body;
  if (checkout)
    body = form(
      stage(1, "Informasi pelanggan") +
        contact +
        (enabled
          ? `<details><summary>Gunakan akun (opsional)</summary>${input("password", "Kata sandi akun", "password", "current-password", false)}</details>`
          : "") +
        stage(2, "Pengiriman") +
        address +
        street +
        estimate +
        stage(3, "Pembayaran") +
        payment +
        stage(4, "Konfirmasi") +
        consent +
        '<button type="submit" class="go" disabled>Pesan &amp; Bayar →</button>',
    );
  if (cart)
    body =
      (enabled
        ? form("<h2>Estimasi pengiriman</h2>" + address + estimate)
        : "<p>Biaya pengiriman mengikuti tujuan dan ketersediaan layanan.</p>") +
      '<a id="next" class="go" href="/checkout/">Checkout →</a>';
  if (rfq)
    body =
      (enabled
        ? form(
            "<h2>Informasi toko</h2>" +
              input(
                "company",
                "Nama toko atau perusahaan",
                "text",
                "organization",
              ) +
              contact +
              address +
              street +
              consent +
              '<button type="submit" class="go">Kirim permintaan →</button>',
          )
        : '<h2>Pembelian untuk toko</h2><p>Salin pilihan beserta jumlahnya, lalu kirim ke <a href="https://www.instagram.com/zengaz.id/">@zengaz.id</a> dengan nama toko dan kota tujuan.</p>') +
      '<button id="copyList" class="go">Salin daftar untuk Instagram</button>';
  if (receipt)
    body = form(
      "<p>Gunakan kode akses privat yang Anda terima saat memesan.</p>" +
        input("ticket", "Kode akses privat") +
        '<button type="submit" class="go">Periksa status →</button>',
    );
  if (account)
    body = enabled
      ? form(
          input("email", "Email", "email", "email") +
            input("password", "Kata sandi", "password", "current-password") +
            consent +
            '<button type="submit" class="go">Lihat pesanan</button>',
        )
      : '<p>Punya kode akses privat? <a href="/pesanan/">Lacak pesanan →</a></p>';
  return `<section class="checkout" id="basket" data-mode="${path.slice(1)}"><h1>${title}<span>.</span></h1>${account || receipt ? "" : items}<div class="summary">${body}<div id="feedback" role="status"></div><div id="receipt"></div></div>${flags.retail && !receipt ? '<a href="/pesanan/">Lacak pesanan ↗</a>' : ""}</section>
 <dialog id="picker" aria-labelledby="pickerTitle"><div><h2 id="pickerTitle">Pilih wilayah</h2><button type="button" class="close" aria-label="Tutup">×</button></div><input type="search" placeholder="Ketik untuk mencari" aria-label="Cari wilayah"><div id="options"></div></dialog>`;
}
