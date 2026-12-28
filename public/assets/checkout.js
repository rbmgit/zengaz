async function addressPicker(form, reset) {
  const dialog = document.querySelector("#picker"),
    fields = form.elements,
    keys = ["province", "city", "district", "village"],
    buttons = keys.map((_, i) => document.getElementById("loc" + i)),
    labels = buttons.map((btn) => btn.textContent),
    tip = document.getElementById("regionTip"),
    search = dialog.querySelector("input"),
    options = document.getElementById("options");
  async function read(key) {
    if (window.previewPath) {
      const data = Uint8Array.from(atob(parent.regionFiles[key]), (c) =>
        c.charCodeAt(0),
      );
      return new Response(
        new Blob([data]).stream().pipeThrough(new DecompressionStream("gzip")),
      ).json();
    }
    const r = await fetch("/assets/regions/" + key + ".json");
    if (!r.ok) throw Error();
    return r.json();
  }
  let tree = {},
    lists = [],
    seq = 0;
  async function choose(i, row) {
    const id = ++seq;
    reset();
    for (let j = i + 1; j < 4; j++) {
      buttons[j].disabled = true;
      buttons[j].textContent = labels[j];
      fields[keys[j]].value = "";
    }
    buttons[i].textContent = row[1];
    fields[keys[i]].value = row[1];
    fields.postcode.value = "";
    fields.villageCode.value = "";
    if (i === 3) {
      fields.villageCode.value = row[0];
      fields.postcode.value = row[2];
      tip.textContent = "Kode pos mengikuti desa atau kelurahan.";
      return;
    }
    try {
      if (i === 0) {
        tip.textContent = "Memuat wilayah…";
        const t = await read(row[0]);
        if (seq !== id) return;
        tree = t;
      }
      lists[i + 1] = tree[row[0]];
      buttons[i + 1].disabled = false;
      tip.textContent = labels[i + 1] + ".";
    } catch {
      tip.textContent = "Wilayah tidak dapat dimuat. Pilih kembali provinsi.";
    }
  }
  buttons.forEach(
    (btn, i) =>
      (btn.onclick = () => {
        dialog.querySelector("h2").textContent = labels[i];
        search.value = "";
        search.oninput = () => {
          const rows = lists[i].filter((x) =>
            x[1].toLowerCase().includes(search.value.trim().toLowerCase()),
          );
          options.replaceChildren();
          if (!rows.length) options.textContent = "Wilayah tidak ditemukan.";
          for (const row of rows) {
            const b = document.createElement("button");
            b.type = "button";
            b.textContent = row[1] + (i === 3 ? " · " + row[2] : "");
            b.onclick = () => {
              dialog.close();
              choose(i, row);
            };
            options.append(b);
          }
          options.scrollTop = 0;
        };
        search.oninput();
        dialog.showModal();
        search.focus();
      }),
  );
  try {
    lists[0] = Object.entries(await read("index"));
    buttons[0].disabled = false;
    if (!window.previewPath && document.querySelector("[data-mode=checkout]")) {
      const dest = JSON.parse(sessionStorage.getItem("zg-dest") || "{}");
      sessionStorage.removeItem("zg-dest");
      if (dest.villageCode)
        for (let i = 0; i < 4; i++) {
          const row = lists[i].find((x) => dest.villageCode.startsWith(x[0]));
          if (!row) break;
          await choose(i, row);
        }
    }
  } catch {
    tip.textContent = "Daftar wilayah belum termuat. Muat ulang halaman.";
  }
}

