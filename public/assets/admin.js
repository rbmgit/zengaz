const $ = (s) => document.querySelector(s),
  E = (x) =>
    String(x ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    ),
  rp = (n) => "Rp" + Number(n).toLocaleString("id-ID");
const pages = {
  global: "Katalog Global",
  verification: "Verifikasi",
  quotes: "Penawaran",
  orders: "Pesanan",
  payments: "Pembayaran",
  customers: "Kontak trade",
  editorial: "Redaksi",
  seo: "SEO",
  gsc: "Search Console",
  "": "Ringkasan",
  products: "Produk",
  collections: "Koleksi",
  inventory: "Persediaan",
  "stock-movements": "Mutasi stok",
  stocktake: "Stok opname",
  media: "Media",
  partnerships: "Kemitraan",
  analytics: "Kualitas katalog",
  users: "Pengguna",
  settings: "Pengaturan",
  shipping: "Pengiriman & Checkout",
  "checkout-test": "Uji Checkout Pemilik",
  "audit-logs": "Audit log",
};
const navGroups = [
  { label: "OVERVIEW", items: [["", "Ringkasan"]] },
  {
    label: "PENJUALAN",
    items: [["orders", "Pesanan"], ["payments", "Pembayaran"], ["quotes", "Penawaran"], ["verification", "Verifikasi"]],
  },
  {
    label: "KATALOG",
    items: [["products", "Produk Indonesia"], ["collections", "Koleksi"], ["global", "Katalog Global"], ["media", "Media"], ["analytics", "Kualitas katalog"]],
  },
  {
    label: "PERSEDIAAN",
    items: [["inventory", "Persediaan"], ["stock-movements", "Mutasi stok"], ["stocktake", "Stok opname"]],
  },
  {
    label: "PEMASARAN",
    items: [["seo", "SEO"], ["gsc", "Search Console"], ["editorial", "Redaksi"]],
  },
  {
    label: "KEMITRAAN",
    items: [["partnerships", "Kemitraan"], ["customers", "Kontak Trade"]],
  },
  {
    label: "PENGATURAN",
    items: [["settings", "Pengaturan"], ["shipping", "Pengiriman & Checkout"], ["checkout-test", "Uji Checkout Pemilik"], ["users", "Pengguna & Hak Akses"], ["audit-logs", "Audit Log"]],
  },
];
const key =
  (window.previewPath || location.pathname).split("/").filter(Boolean)[1] || "";
let cfg = {},
  role = "",
  demo = false,
  products = [],
  balances = [],
  movements = [],
  inquiries = [],
  warehouses = [],
  trades = [],
  globalRows = [],
  demoStock = new Map();
const content = $("#content"),
  notice = $("#notice");
$("#title").textContent = pages[key] || "Admin";
$("#nav").innerHTML = navGroups
  .map(
    (group) => `<details class="navGroup" ${group.items.some(([k]) => k === key) ? "open" : ""}><summary>${group.label}</summary><div>${group.items
      .map(([k, v]) => `<a class="${k === key ? "active" : ""}" href="/admin/${k ? k + "/" : ""}">${v}</a>`)
      .join("")}</div></details>`,
  )
  .join("");
const metric = (l, v) =>
    `<div class="metric"><span>${l}</span><strong>${v}</strong></div>`,
  panel = (t, html) => `<div class="panel"><h2>${t}</h2>${html}</div>`,
  table = (cols, rows) =>
    `<div class="tablewrap"><table><thead><tr>${cols.map((x) => `<th>${x}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c, i) => `<td data-label="${E(cols[i])}">${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`,
  status = (x) => `<span class="pill">${E(x)}</span>`,
  stock = (p) => {
    let a = demo
      ? [...demoStock.values()].filter((b) => b.sku === p.sku)
      : balances.filter((b) => b.sku === p.sku);
    return a.length ? a.reduce((n, b) => n + b.sellable - b.reserved, 0) : null;
  };
