const $ = (s) => document.querySelector(s),
  all = (s) => [...document.querySelectorAll(s)];
$("#menu").onclick = () => $("#nav").showModal();
for (const d of all("dialog")) {
  d.querySelector(".close")?.addEventListener("click", () => d.close());
  d.addEventListener("click", (e) => {
    const r = d.getBoundingClientRect();
    if (
      e.target === d &&
      (e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom)
    )
      d.close();
  });
}
const quick = $("#quick");
if (quick) {
  for (const a of all("[data-quick]")) {
    const card = all(".product").find((c) => c.dataset.sku === a.dataset.quick);
    if (!card) continue;
    a.onclick = (ev) => {
      if (ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.altKey) return;
      ev.preventDefault();
      const pic = card.querySelector(".photo"),
        wrap = quick.querySelector(".quickart"),
        flip = $("#flip");
      const images = [
        pic.querySelector("img"),
        pic.querySelector("template")?.content.querySelector("img") ||
          pic.querySelector("img+img"),
      ].filter(Boolean);
      let index = 0;
      function display() {
        const image = images[index].cloneNode();
        image.removeAttribute("srcset");
        image.loading = "eager";
        wrap.className = "quickart " + pic.classList[1];
        wrap.classList.toggle("flip", index === 1);
        wrap.replaceChildren(image);
        flip.querySelector("span").textContent = index
          ? "Foto pertama"
          : "Foto kedua";
      }
      flip.hidden = images.length < 2;
      flip.onclick = () => {
        index = 1 - index;
        display();
      };
      $("#name").textContent = card.dataset.title;
      $("#code").textContent =
        card.dataset.collection + " / " + card.dataset.sku;
      $("#cost").textContent = card.querySelector(".names span").textContent;
      $("#details").setAttribute("href", a.getAttribute("href"));
      display();
      $("#quickQty").value = 1;
      $("#quickStock").textContent =
        card.dataset.available === "yes"
          ? "Tersedia"
          : "Belum tersedia secara online";
      for (const op of ["Buy", "Cart"]) {
        const btn = $("#quick" + op);
        btn.dataset[op.toLowerCase()] = card.dataset.sku;
        btn.disabled = !window.previewPath && card.dataset.ready !== "yes";
      }
      quick.onkeydown = (e) => {
        if (["ArrowLeft", "ArrowRight"].includes(e.key) && !flip.hidden)
          flip.click();
      };
      let start;
      wrap.ontouchstart = (e) => (start = e.touches[0].clientX);
      wrap.ontouchend = (e) => {
        if (Math.abs(e.changedTouches[0].clientX - start) > 35 && !flip.hidden)
          flip.click();
      };
      quick.showModal();
    };
  }
}