window.basketInit = function ({
  $,
  all,
  box,
  mode,
  read,
  save,
  count,
  go,
  status,
}) {
  const k = mode === "penawaran" ? mode : "keranjang",
    list = read(k),
    msg = $("#feedback"),
    form = $("#submitTrade");
  let lines = [],
    subtotal = 0,
    quote = null,
    version = 0;
  const payButton = form?.querySelector("[type=submit]");
  const reset = () => {
    version++;
    if ($("#freight")) {
      $("#freight").textContent = "—";
      $("#grand").textContent = "—";
    }
    quote = null;
    if ($("#amount")) {
      $("#amount").textContent =
        form.dataset.active === "yes"
          ? "Total menunggu konfirmasi pengiriman."
          : "Layanan pengiriman belum tersedia.";
      if (payButton) payButton.disabled = true;
      msg.textContent = "";
    }
  };

  function paint() {
    let total = 0;
    lines = [];
    for (const row of all(".line")) {
      const sku = row.dataset.key,
        qty = list[sku],
        field = row.querySelector("input");
      row.hidden = !(Number.isInteger(qty) && qty > 0 && qty <= 999);
      if (row.hidden) continue;
      lines.push({ sku, qty });
      total += qty * Number(row.dataset.unit);
      field.required = true;
      field.value = qty;
      field.onchange = () => {
        if (!field.reportValidity()) {
          field.value = qty;
          return;
        }
        list[sku] = Number(field.value);
        save(k, list);
        paint();
      };
      row.querySelector("button").onclick = () => {
        delete list[sku];
        save(k, list);
        paint();
      };
    }
    if ($("#items"))
      for (const sku of Object.keys(list))
        if (!lines.some((l) => l.sku === sku)) {
          delete list[sku];
          save(k, list);
        }
    if ($("#brief"))
      $("#brief").textContent =
        k === "penawaran"
          ? lines.length + " desain"
          : "Rp" + total.toLocaleString("id-ID");
    if (!lines.length && $(".selection")) $(".selection").open = true;
    subtotal = total;
    count();
    reset();
    if ($("#next")) $("#next").hidden = !lines.length;
    if ($("#estimate")) {
      form.hidden = !lines.length;
      const blocked = all(".line:not([hidden])").some(
        (r) => r.dataset.ready !== "yes",
      );
      $("#estimate").disabled = form.dataset.active !== "yes" || blocked;
      if (blocked && form.dataset.active === "yes")
        msg.textContent = "Ada desain yang belum tersedia. Perbarui keranjang.";
    }
    if ($("#sum"))
      $("#sum").textContent = !lines.length
        ? "Belum ada desain dipilih."
        : k === "penawaran"
          ? lines.length + " desain"
          : "Subtotal Rp" +
            total.toLocaleString("id-ID") +
            " · sebelum pengiriman";
    if ($("#copyList")) $("#copyList").disabled = !lines.length;
  }
  if (mode === "checkout") {
    const media = matchMedia("(max-width:800px)");
    const size = () => {
      if ($(".selection"))
        $(".selection").open = !media.matches || !Object.keys(list).length;
    };
    media.addEventListener("change", size);
    size();
  }
  paint();
  if ($("#copyList"))
    $("#copyList").onclick = async () => {
      const t =
        "Halo ZENGAZ Indonesia, mohon penawaran grosir untuk " +
        lines.map((l) => l.sku + " × " + l.qty).join(", ") +
        ". Kota tujuan: ";
      try {
        await navigator.clipboard.writeText(t);
        msg.textContent = "Daftar disalin. Tempel di pesan ke @zengaz.id.";
      } catch {
        prompt("Salin daftar", t);
      }
    };
  if (!form) return;
  if (form.elements.villageCode) addressPicker(form, reset);
  if (window.previewPath) {
    if (mode === "checkout") {
      const note = document.createElement("div");
      note.className = "closedPay";
      note.textContent =
        "Pratinjau lokal · Alamat tidak dikirim dan pembayaran dinonaktifkan.";
      form.append(note);
    }
    form.onsubmit = (e) => e.preventDefault();
    return;
  }

  if ($(".cf-turnstile")) {
    let s = document.createElement("script");
    s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js";
    document.head.append(s);
  }
  async function api(op, data) {
    let r = await fetch("/api/trade/" + op, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!r.ok) throw Error();
    return r.json();
  }
  const receipt = $("#receipt");
  function show(t, ticket) {
    receipt.replaceChildren();
    function add(tag, label) {
      let el = document.createElement(tag);
      el.textContent = label;
      receipt.append(el);
      return el;
    }
    add("h2", (t.kind === "quote" ? "Penawaran Q-" : "Invoice ZG-") + t.number);
    add(
      "p",
      (status[t.status] || t.status.replaceAll("_", " ")) +
        (t.tracking ? " · Resi " + t.tracking : ""),
    );
    for (let l of t.lines)
      add(
        "p",
        (l.name ? l.name + " · " : "") +
          l.sku +
          " × " +
          l.qty +
          (l.unit ? " · Rp" + (l.unit * l.qty).toLocaleString("id-ID") : ""),
      );
    if (t.total)
      add(
        "strong",
        "Total Rp" +
          t.total.toLocaleString("id-ID") +
          " (pengiriman Rp" +
          t.shipping.toLocaleString("id-ID") +
          ")",
      );
    if (t.service)
      add(
        "p",
        t.service +
          " · " +
          ({
            other_qris: "QRIS",
            echannel: "Mandiri Bill Payment",
            gopay: "GoPay",
            shopeepay: "ShopeePay",
          }[t.method] ||
            String(t.method || "")
              .replace("_", " ")
              .toUpperCase()),
      );
    if (t.payment_state && t.payment_state !== t.status)
      add(
        "p",
        "Pembayaran · " +
          ({
            paid: "Dibayar",
            expired: "Kedaluwarsa",
            denied: "Gagal",
            cancelled: "Dibatalkan",
            refunded: "Refund",
            pending: "Menunggu pembayaran",
          }[t.payment_state] || "Dalam pemeriksaan"),
      );
    if (t.terms) add("p", t.terms);
    if (t.deadline && ["pending_payment", "quoted"].includes(t.status))
      add("p", "Batas waktu " + new Date(t.deadline).toLocaleString("id-ID"));
    if (t.status === "pending_payment") {
      add(
        "p",
        "Simpan kode akses. Ikuti petunjuk di Midtrans untuk pembayaran. Kembali ke halaman ini untuk memeriksa status.",
      );
      const pay = add("button", "Lanjutkan pembayaran");
      pay.onclick = async () => {
        pay.disabled = true;
        try {
          location.assign((await api("pay", { ticket })).url);
        } catch {
          msg.textContent = "Periksa kembali status pembayaran.";
        } finally {
          pay.disabled = false;
        }
      };
      if (!t.claimed)
        add("button", "Batalkan").onclick = async () => {
          try {
            show(await api("cancel", { ticket }), ticket);
          } catch {
            msg.textContent = "Periksa status pesanan.";
          }
        };
    }
    add("button", "Cetak / PDF").onclick = () => window.print();
    msg.textContent =
      "Simpan kode akses privat untuk memeriksa status. " + ticket;
  }
  let ticket = crypto.randomUUID();
  if (mode === "pesanan") {
    const saved = sessionStorage.getItem("zg-access");
    if (saved) {
      form.elements.ticket.value = saved;
      api("read", { ticket: saved })
        .then((t) => show(t, saved))
        .catch(() => (msg.textContent = "Periksa kembali kode akses."));
    }
  }
  if ($("#estimate")) {
    if (mode === "checkout") {
      const inflight = sessionStorage.getItem("zg-inflight");
      if (inflight) {
        ticket = inflight;
        api("read", { ticket })
          .then((t) => {
            if (t.kind === "order") {
              save(k, {});
              sessionStorage.removeItem("zg-inflight");
              go("/pesanan/");
            }
          })
          .catch(() => {});
      }
    }
    for (const key of [
      "province",
      "city",
      "district",
      "village",
      "villageCode",
      "postcode",
    ])
      form.elements[key].oninput = reset;
    $("#estimate").onclick = async () => {
      reset();
      if (!form.elements.villageCode.value) {
        $("#regionTip").textContent =
          "Pilih wilayah hingga desa atau kelurahan.";
        return;
      }
      const v = version;
      try {
        const r = await api("estimate", {
          ...Object.fromEntries(
            [
              "province",
              "city",
              "district",
              "village",
              "villageCode",
              "postcode",
            ].map((key) => [key, form.elements[key].value]),
          ),
          ticket,
          lines,
        });
        if (v !== version) return;
        if (
          r.subtotal !== subtotal ||
          r.lines.some(
            (x) =>
              Number(
                document.querySelector('[data-key="' + x.sku + '"]').dataset
                  .unit,
              ) !== x.unit,
          )
        ) {
          msg.textContent = "Harga berubah. Muat ulang keranjang.";
          return;
        }
        if (mode === "keranjang")
          sessionStorage.setItem(
            "zg-dest",
            JSON.stringify(Object.fromEntries(new FormData(form))),
          );
        quote = r;
        $("#freight").textContent = "Rp" + r.shipping.toLocaleString("id-ID");
        $("#grand").textContent = "Rp" + r.total.toLocaleString("id-ID");
        $("#amount").textContent =
          r.service +
          " · Ongkos kirim Rp" +
          r.shipping.toLocaleString("id-ID") +
          " · Total Rp" +
          r.total.toLocaleString("id-ID");
        if (payButton) payButton.disabled = false;
      } catch {
        if (v === version)
          msg.textContent =
            "Belum dapat dikirim. Periksa alamat dan ketersediaan barang.";
      }
    };
  }

  form.onsubmit = async (ev) => {
    ev.preventDefault();
    if (mode === "keranjang") return;
    if (form.elements.villageCode && !form.elements.villageCode.value) {
      $("#regionTip").textContent = "Pilih wilayah terlebih dahulu.";
      $("#loc0").focus();
      return;
    }
    const data = Object.fromEntries(new FormData(form)),
      btn = payButton || form.querySelector("button");
    if (mode === "checkout" && !quote) return;
    btn.disabled = true;
    try {
      if (mode === "pesanan")
        return show(await api("read", { ticket: data.ticket }), data.ticket);
      if (mode === "akun") {
        const orders = await api("mine", data);
        receipt.innerText =
          orders
            .map(
              (t) =>
                "#" +
                t.number +
                " · " +
                t.status +
                " · " +
                t.total +
                " " +
                (t.tracking || ""),
            )
            .join("\n") || "Belum ada pesanan.";
        form.reset();
        return;
      }
      if (!lines.length) {
        msg.textContent = "Pilih desain terlebih dahulu.";
        return;
      }
      if (mode === "checkout") {
        data.expected = quote.total;
        sessionStorage.setItem("zg-access", ticket);
        sessionStorage.setItem("zg-inflight", ticket);
      }
      const r = await api(k === "penawaran" ? "quote" : "order", {
        ...data,
        ticket,
        lines,
      });
      show(r, ticket);
      save(k, {});
      count();
      if (mode === "checkout") {
        sessionStorage.removeItem("zg-inflight");
        form.remove();
        $(".selection").remove();

        if (r.url) location.assign(r.url);
        else if (r.attention)
          msg.textContent +=
            " Pembayaran sedang diperiksa. Jangan membuat pesanan baru.";
        return;
      }
      form.remove();
      $(".selection").remove();

      $("#copyList")?.remove();
    } catch {
      msg.textContent =
        "Belum dapat diproses. Periksa data dan tujuan, atau hubungi @zengaz.id.";
    } finally {
      btn.disabled = mode === "checkout" && !quote;
      window.turnstile?.reset();
    }
  };
};