function allow(roles) {
  if (!roles.includes(role)) {
    content.innerHTML = panel(
      "Akses dibatasi",
      "<p>Peran Anda tidak memiliki izin untuk halaman ini.</p>",
    );
    return false;
  }
  return true;
}
function modal(html) {
  $("#modalbody").innerHTML = html;
  $("#dialogError").textContent = "";
  $("#modal").showModal();
}
$("#dismiss").onclick = () => $("#modal").close();
function download(rows, name) {
  if (!rows.length) return;
  let keys = Object.keys(rows[0]),
    safe = (v) => {
      let s = String(v ?? "");
      if (/^\s*[=+\-@\t\r]/.test(s)) s = "'" + s;
      return '"' + s.replaceAll('"', '""') + '"';
    },
    csv = [
      keys.map(safe).join(","),
      ...rows.map((r) => keys.map((k) => safe(r[k])).join(",")),
    ].join("\n");
  let a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob(["\ufeff" + csv], { type: "text/csv" }),
  );
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function render() {
  const access = {
    global: ["CATALOGUE_ADMIN"],
    products: ["READ_ONLY", "CATALOGUE_ADMIN", "WAREHOUSE_OPERATOR"],
    collections: ["READ_ONLY", "CATALOGUE_ADMIN"],
    inventory: ["WAREHOUSE_OPERATOR", "READ_ONLY"],
    "stock-movements": ["WAREHOUSE_OPERATOR", "READ_ONLY"],
    stocktake: ["WAREHOUSE_OPERATOR"],
    media: ["CATALOGUE_ADMIN"],
    partnerships: ["B2B_ADMIN"],
    analytics: ["READ_ONLY"],
  };
  for (const a of document.querySelectorAll("#nav a")) {
    let k = a.getAttribute("href").split("/")[2];
    a.hidden = !!k && role !== "OWNER" && !access[k]?.includes(role);
  }
  if (
    [
      "verification",
      "quotes",
      "orders",
      "payments",
      "customers",
      "editorial",
      "seo",
    ].includes(key)
  ) {
    if (allow(["OWNER"])) workspace().catch(err);
    return;
  }
  if (key === "gsc") {
    if (allow(["OWNER"])) searchConsole();
    return;
  }
  switch (key) {
    case "global": if (allow(["OWNER","CATALOGUE_ADMIN"])) globalEditor().catch(err); break;
    case "":
      overview();
      break;
    case "products":
      if (
        allow(["OWNER", "CATALOGUE_ADMIN", "WAREHOUSE_OPERATOR", "READ_ONLY"])
      )
        productList();
      break;
    case "collections":
      if (allow(["OWNER", "CATALOGUE_ADMIN", "READ_ONLY"])) collectionList();
      break;
    case "inventory":
      if (allow(["OWNER", "WAREHOUSE_OPERATOR", "READ_ONLY"])) inventory();
      break;
    case "stock-movements":
      if (allow(["OWNER", "WAREHOUSE_OPERATOR", "READ_ONLY"])) ledger();
      break;
    case "stocktake":
      if (allow(["OWNER", "WAREHOUSE_OPERATOR"])) stocktake();
      break;
    case "media":
      if (allow(["OWNER", "CATALOGUE_ADMIN"])) media();
      break;
    case "partnerships":
      if (allow(["OWNER", "B2B_ADMIN"])) {
        partnerships();
        if (inquiries.length) {
          content.insertAdjacentHTML(
            "beforeend",
            '<button id="inqcsv">Ekspor CSV</button>',
          );
          $("#inqcsv").onclick = () => download(inquiries, "kemitraan.csv");
        }
      }
      break;
    case "users":
      if (allow(["OWNER"])) users().then(manage);
      break;
    case "settings":
      if (allow(["OWNER"])) settings();
      break;
    case "shipping":
      if (allow(["OWNER"])) shippingWorkspace().catch(err);
      break;
    case "checkout-test":
      if (allow(["OWNER"])) checkoutTest();
      break;
    case "audit-logs":
      if (allow(["OWNER"])) logs();
      break;
    case "analytics":
      if (allow(["OWNER", "READ_ONLY"])) analytics();
      break;
  }
}
function editProduct(p) {
  let val = (k, d = "") => E(p?.[k] ?? d),
    field = (k, l, type = "text", extra = "") =>
      `<label>${l}<input name="${k}" type="${type}" value="${val(k)}" ${extra}></label>`;
  modal(
    `<h2>${p ? "Edit produk" : "Produk baru"}</h2><form id="productform"><div class="formgrid">${field("sku", "SKU permanen", "text", p ? "readonly" : 'required pattern="(ZG|CL)-[0-9]{4,}"')}${field("name", "Nama desain", "text", "required")}${field("brand", "Merek", "text", "required")}${field("collection", "Kategori internal", "text", "required")}${field("price", "Harga (Rp)", "number", role === "OWNER" ? 'required min="1"' : "readonly")}${field("seo_title", "Judul SEO", "text", 'maxlength="90"')}${field("seo_description", "Deskripsi SEO", "text", 'maxlength="220"')}${field("minimum_stock", "Batas stok rendah", "number", 'min="0"')}<label>Persetujuan harga<select name="price_status" ${role !== "OWNER" ? "disabled" : ""}><option>preliminary</option><option ${p?.price_status === "approved" ? "selected" : ""}>approved</option></select></label><label class="wide">Spesifikasi (JSON, hanya data terverifikasi)<textarea name="specifications">${E(JSON.stringify(p?.specifications || {}, null, 2))}</textarea></label>${field("official_model", "Model resmi")}${field("official_code", "Kode pabrikan")}${field("reference_page", "Halaman referensi", "number")}${field("model_candidate", "Model kandidat")}${field("verification_notes", "Catatan verifikasi")}${field("price_reason", "Alasan perubahan harga")}<label>Status<select name="status">${["draft", "published", "pending", "archived"].map((x) => `<option ${x === (p?.status || "draft") ? "selected" : ""}>${x}</option>`).join("")}</select></label><label>Verifikasi<select name="verification">${["unverified", "probable", "verified"].map((x) => `<option ${x === p?.verification ? "selected" : ""}>${x}</option>`).join("")}</select></label><label>Unggulan<select name="featured"><option value="false">Tidak</option><option value="true" ${p?.featured ? "selected" : ""}>Ya</option></select></label><label class="wide">Deskripsi<textarea name="description">${val("description")}</textarea></label></div><div class="actions"><button class="primary">Simpan</button></div></form>`,
  );
  $("#productform").onsubmit = async (e) => {
    e.preventDefault();
    try {
      let d = Object.fromEntries(new FormData(e.target));
      let reason = d.price_reason;
      delete d.price_reason;
      d.minimum_stock = Number(d.minimum_stock);
      d.price = Number(d.price);
      d.updated_at = p?.updated_at;
      try {
        d.specifications = JSON.parse(d.specifications);
        if (
          !d.specifications ||
          Array.isArray(d.specifications) ||
          typeof d.specifications !== "object"
        )
          throw Error();
      } catch {
        throw Error("Format spesifikasi harus berupa objek JSON.");
      }
      d.reference_page = d.reference_page ? Number(d.reference_page) : null;
      d.featured = d.featured === "true";
      d.slug =
        p?.slug ||
        d.name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "");
      if (!p && products.some((x) => x.sku === d.sku || x.slug === d.slug))
        throw Error("SKU atau slug sudah ada.");
      if (
        d.verification === "verified" &&
        (!d.official_model || !d.reference_page || !d.verification_notes)
      )
        throw Error("Isi model, halaman, dan catatan verifikasi.");
      if (p && p.price !== d.price && !reason.trim())
        throw Error("Alasan perubahan harga wajib.");
      if (d.status === "published" && !p?.images?.length)
        throw Error("Tambahkan foto sebelum publikasi.");
      if (p && p.price !== d.price) d.price_status = "preliminary";
      if (
        !confirm(
          "Simpan " + d.sku + " · " + d.status + " · " + rp(d.price) + "?",
        )
      )
        return;
      if (demo) {
        if (p && p.price !== d.price)
          historyRows.unshift({
            created_at: new Date().toISOString(),
            sku: d.sku,
            old_price: p.price,
            new_price: d.price,
            reason,
          });
        if (p) Object.assign(p, d);
        else products.push({ ...d, images: [], stock: null });
        render();
      } else {
        await api("rpc/save_product", "POST", {
          item: { ...d, operation: p ? "update" : "create" },
          price_reason: reason,
        });
        await startLive();
      }
      $("#modal").close();
    } catch (e) {
      err(e);
    }
  };
}
const types = [
  "opening",
  "incoming",
  "outgoing",
  "reserve",
  "release",
  "fulfill",
  "customer_return",
  "supplier_return",
  "damage",
  "adjustment",
  "transfer",
];
function movement() {
  modal(
    `<h2>Catat mutasi stok</h2><form id="movement"><div class="formgrid"><label>SKU<select name="sku">${products.map((p) => `<option value="${E(p.sku)}">${E(p.sku + " — " + p.name)}</option>`).join("")}</select></label><label>Jenis<select name="kind">${types
      .filter((t) => role === "OWNER" || !["opening", "adjustment"].includes(t))
      .map((t) => `<option>${t}</option>`)
      .join(
        "",
      )}</select></label><label>Gudang<select name="warehouse_id">${warehouses.map((w) => `<option value="${E(w.id)}">${E(w.name)}</option>`).join("")}</select></label><label>Gudang tujuan (transfer)<select name="destination_id"><option value="">—</option>${warehouses.map((w) => `<option value="${E(w.id)}">${E(w.name)}</option>`).join("")}</select></label><label>Jumlah (adjustment boleh negatif)<input name="quantity" type="number" required step="1"></label><label>Referensi<input name="reference" maxlength="100"></label><label class="wide">Catatan / alasan<textarea name="notes"></textarea></label></div><div class="actions"><button class="primary">Catat</button></div></form>`,
  );
  let requestId = demo
    ? "demo-" + Date.now() + "-" + Math.random()
    : crypto.randomUUID();
  $("#movement").onsubmit = async (e) => {
    e.preventDefault();
    let b = e.target.querySelector("button");
    b.disabled = true;
    try {
      let d = Object.fromEntries(new FormData(e.target));
      d.quantity = Number(d.quantity);
      d.destination_id = d.destination_id || null;
      d.request_id = requestId;
      if (!confirm(d.kind + " · " + d.sku + " · " + d.quantity + " unit?"))
        return;
      if (demo) {
        demoMove(d);
        render();
      } else {
        await api("rpc/record_movement", "POST", { item: d });
        await startLive();
      }
      $("#modal").close();
    } catch (e) {
      err(e);
    } finally {
      b.disabled = false;
    }
  };
}
function demoMove(d) {
  let k = d.sku + "|" + d.warehouse_id,
    b = {
      ...(demoStock.get(k) || {
        sku: d.sku,
        sellable: 0,
        reserved: 0,
        damaged: 0,
      }),
    },
    q = d.quantity;
  if (
    !Number.isInteger(q) ||
    (["opening", "stocktake"].includes(d.kind) && q < 0) ||
    (!["opening", "adjustment", "stocktake"].includes(d.kind) && q <= 0)
  )
    throw Error("Jumlah tidak valid.");
  if (!demoStock.has(k) && d.kind !== "opening")
    throw Error("Catat opening balance dahulu.");
  if (d.kind === "opening" && demoStock.has(k))
    throw Error("Opening sudah dicatat.");
  if (["adjustment", "stocktake"].includes(d.kind) && !d.notes.trim())
    throw Error("Alasan wajib.");
  switch (d.kind) {
    case "opening":
    case "incoming":
    case "customer_return":
    case "adjustment":
      b.sellable += q;
      break;
    case "outgoing":
    case "supplier_return":
      b.sellable -= q;
      break;
    case "reserve":
      b.reserved += q;
      break;
    case "release":
      b.reserved -= q;
      break;
    case "fulfill":
      b.reserved -= q;
      b.sellable -= q;
      break;
    case "damage":
      b.sellable -= q;
      b.damaged += q;
      break;
    case "stocktake":
      b.sellable = q;
      break;
    default:
      throw Error("Transfer membutuhkan gudang kedua.");
  }
  if (b.sellable < 0 || b.reserved < 0 || b.reserved > b.sellable)
    throw Error("Stok tidak mencukupi.");
  demoStock.set(k, b);
  movements.unshift({ ...d, created_at: new Date().toISOString() });
}
function media() {
  content.innerHTML = panel(
    "Foto katalog",
    `<div class="toolbar"><input id="search" aria-label="Cari" placeholder="Cari SKU atau produk">${demo ? "" : '<button id="upload" class="primary">Unggah foto</button>'}</div><div class="media" id="media"></div>`,
  );
  function fill() {
    let q = $("#search").value.toLowerCase();
    $("#media").innerHTML = products
      .filter((p) => (p.sku + " " + p.name).toLowerCase().includes(q))
      .flatMap((p) =>
        p.images.map(
          (i, index) =>
            `<article><img src="${E(i.thumb || i.src)}" alt="${E(p.name)}"><small>${E(p.sku)} · ${E(i.label)}</small>${index ? `<button data-up="${E(p.sku)}" data-index="${index}">↑ Geser</button>` : ""}</article>`,
        ),
      )
      .join("");
  }
  $("#search").oninput = fill;
  fill();
  $("#media").onclick = run(async (e) => {
    let { up, index } = e.target.dataset;
    if (!up) return;
    let a = products.find((x) => x.sku === up).images;
    if (demo) {
      [a[index - 1], a[index]] = [a[index], a[index - 1]];
      fill();
    } else {
      await rpc("promote_image", { code: up, photo: a[index].id });
      await startLive();
    }
  });
  if ($("#upload"))
    $("#upload").onclick = () => {
      modal(
        `<h2>Unggah foto</h2><form id="uploadform"><label>Produk<select name="sku">${products.map((p) => `<option>${E(p.sku)}</option>`).join("")}</select></label><label>Label<input name="label" required></label><label>Foto<input type="file" accept="image/png,image/jpeg,image/webp" name="file" required></label><div class="actions"><button class="primary">Unggah</button></div></form>`,
      );
      $("#uploadform").onsubmit = async (e) => {
        e.preventDefault();
        try {
          let d = new FormData(e.target),
            f = d.get("file");
          if (
            f.size > 8e6 ||
            !["image/png", "image/jpeg", "image/webp"].includes(f.type)
          )
            throw Error("File tidak valid.");
          let bitmap = await createImageBitmap(f);
          let c = document.createElement("canvas");
          if (bitmap.width * bitmap.height > 30000000)
            throw Error("Resolusi terlalu besar.");
          let scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
          c.width = Math.round(bitmap.width * scale);
          c.height = Math.round(bitmap.height * scale);
          let ctx = c.getContext("2d");
          ctx.fillStyle = "white";
          ctx.fillRect(0, 0, c.width, c.height);
          ctx.drawImage(bitmap, 0, 0, c.width, c.height);
          let blob = await new Promise((r) => c.toBlob(r, "image/webp", 0.85));
          if (!blob || blob.size > 2000000)
            throw Error("Gunakan foto lebih kecil.");
          let r = await fetch(
            "/api/upload?" +
              new URLSearchParams({ sku: d.get("sku"), label: d.get("label") }),
            {
              method: "POST",
              headers: { "Content-Type": "image/webp" },
              body: blob,
            },
          );
          if (!r.ok) throw Error("Unggah ditolak (" + r.status + ").");
          await startLive();
          $("#modal").close();
        } catch (e) {
          err(e);
        }
      };
    };
}
function partnerships() {
  content.innerHTML = panel(
    "Permintaan kemitraan",
    inquiries.length
      ? table(
          ["Nama", "Usaha", "Kota", "Status", "Aksi"],
          inquiries.map((i) => [
            E(i.name),
            E(i.business),
            E(i.city),
            status(i.status),
            `<button data-inquiry="${E(i.id)}">Buka</button>`,
          ]),
        )
      : '<p class="empty">Belum ada permintaan masuk.</p>',
  );
  document.querySelectorAll("[data-inquiry]").forEach(
    (b) =>
      (b.onclick = () => {
        let i = inquiries.find((x) => String(x.id) === b.dataset.inquiry);
        modal(
          `<h2>${E(i.business)}</h2><p>${E(i.name)} · ${E(i.email)} · ${E(i.phone)}</p><p>${E(i.message)}</p><form id="inq"><label>Status<select name="status">${["new", "contacted", "follow_up", "negotiation", "converted", "closed"].map((x) => `<option ${x === i.status ? "selected" : ""}>${x}</option>`).join("")}</select></label><label>Catatan internal<textarea name="internal_notes">${E(i.internal_notes)}</textarea></label><label>Follow-up<input name="follow_up" type="date" value="${E(i.follow_up)}"></label><button class="primary">Simpan</button></form>`,
        );
        $("#inq").onsubmit = async (e) => {
          e.preventDefault();
          try {
            let d = Object.fromEntries(new FormData(e.target));
            d.follow_up = d.follow_up || null;
            await api(
              "partnership_inquiries?id=eq." + encodeURIComponent(i.id),
              "PATCH",
              d,
            );
            await startLive();
            $("#modal").close();
          } catch (e) {
            err(e);
          }
        };
      }),
  );
}
async function users() {
  if (demo) {
    content.innerHTML = panel(
      "Pengguna",
      '<p class="muted">Preview: OWNER. Pengguna produksi dikelola melalui Supabase Auth dan penetapan peran.</p>',
    );
    return;
  }
  try {
    let a = await api("user_roles?select=*");
    content.innerHTML = panel(
      "Peran pengguna",
      table(
        ["User ID", "Peran"],
        a.map((x) => [E(x.user_id), E(x.role)]),
      ) +
        '<p class="muted">Buat akun di Supabase Auth, lalu salin UUID ke formulir di bawah.</p>',
    );
  } catch (e) {
    err(e);
  }
}
async function logs() {
  if (demo) {
    content.innerHTML = panel(
      "Audit log",
      '<p class="empty">Tidak ada audit produksi pada preview.</p>',
    );
    return;
  }
  try {
    let a = await api("audit_logs?select=*&order=created_at.desc&limit=200");
    content.innerHTML = panel(
      "Audit log",
      table(
        ["Waktu", "Tabel", "Operasi", "User"],
        a.map((x) => [
          E(x.created_at),
          E(x.table_name),
          E(x.action),
          E(x.actor),
        ]),
      ),
    );
  } catch (e) {
    err(e);
  }
}
async function settings() {
  content.innerHTML = panel(
    "Pengaturan",
    `<p class="muted">Kontak, persetujuan harga dan analitik perlu konfigurasi pemilik.</p><form id="settings"><label>Tampilan stok publik<select name="value"><option>none</option><option>status</option><option>exact</option></select></label><button class="primary" ${demo ? "disabled" : ""}>Simpan</button></form>`,
  );
  if (!demo) {
    try {
      let a = await api("site_settings?key=eq.stock_visibility");
      if (a.length) $("#settings").elements.value.value = a[0].value;
      $("#settings").onsubmit = async (e) => {
        e.preventDefault();
        try {
          await api("site_settings?key=eq.stock_visibility", "PATCH", {
            value: new FormData(e.target).get("value"),
          });
          notice.textContent = "Pengaturan tersimpan.";
        } catch (e) {
          err(e);
        }
      };
    } catch (e) {
      err(e);
    }
  }
}