const share = async (b) => {
  let url = window.previewPath
    ? "https://zengaz.id" +
      (parent.location.hash.slice(1) || window.previewPath)
    : location.href;
  try {
    if (navigator.share) await navigator.share({ url, title: document.title });
    else {
      await navigator.clipboard.writeText(url);
      b.textContent = "Tautan disalin";
    }
  } catch (e) {
    if (e.name !== "AbortError") prompt("Salin tautan", url);
  }
};
for (let b of all("#share,#copy")) b.onclick = () => share(b);
for (const button of all(".switch")) {
  const article = button.closest(".product"),
    photo = article.querySelector(".photo"),
    tpl = photo.querySelector("template");
  const load = () => {
    if (!tpl?.isConnected) return;
    let next = tpl.content.querySelector("img");
    next.loading = "eager";
    next.onload = () => {
      article.classList.add("ready");
      photo.firstElementChild.classList.remove("busy");
    };
    next.onerror = () => {
      photo.firstElementChild.classList.remove("busy");
      button.setAttribute("aria-pressed", "false");
      article.classList.remove("on");
      button.disabled = true;
    };
    tpl.replaceWith(next);
  };
  article.addEventListener("pointerenter", load, { once: true });
  button.onclick = () => {
    load();
    if (!article.classList.contains("ready"))
      photo.firstElementChild.classList.add("busy");
    button.setAttribute("aria-pressed", article.classList.toggle("on"));
  };
}
const grid = $("#products");
if (grid) {
  const list = [...grid.children],
    keys = ["q", "collection", "price", "sort"],
    params = new URLSearchParams(window.previewQuery || location.search),
    more = $("#more"),
    drawer = $("#drawer"),
    tabs = all(".cats button");
  let limit = more ? 8 : Infinity,
    last = "";
  for (let k of keys) {
    let el = $("#" + k),
      v = params.get(k) || "";
    el.value =
      k === "sort" ? { asc: "low", desc: "high", az: "name" }[v] || v : v;
    if (!el.value) el.value = "";
    el.oninput = () => draw(true);
  }
  function draw(change = false) {
    let [q, c, p, s] = keys.map((k) => $("#" + k).value);
    let words = q.trim().toLowerCase().split(/\s+/),
      n = 0,
      sorted = [...list];
    if (s === "featured")
      sorted.sort(
        (a, b) => Number(b.dataset.featured) - Number(a.dataset.featured),
      );
    if (s === "name")
      sorted.sort((a, b) =>
        a.dataset.title.localeCompare(b.dataset.title, "id"),
      );
    if (s === "low" || s === "high")
      sorted.sort(
        (a, b) => (a.dataset.price - b.dataset.price) * (s === "low" ? 1 : -1),
      );
    if (change) limit = more ? 8 : Infinity;
    const exact = list.find((el) =>
      [el.dataset.id, el.dataset.sku].some(
        (x) => x && x.toLowerCase() === q.trim().toLowerCase(),
      ),
    );
    for (let el of sorted) {
      let d = el.dataset;
      el.hidden = !(
        (!exact || exact === el) &&
        words.every((w) => d.name.includes(w)) &&
        (!c || d.collection === c) &&
        (!p || (d.price && +d.price <= +p)) &&
        ++n <= limit
      );
    }
    if (last !== s) {
      grid.append(...sorted);
      last = s;
    }
    $("#count").textContent = n + " desain";
    $("#empty").hidden = !!n;
    $("#result").hidden = !(q || c || p || s);
    $("#count").textContent = n + " desain" + (q ? " untuk “" + q + "”" : "");
    tabs.forEach((t) => t.setAttribute("aria-pressed", t.dataset.group === c));
    $("#apply").textContent = "Lihat " + n + " desain";

    $("#showfilters").classList.toggle("active", Boolean(c || p || s || q));
    if (more) {
      more.hidden = n <= 8;
      more.firstChild.textContent =
        limit === Infinity
          ? "Tampilkan lebih sedikit "
          : "Lihat semua " + n + " desain ";
      more.classList.toggle("expanded", limit === Infinity);
    }
    if (change) {
      let u = new URL(location.href);
      keys.forEach((k, i) =>
        [q, c, p, s][i] ? params.set(k, [q, c, p, s][i]) : params.delete(k),
      );
      params.delete("search");
      if (window.previewPath)
        parent.history.replaceState(
          null,
          "",
          "#" + window.previewPath + (params.size ? "?" + params : ""),
        );
      else {
        u.search = params.toString();
        history.replaceState(null, "", u);
      }
    }
  }

  const reveal = () => $("#koleksi").scrollIntoView({ block: "start" });
  const rail = $(".cats");
  const active = () => rail?.querySelector("[aria-pressed=true]");
  const sync = () => {
    if (rail) {
      rail.classList.toggle(
        "can-scroll",
        rail.scrollWidth > rail.clientWidth + rail.scrollLeft + 2,
      );
      rail.classList.toggle("scrolled", rail.scrollLeft > 2);
      $(".scroll-tab").setAttribute(
        "aria-label",
        rail.classList.contains("can-scroll")
          ? "Geser kategori ke kanan"
          : "Geser kategori ke kiri",
      );
    }
  };
  if (rail) {
    const step = $(".scroll-tab");
    step.onclick = () =>
      rail.scrollBy({
        left:
          (rail.classList.contains("can-scroll") ? 1 : -1) *
          rail.clientWidth *
          0.74,
        behavior: "smooth",
      });
    rail.onscroll = sync;
    new ResizeObserver(sync).observe(rail);
  }
  for (const tab of tabs)
    tab.onclick = () => {
      $("#collection").value = tab.dataset.group;
      draw(true);
      tab.scrollIntoView({ block: "nearest", inline: "nearest" });
    };
  $("#showfilters").onclick = () => {
    drawer.showModal();
    $("#collection").focus();
  };
  function search() {
    if (more) drawer.showModal();
    $("#q").focus();
  }
  $(".seek").onclick = (e) => {
    e.preventDefault();
    search();
  };
  $("#drawer form").onsubmit = (e) => {
    e.preventDefault();
    drawer.close();
    reveal();
    active()?.scrollIntoView({ block: "nearest", inline: "center" });
  };
  $("#reset").onclick = $("#clear").onclick = () => {
    keys.forEach((k) => ($("#" + k).value = ""));
    draw(true);
    rail?.scrollTo(0, 0);
  };
  if (more)
    more.onclick = () => {
      const fold = limit === Infinity;
      limit = fold ? 8 : Infinity;
      draw();
      if (fold) reveal();
      else
        all("#products .product:not([hidden])")[8]
          ?.querySelector("a")
          .focus({ preventScroll: true });
    };
  draw();
  if (rail && active()) rail.scrollLeft = active().offsetLeft;
  if (params.has("search")) search();
  else if (more && keys.some((k) => params.get(k))) reveal();
}
const thumbs = all(".thumb");
if (thumbs.length) {
  let i = 0,
    photo = $("#mainPhoto"),
    stage = $(".stage"),
    box = $("#lightbox"),
    big = $("#lightbox img");
  function pick(j) {
    i = (j + thumbs.length) % thumbs.length;
    let d = thumbs[i].dataset;
    photo.classList.add("busy");
    photo.removeAttribute("srcset");
    photo.src = d.src;
    photo.alt = d.label;
    thumbs.forEach((b, n) => b.setAttribute("aria-pressed", n === i));
  }
  thumbs.forEach((b, n) => (b.onclick = () => pick(n)));
  if ($("#prev")) {
    $("#prev").onclick = () => pick(i - 1);
    $("#next").onclick = () => pick(i + 1);
  }
  stage.onkeydown = (e) => {
    if (e.key === "ArrowRight") pick(i + 1);
    if (e.key === "ArrowLeft") pick(i - 1);
  };
  let start;
  stage.ontouchstart = (e) =>
    (start = e.touches.length === 1 ? e.touches[0] : null);
  stage.ontouchend = (e) => {
    if (!start) return;
    let t = e.changedTouches[0],
      x = t.clientX - start.clientX;
    if (Math.abs(x) > Math.max(36, Math.abs(t.clientY - start.clientY)))
      pick(i + (x < 0 ? 1 : -1));
  };
  $("#zoom").onclick = () => {
    big.classList.remove("large");
    big.alt = photo.alt;
    big.src = photo.src.replace(
      /(\/assets\/images\/products\/(?:zengaz-[a-z0-9-]+-)?\d\d)\.webp(?:[?#].*)?$/,
      (_, v) => v.replace(/zengaz-.*-(\d\d)$/, "$1") + "-zoom.webp",
    );
    box.showModal();
  };
  big.onclick = () => {
    big.classList.toggle("large");
    big.parentElement.scrollTo(
      (big.width - big.parentElement.clientWidth) / 2,
      (big.height - big.parentElement.clientHeight) / 2,
    );
  };
  $("#closeZoom").onclick = () => box.close();
}

const b = $("#b2b");
if (b && !window.previewPath) {
  let status = $("#form-status");
  fetch("/api/config")
    .then((r) => (r.ok ? r.json() : {}))
    .then((c) => {
      if (c.turnstile) {
        $("#paused").hidden = true;
        $("fieldset").disabled = false;
        $("#b2b button").disabled = false;
        let s = document.createElement("script");
        s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js";
        s.async = true;
        $("#captcha").className = "cf-turnstile";
        $("#captcha").dataset.sitekey = c.turnstile;
        document.head.append(s);
      }
    })
    .catch(() => {});
  b.addEventListener("submit", async (e) => {
    e.preventDefault();
    let btn = b.querySelector("button[type=submit]");
    btn.disabled = true;
    status.textContent = "Mengirim…";
    try {
      let r = await fetch("/api/inquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(new FormData(b))),
      });
      if (!r.ok) throw Error();
      status.textContent = "Permintaan diterima.";
      b.reset();
    } catch {
      status.textContent = "Belum dapat mengirim. Silakan hubungi @zengaz.id.";
    } finally {
      btn.disabled = false;
      window.turnstile?.reset();
    }
  });
}
for (let image of all(".photo img,.stage img")) {
  const clear = () => image.classList.remove("busy");
  image.addEventListener("load", clear);
  image.addEventListener("error", clear);
  if (!image.complete && !image.previousElementSibling)
    image.classList.add("busy");
}

function shop() {
  if (window.previewPath)
    for (const btn of all("[data-buy],[data-cart]")) btn.disabled = false;
  const status = {
    pending_payment: "Menunggu Pembayaran",
    paid: "Dibayar",
    processing: "Diproses",
    ready_to_ship: "Siap Dikirim",
    shipped: "Dikirim",
    delivered: "Selesai",
    cancelled: "Dibatalkan",
    refunded: "Refund",
  };
  const count = () => {
    let n = Object.values(read("keranjang"))
      .filter((n) => Number.isInteger(n) && n > 0 && n <= 999)
      .reduce((a, b) => a + b, 0);
    $("#bagCount").textContent = n > 99 ? "99+" : n;
    $(".bag").setAttribute("aria-label", "Keranjang, " + n + " barang");
  };

  const box = $("#basket"),
    mode = box?.dataset.mode;
  const read = (k) => {
    try {
      if (window.previewPath) return (parent.shortlist ||= {})[k] || {};
      return JSON.parse(localStorage.getItem("zg4-" + k) || "{}") || {};
    } catch {
      return {};
    }
  };
  const save = (k, obj) =>
    window.previewPath
      ? ((parent.shortlist ||= {})[k] = obj)
      : localStorage.setItem("zg4-" + k, JSON.stringify(obj));
  count();
  function go(path) {
    if (window.previewPath) parent.location.hash = path;
    else location.assign(path);
  }
  document.addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-cart],[data-rfq],[data-buy]");
    if (!b) return;
    ev.preventDefault();
    let id = b.dataset.cart || b.dataset.rfq || b.dataset.buy,
      k = b.dataset.rfq ? "penawaran" : "keranjang",
      data = read(k);
    const field = b.closest(".trade")?.querySelector("input");
    if (field && !field.reportValidity()) return;
    data[id] = Math.min(999, (data[id] || 0) + Number(field?.value || 1));
    save(k, data);
    go(b.dataset.buy ? "/checkout/" : "/" + k + "/");
  });
  if (!box) return;
  window.basketInit({ $, all, box, mode, read, save, count, go, status });
}
shop();