async function post(endpoint, payload = {}) {
  let r = await fetch("/api/" + endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  let result = await r.json().catch(() => null);
  if (r.status === 401) {
    if ($("#modal").open) $("#modal").close();
    login();
    throw Error("Login diperlukan. Periksa akun atau masuk kembali.");
  }
  if (!r.ok)
    throw Error(result?.error || "Permintaan gagal (" + r.status + ").");
  return result;
}
const api = (path, verb = "GET", body) => post("admin", { path, verb, body });
const rpc = (name, body) => api("rpc/" + name, "POST", body);
const err = (e) => {
  let out = $("#modal").open ? $("#dialogError") : notice;
  out.textContent = e.message || "Operasi gagal.";
  out.scrollIntoView({ block: "nearest" });
};
const run = (fn) => async (ev) => {
  if (ev?.type === "submit") ev.preventDefault();
  let b = ev?.currentTarget;
  if (b === content) b = null;
  if (b?.tagName === "FORM")
    b = b.querySelector("button[type=submit],button:not([type])");
  if (b) b.disabled = true;
  try {
    await fn(ev);
  } catch (ex) {
    err(ex);
  } finally {
    if (b) b.disabled = false;
  }
};
const formData = (form) => Object.fromEntries(new FormData(form));
let collections = [],
  historyRows = [],
  sessions = [],
  cursor = 0;
function login() {
  role = "";
  products = [];
  historyRows = [];
  balances = [];
  inquiries = [];
  sessions = [];
  movements = [];
  $("#modalbody").replaceChildren();
  content.innerHTML = panel(
    "Masuk ke workspace",
    `<form id="login" method="post"><label>Email<input name="email" type="email" autocomplete="username" required></label><label>Kata sandi<input name="password" type="password" autocomplete="current-password" required></label><button class="primary">Masuk</button></form>`,
  );
  $("#logout").hidden = true;
  $("#mode").textContent = "Belum masuk";
  $("#login").onsubmit = run(async (ev) => {
    await post("login", formData(ev.target));
    await startLive();
  });
}
async function startDemo() {
  demo = true;
  role = "OWNER";
  let seed = window.previewSeed
    ? structuredClone(window.previewSeed)
    : await fetch("/local-seed").then((r) => r.json());
  products = seed.map((p) => ({
    ...p,
    images: p.images.map((i) => ({
      ...i,
      thumb: window.previewAssets?.[i.thumb] || i.thumb,
    })),
  }));
  collections = [...new Set(products.map((p) => p.collection))];
  warehouses = [{ id: "main", name: "Gudang utama" }];
  try {
    const globalSeed = window.catalog || await fetch("/local-global.json").then((r) => r.json());
    globalRows = globalSeed.map((doc) => ({ doc, active: true }));
  } catch {
    globalRows = [];
  }
  $("#mode").textContent = "PREVIEW · OWNER";
  notice.textContent =
    "Demo lokal. Perubahan sementara akan hilang saat pindah halaman atau memuat ulang.";
  render();
}
async function startLive() {
  const me = await post("me");
  role = (
    await api("user_roles?select=role&user_id=eq." + encodeURIComponent(me.id))
  )[0]?.role;
  if (!role) {
    $("#logout").hidden = false;
    content.innerHTML = panel("Akses dibatasi", "Akun belum diberi peran.");
    return;
  }
  $("#mode").textContent = role;
  $("#logout").hidden = false;
  notice.textContent = "";
  products = [];
  balances = [];
  movements = [];
  inquiries = [];
  warehouses = [];
  trades = [];
  globalRows = [];
  historyRows = [];
  sessions = [];
  if (role !== "B2B_ADMIN") {
    products = (await api("products?select=*,product_images(*)&order=sku")).map(
      (p) => ({
        ...p,
        images: p.product_images.sort((a, b) => a.position - b.position),
      }),
    );
    collections = (await api("collections?select=name&order=name")).map(
      (x) => x.name,
    );
  }
  if (["OWNER", "WAREHOUSE_OPERATOR", "READ_ONLY"].includes(role)) {
    balances = await api("inventory_balances?select=*");
    warehouses = await api("warehouses?select=*");
    cursor = 0;
    movements = await api(
      "inventory_movements?select=*&order=id.desc&limit=200",
    );
    sessions = await api(
      "stocktake_sessions?select=*,stocktake_items(*)&order=created_at.desc&limit=100",
    );
  }
  if (["OWNER", "B2B_ADMIN"].includes(role))
    inquiries = await api(
      "partnership_inquiries?select=*&order=created_at.desc",
    );
  if (role === "OWNER")
    {
      historyRows = await api("price_history?select=*&order=id.desc&limit=200");
      trades = (await rpc("manage_trade", { d: { kind: "read", op: "list" } })).trades || [];
      try {
        globalRows = (await rpc("global_workspace", {})).rows || [];
      } catch {
        globalRows = [];
      }
    }
  render();
}
const opts = (a) => a.map((v) => `<option>${E(v)}</option>`).join("");
const thumb = (p) =>
  p.images[0]
    ? `<img src="${E(p.images[0].thumb || p.images[0].src)}" alt="">`
    : "—";
function overview() {
  const published = products.filter((p) => p.status === "published").length,
    known = products.filter((p) => stock(p) != null),
    canStock = ["OWNER", "WAREHOUSE_OPERATOR", "READ_ONLY"].includes(role),
    low = known.filter((p) => stock(p) <= (p.minimum_stock || 0)),
    paidStatuses = new Set(["paid", "processing", "ready_to_ship", "shipped", "delivered", "completed"]),
    amount = (t) => Number(t.total || 0),
    created = (t) => new Date(t.created || t.created_at || 0),
    now = new Date(),
    sameDay = (t) => {
      const d = created(t);
      return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
    },
    sameMonth = (t) => {
      const d = created(t);
      return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
    },
    paid = trades.filter((t) => paidStatuses.has(t.status)),
    revenue = paid.reduce((n, t) => n + amount(t), 0),
    revenueToday = paid.filter(sameDay).reduce((n, t) => n + amount(t), 0),
    revenueMonth = paid.filter(sameMonth).reduce((n, t) => n + amount(t), 0),
    pending = trades.filter((t) => t.status === "pending_payment"),
    needsProcessing = trades.filter((t) => ["paid", "processing"].includes(t.status)),
    available = known.length ? known.reduce((n, p) => n + Math.max(0, stock(p)), 0) : "—",
    reserved = balances.reduce((n, b) => n + Number(b.reserved || 0), 0),
    outOfStock = known.length ? known.filter((p) => stock(p) === 0).length : "—",
    recent = trades.filter((t) => t.kind === "order").slice(0, 5),
    statusSummary = [...new Set(trades.map((t) => t.status))]
      .map((s) => `${E(s)}: ${trades.filter((t) => t.status === s).length}`)
      .join(" · ");
  const commerceMetrics = role === "OWNER"
    ? metric("Total revenue", rp(revenue)) +
      metric("Revenue hari ini", rp(revenueToday)) +
      metric("Revenue bulan ini", rp(revenueMonth)) +
      metric("Total pesanan", trades.filter((t) => t.kind === "order").length) +
      metric("Pending pembayaran", pending.length) +
      metric("Pesanan dibayar", paid.length) +
      metric("Pesanan perlu diproses", needsProcessing.length) +
      metric("Produk retail", products.length) +
      metric("Unit tersedia", available) +
      metric("Unit direservasi", reserved) +
      metric("Stok habis", outOfStock) +
      metric("Katalog global terbit", globalRows.length ? globalRows.filter((x) => x.active).length : "—")
    : "";
  content.innerHTML =
    `<div class="metrics">${commerceMetrics}${role === "B2B_ADMIN" ? "" : metric("Total desain", products.length) + metric("Dipublikasikan", published) + metric("Draf", products.filter((p) => p.status === "draft").length) + metric("Model terverifikasi", products.filter((p) => p.verification === "verified").length)}${role !== "OWNER" && canStock ? metric("Unit tersedia", available) + metric("Stok belum dikonfirmasi", products.length - known.length) + metric("Stok habis", outOfStock) : ""}${["OWNER", "B2B_ADMIN"].includes(role) ? metric("Permintaan baru", demo ? "—" : inquiries.filter((i) => i.status === "new").length) : ""}</div>` +
    (role === "B2B_ADMIN"
      ? '<a href="/admin/partnerships/">Buka kemitraan ↗</a>'
      : `<div class="overview">${panel(
          "Katalog desain",
          `<div class="quick">${products
            .slice(0, 6)
            .map(
              (p) =>
                `<a href="/admin/products/?sku=${E(p.sku)}">${thumb(p)}<div>${E(p.name)}<small>${E(p.sku)} · ${rp(p.price)}</small></div><span>↗</span></a>`,
            )
            .join("")}</div>`,
        )}<div>${panel("Tindakan cepat", `<div class="links"><a href="/admin/products/">Kelola produk ↗</a>${canStock ? '<a href="/admin/inventory/">Catat mutasi ↗</a><a href="/admin/stocktake/">Stok opname ↗</a>' : ""}</div>`)}${
          role === "OWNER" ? panel("Status pesanan", statusSummary || "Belum ada pesanan.") + panel("Pesanan terbaru", recent.length ? table(["No.", "Total", "Status", "Dibuat"], recent.map((t) => [E(t.number || "—"), rp(t.total), status(t.status), E(t.created || "—")])) : "Belum ada pesanan.") : ""}${
          canStock
            ? panel(
                "Perlu diperiksa",
                known.length
                  ? low.map((p) => E(p.sku)).join(", ") || "Tidak ada stok rendah."
                  : "Saldo pembukaan belum tercatat.",
              ) +
              panel(
                "Mutasi terbaru",
                movements
                  .slice(0, 4)
                  .map((m) => `<p>${E(m.sku)} · ${E(m.kind)} · ${E(m.quantity)}</p>`)
                  .join("") || "Belum ada mutasi.",
              )
            : ""
        }</div></div>`);
}
function productList() {
  const edit = ["OWNER", "CATALOGUE_ADMIN"].includes(role),
    selected = new Set();
  let page = 0;
  content.innerHTML =
    panel(
      "Daftar produk",
      `<div class="toolbar"><input id="search" type="search" aria-label="Cari nama atau SKU" placeholder="Cari nama atau SKU"><select id="filter" aria-label="Status"><option value="">Semua status</option>${opts(["published", "draft", "pending", "archived"])}</select><select id="cat" aria-label="Koleksi"><option value="">Semua koleksi</option>${opts(collections)}</select><select id="order" aria-label="Urutkan"><option>SKU</option><option>Nama</option><option>Harga</option></select>${role === "OWNER" ? '<button id="add" class="primary">+ Produk</button>' : ""}</div><div class="toolbar">${edit ? '<button id="bulk">Edit terpilih</button><button id="import">Impor CSV</button>' : ""}<button id="export">Ekspor CSV</button></div><div id="rows"></div><div class="actions"><button id="prior">Sebelumnya</button><span id="page"></span><button id="after">Berikutnya</button></div>`,
    ) +
    (role === "OWNER"
      ? panel(
          "Riwayat harga · 200 terakhir",
          historyRows.length
            ? table(
                ["Waktu", "SKU", "Lama", "Baru", "Alasan"],
                historyRows.map((x) => [
                  E(x.created_at),
                  E(x.sku),
                  rp(x.old_price),
                  rp(x.new_price),
                  E(x.reason),
                ]),
              )
            : "Belum ada perubahan.",
        )
      : "");
  $("#search").value =
    new URLSearchParams(window.previewQuery || location.search).get("sku") ||
    "";
  function fill() {
    let q = $("#search").value.toLowerCase(),
      s = $("#filter").value,
      c = $("#cat").value,
      order = $("#order").value;
    let list = products.filter(
      (p) =>
        [p.name, p.sku, p.official_model].join(" ").toLowerCase().includes(q) &&
        (!s || s === p.status) &&
        (!c || c === p.collection),
    );
    if (order === "Nama") list.sort((a, b) => a.name.localeCompare(b.name));
    if (order === "Harga") list.sort((a, b) => a.price - b.price);
    $("#rows").innerHTML = list.length
      ? table(
          [
            "Desain",
            "Produk",
            "Koleksi",
            "Harga",
            "Stok",
            "Status",
            "Verifikasi",
            "Aksi",
          ],
          list
            .slice(page * 10, page * 10 + 10)
            .map((p) => [
              `${edit ? `<input type="checkbox" aria-label="Pilih ${E(p.sku)}" data-pick="${E(p.sku)}" ${selected.has(p.sku) ? "checked" : ""}>` : ""}${thumb(p)}`,
              `<b>${E(p.name)}</b><small>${E(p.sku)}</small>`,
              E(p.collection),
              rp(p.price),
              stock(p) ?? "—",
              status(p.status),
              status(p.verification),
              edit ? `<button data-edit="${E(p.sku)}">Edit</button>` : "—",
            ]),
        )
      : "Tidak ada hasil.";
    $("#prior").disabled = !page;
    $("#after").disabled = (page + 1) * 10 >= list.length;
    $("#page").textContent =
      `${page + 1} / ${Math.ceil(list.length / 10) || 1} · ${list.length} desain`;
    document
      .querySelectorAll("[data-edit]")
      .forEach(
        (b) =>
          (b.onclick = () =>
            editProduct(products.find((p) => p.sku === b.dataset.edit))),
      );
    document.querySelectorAll("[data-pick]").forEach(
      (b) =>
        (b.onchange = () => {
          if (b.checked) selected.add(b.dataset.pick);
          else selected.delete(b.dataset.pick);
          $("#bulk").textContent = "Edit terpilih (" + selected.size + ")";
        }),
    );
    $("#export").onclick = () =>
      download(
        list.map(({ sku, name, collection, price, status }) => ({
          sku,
          name,
          collection,
          price,
          status,
        })),
        "produk.csv",
      );
  }
  for (let s of ["#search", "#filter", "#cat", "#order"])
    $(s).oninput = () => {
      page = 0;
      fill();
    };
  $("#prior").onclick = () => {
    page--;
    fill();
  };
  $("#after").onclick = () => {
    page++;
    fill();
  };
  if ($("#add")) $("#add").onclick = () => editProduct();
  if (edit) {
    $("#bulk").onclick = () => {
      if (!selected.size) return err(Error("Pilih minimal satu produk."));
      modal(
        `<h2>Edit ${selected.size} produk</h2><form id="batch"><label>Status<select name="status"><option value="">Tetap</option>${opts(["published", "draft", "pending", "archived"])}</select></label><label>Koleksi<select name="collection"><option value="">Tetap</option>${opts(collections)}</select></label><button>Pratinjau</button></form>`,
      );
      $("#batch").onsubmit = run((ev) => {
        let v = formData(ev.target);
        if (!v.status && !v.collection) throw Error("Pilih perubahan.");
        previewChanges(
          [...selected].map((sku) => ({
            sku,
            ...(v.status ? { status: v.status } : {}),
            ...(v.collection ? { collection: v.collection } : {}),
          })),
        );
      });
    };
    $("#import").onclick = () => {
      modal(
        '<h2>Impor pembaruan</h2><p>Gunakan ekspor CSV. Kolom wajib sku, kolom opsional name, collection, price, status. Maksimal 200 baris.</p><input aria-label="CSV" id="file" type="file" accept=".csv">',
      );
      $("#file").onchange = run(async (ev) => {
        const f = ev.target.files[0];
        if (!f || f.size > 120000) throw Error("Maksimal 120 KB.");
        previewChanges(parseCSV(await f.text()));
      });
    };
  }
  fill();
}
function parseCSV(text) {
  let rows = [],
    row = [],
    v = "",
    quoted = false;
  text = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n") + "\n";
  for (let i = 0; i < text.length; i++) {
    let c = text[i];
    if (c === '"') {
      if (quoted && text[i + 1] === '"') {
        v += '"';
        i++;
      } else quoted = !quoted;
    } else if (!quoted && (c === "," || c === "\n")) {
      row.push(v.trim());
      v = "";
      if (c === "\n") {
        if (row.some(Boolean)) rows.push(row);
        row = [];
      }
    } else v += c;
  }
  const head = rows.shift() || [];
  if (
    quoted ||
    !head.includes("sku") ||
    head.length < 2 ||
    new Set(head).size !== head.length ||
    head.some(
      (k) => !["sku", "name", "collection", "price", "status"].includes(k),
    )
  )
    throw Error("Header atau kutip CSV tidak valid.");
  return rows.map((r, i) => {
    if (r.length !== head.length || r.some((x) => !x))
      throw Error("Periksa baris " + (i + 2));
    return Object.fromEntries(head.map((k, j) => [k, r[j]]));
  });
}
function previewChanges(changes) {
  let seen = new Set(),
    items = [],
    diff = [];
  if (!changes.length || changes.length > 200)
    throw Error("Jumlah baris tidak valid.");
  for (let d of changes) {
    let p = products.find((p) => p.sku === d.sku);
    if (!p || seen.has(d.sku))
      throw Error("SKU tidak dikenal atau duplikat · " + d.sku);
    seen.add(d.sku);
    if ("price" in d) {
      if (!/^[1-9]\d{0,8}$/.test(d.price))
        throw Error("Harga tidak valid · " + d.sku);
      d.price = Number(d.price);
    }
    if (
      (d.status &&
        (!["draft", "published", "pending", "archived"].includes(d.status) ||
          (d.status === "published" && !p.images.length))) ||
      d.name?.length > 120 ||
      d.collection?.length > 80 ||
      ("price" in d && p.price !== d.price && role !== "OWNER")
    )
      throw Error("Periksa status, izin, atau kolom · " + d.sku);
    let item = { sku: p.sku, updated_at: p.updated_at };
    for (let [k, v] of Object.entries(d))
      if (p[k] !== v) {
        item[k] = v;
        diff.push([E(p.sku), E(k), E(p[k]), E(v)]);
      }
    if (Object.keys(item).length > 2) items.push(item);
  }
  if (!items.length) throw Error("Tidak ada perubahan.");
  modal(
    `<h2>Konfirmasi · ${items.length} produk</h2>${table(["SKU", "Kolom", "Sebelum", "Sesudah"], diff)}<form id="commit"><label>Alasan perubahan<input name="reason" required></label><button class="primary">Terapkan perubahan</button></form>`,
  );
  $("#commit").onsubmit = run(async (ev) => {
    const { reason } = formData(ev.target);
    if (demo) {
      for (let item of items)
        Object.assign(
          products.find((p) => p.sku === item.sku),
          item,
        );
      render();
    } else {
      await rpc("batch_products", { items, reason });
      await startLive();
    }
    $("#modal").close();
  });
}

function collectionList() {
  content.innerHTML = panel(
    "Koleksi",
    table(
      ["Koleksi", "Produk"],
      collections.map((c) => [
        E(c),
        products.filter((p) => p.collection === c).length,
      ]),
    ) +
      (role === "READ_ONLY"
        ? ""
        : '<form id="newgroup"><label>Koleksi baru<input name="label" required maxlength="80"></label><button>Tambah</button></form><p>Gunakan edit terpilih di Produk untuk memindahkan desain.</p>'),
  );
  if ($("#newgroup"))
    $("#newgroup").onsubmit = run(async (e) => {
      let d = formData(e.target);
      if (demo) {
        collections.push(d.label);
        render();
      } else {
        await rpc("add_collection", d);
        await startLive();
      }
    });
}
function ledger() {
  content.innerHTML = panel(
    "Riwayat mutasi",
    movementTable() +
      '<p class="muted">Riwayat tidak dapat diedit atau dihapus.</p><div class="actions"><button id="earlier">Sebelumnya</button><span>Halaman ' +
      (cursor + 1) +
      '</span><button id="later">Berikutnya</button><button id="export">Ekspor halaman CSV</button></div>',
  );
  $("#export").onclick = () => download(movements, "mutasi.csv");
  $("#earlier").disabled = cursor === 0;
  $("#later").disabled = movements.length < 200;
  for (let [key, delta] of [
    ["#earlier", -1],
    ["#later", 1],
  ])
    $(key).onclick = run(async () => {
      let next = cursor + delta;
      let rows = await api(
        "inventory_movements?select=*&order=id.desc&limit=200&offset=" +
          next * 200,
      );
      cursor = next;
      movements = rows;
      ledger();
    });
}
function movementTable() {
  return movements.length
    ? table(
        [
          "ID",
          "Waktu",
          "SKU",
          "Jenis",
          "Jumlah",
          "Gudang",
          "Tujuan",
          "Referensi",
          "Catatan",
          "Koreksi",
        ],
        movements.map((m) => [
          E(m.id),
          E(m.created_at),
          E(m.sku),
          E(m.kind),
          E(m.quantity),
          E(m.warehouse_id),
          E(m.destination_id),
          E(m.reference),
          E(m.notes),
          m.reversal_of
            ? "↩ " + E(m.reversal_of)
            : !demo && role === "OWNER" && m.kind !== "opening"
              ? `<button data-reverse="${E(m.id)}">Balik</button>`
              : "—",
        ]),
      )
    : "Belum ada transaksi.";
}
function inventory() {
  content.innerHTML =
    panel(
      "Persediaan per gudang",
      `<div class="toolbar"><input id="search" aria-label="Cari SKU" placeholder="Nama atau SKU"><select id="wh" aria-label="Gudang">${warehouses.map((w) => `<option value="${E(w.id)}">${E(w.name)}</option>`).join("")}</select>${role !== "READ_ONLY" ? '<button class="primary" id="move">+ Mutasi stok</button>' : ""}${role === "OWNER" && !demo ? '<button class="primary" id="opening">Inisialisasi stok awal · 37 × 1</button>' : ""}<button id="export">Ekspor CSV</button></div><div id="rows"></div>`,
    ) +
    (role === "OWNER" && !demo
      ? panel(
          "Tambah gudang",
          '<form id="warehouse"><label>Kode<input name="code" required pattern="[a-z0-9_\\-]+"></label><label>Nama<input name="label" required></label><button>Tambah</button></form>',
        )
      : "");
  function fill() {
    let q = $("#search").value.toLowerCase(),
      w = $("#wh").value;
    let rows = products
      .filter((p) => (p.sku + " " + p.name).toLowerCase().includes(q))
      .map((p) => {
        let b = demo
            ? demoStock.get(p.sku + "|" + w)
            : balances.find((x) => x.sku === p.sku && x.warehouse_id === w),
          available = b ? b.sellable - b.reserved : null;
        return {
          sku: p.sku,
          name: p.name,
          warehouse: w,
          physical: b ? b.sellable + b.damaged : null,
          reserved: b?.reserved,
          damaged: b?.damaged,
          available,
          minimum: p.minimum_stock || 0,
          status: !b
            ? "Belum dihitung"
            : available <= (p.minimum_stock || 0)
              ? "Stok rendah"
              : "Tercatat",
        };
      });
    $("#rows").innerHTML = table(
      [
        "SKU",
        "Produk",
        "Gudang",
        "Fisik",
        "Reservasi",
        "Rusak",
        "Tersedia",
        "Minimum",
        "Status",
      ],
      rows.map((r) => Object.values(r).map((v) => E(v ?? "—"))),
    );
    $("#export").onclick = () => download(rows, "stok.csv");
  }
  $("#search").oninput = fill;
  $("#wh").onchange = fill;
  fill();
  if ($("#move"))
    $("#move").onclick = () => {
      movement();
      $("#movement").elements.warehouse_id.value = $("#wh").value;
    };
  if ($("#opening"))
    $("#opening").onclick = run(async () => {
      if (
        !confirm(
          "Inisialisasi 1 unit sellable untuk seluruh 37 SKU di Gudang utama? Saldo atau opening movement yang sudah ada akan membuat batch ditolak.",
        )
      )
        return;
      const result = await rpc("initialize_opening_inventory", {
        batch_id: crypto.randomUUID(),
      });
      await startLive();
      notice.textContent =
        "Stok awal tersimpan: " + result.units + " unit untuk " + result.sku_count + " SKU.";
    });
  if ($("#warehouse"))
    $("#warehouse").onsubmit = run(async (e) => {
      await rpc("add_warehouse", formData(e.target));
      await startLive();
    });
}
function stocktake() {
  content.innerHTML =
    panel(
      "Hitung stok layak jual",
      demo
        ? "Sesi persetujuan memerlukan basis data. Simulasi mutasi tersedia di Persediaan."
        : `<form id="take"><label>Gudang<select name="location_id">${opts(warehouses.map((w) => w.id))}</select></label><label>Satu SKU dan jumlah per baris, pisahkan dengan koma<textarea name="lines" placeholder="SKU,jumlah" required></textarea></label><button class="primary">Ajukan hitungan</button></form>`,
    ) +
    panel(
      "Sesi terbaru",
      sessions.length
        ? table(
            ["Gudang", "Status", "Diajukan", "SKU · sistem → hitung", "Tinjau"],
            sessions.map((x) => [
              E(x.warehouse_id),
              E(x.status),
              E(x.created_at),
              x.stocktake_items
                .map((i) => E(i.sku + " · " + i.expected + " → " + i.counted))
                .join("<br>"),
              x.status === "pending" && role === "OWNER"
                ? `<button data-review="${E(x.id)}">Setujui</button><button data-reject="${E(x.id)}">Tolak</button>`
                : "—",
            ]),
          )
        : "Tidak ada sesi.",
    );
  if ($("#take"))
    $("#take").onsubmit = run(async (e) => {
      let { lines, location_id } = formData(e.target),
        counts = lines
          .trim()
          .split(/\r?\n/)
          .map((line) => {
            let m = line.trim().match(/^((?:ZG|CL)-\d{4,}),\s*(\d+)$/);
            if (!m) throw Error("Periksa format hitungan.");
            return { sku: m[1], counted: Number(m[2]) };
          });
      if (confirm("Kirim " + counts.length + " hitungan untuk ditinjau?")) {
        await rpc("submit_count", {
          session_key: crypto.randomUUID(),
          location_id,
          counts,
        });
        await startLive();
      }
    });
}
content.addEventListener(
  "click",
  run(async (ev) => {
    let d = ev.target.dataset;
    if (d.reverse) {
      let reason = prompt(
        "Balik mutasi terakhir #" + d.reverse + "? Masukkan alasan.",
      );
      if (reason) {
        await rpc("reverse_move", {
          original_id: d.reverse,
          retry_id: crypto.randomUUID(),
          reason,
        });
        await startLive();
      }
    }
    if (
      (d.review || d.reject) &&
      confirm(d.review ? "Setujui dan ubah saldo?" : "Tolak sesi?")
    ) {
      await rpc("review_count", {
        session_key: d.review || d.reject,
        approve: !!d.review,
      });
      await startLive();
    }
  }),
);
function manage() {
  if (demo) {
    content.insertAdjacentHTML(
      "beforeend",
      panel("Hak akses", "Pengelolaan akun hanya tersedia saat terhubung."),
    );
    return;
  }
  content.insertAdjacentHTML(
    "beforeend",
    panel(
      "Tetapkan peran",
      `<form id="roles"><label>UUID pengguna Supabase Auth<input required name="account"></label><label>Peran<select name="permission">${opts(["READ_ONLY", "WAREHOUSE_OPERATOR", "CATALOGUE_ADMIN", "B2B_ADMIN", "OWNER", "REVOKE"])}</select></label><button>Simpan</button></form>`,
    ),
  );
  $("#roles").onsubmit = run(async (e) => {
    let d = formData(e.target);
    if (confirm(d.permission + " untuk " + d.account + "?")) {
      await rpc("manage_access", d);
      await startLive();
    }
  });
}
function analytics() {
  const rows = collections.map((c) => {
    const items = products.filter((p) => p.collection === c);
    return [
      E(c),
      items.length,
      items.filter((p) => p.status === "published").length,
      items.filter((p) => p.price_status === "approved").length,
      items.filter((p) => p.images.length >= 2).length,
    ];
  });
  content.innerHTML = panel(
    "Kualitas katalog",
    table(
      ["Koleksi", "Total", "Terbit", "Harga disetujui", "Dua foto atau lebih"],
      rows,
    ) +
      '<p class="muted">Bukan business analytics. Data pengunjung, penjualan, revenue dan conversion tidak terhubung.</p>',
  );
}
function searchConsole() {
  content.innerHTML =
    panel(
      "Search Console",
      '<p class="muted">Modul ini tidak membuat atau menampilkan angka Google. Data impresi, klik, CTR, posisi rata-rata dan status indeks baru muncul setelah properti resmi dihubungkan oleh owner.</p>' +
        '<div class="metrics">' +
        metric("Status", "Belum terhubung") +
        metric("Impresi", "—") +
        metric("Klik", "—") +
        metric("Posisi rata-rata", "—") +
        '</div>' +
        '<div class="actions"><button id="gscscan" class="primary">Periksa sitemap live</button></div><p id="gscstatus" role="status"></p>',
    ) +
    panel(
      "Tindakan owner yang diperlukan",
      '<ol><li>Verifikasi Domain property <code>zengaz.id</code> di Google Search Console melalui DNS TXT.</li><li>Submit <code>https://zengaz.id/sitemap.xml</code>.</li><li>Berikan akses minimal yang sesuai bila integrasi API akan diaktifkan.</li><li>Export Performance untuk Indonesia, Web dan Image pada window 28 hari penuh.</li></ol><p class="muted">Tanpa authorization owner, aplikasi tidak membaca Search Console dan tidak mengklaim ranking, indexing atau traffic.</p>',
    ) +
    panel(
      "Yang tersedia sekarang",
      '<ul><li>Editor metadata halaman, canonical, noindex dan sitemap exclusion.</li><li>Pemetaan keyword utama, cluster dan intent pada SEO page records.</li><li>Editorial workflow dan revision history.</li><li>Live sitemap/metadata scan pada modul SEO.</li></ul>',
    );
  $("#gscscan").onclick = run(async () => {
    const xmlResponse = await fetch("/sitemap.xml");
    const xml = await xmlResponse.text();
    const doc = new DOMParser().parseFromString(xml, "application/xml");
    const urls = [...doc.getElementsByTagName("loc")].map((x) => x.textContent);
    const robots = await fetch("/robots.txt");
    const robotsText = await robots.text();
    const status = $("#gscstatus");
    status.textContent =
      `Sitemap live: HTTP ${xmlResponse.status} · ${urls.length} URL · robots.txt: HTTP ${robots.status} · ` +
      (robotsText.includes("https://zengaz.id/sitemap.xml")
        ? "referensi sitemap OK"
        : "referensi sitemap tidak ditemukan");
  });
}
async function init() {
  $("#logout").onclick = run(async () => {
    try {
      await post("logout");
    } finally {
      login();
    }
  });
  $("#refresh").onclick = run(() => (demo ? render() : startLive()));
  if (window.previewPath) return startDemo();
  let r = await fetch("/api/config");
  if (!r.ok) throw Error("Konfigurasi server tidak tersedia.");
  cfg = await r.json();
  if (cfg.demo) return startDemo();
  if (!cfg.configured) throw Error("Supabase belum dikonfigurasi.");
  try {
    await startLive();
  } catch (e) {
    login();
    if (!e.message.startsWith("Login diperlukan")) err(e);
  }
}
init().catch(err);

document.querySelector("#toggle").onclick = (e) =>
  e.currentTarget.setAttribute(
    "aria-expanded",
    document.querySelector("#nav").classList.toggle("expanded"),
  );

// V4 owner workspace. All writes use authenticated RPCs.
const orderLabels = {
  pending_payment: "Menunggu Pembayaran",
  paid: "Dibayar",
  processing: "Diproses",
  ready_to_ship: "Siap Dikirim",
  shipped: "Dikirim",
  delivered: "Selesai",
  cancelled: "Dibatalkan",
  refunded: "Refund",
  note: "Catatan internal",
};
function invoice(t) {
  return `<section id="paper"><h2>ZENGAZ · Invoice ZG-${E(t.number)}</h2><p>${E(t.contact.name)} · ${E(t.contact.address)} · ${E(t.contact.city)} ${E(t.contact.postcode)}</p>${table(
    ["Desain", "SKU", "Jumlah", "Harga"],
    t.lines.map((l) => [E(l.name || l.sku), E(l.sku), l.qty, rp(l.unit)]),
  )}<p>Subtotal ${rp(t.total - t.shipping)} · ${E(t.service || "Pengiriman")} ${rp(t.shipping)}</p><strong>Total ${rp(t.total)}</strong><p>${E(t.method || "—")} · ${E(t.payment_state || "Menunggu")} · ${E(orderLabels[t.status] || t.status)}</p><p>Resi ${E(t.tracking || "—")}</p></section>`;
}
function quotePaper(t) {
  return `<section id="paper"><img width="180" alt="ZENGAZ" src="/assets/images/brand/logo.png"><h2>Penawaran / Q-${E(t.number)}</h2><p>${E(t.contact.company)} · ${E(t.contact.name)}<br>${E(t.contact.address)}</p>${table(
    ["SKU", "Jumlah", "Min.", "Harga", "Diskon", "Neto", "Subtotal"],
    t.lines.map((l) => [
      E(l.sku),
      l.qty,
      l.minimum,
      rp(l.price),
      l.discount + "%",
      rp(l.unit),
      rp(l.qty * l.unit),
    ]),
  )}<p>Pengiriman ${rp(t.shipping)}</p><h2>Total ${rp(t.total)}</h2><p>Berlaku sampai ${E(t.deadline)}</p><p>${E(t.terms)}</p></section>`;
}
const listValue = (value) =>
 String(value || "")
   .split(",")
   .map((x) => x.trim())
   .filter(Boolean);
const boolValue = (form, name) => form.elements[name]?.checked === true;
function shippingWorkspace() {
 return rpc("manage_commerce", { d: { op: "read" } }).then((state) => {
   const zones = state.shipping || [],
     controls = state,
     field = (name, label, value = "", type = "text", attrs = "") =>
       `<label>${E(label)}<input name="${E(name)}" type="${type}" value="${E(value)}" ${attrs}></label>`,
     zoneSummary = (z) => [E(z.name), z.active ? status("Aktif") : status("Nonaktif"), E((z.provinces || []).join(", ") || "Semua provinsi"), E((z.postcode_prefixes || []).join(", ") || "Semua kode pos"), (z.rates || []).length, `<button data-zone-edit="${E(z.id)}">Edit</button> <button data-zone-delete="${E(z.id)}">Hapus</button>`];
   content.innerHTML =
     panel("Kontrol checkout", `<p class="muted">Shipping, checkout publik, dan uji pembayaran dikelola dari database. Persetujuan merchant, kategori, legal, privasi, dan carrier tetap menjadi gate terpisah.</p><p>Status kredensial DOKU: ${controls.doku_verified_at ? `terverifikasi lewat ${E(controls.doku_verified_invoice || "invoice uji")}` : "belum terverifikasi lewat transaksi produksi"}.</p><form id="commerce-controls"><label><input name="checkout_public" type="checkbox" ${controls.checkout_public ? "checked" : ""}> Buka checkout publik</label><label><input name="payment_test_enabled" type="checkbox" ${controls.payment_test_enabled ? "checked" : ""} ${controls.payment_test_used ? "disabled" : ""}> Izinkan satu uji pembayaran owner</label><p>Status uji: ${controls.payment_test_used ? "sudah digunakan" : controls.payment_test_enabled ? "tersedia" : "dinonaktifkan"}</p><button class="primary">Simpan kontrol</button></form>`) +
     panel("Zona pengiriman", `<p class="muted">Zona kosong berarti wildcard. Gunakan kategori atau daftar SKU hanya untuk pengecualian yang benar-benar diperlukan.</p><button id="zone-add">Tambah zona</button>${zones.length ? table(["Nama", "Status", "Provinsi", "Kode pos", "Tarif", "Aksi"], zones.map(zoneSummary)) : "<p>Belum ada zona. Checkout tetap tertutup.</p>"}`) +
     panel("Tarif dan carrier", `${zones.length ? `<button id="rate-add">Tambah tarif</button>${table(["Zona", "Carrier", "Layanan", "Dasar", "/unit", "Gratis di atas", "Status", "Aksi"], zones.flatMap((z) => (z.rates || []).map((r) => [E(z.name), E(r.carrier), E(r.service), rp(r.flat_fee), rp(r.per_unit_fee), r.free_over ? rp(r.free_over) : "—", r.active ? status("Aktif") : status("Nonaktif"), `<button data-rate-edit="${E(r.id)}">Edit</button> <button data-rate-delete="${E(r.id)}">Hapus</button>`])))}<p class="muted">Tarif dapat diubah tanpa mengedit JSON.</p>` : "<p>Tambahkan zona terlebih dahulu.</p>"}`);
   $("#commerce-controls").onsubmit = run(async (ev) => {
     const form = ev.target;
     if (!confirm("Perubahan checkout memengaruhi akses publik. Lanjutkan?")) return;
     await rpc("manage_commerce", { d: { op: "save_controls", checkout_public: boolValue(form, "checkout_public"), payment_test_enabled: boolValue(form, "payment_test_enabled") } });
     await shippingWorkspace();
   });
   $("#zone-add").onclick = () => zoneEditor();
   content.querySelectorAll("[data-zone-edit]").forEach((button) => (button.onclick = () => zoneEditor(zones.find((z) => z.id === button.dataset.zoneEdit))));
   content.querySelectorAll("[data-zone-delete]").forEach((button) => (button.onclick = run(async () => { if (!confirm("Hapus zona dan semua tarifnya?")) return; await rpc("manage_commerce", { d: { op: "delete_zone", id: button.dataset.zoneDelete } }); await shippingWorkspace(); })));
   content.querySelectorAll("[data-rate-edit]").forEach((button) => (button.onclick = () => { for (const zone of zones) { const rate = (zone.rates || []).find((x) => x.id === button.dataset.rateEdit); if (rate) return rateEditor(zone, rate); } }));
   content.querySelectorAll("[data-rate-delete]").forEach((button) => (button.onclick = run(async () => { if (!confirm("Hapus tarif ini?")) return; await rpc("manage_commerce", { d: { op: "delete_rate", id: button.dataset.rateDelete } }); await shippingWorkspace(); })));
   if ($("#rate-add")) $("#rate-add").onclick = () => rateEditor(zones[0]);
   function zoneEditor(zone = {}) {
     modal(`<h2>${zone.id ? "Edit zona" : "Tambah zona"}</h2><form id="shipping-zone"><div class="formgrid">${field("id", "ID", zone.id, "hidden")}${field("name", "Nama zona", zone.name, "text", "required")}${field("priority", "Prioritas", zone.priority ?? 100, "number", "min=0")}${field("provinces", "Provinsi (pisahkan koma)", (zone.provinces || []).join(", "))}${field("cities", "Kota (pisahkan koma)", (zone.cities || []).join(", "))}${field("districts", "Kecamatan (pisahkan koma)", (zone.districts || []).join(", "))}${field("postcode_prefixes", "Awalan kode pos (pisahkan koma)", (zone.postcode_prefixes || []).join(", "))}${field("sku_allowlist", "SKU yang diizinkan (opsional)", (zone.sku_allowlist || []).join(", "))}${field("collection_allowlist", "Kategori yang diizinkan (opsional)", (zone.collection_allowlist || []).join(", "))}${field("sku_blocklist", "SKU yang dilarang (opsional)", (zone.sku_blocklist || []).join(", "))}<label><input name="active" type="checkbox" ${zone.active !== false ? "checked" : ""}> Aktif</label></div><button class="primary">Simpan zona</button></form>`);
     $("#shipping-zone").onsubmit = run(async (ev) => {
       const d = formData(ev.target);
       for (const key of ["provinces", "cities", "districts", "postcode_prefixes", "sku_allowlist", "collection_allowlist", "sku_blocklist"]) d[key] = listValue(d[key]);
       d.priority = Number(d.priority || 100);
       d.active = boolValue(ev.target, "active");
       await rpc("manage_commerce", { d: { ...d, op: "save_zone" } });
       $("#modal").close();
       await shippingWorkspace();
     });
   }
   function rateEditor(zone, rate = {}) {
     if (!zone) return;
     modal(`<h2>${rate.id ? "Edit tarif" : "Tambah tarif"}</h2><form id="shipping-rate"><div class="formgrid">${field("id", "ID", rate.id, "hidden")}${field("zone_id", "Zona", zone.id, "hidden")}${field("carrier", "Carrier", rate.carrier, "text", "required")}${field("service", "Layanan", rate.service, "text", "required")}${field("flat_fee", "Biaya dasar (Rp)", rate.flat_fee ?? 0, "number", "min=0 required")}${field("per_unit_fee", "Biaya per unit (Rp)", rate.per_unit_fee ?? 0, "number", "min=0 required")}${field("free_over", "Gratis di atas (Rp, opsional)", rate.free_over ?? "", "number", "min=1")}${field("min_units", "Minimal unit", rate.min_units ?? 1, "number", "min=1")}${field("max_units", "Maksimal unit", rate.max_units ?? 999, "number", "min=1")}${field("priority", "Prioritas", rate.priority ?? 100, "number", "min=0")}<label><input name="active" type="checkbox" ${rate.active !== false ? "checked" : ""}> Aktif</label></div><button class="primary">Simpan tarif</button></form>`);
     $("#shipping-rate").onsubmit = run(async (ev) => {
       const d = formData(ev.target);
       for (const key of ["flat_fee", "per_unit_fee", "min_units", "max_units", "priority"]) d[key] = Number(d[key]);
       d.free_over = d.free_over ? Number(d.free_over) : null;
       d.active = boolValue(ev.target, "active");
       await rpc("manage_commerce", { d: { ...d, op: "save_rate" } });
       $("#modal").close();
       await shippingWorkspace();
     });
   }
 });
}
function checkoutTest() {
 let ownerTestTicket = "";
 const field = (name, label, value = "", type = "text", attrs = "") =>
   `<label>${E(label)}<input name="${E(name)}" type="${type}" value="${E(value)}" ${attrs}></label>`;
 content.innerHTML = panel("Uji checkout owner", `<p>Halaman ini hanya dapat dipakai oleh role OWNER yang sudah login. Satu klaim pembayaran produksi dikonsumsi sekali dan tidak membuka checkout publik.</p><form id="owner-test"><div class="formgrid">${field("sku", "SKU", "ZG-0001", "text", "required pattern=(ZG|CL)-[0-9]{4,}")}${field("qty", "Jumlah", 1, "number", "min=1 max=999 required")}${field("name", "Nama pemesan", "Owner Test", "text", "required")}${field("phone", "WhatsApp", "08123456789", "tel", "required")}${field("email", "Email", "owner@example.com", "email", "required")}${field("province", "Provinsi", "", "text", "required")}${field("city", "Kota", "", "text", "required")}${field("district", "Kecamatan", "", "text", "required")}${field("postcode", "Kode pos", "", "text", "required pattern=\\d{5}")}${field("address", "Alamat", "", "text", "required minlength=5")}${field("expected", "Total yang dikonfirmasi (Rp)", "", "number", "min=1 required")}</div><label><input name="consent" type="checkbox" required> Setujui uji transaksi</label><button class="primary">Mulai satu uji pembayaran</button></form><p id="owner-test-result" role="status"></p>`);
 $("#owner-test").onsubmit = run(async (ev) => {
   const d = formData(ev.target), result = $("#owner-test-result");
   d.qty = Number(d.qty);
   d.expected = Number(d.expected);
   d.lines = [{ sku: d.sku, qty: d.qty }];
   d.ticket = ownerTestTicket || (ownerTestTicket = crypto.randomUUID());
   const response = await fetch("/api/trade/owner-test", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(d) });
   const body = await response.json().catch(() => ({}));
   if (!response.ok) throw Error(body.error || "Uji checkout ditolak.");
   result.textContent = body.url ? "Uji dibuat. Payment URL tersedia pada respons." : "Uji dibuat dan menunggu pemeriksaan.";
 });
}
async function workspace() {
  const trade = ["orders", "customers", "quotes", "payments"].includes(key);
  const send = (d) => rpc(trade ? "manage_trade" : "manage_site", { d });
  const fetchData = demo ? {} : await send({ kind: "read", op: "list" });
  if (!demo && key === "payments") {
    const operations = await rpc("manage_commerce", { d: { op: "read" } });
    fetchData.webhooks = operations.webhooks || [];
    fetchData.reconciliations = operations.reconciliations || [];
  }
  const {
    approvals = {},
    retail = [],
    slugs = {},
    movements = [],
    pages: docs = [],
    trades: records = [],
    events = [],
    webhooks = [],
    reconciliations = [],
    history = [],
  } = Object.fromEntries(Object.entries(fetchData).filter(([, v]) => v));
  const field = (n, label, v = "", type = "text", attrs = "") =>
    `<label>${E(label)}<input name="${E(n)}" type="${type}" value="${E(v)}" ${attrs}></label>`;
  const form = (title, body, save) => {
    modal(
      `<h2>${E(title)}</h2><form id="work"><div class="formgrid">${body}</div><button type="submit" ${demo ? "disabled" : ""}>${demo ? "Pratinjau · tanpa penyimpanan" : "Simpan"}</button></form>`,
    );
    $("#work").onsubmit = run(async (ev) => {
      if (
        demo ||
        !confirm(
          "Periksa data. Perubahan dapat memengaruhi publikasi atau persediaan. Lanjutkan?",
        )
      )
        return;
      await save(formData(ev.target));
      $("#modal").close();
      await workspace();
    });
  };
  if (key === "verification") {
    const signed = (p, k) =>
      ["name", "price"].includes(k) &&
      (demo ? p.owner_retail : retail.includes(p.sku));
    const checks = [
      "name",
      "sku",
      "images",
      "collection",
      "specs",
      "price",
      "availability",
    ];
    content.innerHTML = panel(
      "Bukti per desain",
      table(
        [
          "SKU",
          "Status",
          "Nama",
          "SKU",
          "Foto",
          "Koleksi",
          "Spesifikasi",
          "Harga",
          "Stok",
          "Persetujuan",
        ],
        products.map((p, i) => [
          E(p.sku),
          E(p.status),
          ...checks.map((k) =>
            signed(p, k) || approvals[p.sku]?.checks[k] ? "✓" : "—",
          ),
          `<button data-review="${i}">Periksa</button>`,
        ]),
      ),
    );
    content.querySelectorAll("[data-review]").forEach(
      (btn) =>
        (btn.onclick = () => {
          const p = products[btn.dataset.review],
            a = approvals[p.sku];
          form(
            p.sku + " · " + p.name,
            `<p>${E(p.collection)} · ${rp(p.price)} · ${E(p.price_status)} · ${E(p.verification)}</p><div>${p.images.map((i) => `<img width="80" src="${E(i.thumb || i.src)}" alt="${E(i.label)}">`).join("")}</div>` +
              checks
                .map((k) =>
                  field(
                    k,
                    k,
                    "on",
                    "checkbox",
                    signed(p, k)
                      ? "checked disabled"
                      : a?.checks[k]
                        ? "checked"
                        : "",
                  ),
                )
                .join("") +
              field(
                "evidence",
                "Sumber / nomor dokumen",
                a?.evidence,
                "text",
                "required minlength=4",
              ),
            (v) =>
              send({
                kind: "verify",
                id: p.sku,
                version: p.updated_at,
                evidence: v.evidence,
                data: Object.fromEntries(
                  checks.map((k) => [k, signed(p, k) || !!v[k]]),
                ),
              }),
          );
        }),
    );
    return;
  }
  if (trade) {
    const list = records.filter(
      (x) =>
        key === "customers" ||
        x.kind === (key === "quotes" ? "quote" : "order"),
    );
    content.innerHTML = panel(
      pages[key],
      (key === "customers"
        ? '<p class="muted">Belum ada model customer terpisah. Data di bawah adalah kontak trade dari quote/order dan bukan daftar customer deduplicated.</p>'
        : key === "payments"
          ? `<p class="muted">Payment tetap mengikuti status provider yang sudah direkonsiliasi; tidak ada status paid dari browser.</p>${webhooks.length ? table(["Waktu", "Invoice", "Request", "Signature", "Status"], webhooks.slice(0, 50).map((x) => [E(x.received_at), E(x.invoice), E(x.request_id), x.signature_valid ? status("Valid") : status("Ditolak"), E(x.status)])) : "<p>Belum ada webhook log.</p>"}<h3>Rekonsiliasi scheduler</h3>${reconciliations.length ? table(["Mulai", "Selesai", "Status", "Reconciled", "Retry"], reconciliations.slice(0, 20).map((x) => [E(x.started_at), E(x.finished_at || "—"), E(x.status), E(x.reconciled), E(x.retried)])) : "<p>Belum ada run scheduler.</p>"}`
          : "") +
      (key === "orders"
        ? '<button id="sweep">Periksa kedaluwarsa</button>'
        : "") +
        (list.length
          ? table(
              ["No.", "Kontak", "Nilai", "Status", "Detail"],
              list.map((t, i) => [
                E(t.number),
                E(t.contact.name),
                t.total ? rp(t.total) : "—",
                E(orderLabels[t.status] || t.status),
                `<button data-open="${i}">Buka</button>`,
              ]),
            )
          : "<p>Belum ada catatan.</p>"),
    );
    if ($("#sweep"))
      $("#sweep").onclick = run(async () => {
        if (!demo) {
          await send({ op: "sweep" });
          await workspace();
        }
      });
    content.querySelectorAll("[data-open]").forEach(
      (btn) =>
        (btn.onclick = () => {
          const t = list[btn.dataset.open];
          const actions =
            {
              new: ["review", "reject"],
              under_review: ["offer", "reject"],
              quoted: ["accept", "reject"],
              accepted: ["convert"],
              pending_payment: t.claimed ? ["reconcile", "expire"] : ["cancel"],
              paid: ["processing", "refund"],
              processing: ["ready_to_ship", "refund"],
              ready_to_ship: ["shipped", "refund"],
              shipped: ["delivered", "refund"],
              delivered: ["refund"],
            }[t.status] || [];
          if (t.kind === "order") actions.push("note");
          modal(
            `<h2>${E(t.kind)} #${E(t.number)} · ${E(orderLabels[t.status] || t.status)}</h2><p>${Object.values(t.contact).map(E).join(" · ")}</p>${table(
              ["SKU", "Qty", "Neto"],
              t.lines.map((l) => [E(l.sku), l.qty, l.unit ? rp(l.unit) : "—"]),
            )}${actions.map((op) => `<button data-op="${op}">${orderLabels[op] || op}</button>`).join("")}${t.kind === "quote" && t.total ? '<button id="pdf">Cetak / PDF</button>' + quotePaper(t) : t.kind === "order" ? '<button id="pdf">Invoice / PDF</button>' + invoice(t) : ""}${
              t.kind === "order"
                ? "<h3>Mutasi stok</h3>" +
                  movements
                    .filter((m) => m.reference === "V4:" + t.id)
                    .map(
                      (m) =>
                        `<p>#${E(m.id)} · ${E(m.sku)} · ${E(m.kind)} × ${E(m.quantity)}</p>`,
                    )
                    .join("")
                : ""
            }<h3>Riwayat</h3>${events
              .filter((x) => x.trade === t.id)
              .map(
                (x) =>
                  `<p>${E(x.created)} · ${E(x.action)} ${E(JSON.stringify(x.detail))}</p>`,
              )
              .join("")}`,
          );
          if ($("#pdf")) $("#pdf").onclick = () => window.print();
          document.querySelectorAll("[data-op]").forEach(
            (b) =>
              (b.onclick = () => {
                let op = b.dataset.op;
                $("#modal").close();
                let body =
                  op === "note"
                    ? '<label>Catatan internal<input name="note" required maxlength="1000"></label>'
                    : op === "offer"
                      ? t.lines
                          .map(
                            (l) =>
                              field(
                                l.sku,
                                "Harga " + l.sku,
                                "",
                                "number",
                                "required min=1",
                              ) +
                              field(
                                l.sku + "D",
                                "Diskon %",
                                0,
                                "number",
                                "required min=0 max=99",
                              ) +
                              field(
                                l.sku + "M",
                                "MOQ",
                                1,
                                "number",
                                "required min=1 max=" + l.qty,
                              ),
                          )
                          .join("") +
                        field(
                          "shipping",
                          "Pengiriman",
                          0,
                          "number",
                          "required min=0",
                        ) +
                        field(
                          "deadline",
                          "Berlaku hingga (waktu perangkat)",
                          "",
                          "datetime-local",
                          "required",
                        ) +
                        field("terms", "Syarat", "", "text", "required")
                      : op === "shipped"
                        ? field("tracking", "Resi")
                        : op === "refund"
                          ? field("proof", "Nomor bukti pengembalian dana") +
                            field("amount", "Rupiah", t.total, "number") +
                            field(
                              "restock",
                              "Barang kembali layak jual",
                              "yes",
                              "checkbox",
                            )
                          : op === "accept"
                            ? field("proof", "Bukti persetujuan")
                            : "<p>" + E(t.number) + " · " + E(op) + "</p>";
                form(op, body, async (v) => {
                  if (["convert", "reconcile", "expire"].includes(op)) {
                    const r = await post("trade/" + op, { id: t.id });
                    if (r.url) prompt("Kode akses privat", r.url);
                    return;
                  }
                  let d = { id: t.id, op, ...v };
                  if (op === "offer") {
                    d.deadline = new Date(v.deadline).toISOString();
                    d.offers = Object.fromEntries(
                      t.lines.map((l) => [
                        l.sku,
                        {
                          price: v[l.sku],
                          discount: v[l.sku + "D"],
                          minimum: v[l.sku + "M"],
                        },
                      ]),
                    );
                  }
                  await send(d);
                });
              }),
          );
        }),
    );
    return;
  }
  const editorial = key === "editorial",
    list = docs.filter((x) => (x.kind === "article") === editorial);
  content.innerHTML = panel(
    pages[key],
    `<button id="newdoc">${editorial ? "Tulis artikel" : "Atur halaman"}</button>${editorial ? "" : '<button id="slugEditor">URL produk</button> <button id="redirect">Alihkan URL lama</button> <button id="scan">Periksa sitemap</button><p id="health" role="status"></p>'}${table(
      ["URL", "Status", "Judul", "Keyword utama", ""],
      list.map((d, i) => [
        E(d.id),
        E(d.state),
        E(d.payload.title || d.payload.target),
        E(d.payload.primary_keyword || "—"),
        `<button data-doc="${i}">Edit</button>`,
      ]),
    )}<details><summary>Riwayat revisi</summary>${history
      .filter((x) => (x.kind === "article") === editorial)
      .map(
        (x) =>
          `<details><summary>${E(x.id + " · " + x.updated)}</summary><pre>${E(JSON.stringify(x.payload, null, 2))}</pre></details>`,
      )
      .join("")}</details>`,
  );
  function editor(r) {
    const k = r.kind,
      x = r.payload || {},
      art = k === "article";
    form(
      k,
      field(
        "id",
        art ? "URL /panduan/slug/ (permanen)" : "URL /path/",
        r.id || "",
        "text",
        r.id ? "readonly" : "required",
      ) +
        (k === "redirect"
          ? field("target", "Tujuan /path/", x.target)
          : field("title", "Judul", x.title) +
            field("description", "Deskripsi", x.description) +
            field("alt", "Alt foto", x.alt) +
            (k === "seo"
              ? field("primary_keyword", "Keyword utama", x.primary_keyword, "text", 'maxlength="120"') +
                field("keyword_cluster", "Cluster keyword", x.keyword_cluster, "text", 'maxlength="120"') +
                field("search_intent", "Search intent", x.search_intent, "text", 'maxlength="80"')
              : "") +
            (art
              ? field("image", "Foto /assets/images/…", x.image) +
                field("author", "Penulis", x.author) +
                field("source", "Sumber HTTPS", x.source) +
                field(
                  "links",
                  "Tautan internal, pisahkan koma",
                  x.links?.join(","),
                ) +
                `<label>Artikel<textarea rows="10" name="body">${E(x.body)}</textarea></label>`
              : field(
                  "canonical",
                  "Kanonis lokal (kosong = otomatis)",
                  x.canonical,
                ) +
                field(
                  "noindex",
                  "Keluarkan dari indeks",
                  "yes",
                  "checkbox",
                  x.noindex ? "checked" : "",
                ) +
                field(
                  "omitSitemap",
                  "Keluarkan dari sitemap",
                  "yes",
                  "checkbox",
                  x.omitSitemap ? "checked" : "",
                ))) +
        field("due", "Terbit (waktu perangkat)", "", "datetime-local") +
        `<label>Status<select name="state">${["draft", "review", "published"].map((s) => `<option ${s === r.state ? "selected" : ""}>${s}</option>`).join("")}</select></label>`,
      ({ id, state, due, ...data }) => {
        if (art)
          data.links = data.links
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean);
        if (k === "seo") {
          data.noindex = !!data.noindex;
          data.omitSitemap = !!data.omitSitemap;
        }
        return send({
          id,
          kind: k,
          version: r.updated,
          state,
          due: due ? new Date(due).toISOString() : r.due,
          data,
        });
      },
    );
  }
  $("#newdoc").onclick = () => editor({ kind: editorial ? "article" : "seo" });
  content
    .querySelectorAll("[data-doc]")
    .forEach((b) => (b.onclick = () => editor(list[b.dataset.doc])));
  if (!editorial) {
    $("#slugEditor").onclick = () => {
      if (!products.length) throw Error("Daftar produk kosong.");
      const current = (p) => slugs[p.sku] || p.slug;
      form(
        "URL produk",
        `<label>Produk<select name="sku">${products.map((p) => `<option value="${E(p.sku)}">${E(p.name)} · ${E(p.sku)}</option>`).join("")}</select></label>` +
          field(
            "slug",
            "Slug baru",
            current(products[0]),
            "text",
            'required maxlength="90" pattern="[a-z0-9]+(-[a-z0-9]+)*"',
          ) +
          "<p>URL sebelumnya akan dialihkan secara permanen. SKU tetap sama.</p>",
        ({ sku, slug }) =>
          send({
            kind: "slug",
            id: sku,
            slug,
            previous: current(products.find((p) => p.sku === sku)),
          }),
      );
      $("#work select").onchange = (ev) =>
        ($("#work [name=slug]").value = current(
          products.find((p) => p.sku === ev.target.value),
        ));
    };
    $("#redirect").onclick = () => editor({ kind: "redirect" });
    $("#scan").onclick = run(async () => {
      if (window.previewPath)
        throw Error("Periksa melalui server lokal atau staging.");
      const xml = new DOMParser().parseFromString(
        await (await fetch("/sitemap.xml")).text(),
        "application/xml",
      );
      const urls = Array.from(
          xml.getElementsByTagName("loc"),
          (n) => new URL(n.textContent).pathname,
        ),
        titles = new Set(),
        descriptions = new Set(),
        inbound = new Set(),
        issues = [];
      for (let u of urls) {
        $("#health").textContent = u;
        const res = await fetch(u),
          doc = new DOMParser().parseFromString(await res.text(), "text/html");
        if (
          !res.ok ||
          res.redirected ||
          !doc.title ||
          titles.has(doc.title) ||
          !doc.querySelector("meta[name=description]")?.content?.trim() ||
          descriptions.has(
            doc.querySelector("meta[name=description]")?.content,
          ) ||
          doc.querySelector("meta[name=robots]")?.content.includes("noindex") ||
          !doc.querySelector("link[rel=canonical]")
        )
          issues.push(u);
        titles.add(doc.title);
        descriptions.add(doc.querySelector("meta[name=description]")?.content);
        doc.querySelectorAll("a[href^='/']").forEach((a) => {
          const dest = new URL(a.href).pathname;
          if (u !== dest) inbound.add(dest);
        });
      }
      $("#health").textContent =
        urls.length +
        " URL · HTTP / metadata: " +
        (issues.join(", ") || "OK") +
        " · Tanpa tautan masuk: " +
        (urls.filter((u) => u !== "/" && !inbound.has(u)).join(", ") || "—") +
        " · Periksa tujuan di luar sitemap: " +
        [...inbound].filter((u) => !urls.includes(u)).join(", ");
    });
  }
}

var localGlobal
async function globalEditor(active=''){
 const owner=role==='OWNER'
 if(demo&&!localGlobal)localGlobal={rows:(window.catalog||await (await fetch('/local-global.json')).json()).map(doc=>({doc,revision:1,active:false})),events:[]}
 const {rows,events}=demo?localGlobal:await rpc('global_workspace',{})
 const row=rows.find(x=>x.doc.id===active)||rows[0]
 content.innerHTML=`<h2>Global / 2027</h2><p>Referensi internasional · tidak memengaruhi stok atau harga.</p><label>Impor draf dari berkas katalog<input type="file" id="gfile" accept=".json"></label><div id="importInfo"></div>
 <label>Model<select id="gmodel">${rows.map(x=>`<option value="${E(x.doc.id)}" ${row===x?'selected':''}>${E(x.doc.name)} · ${E(x.doc.id)} · ${x.active?'Aktif':'Draf'}</option>`).join('')}</select></label><div id="gedit"></div>
 <details><summary>Riwayat perubahan (${events.length})</summary>${table(['Model','Revisi','Aksi','Tanggal'],events.map(x=>[E(x.id),x.revision,E(x.action),E(x.created_at)]))}</details>`
 async function save(doc,expected,operation){
   if(!demo)return rpc('global_save',{doc,expected,operation})
   const old=rows.find(r=>r.doc.id===doc.id)
   if(operation==='publish'&&(!doc.reviewed||JSON.stringify(doc)!==JSON.stringify(old.doc)))throw Error('Simpan dan tinjau draf dahulu')
   const next={doc,revision:expected+1,active:operation==='draft'?!!old?.active:operation==='publish'}
   if(old)Object.assign(old,next);else rows.push(next)
   events.unshift({id:doc.id,action:operation,revision:next.revision,created_at:new Date().toISOString()})
 }
 $('#gfile').onchange=run(async ev=>{
   const docs=JSON.parse(await ev.target.files[0].text())
   if(!Array.isArray(docs)||docs.some(x=>!x.id||!x.entries?.length||!x.name))throw Error('Format tidak sesuai')
   const known=new Set(rows.map(r=>r.doc.id.toLowerCase()))
   const fresh=docs.filter(x=>!known.has(x.id.toLowerCase())&&known.add(x.id.toLowerCase()))
   $('#importInfo').innerHTML=`<p>${fresh.length} baru · ${docs.length-fresh.length} duplikat dilewati</p><p>${fresh.map(x=>E(x.name)).join(', ')}</p><button id="gimport" ${fresh.length?'':'disabled'}>Impor sebagai draf</button>`
   $('#gimport').onclick=run(async()=>{for(const x of fresh)await save({...x,reviewed:false},0,'draft');await globalEditor()})
 })
 $('#gmodel').onchange=()=>globalEditor($('#gmodel').value).catch(err)
 if(!row)return
 const doc=structuredClone(row.doc)
 const input=(k,l,o=doc)=>`<label>${l}<input name="${k}" value="${E(o[k])}"></label>`
 $('#gedit').innerHTML=`<form id="geditor"><h2>${E(doc.name)} / r${row.revision}</h2><div class="formgrid">${input('name','Nama')}${input('code','Kode')}${input('category','Kategori')}${input('image','ID foto utama')}${input('seo','Judul SEO')}${input('mapping','SKU kandidat internal')}</div><label>Deskripsi<textarea name="description">${E(doc.description)}</textarea></label>
 <h3>Seri, desain dan kemasan</h3><select id="gentry">${doc.entries.map((a,i)=>`<option value="${i}">Hlm. ${a.page} · ${E(a.title)}</option>`).join('')}</select><div id="gfields"></div>
<button type="button" id="gplus">Tambah seri</button> <button type="button" id="gminus">Hapus seri dari draf</button><div id="gthumbs"></div>
 <label><input type="checkbox" name="reviewed" ${doc.reviewed?'checked':''}> Sumber, hak publikasi, dan kepatuhan telah ditinjau</label>
 <button type="submit" value="draft">Simpan draf</button> ${owner?'<button type="submit" value="publish">Setujui publikasi</button> <button type="submit" value="withdraw">Tarik publikasi</button>':''}</form>`
 const form=$('#geditor')
 function entryFields(){
   const a=doc.entries[$('#gentry').value]
   $('#gfields').innerHTML=`<div class="formgrid">${Object.entries({page:'Halaman PDF',title:'Seri / desain',pack:'Kemasan',article:'Artikel',size:'Ukuran',quantity:'Isi',inner:'Inner',carton:'Karton',images:'ID foto, pisahkan dengan koma',variants:'ID varian',caption:'Keterangan',warning:'Konflik sumber'}).map(([k,l])=>input(k,l,a)).join('')}</div>`
   $('#gthumbs').innerHTML=demo?a.images.map(id=>'<figure><img width="82" alt="Foto '+Number(id)+'" src="'+E(window.previewAssets?.['/assets/g27/'+Number(id)+'.webp']||'/assets/g27/'+Number(id)+'.webp')+'"><figcaption>'+Number(id)+'</figcaption></figure>').join(''):''
   for(const x of $('#gfields').querySelectorAll('input'))x.oninput=()=>{a[x.name]=['images','variants'].includes(x.name)?x.value.split(',').filter(Boolean).map(Number):['quantity','carton','page'].includes(x.name)?Number(x.value)||null:x.value}
 }
 function resetEntries(n){
  $('#gentry').innerHTML=doc.entries.map((a,i)=>'<option value="'+i+'">Hlm. '+E(a.page)+' · '+E(a.title)+'</option>').join('')
  $('#gentry').value=n
  entryFields()
 }
 $('#gplus').onclick=()=>{doc.entries.push({page:null,title:'Seri baru',images:[],variants:[]});resetEntries(doc.entries.length-1)}
 $('#gminus').onclick=()=>{if(doc.entries.length>1){doc.entries.splice(Number($('#gentry').value),1);resetEntries(0)}}
 entryFields();$('#gentry').onchange=entryFields
 form.onsubmit=run(async ev=>{
   for(const k of ['name','code','category','description','image','seo','mapping'])doc[k]=k==='image'?Number(form.elements[k].value):form.elements[k].value
   doc.reviewed=form.elements.reviewed.checked
   doc.pages=doc.entries.map(x=>x.page)
   if(new Set(doc.pages).size!==doc.pages.length||doc.pages.some(p=>!Number.isInteger(p)||p<2||p>87))throw Error('Halaman PDF harus unik dan berada di antara 2 dan 87')
   if(ev.submitter.value==='publish'&&!confirm('Terbitkan draf yang telah disetujui?'))return
   await save(doc,row.revision,ev.submitter.value)
   await globalEditor(doc.id);notice.textContent=demo?'Perubahan tersimpan di sesi demo.':'Perubahan tersimpan.'
 })
}
