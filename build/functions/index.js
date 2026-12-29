var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// ../src/format.mjs
var esc = /* @__PURE__ */ __name((x) => String(x ?? "").replace(
  /[&<>"']/g,
  (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]
), "esc");
var slug = /* @__PURE__ */ __name((x) => String(x).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""), "slug");
var rup = /* @__PURE__ */ __name((x) => "Rp" + Number(x).toLocaleString("id-ID"), "rup");

// ../src/content.mjs
var notes = `Astronaut hijau|Garis hijau membingkai helm astronaut. Titik merah dan kuning mengisi ruang hitam di sekelilingnya.
Simetri neon|Dua bidang hijau limau saling berhadapan di atas biru tua. Garis tengah memisahkan pola seperti sayap.
Astronaut biru|Sosok astronaut putih berdiri di depan garis biru dan hitam. Saat tutup terbuka, potongan garis ikut berpindah ke sisi kiri.
Doodle biru|Gambar kecil berwarna putih memenuhi bidang biru hingga ke tutup. Perhatikan perubahan arah garis di dekat sambungan.
Ikon merah|Bentuk merah bulat berselang-seling dengan ikon biru kecil. Latar hitam mempertegas batas setiap gambar.
Bunga merah|Kelopak merah dan daun hijau tersebar di atas latar terang. Pola kecil yang sama berlanjut ke bagian tutup.
Siluet hitam|Bidang abu-abu berbintik menyisakan ruang untuk siluet gelap. Satu bentuk kecil di tengah menjadi pusat perhatian.
Gurita biru|Lengkung tentakel naik dari sudut bawah ke bagian tutup. Aksen kuning terlihat di antara garis biru tua.
Potret nila|Profil wajah muncul dari lapisan warna nila. Kontras paling terang berada di bagian leher dan garis dagu.
Bukit hijau|Pita awan putih memisahkan langit biru dari bukit hijau. Detail kecil berwarna merah berada dekat tepi bawah.
Alien biru|Dua mata besar menempati bagian tutup. Garis ungu mengikuti bahu figur biru di bawahnya.
Pop oranye|Potongan bentuk biru dan merah muda tersebar di bidang oranye. Garis putih membatasi setiap bentuk.
Alien mini|Karakter hijau dan planet ungu berulang di antara titik warna pada latar hitam.
Kacamata neon|Kacamata gelap memantulkan warna biru dan merah muda. Bingkai oranye mengikuti tepi wajah hijau.
Piksel arcade|Barisan ikon kecil berwarna biru membentuk susunan bertingkat. Aksen hijau dan kuning menonjol di bagian bawah.
Orbit biru|Bidang kuning melintas di antara bentuk biru tua dan biru muda. Komposisinya bergerak dari sudut ke sudut.
Pola limau|Garis hijau tipis tersebar di atas tekstur abu-abu yang rapat. Dari jauh, latarnya tampak lebih dominan.
Hiu sian|Gigi putih bergerigi memotong warna sian. Saat tutup terangkat, rahang merah tampak terbuka.
Hiu merah|Merah memenuhi badan dan bagian dalam mulut hiu. Garis hitam memisahkan dua deret gigi putih.
Kucing jingga|Kepala kucing jingga menghadap ke samping dalam baris berselang di atas dasar hitam.
Hiu hitam|Bidang hitam menyatu dengan garis luar mulut hiu. Aksen merah hanya terlihat di antara gigi putih.
Hiu putih|Garis hitam tipis menonjol di atas permukaan putih. Bandingkan posisi mata dengan ujung rahang saat tutup terangkat.
Gunung mint|Puncak gunung biru tua bertemu langit hijau mint. Bidang putih di lereng membentuk kontras seperti salju.
Senja kota|Matahari bulat berwarna terang berada di atas siluet gedung. Langit beralih dari merah muda ke ungu tua.
Geometri hitam|Garis gelap berpotongan membentuk bidang bersudut dengan kontras rendah. Perbesar foto untuk melihat pertemuan garisnya.
Geometri es|Garis pucat bernuansa biru membentuk pola berlapis di atas latar keperakan.
Alien merah|Sosok hijau berdiri di tengah bidang merah. Bagian atas berbentuk tuas tampak lebih jelas pada foto kedua.
Kucing biru|Dua telinga hitam muncul dari garis horizontal biru pada badan yang ramping.
Labirin kuning|Jalur kuning bersudut rapat mengitari bidang hitam. Bagian atas tetap polos dan gelap.
Labirin warna|Garis merah, kuning dan biru berganti arah dalam susunan berlapis pada bidang ramping.
Ceri merah|Sepasang buah merah menggantung di bawah rangkaian daun hijau. Latar krem memberi ruang di kiri dan kanan gambar.
Figur ungu|Siluet kuning berdampingan dengan sosok gelap di depan sapuan ungu dan putih.
Geometri ungu|Pola garis bersudut melintasi peralihan warna ungu, biru dan hijau di dekat bagian bawah.
Toska limau|Warna toska pada tutup beralih perlahan ke hijau limau di dasar. Pola tipis tampak di bagian atas.
Tekstur perak|Bintik halus menutup bidang keperakan dari atas ke bawah. Garis tutup terlihat sebagai satu garis mendatar gelap.
Kuning merah|Warna kuning terang di bagian atas melewati oranye sebelum berubah menjadi merah tua di dasar.
Mata hijau|Tiga mata tersusun vertikal di atas badan hijau terang. Aksen biru pada bagian kepala mengulang warna garis di sekitar mata.`.split("\n").map((s) => s.split("|"));
function display(p) {
  const n = Number(p.sku.slice(3)), pair = notes[n - 1], original = pair && p.images.length === 2 && p.images.every(
    (i) => Number(i.src.match(/products\/(\d+)\.webp$/)?.[1]) >= 2 * n - 1 && Number(i.src.match(/products\/(\d+)\.webp$/)?.[1]) <= 2 * n
  );
  const ok = p.checked === true;
  const price2 = (ok || p.owner_retail) && p.price_status === "approved" && p.price > 0 ? p.price : null;
  return {
    ...p,
    price: price2,
    stock: ok ? p.stock : null,
    name: ok || p.owner_retail ? p.name : original ? pair[0] : p.sku,
    description: ok && p.description && !/sementara|^Varian |indikatif/i.test(p.description) ? p.description : original ? pair[1] : "Lihat foto dan gunakan kode " + p.sku + " saat menghubungi kami.",
    indexable: !!(ok || original),
    seo_title: ok ? p.seo_title : null,
    seo_description: ok ? p.seo_description : null,
    images: p.images.map((i) => ({
      ...i,
      src: original ? i.src.replace(/(\d+)\.webp$/, "zengaz-" + slug(pair[0]) + "-$1.webp") : i.src
    }))
  };
}
__name(display, "display");
var collections = {
  Graphic: "Potret, pola berulang, atau satu pemandangan kecil? Lihat bagaimana ilustrasi berubah saat garis tutup memisahkan dua bagian gambar.",
  Shark: "Empat warna, satu ciri khas. Garis tutup menjadi rahang hiu. Bandingkan kontras gigi putih pada dasar sian, merah, putih dan hitam.",
  Slim: "Pada bidang yang sempit, arah garis terasa lebih kuat. Bandingkan ritme mendatar pada motif kucing dengan garis bersudut pada labirin.",
  "Metal & Texture": "Dari perak berbintik hingga gradasi limau, kelompok ini menonjolkan tampilan permukaan. Perbesar foto untuk membandingkan pola halus dan perubahan warna.",
  "CLIC by ZENGAZ": "Kenali CLIC dari tiga ilustrasi mata di atas warna hijau terang. Foto kedua memperlihatkan posisi bagian kepala dari sudut berbeda."
};
var guides = [
  {
    slug: "merawat-desain",
    title: "Menjaga motif korek saat disimpan",
    description: "Cara memisahkan koleksi dari benda yang menggores, mendokumentasikan kondisi motif, dan memeriksa petunjuk pada kemasan.",
    links: ["/safety/", "/panduan/membaca-motif/"],
    body: `Mulai dari sisi yang paling sering bergesekan. Kalau kunci atau uang logam menyentuh permukaan bergambar, pisahkan benda-benda itu sebelum menyimpan koleksi. Simpan kemasan asli bersama kode desain agar petunjuk modelnya mudah ditemukan.

Untuk mencatat kondisi awal, foto kedua sisi di bawah cahaya tidak langsung. Ambil satu foto tambahan di dekat sambungan tutup. Saat membandingkan foto, gunakan arah cahaya yang sama. Pada pola perak dan gradasi, pantulan cahaya bisa menyerupai perubahan warna.

Jangan menyimpulkan bahan pelapis dari foto katalog. Sebelum memakai cairan pembersih, cek petunjuk produsen untuk model tersebut. Jika petunjuk tidak tersedia, jangan bereksperimen dengan pelarut atau bahan abrasif. Hindari panas dan simpan jauh dari jangkauan anak-anak.`
  },
  {
    slug: "membaca-motif",
    title: "Bagaimana motif berubah saat tutup dibuka?",
    description: "Bandingkan mulut hiu, helm astronaut dan langit kota melalui dua foto dari setiap desain korek ZENGAZ.",
    links: ["/collections/shark/", "/collections/graphic/"],
    body: `Garis sambungan bisa menjadi bagian dari ilustrasi. Mulailah dengan Shark Cyan. Dalam posisi tertutup, kedua baris gigi hampir bertemu. Ganti foto dan perhatikan bagaimana bagian atas mulut bergerak bersama tutup. Bandingkan dengan Shark White untuk melihat perbedaan kontras di tepi gigi.

Pada Blue Astronaut, pusat gambar berada di badan. Garis di belakang helm justru berlanjut ke tutup. Pada City Sunset, garis sambungan melewati langit, sehingga cakrawala dan matahari tetap terlihat bersama.

Saat membandingkan dua desain, lihat dahulu bentuk besarnya pada kartu kecil. Kemudian buka detail dan perbesar bagian yang bertemu dengan garis tutup. Simpan tautan desain agar pilihan warna dan kode produknya tetap berpasangan.`
  },
  {
    slug: "permintaan-grosir",
    title: "Cara menyusun permintaan harga untuk toko",
    description: "Siapkan daftar motif, jumlah per desain dan tujuan pengiriman agar penawaran grosir ZENGAZ mudah dibandingkan.",
    links: ["/partnership/", "/collections/"],
    body: `Catat kode di bawah nama setiap desain. Dua motif hiu dengan warna berbeda memiliki kode berbeda. Tuliskan jumlah per warna agar tim dapat memeriksa setiap baris secara terpisah.

Pilih Minta penawaran grosir di halaman produk. Kembali ke koleksi untuk menambah desain lain. Sebelum mengirim daftar, periksa nama toko, kontak penanggung jawab dan tujuan. Sebutkan jika pilihan warna tertentu tidak boleh diganti.

Saat menerima penawaran, periksa jumlah minimum per desain, harga satuan, potongan, masa berlaku dan biaya yang termasuk. Minta konfirmasi tertulis tentang rute pengiriman sebelum menyepakati pesanan. Jangan mengirim data kartu atau kode pembayaran melalui pesan.`
  },
  {
    slug: "sejarah-zengaz",
    title: "Sejarah ZENGAZ: membaca rekam jejak yang tersedia",
    description: "Pisahkan catatan merek publik, pernyataan resmi global dan informasi yang belum terverifikasi sebelum menulis sejarah ZENGAZ.",
    links: ["/about/", "/panduan/"],
    source: "https://furm.com/trademarks/zengaz-86289636",
    body: `Riwayat ZENGAZ yang dapat diverifikasi publik perlu dibaca sebagai rekam jejak sumber, bukan sebagai cerita pendiri yang belum dikonfirmasi. Catatan merek publik untuk ZENGAZ dengan serial 86289636 menunjukkan pengajuan pada 22 Mei 2014 dan pendaftaran pada 22 September 2015. Catatan tersebut juga menampilkan riwayat entitas yang terkait dengan dokumen merek.

Sumber publik yang tersedia belum memberi dasar yang cukup untuk menyimpulkan nama pendiri, lokasi pendirian, negara manufaktur, atau struktur perusahaan di Indonesia. Situs regional ZENGAZ dan situs global dapat digunakan untuk membaca katalog dan bahasa merek, tetapi klaim sejarah tetap harus diberi atribusi, tanggal, dan cakupan geografis.

Karena itu, halaman ini membedakan tiga lapisan: fakta dokumen merek, pernyataan resmi dari situs global, dan informasi yang masih menunggu sumber primer. Jangan mengubah informasi yang belum terverifikasi menjadi klaim korporat atau lokal.`
  },
  {
    slug: "zengaz-worldwide",
    title: "ZENGAZ Worldwide dan jejak internasional",
    description: "Memahami pernyataan jangkauan global ZENGAZ tanpa mengubah materi pemasaran menjadi klaim distribusi Indonesia.",
    links: ["/about/", "/contact/"],
    source: "https://zengaz.com/",
    body: `Situs global ZENGAZ memuat pernyataan mengenai aktivitas internasional, jumlah desain, kolaborasi dan jangkauan geografis. Angka seperti lebih dari 70 negara, enam benua, lebih dari 1.000 desain dan lebih dari 100 kolaborasi harus dibaca sebagai pernyataan resmi merek global pada sumber dan waktu yang dirujuk.

Pernyataan global tidak otomatis membuktikan ketersediaan produk di Indonesia, status distributor, cakupan garansi, stok, atau hak eksklusif penjualan lokal. Untuk pertanyaan tersebut, gunakan informasi yang diterbitkan oleh ZENGAZ Indonesia dan konfirmasi melalui kanal kontak yang tersedia.

Halaman ini memakai istilah ZENGAZ Worldwide untuk membedakan referensi global dari katalog komersial Indonesia. Produk global yang belum dipetakan secara resmi tetap berada di bagian referensi, bukan di keranjang atau inventori lokal.`
  },
  {
    slug: "filosofi-desain",
    title: "Filosofi desain ZENGAZ: motif sebagai identitas",
    description: "Panduan membaca desain ZENGAZ melalui komposisi, sambungan tutup dan bahasa visual yang terlihat pada katalog.",
    links: ["/collections/", "/lookbook/"],
    source: "https://zengaz.com/pages/range",
    body: `Situs global ZENGAZ menempatkan desain dan pilihan koleksi sebagai bagian penting dari identitas produknya. Di katalog Indonesia, pendekatan tersebut paling mudah dibaca melalui dua foto: satu saat tutup tertutup dan satu saat tutup terbuka.

Perhatikan garis sambungan, arah pola, kontras warna dan elemen yang berpindah ke tutup. Pada Graphic, ilustrasi dapat dibaca sebagai satu bidang. Pada Shark, sambungan tutup membantu membentuk kesan rahang. Pengamatan ini menjelaskan tampilan desain tanpa mengklaim bahan, proses cetak, atau spesifikasi teknis yang tidak tercantum.

Gunakan nama, SKU, koleksi dan pasangan foto secara bersamaan ketika menyimpan atau membagikan sebuah desain. Motif adalah penanda visual; identitas model tetap membutuhkan rujukan resmi.`
  },
  {
    slug: "inovasi-teknologi",
    title: "Inovasi dan teknologi: apa yang boleh disimpulkan",
    description: "Membedakan keluarga produk global dan atribut yang benar-benar terverifikasi dari data komersial Indonesia.",
    links: ["/collections/", "/safety/"],
    source: "https://zengaz.com/pages/range",
    body: `Halaman range resmi ZENGAZ mengelompokkan produk global ke dalam keluarga seperti Jet Lighters, Jet Torches dan gas refill. Pengelompokan tersebut berguna sebagai referensi, tetapi tidak boleh dipakai untuk menebak model setiap produk Indonesia.

Atribut seperti dapat diisi ulang, jenis api atau konstruksi hanya boleh ditulis pada halaman produk bila sumber resmi untuk model tersebut menyatakannya secara jelas. Tiga puluh tujuh produk lokal dipertahankan dengan nama, harga, foto dan status verifikasi yang ada. Kandidat model tidak diperlakukan sebagai model resmi.

Untuk penggunaan sehari-hari, ikuti petunjuk pada kemasan dan halaman keselamatan. Jangan membongkar, memodifikasi, mengisi ulang, atau menyimpulkan kemampuan produk hanya dari bentuk foto.`
  },
  {
    slug: "koleksi-desain",
    title: "Koleksi desain ZENGAZ Indonesia",
    description: "Kenali lima kelompok katalog Indonesia dan gunakan foto berpasangan untuk membandingkan motif secara akurat.",
    links: ["/collections/", "/panduan/membaca-motif/"],
    source: "https://zengaz.id/collections/",
    body: `Katalog ZENGAZ Indonesia saat ini mengelompokkan desain ke dalam Graphic, Shark, Slim, Metal & Texture dan CLIC by ZENGAZ. Kelompok tersebut adalah taksonomi katalog Indonesia yang membantu pencarian dan perbandingan; kelompok ini tidak otomatis sama dengan keluarga produk global.

Graphic menampilkan ilustrasi, potret dan pola. Shark menonjolkan empat variasi motif hiu. Slim berisi desain pada bidang yang lebih sempit. Metal & Texture memperlihatkan permukaan bertekstur atau perubahan warna. CLIC by ZENGAZ dipisahkan sebagai satu kelompok lokal karena identitas desainnya tercatat demikian di katalog.

Gunakan halaman koleksi untuk memeriksa nama, SKU, harga ritel yang disetujui dan foto. Ketersediaan online atau detail model tidak boleh diasumsikan dari nama koleksi saja.`
  },
  {
    slug: "identifikasi-model",
    title: "Cara mengidentifikasi model ZENGAZ",
    description: "Langkah praktis mencocokkan SKU, foto, koleksi dan rujukan resmi tanpa memaksakan padanan model yang belum dikonfirmasi.",
    links: ["/collections/", "/contact/"],
    source: "https://zengaz.id/collections/",
    body: `Mulai dari SKU yang tampil di halaman produk dan cocokkan dengan kode pada kemasan. Setelah itu, bandingkan kedua foto: bentuk badan, posisi sambungan tutup, warna, motif dan detail pada bagian atas. Nama desain dan koleksi membantu pencarian, tetapi bukan pengganti kode.

Jika model resmi tercatat dan status verifikasinya sudah jelas, gunakan model tersebut. Jika data hanya menyebut kandidat, pertahankan sebagai kandidat. Kemiripan visual dengan halaman global tidak cukup untuk mengubah identitas, spesifikasi, harga atau ketersediaan produk Indonesia.

Saat menghubungi ZENGAZ Indonesia, kirim nama desain, SKU, koleksi dan foto yang relevan. Jangan mengirim data kartu, kode pembayaran atau dokumen identitas melalui pesan katalog.`
  },
  {
    slug: "kolaborasi-internasional",
    title: "Kolaborasi internasional dan standar pembuktian",
    description: "Cara membaca referensi kolaborasi ZENGAZ secara hati-hati tanpa menyimpulkan eksklusivitas atau hubungan dagang lokal.",
    links: ["/about/", "/partnership/"],
    source: "https://zengaz.com/pages/wholesale",
    body: `Situs global ZENGAZ menyediakan rujukan koleksi dan kanal wholesale untuk konteks internasional. Nama kolaborator, lisensi, periode kampanye dan wilayah penjualan harus dikonfirmasi dari halaman resmi yang menyebutkannya secara langsung.

Sebuah logo, gambar produk atau penyebutan di katalog tidak dengan sendirinya membuktikan eksklusivitas, distributor resmi di Indonesia, hak penggunaan merek, atau keberlanjutan kerja sama. Karena itu, halaman Indonesia hanya menyebut kolaborasi ketika sumber primer, tanggal dan cakupan geografisnya dapat ditunjukkan.

Untuk calon mitra toko, fokuskan permintaan pada SKU, jumlah, tujuan pengiriman dan ketentuan penawaran. Jangan menjanjikan hak eksklusif atau ketersediaan produk global sebelum ada konfirmasi tertulis.`
  },
  {
    slug: "sustainability-zengaz",
    title: "Sustainability ZENGAZ: klaim dan batas bukti",
    description: "Membedakan atribut produk yang dapat mengurangi pemakaian sekali pakai dari klaim sustainability yang memerlukan bukti program.",
    links: ["/safety/", "/contact/"],
    source: "https://zengaz.eu/",
    body: `Atribut seperti dapat diisi ulang hanya boleh diterapkan pada model yang menyatakannya secara resmi. Secara prinsip, produk yang dapat diisi ulang dapat mengurangi kebutuhan membuang unit sekali pakai, tetapi hubungan tersebut bukan sertifikasi lingkungan dan bukan bukti program sustainability perusahaan.

Sumber publik yang dibuka untuk proyek ini belum cukup untuk menerbitkan klaim tentang target emisi, material daur ulang, sertifikasi, program penanaman pohon, atau dampak terukur ZENGAZ Indonesia. Jika sumber baru tersedia, catat URL, tanggal, pemilik klaim dan wilayah program sebelum memasukkannya ke halaman publik.

Di sisi pengguna, simpan produk dengan aman, ikuti petunjuk model dan jangan mengisi ulang produk yang tidak dinyatakan dapat diisi ulang. Keselamatan penggunaan tetap lebih penting daripada asumsi ramah lingkungan.`
  }
];
function article(a) {
  return '<article class="prose"><p class="eyebrow">Panduan ZENGAZ</p><h1>' + esc(a.title) + "</h1>" + (a.image ? '<img width="640" height="640" src="' + esc(a.image) + '" alt="' + esc(a.alt) + '">' : "") + (a.author ? "<small>" + esc(a.author) + "</small>" : "") + (a.updated ? "<time> \xB7 " + esc(a.updated.slice(0, 10)) + "</time>" : "") + a.body.split(/\n+/).filter(Boolean).map((t) => "<p>" + esc(t) + "</p>").join("") + "<h2>Baca juga</h2>" + a.links.map(
    (l) => '<p><a href="' + esc(l) + '">' + esc(
      {
        "/collections/": "Semua desain",
        "/safety/": "Keselamatan produk",
        "/panduan/membaca-motif/": "Cara membaca motif",
        "/collections/shark/": "Koleksi Shark",
        "/collections/graphic/": "Koleksi Graphic",
        "/partnership/": "Kemitraan untuk toko"
      }[l] || l.split("/").filter(Boolean).join(" \xB7 ").replaceAll("-", " ")
    ) + " \u2197</a></p>"
  ).join("") + (a.source ? '<a href="' + esc(a.source) + '">Sumber rujukan \u2197</a>' : '<p>Sumber \xB7 <a href="/collections/">Katalog foto ZENGAZ Indonesia</a></p>') + '<p><a href="/panduan/">Semua panduan</a></p></article>';
}
__name(article, "article");

// ../src/basket.mjs
var asset = /* @__PURE__ */ __name((x) => x + (x.includes("?") ? "&" : "?") + "v=4.2.1", "asset");
var privatePaths = [
  "/penawaran",
  "/keranjang",
  "/checkout",
  "/pesanan",
  "/akun"
];
function basket(path2, ps, flags3) {
  const [rfq, cart, checkout, receipt, account] = privatePaths.map(
    (p) => path2 === p
  );
  const enabled2 = rfq ? flags3.rfq : flags3.retail;
  const input = /* @__PURE__ */ __name((k, label, type = "text", ac = "off", required = true) => `<label>${label}<input type="${type}" autocomplete="${ac}" maxlength="180" name="${k}" ${required ? "required" : ""} ${k === "phone" ? 'inputmode="tel" pattern="[+0-9 &#45;]{9,20}" placeholder="08\u2026"' : ""} ${k === "name" ? 'minlength="2"' : ""}></label>`, "input");
  const address = `<div class="regions">${["Provinsi", "Kota / Kabupaten", "Kecamatan", "Desa / Kelurahan"].map((name, i) => `<div class="region"><label for="loc${i}">${name}</label><button id="loc${i}" type="button" aria-haspopup="dialog" disabled>Pilih ${name.toLowerCase()}</button><input type="hidden" name="${["province", "city", "district", "village"][i]}"></div>`).join("")}
 <input type="hidden" name="villageCode"><label>Kode pos<input name="postcode" inputmode="numeric" readonly placeholder="Otomatis"></label>
 <div id="regionTip" role="status">Pilih wilayah sesuai alamat tujuan.</div></div>`;
  const consent = `<label class="consent"><input type="checkbox" name="consent" required><span>Saya dewasa dan menyetujui <a href="/terms/">ketentuan</a> serta <a href="/privacy/">kebijakan privasi</a>.</span></label>${enabled2 ? `<div class="cf-turnstile" data-sitekey="${esc(flags3.site)}" data-size="flexible"></div>` : ""}`;
  const estimate = `<button id="estimate" type="button" disabled>Cek ongkos kirim</button><div id="amount" role="status">${enabled2 ? "Pilih alamat untuk menghitung biaya pengiriman." : "Pengiriman belum tersedia."}</div>`;
  const contact = `<div class="pair">${input("name", "Nama lengkap", "text", "name") + input("phone", "WhatsApp", "tel", "tel")}</div>${input("email", "Email", "email", "email")}`;
  const street = `<label>Alamat lengkap<textarea name="address" required minlength="5" maxlength="180" rows="2" autocomplete="street-address" placeholder="Jalan, nomor rumah, RT/RW"></textarea></label>${input("notes", "Catatan pengiriman (opsional)", "text", "off", false)}`;
  const stage = /* @__PURE__ */ __name((n, t) => `<h2><span>${n}</span>${t}</h2>`, "stage");
  const items = `<details class="selection" open><summary>${rfq ? "Pilihan grosir" : cart ? "Produk pilihan" : "Ringkasan pesanan"}<span id="brief"></span></summary><div id="items">${ps.filter((p) => rfq || p.price).map(
    (p) => `<div class="line" hidden data-ready="${p.retail ? "yes" : "no"}" data-key="${esc(p.sku)}" data-unit="${esc(p.price)}"><img width="74" height="74" loading="lazy" src="${esc(asset(p.images[0].thumb || p.images[0].src))}" alt=""><div><strong><a href="/product/${esc(p.slug)}/">${esc(p.name)}</a></strong><small>${esc(p.sku)}</small>${rfq ? "" : rup(p.price)}</div><input type="number" inputmode="numeric" min="1" max="999" aria-label="Jumlah ${esc(p.sku)}"><button aria-label="Hapus ${esc(p.sku)}">\xD7</button></div>`
  ).join(
    ""
  )}</div><p id="sum"></p>${rfq ? "" : `<div class="totals"><span>Pengiriman</span><span id="freight">\u2014</span><strong>Total</strong><strong id="grand">\u2014</strong></div>`}<a href="/collections/">Pilih desain lain \u2197</a></details>`;
  const methods = enabled2 ? Object.entries(flags3.methods || {}) : [];
  const payment = `<div class="payList">${methods.map(([k, v]) => `<label><input required type="radio" name="method" value="${esc(k)}"><span>${esc(v)}</span></label>`).join("") || '<div class="closedPay">Pembayaran online belum dibuka.</div>'}</div>${enabled2 ? `<small>${flags3.live ? "Pembayaran melalui Midtrans." : "Midtrans Sandbox \xB7 transaksi uji tanpa dana nyata."}</small>` : ""}`;
  const form = /* @__PURE__ */ __name((body2) => `<form id="submitTrade" data-active="${enabled2 ? "yes" : "no"}" method="post">${body2}</form>`, "form");
  const title = [
    "Penawaran grosir",
    "Keranjang",
    "Checkout",
    "Lacak pesanan",
    "Pesanan akun"
  ][privatePaths.indexOf(path2)];
  let body;
  if (checkout)
    body = form(
      stage(1, "Informasi pelanggan") + contact + (enabled2 ? `<details><summary>Gunakan akun (opsional)</summary>${input("password", "Kata sandi akun", "password", "current-password", false)}</details>` : "") + stage(2, "Pengiriman") + address + street + estimate + stage(3, "Pembayaran") + payment + stage(4, "Konfirmasi") + consent + '<button type="submit" class="go" disabled>Pesan &amp; Bayar \u2192</button>'
    );
  if (cart)
    body = (enabled2 ? form("<h2>Estimasi pengiriman</h2>" + address + estimate) : "<p>Biaya pengiriman mengikuti tujuan dan ketersediaan layanan.</p>") + '<a id="next" class="go" href="/checkout/">Checkout \u2192</a>';
  if (rfq)
    body = (enabled2 ? form(
      "<h2>Informasi toko</h2>" + input(
        "company",
        "Nama toko atau perusahaan",
        "text",
        "organization"
      ) + contact + address + street + consent + '<button type="submit" class="go">Kirim permintaan \u2192</button>'
    ) : '<h2>Pembelian untuk toko</h2><p>Salin pilihan beserta jumlahnya, lalu kirim ke <a href="https://www.instagram.com/zengaz.id/">@zengaz.id</a> dengan nama toko dan kota tujuan.</p>') + '<button id="copyList" class="go">Salin daftar untuk Instagram</button>';
  if (receipt)
    body = form(
      "<p>Gunakan kode akses privat yang Anda terima saat memesan.</p>" + input("ticket", "Kode akses privat") + '<button type="submit" class="go">Periksa status \u2192</button>'
    );
  if (account)
    body = enabled2 ? form(
      input("email", "Email", "email", "email") + input("password", "Kata sandi", "password", "current-password") + consent + '<button type="submit" class="go">Lihat pesanan</button>'
    ) : '<p>Punya kode akses privat? <a href="/pesanan/">Lacak pesanan \u2192</a></p>';
  return `<section class="checkout" id="basket" data-mode="${path2.slice(1)}"><h1>${title}<span>.</span></h1>${account || receipt ? "" : items}<div class="summary">${body}<div id="feedback" role="status"></div><div id="receipt"></div></div>${flags3.retail && !receipt ? '<a href="/pesanan/">Lacak pesanan \u2197</a>' : ""}</section>
 <dialog id="picker" aria-labelledby="pickerTitle"><div><h2 id="pickerTitle">Pilih wilayah</h2><button type="button" class="close" aria-label="Tutup">\xD7</button></div><input type="search" placeholder="Ketik untuk mencari" aria-label="Cari wilayah"><div id="options"></div></dialog>`;
}
__name(basket, "basket");

// ../src/icons.mjs
var icons = {
  search: '<svg width="22" height="22" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" aria-hidden="true"><circle cx="10.5" cy="10.5" r="7.3"/><path d="m16 16 5 5"/></svg>',
  ig: '<svg width="21" height="21" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.4" cy="6.6" r=".55" fill="currentColor"/></svg>',
  down: '<svg width="21" height="21" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" aria-hidden="true"><path d="M12 3v17m-7-7 7 7 7-7"/></svg>',
  up: '<svg width="21" height="21" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" aria-hidden="true"><path d="M12 21V4m-7 7 7-7 7 7"/></svg>',
  right: '<svg width="21" height="21" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" aria-hidden="true"><path d="M3 12h18m-7-7 7 7-7 7"/></svg>',
  out: '<svg width="21" height="21" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" aria-hidden="true"><path d="M5 19 19 5M5 5h14v14"/></svg>',
  more: '<svg width="21" height="21" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" aria-hidden="true"><path d="M12 4v16M4 12h16"/></svg>',
  close: '<svg width="21" height="21" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" aria-hidden="true"><path d="m5 5 14 14M5 19 19 5"/></svg>',
  filter: '<svg width="21" height="21" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" aria-hidden="true"><path d="M3 7h9m4 0h5M3 17h4m4 0h10M12 5v4h4V5zM7 15v4h4v-4z"/></svg>',
  menu: '<svg width="21" height="21" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" aria-hidden="true"><path d="M2 6h20M2 12h20M2 18h20"/></svg>',
  chev: '<svg width="21" height="21" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>',
  turn: '<svg width="21" height="21" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" aria-hidden="true"><path d="m16 3 4 4-4 4M4 7h16M8 13l-4 4 4 4m-4-4h16"/></svg>'
};

// ../src/storefront.mjs
var brand = "/assets/images/brand/";
var reset = "/assets/images/reset/";
var assetVersion = "4.2.1";
var ig = "https://www.instagram.com/zengaz.id/";
var asset2 = /* @__PURE__ */ __name((x) => x + (x.includes("?") ? "&" : "?") + "v=" + assetVersion, "asset");
var logo = /* @__PURE__ */ __name((white) => `<a class="logo" href="/"><img width="202" height="36" src="${asset2(brand + "logo" + (white ? "-white" : "") + ".png")}" alt="ZENGAZ"><span>INDONESIA</span></a>`, "logo");
var close = `<button class="close" type="button" aria-label="Tutup">${icons.close}</button>`;
var nav = `<a href="/collections/">Koleksi</a><a href="/lookbook/">Lookbook</a><a href="/partnership/">Kemitraan</a>`;
var header = `<a class="skip" href="#main">Lewati navigasi</a><header id="top">${logo(false)}<nav aria-label="Utama">${nav}</nav>
<div class="tools"><a href="/collections/?search=1" class="seek" aria-label="Cari desain">${icons.search}<span>Cari desain</span></a>
<a class="bag" href="/keranjang/" aria-label="Keranjang"><svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M4 7h16l1 15H3L4 7ZM8 10V6a4 4 0 0 1 8 0v4"/></svg><span id="bagCount">0</span></a><a class="ig" href="${ig}" aria-label="Instagram ZENGAZ Indonesia">${icons.ig}</a>
<button id="menu" class="hamburger" aria-haspopup="dialog" aria-controls="nav" aria-label="Buka menu">${icons.menu}</button></div></header>
<dialog id="nav" aria-label="Navigasi"><div class="heading">Menu ${close}</div><nav>${nav}<a href="/pesanan/">Lacak pesanan</a><a href="/penawaran/">Daftar grosir</a><a href="/about/">Tentang ZENGAZ</a><a href="/contact/">Kontak</a><a href="${ig}">@zengaz.id ${icons.out}</a></nav></dialog>`;
var footer = `<footer id="kontak">
<div id="kemitraan"><h2><a href="/partnership/">KEMITRAAN</a></h2><p>Tertarik menghadirkan ZENGAZ di tokomu?</p><a href="${ig}">Hubungi kami di Instagram ${icons.out}</a></div>
<div class="foot">${logo(true)}<nav aria-label="Informasi"><a href="/collections/">Koleksi</a><a href="/lookbook/">Lookbook</a><a href="/about/" id="tentang">Tentang ZENGAZ</a><a href="/contact/">Kontak</a><a href="/safety/">Keselamatan</a></nav>
<a href="#top" class="top" aria-label="Kembali ke atas">${icons.up}</a></div>
<div class="legal"><span>\xA9 ZENGAZ Indonesia</span><div><a href="/pesanan/">Lacak pesanan</a><a href="/panduan/">Panduan</a><a href="/privacy/">Privasi</a><a href="/terms/">Ketentuan</a><a href="https://zengaz.com/">ZENGAZ Global \u2197</a></div><span>Khusus dewasa. Jauhkan dari jangkauan anak-anak.</span></div>
</footer>`;
var sku = /* @__PURE__ */ __name((n) => (n === 37 ? "CL-" : "ZG-") + String(n).padStart(4, "0"), "sku");
var groupList = /* @__PURE__ */ __name((ps) => [...new Set(ps.map((p) => p.collection))], "groupList");
var design = /* @__PURE__ */ __name((ps, n) => ps.find((p) => p.sku === sku(n)), "design");
var product = /* @__PURE__ */ __name((p) => "/product/" + esc(p.slug) + "/", "product");
var classFor = /* @__PURE__ */ __name((i) => "pic-" + Number(
  i.src.match(/products\/(?:zengaz-[a-z0-9-]+-)?([0-9]+)\.webp$/)?.[1] || 0
), "classFor");
function img(i, p, main = false, alternate = false, priority = false) {
  const sizes = main ? "(max-width:700px) 92vw, 44vw" : "(max-width:700px) 45vw, (max-width:1090px) 32vw, 23vw";
  return `<img ${main ? 'id="mainPhoto" fetchpriority="high"' : priority ? 'fetchpriority="high"' : 'loading="lazy"'} src="${esc(asset2(i.src))}" ${alternate ? 'fetchpriority="low"' : ""} ${i.thumb && i.standard ? `srcset="${esc(asset2(i.thumb))} 400w, ${esc(asset2(i.standard))} 800w" sizes="${sizes}"` : ""} width="800" height="800" alt="${esc(p.brand + " " + p.name + " \u2014 " + i.label)}">`;
}
__name(img, "img");
var price = /* @__PURE__ */ __name((p) => p.price ? rup(p.price) : "", "price");
var stockState = /* @__PURE__ */ __name((p) => p.available === false && p.price ? '<small class="stockState">Stok Habis</small>' : "", "stockState");
function card(p, heading = "h3", priority = false) {
  const [first, alt] = p.images;
  const terms = [
    p.name,
    p.slug.replaceAll("-", " "),
    p.brand,
    p.sku,
    p.legacy_id,
    p.collection,
    p.checked && p.verification === "verified" ? p.official_model : ""
  ].join(" ").toLowerCase();
  return `<article class="product card" data-ready="${p.retail ? "yes" : "no"}" data-available="${p.available ? "yes" : "no"}" data-featured="${p.featured ? 1 : 0}" data-id="${esc(p.legacy_id)}" data-sku="${esc(p.sku)}" data-price="${esc(p.price)}" data-collection="${esc(p.collection)}" data-title="${esc(p.name)}" data-name="${esc(terms)}"><a class="tile" href="${product(p)}"><div class="photo ${classFor(first)}">${img(first, p, false, false, priority)}${alt ? `<template>${img(alt, p, false, true)}</template>` : ""}</div>
 <small class="collectionLabel">${esc(p.collection)}</small><div class="names"><${heading} class="productName">${esc(p.name)}</${heading}><span>${price(p)}</span>${stockState(p)}</div></a>
 ${alt ? `<button class="switch" title="Ganti foto" aria-label="Ganti foto ${esc(p.name)}" aria-pressed="false">${icons.turn}</button>` : ""}${heading === "h2" ? `<a class="peek" data-quick="${esc(p.sku)}" href="${product(p)}" aria-label="Lihat cepat ${esc(p.name)}">Lihat cepat</a>` : ""}</article>`;
}
__name(card, "card");
var grid = /* @__PURE__ */ __name((ps, id = "", heading = "h3") => `<div class="grid" ${id}>${ps.map((p, i) => card(p, heading, i === 0)).join("")}</div>`, "grid");
var opts = /* @__PURE__ */ __name((arr) => arr.map(([k, v]) => `<option value="${esc(k)}">${esc(v)}</option>`).join(""), "opts");
var order = [
  3,
  12,
  33,
  31,
  18,
  14,
  6,
  1,
  19,
  4,
  32,
  24,
  15,
  23,
  37,
  5,
  34,
  7,
  20,
  22
].map(sku);
function curated(ps) {
  const rank = /* @__PURE__ */ __name((p) => order.includes(p.sku) ? order.indexOf(p.sku) : order.length, "rank");
  return [...ps].sort((a, b) => rank(a) - rank(b));
}
__name(curated, "curated");
function catalogue(ps, home2 = false, category = "", allGroups, description) {
  const groups2 = groupList(ps);
  const query = `<label class="search">Cari desain<input type="search" id="q" autocomplete="off" placeholder="Nama, koleksi, atau SKU"></label>`;
  const heading = home2 ? "h2" : "h1";
  const title = home2 ? "FIND YOUR STYLE" : esc(category || "Semua desain");
  const tabs = `<div class="cats" id="categories" role="group" aria-label="Koleksi"><button data-group="" aria-pressed="true">Semua</button>${groups2.map((g) => `<button data-group="${esc(g)}" aria-pressed="false">${esc(g)}</button>`).join("")}</div><button class="scroll-tab" aria-controls="categories" aria-label="Geser kategori ke kanan">${icons.chev}</button>`;
  return `<section id="koleksi" class="catalogue ${home2 ? "home" : "index"}">
 <div class="bar"><${heading}>${title}<span>.</span></${heading}>${category ? '<a href="/collections/">Semua koleksi \u2197</a>' : tabs}
 <button id="showfilters" aria-haspopup="dialog" aria-controls="drawer">${icons.filter} Filter</button></div>
 ${description ? `<p class="seriesIntro">${esc(description)} <a href="/panduan/membaca-motif/">Panduan motif \u2197</a></p>` : ""}
 ${home2 ? "" : `<div class="find">${query}<button id="copy">Bagikan tautan ${icons.out}</button></div>`}
 <dialog id="drawer" aria-labelledby="refine"><div class="heading"><h3 id="refine">Cari &amp; filter</h3>${close}</div><form method="dialog">${home2 ? query : ""}
 <label>Koleksi<select id="collection"><option value="">Semua koleksi</option>${opts(groups2.map((c) => [c, c]))}</select></label>
 <label ${ps.some((p) => p.price) ? "" : "hidden"}>Harga maksimum<select id="price"><option value="">Semua harga</option>${opts([...new Set(ps.map((p) => p.price).filter(Boolean))].sort((a, b) => a - b).map((n) => [n, "\u2264 " + rup(n)]))}</select></label>
 <label>Urutkan<select id="sort"><option value="">Pilihan ZENGAZ</option><option value="featured">Unggulan dahulu</option>${ps.some((p) => p.price) ? `<option value="low">Harga terendah</option><option value="high">Harga tertinggi</option>` : ""}<option value="name">Nama A\u2013Z</option></select></label>
 <div class="apply"><button class="reset" type="button" id="reset">Atur ulang</button><button class="go" id="apply">Lihat hasil</button></div></form></dialog>
 <div id="result" hidden><span id="count" role="status">${ps.length} desain</span>${home2 ? `<button id="copy" aria-label="Bagikan tautan">${icons.out}</button>` : ""}<button id="clear" class="reset">Atur ulang ${icons.close}</button></div>
 ${grid(home2 ? curated(ps) : ps, 'id="products"', home2 ? "h3" : "h2")}<div id="empty" class="empty" hidden>Tidak ada desain yang cocok.</div>
 <div class="bottom">${home2 ? `<button id="more" hidden>Lihat semua desain ${icons.more}</button>` : ""}<small><a href="/penawaran/">Minta penawaran grosir \u2197</a></small></div>
 ${!home2 ? `<nav class="group-links" aria-label="Halaman koleksi">${(allGroups || groups2).filter((g) => g !== category).map((g) => `<a href="/collections/${slug(g)}/">${esc(g)}</a>`).join("")}</nav>` : ""}</section>${home2 ? "" : quick}`;
}
__name(catalogue, "catalogue");
var poseHeight = {
  1: 426,
  12: 423,
  14: 408,
  18: 403,
  19: 413,
  3: 428,
  31: 418,
  32: 430,
  33: 411,
  4: 425
};
var poses = [18, 14, 3, 31, 32, 4, 1, 12, 19, 33];
function poster(ps) {
  const layout2 = poses.map((n) => {
    const p = design(ps, n);
    if (!p) return "";
    const src = reset + n + "-";
    const desktop = [32, 12, 19, 33].includes(n);
    return `<a class="object pose-${n}${desktop ? " desktop" : ""}" data-quick="${p.sku}" href="${product(p)}" aria-label="Lihat ${esc(p.name)}"><img width="256" height="${poseHeight[n]}" src="${asset2(src + "256.webp")}" srcset="${asset2(src + "128.webp")} 128w, ${asset2(src + "256.webp")} 256w, ${asset2(src + "512.webp")} 512w" sizes="(max-width:700px) 22vw, 15vw" ${desktop ? 'loading="lazy"' : n === 18 || n === 14 ? 'fetchpriority="high"' : ""} alt=""></a>`;
  }).join("");
  return `<section class="poster" aria-labelledby="title"><div class="art">${layout2}</div><div class="headline"><h1 id="title">NOT JUST A LIGHTER.<em>A STATEMENT.</em></h1><a class="go" href="#koleksi">Jelajahi koleksi ${icons.down}</a></div></section>`;
}
__name(poster, "poster");
var scenes = [
  [1, 18],
  [6, 12],
  [3, 3],
  [4, 6]
];
var quick = `<dialog id="quick" aria-labelledby="name">${close}<div class="quickart"><img alt=""></div><div class="info"><small id="code"></small><h3 id="name"></h3><p id="cost"></p><div class="trade"><small id="quickStock"></small><label>Jumlah <input id="quickQty" type="number" required min="1" max="999" value="1"></label><button id="quickBuy" class="go" disabled>Beli Sekarang</button><button id="quickCart" disabled>Tambah ke Keranjang</button></div><button id="flip" class="go">${icons.turn} <span>Ganti foto</span></button><a id="details" href="/collections/">Lihat detail ${icons.right}</a></div></dialog>`;
function lookbook(ps, home2 = false) {
  const h = home2 ? "h2" : "h1", entries = scenes.filter(([, id]) => design(ps, id));
  const story = entries.map(([n, id]) => {
    const p = design(ps, id);
    return `<a class="story s${n}" href="${product(p)}" data-quick="${p.sku}" aria-label="Lihat ${esc(p.name)}"><img width="${[1, 4].includes(n) ? 1215 : 1134}" height="${n === 4 ? 1120 : n === 1 ? 1215 : 1134}" src="${asset2(brand + "edit-" + n + ".webp")}" srcset="${asset2(brand + "compact-" + n + ".webp")} 432w, ${asset2(brand + "small-" + n + ".webp")} 640w, ${asset2(brand + "edit-" + n + ".webp")} ${[1, 4].includes(n) ? 1215 : 1134}w" sizes="(max-width:700px) 52vw, 28vw" ${home2 ? 'loading="lazy"' : ""} alt="${esc(p.name)}"><span class="spot">${icons.more}</span></a>`;
  }).join("");
  return `<section id="lookbook"><div class="bar"><${h}>LOOKBOOK<span>.</span></${h}><a href="${ig}">${icons.ig} @zengaz.id ${icons.out}</a></div>
 <div class="editorial">${story}</div></section>${home2 ? "" : `<section class="section"><h2>Dalam foto<span>.</span></h2>${grid(entries.map(([, id]) => design(ps, id)))}</section>`}${quick}`;
}
__name(lookbook, "lookbook");
var home = /* @__PURE__ */ __name((ps) => poster(ps) + catalogue(ps, true) + lookbook(ps, true), "home");

// ../src/render.mjs
var e = esc;
var root = "https://zengaz.id";
var art = "/assets/images/brand/";
var ig2 = "https://www.instagram.com/zengaz.id/";
var assetVersion2 = "4.2.1";
var staticAsset = /* @__PURE__ */ __name((x) => x + (x.includes("?") ? "&" : "?") + "v=" + assetVersion2, "staticAsset");
var arrow = icons.right;
var icon = /* @__PURE__ */ __name((d) => `<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7">${d}</svg>`, "icon");
var org = {
  "@type": "Organization",
  name: "ZENGAZ Indonesia",
  "@id": root + "/#organization",
  url: root + "/",
  logo: root + art + "logo.png",
  sameAs: [ig2]
};
var store = {
  "@type": "OnlineStore",
  "@id": root + "/#store",
  name: "ZENGAZ Indonesia",
  url: root + "/",
  logo: root + art + "logo.png",
  parentOrganization: { "@id": root + "/#organization" },
  sameAs: [ig2]
};
var absolute = /* @__PURE__ */ __name((x) => x.startsWith("/") ? root + x : x, "absolute");
function layout(title, body, path2 = "/", o = {}) {
  const url = root + path2, desc = e(o.desc || title), head = e(title) + " | ZENGAZ Indonesia";
  const links = [["Beranda", "/"], ...o.parent || [], [title, path2]];
  const bc = {
    "@type": "BreadcrumbList",
    itemListElement: links.map(([name, p], i) => ({
      "@type": "ListItem",
      name,
      position: i + 1,
      item: root + p
    }))
  };
  const schema = {
    "@context": "https://schema.org",
    "@graph": path2 === "/" ? [
      org,
      store,
      {
        "@type": "WebSite",
        name: org.name,
        url: org.url,
        publisher: { "@id": root + "/#store" },
        inLanguage: "id-ID"
      },
      ...o.schema || []
    ] : [bc, ...o.schema || []]
  };
  return `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${head}</title><meta name="description" content="${desc}"><link rel="canonical" href="${e(url)}"><meta property="og:title" content="${head}"><meta property="og:description" content="${desc}"><meta property="og:type" content="website"><meta property="og:url" content="${e(url)}"><meta property="og:image" content="${e(absolute(o.image || art + "social.webp"))}"><meta name="twitter:card" content="summary_large_image"><link rel="preload" as="font" type="font/woff2" href="${staticAsset("/assets/barlow.woff2")}" crossorigin><link rel="icon" href="${staticAsset("/favicon.svg")}"><link rel="preload" as="font" type="font/woff2" href="${staticAsset("/assets/archivo.woff2")}" crossorigin><link rel="stylesheet" href="${staticAsset("/assets/site.css") + "-g27"}">${privatePaths.includes(path2.replace(/\/$/, "")) ? `<script defer src="${staticAsset("/assets/checkout.js")}"><\/script>` : ""}<script defer src="${staticAsset("/assets/site.js")}"><\/script>${o.noindex ? '<meta name="robots" content="noindex,nofollow">' : `<script type="application/ld+json">${JSON.stringify(schema).replaceAll("<", "\\u003c")}<\/script>`}</head><body id="atas">${header}<main id="main">${path2 === "/" || o.noindex ? "" : `<nav class="crumb" aria-label="Jejak halaman">${links.slice(0, -1).map(([n, p]) => `<a href="${e(p)}">${e(n)}</a> / `).join("")}${e(o.label || title)}</nav>`}${body}</main>${footer}</body></html>`;
}
__name(layout, "layout");
var groups = /* @__PURE__ */ __name((ps) => [...new Set(ps.map((p) => p.collection))], "groups");
var groupPath = /* @__PURE__ */ __name((c) => "/collections/" + slug(c) + "/", "groupPath");
var prod = /* @__PURE__ */ __name((p) => "/product/" + p.slug + "/", "prod");
var itemList = /* @__PURE__ */ __name((items) => ({
  "@type": "ItemList",
  itemListElement: items.map((p, i) => ({
    "@type": "ListItem",
    position: i + 1,
    url: root + prod(p),
    name: p.name
  }))
}), "itemList");
var excerpt = /* @__PURE__ */ __name((html, max = 155) => {
  const text = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").replace(/[↗→]/g, "").trim();
  if (text.length < max)
    return /[.!?]$/.test(text) ? text : text + ".";
  return text.slice(0, max - 1).replace(/\s+\S*$/, "").trim() + "\u2026";
}, "excerpt");
var visible = /* @__PURE__ */ __name((ps) => ps.filter((p) => p.status === "published" && p.images?.length).map(display), "visible");
function detail(p, ps) {
  const verified = p.checked && !!p.official_model && p.verification === "verified", g = groupPath(p.collection), related = ps.filter((x) => x.sku !== p.sku).sort(
    (a, b) => Number(b.collection === p.collection) - Number(a.collection === p.collection)
  ).slice(0, 4);
  const desc = p.seo_description || `Korek ${p.brand} ${p.name}, ${p.collection} (${p.sku}). ${p.description}`;
  const body = `<section class="detail"><div class="gallery"><div class="stage" tabindex="0" role="group" aria-label="Galeri foto, gunakan panah kiri atau kanan">${img(p.images[0], p, true)}<button id="zoom" aria-label="Perbesar foto">${icon('<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M10 6v8M6 10h8"/>')}</button>${p.images.length < 2 ? "" : `<button id="prev" aria-label="Foto sebelumnya">${arrow}</button><button id="next" aria-label="Foto berikutnya">${arrow}</button>`}</div><div class="thumbs">${p.images.map((i, n) => `<button class="thumb" aria-pressed="${n === 0}" data-src="${e(staticAsset(i.src))}" data-label="${e(p.name + " \u2014 " + i.label)}"><img src="${e(staticAsset(i.thumb || i.src))}" width="64" height="64" alt="${e(p.name + " \u2014 " + i.label)}"></button>`).join("")}</div><dialog id="lightbox" aria-label="Detail foto"><button id="closeZoom">Tutup \xD7</button><div><img alt="Foto diperbesar"></div></dialog></div>
<div class="info"><a class="eyebrow" href="${g}">${e(p.collection)} \u2197</a><h1>${e(p.name)}</h1><small>${e(p.brand)} &nbsp; / &nbsp; ${e(p.sku)}</small><p class="price">${p.price ? rup(p.price) : ""}</p><p>${e(p.description)}</p><div class="trade"><small>${p.available === true ? "Tersedia" : p.available === false && p.price ? "Stok Habis" : "Belum tersedia secara online"}</small><label>Jumlah <input id="qty" required type="number" value="1" min="1" max="999"></label><button data-buy="${e(p.sku)}" class="go" ${p.retail ? "" : "disabled"}>Beli Sekarang</button><button data-cart="${e(p.sku)}" ${p.retail ? "" : "disabled"}>Tambah ke Keranjang</button><button data-rfq="${e(p.sku)}">Minta penawaran grosir \u2197</button></div><button id="share" class="button go">Bagikan desain ${arrow}</button>
<details open><summary>Detail produk</summary>${verified ? `<p>Model \xB7 ${e(p.official_model)}</p>${Object.entries(
    p.specifications || {}
  ).map(([k, v]) => `<p>${e(k)} \xB7 ${e(v)}</p>`).join("")}` : `<p>${e(collections[p.collection] || p.collection)}</p><a href="/panduan/membaca-motif/">Panduan membandingkan motif \u2197</a>`}</details><details open><summary>Keselamatan</summary><p>Untuk orang dewasa. Jauhkan dari jangkauan anak-anak dan sumber panas. <a href="/safety/">Baca panduan</a> \xB7 <a href="/panduan/merawat-desain/">Perawatan desain</a>.</p></details></div></section><section class="section"><h2>Desain lainnya<span>.</span></h2>${grid(related)}</section>`;
  return layout(
    p.seo_title || "Korek " + p.name + " \xB7 " + p.collection,
    body,
    prod(p),
    {
      desc,
      noindex: !p.indexable,
      label: p.name,
      image: p.images[0].src,
      parent: [
        ["Koleksi", "/collections/"],
        [p.collection, g]
      ],
      schema: [
        {
          "@type": "Product",
          name: p.name,
          ...p.price ? {
            offers: {
              "@type": "Offer",
              price: p.price,
              priceCurrency: "IDR",
              ...p.available === true ? { availability: "https://schema.org/InStock" } : p.available === false ? { availability: "https://schema.org/OutOfStock" } : {},
              url: root + prod(p),
              seller: { "@id": root + "/#store" }
            }
          } : {},
          sku: p.sku,
          brand: { "@type": "Brand", name: p.brand },
          image: p.images.map((i) => absolute(i.src)),
          description: desc,
          url: root + prod(p)
        }
      ]
    }
  );
}
__name(detail, "detail");
function page(path2, all) {
  let ps = visible(all);
  path2 = path2.replace(/\/$/, "") || "/";
  if (privatePaths.includes(path2))
    return layout(
      privatePaths.indexOf(path2) === 0 ? "Penawaran grosir" : path2.slice(1),
      basket(path2, ps, all.flags || {}),
      path2 + "/",
      { noindex: true }
    );
  const library = [...guides, ...all.articles || []];
  if (path2 === "/panduan")
    return layout(
      "Panduan desain dan pemesanan",
      `<section class="prose"><h1>Panduan<span>.</span></h1>${library.map((a2) => `<h2><a href="/panduan/${e(a2.slug)}/">${e(a2.title)} \u2197</a></h2><p>${e(a2.description)}</p>`).join("")}<a href="/faq/">Pertanyaan umum \u2192</a></section>`,
      "/panduan/",
      {
        desc: "Baca panduan motif korek api ZENGAZ, cara melihat pasangan foto dan menyiapkan permintaan penawaran toko."
      }
    );
  const a = library.find((x) => path2 === "/panduan/" + x.slug);
  if (a)
    return layout(a.title, article(a), path2 + "/", {
      desc: a.description,
      parent: [["Panduan", "/panduan/"]],
      schema: [
        {
          "@type": "Article",
          headline: a.title,
          description: a.description,
          publisher: org,
          ...a.author ? { author: { "@type": "Person", name: a.author } } : {},
          ...a.updated ? { dateModified: a.updated } : {},
          ...a.image ? { image: absolute(a.image) } : {}
        }
      ]
    });
  if (path2 === "/")
    return layout("Not Just a Lighter. A Statement.", home(ps), "/", {
      desc: "Jelajahi katalog korek ZENGAZ Indonesia, dari grafis berwarna hingga tekstur metalik. Temukan desain pilihan dan informasi kemitraan.",
      schema: [itemList(ps)]
    });
  if (/^\/product\/[^/]+$/.test(path2)) {
    let p = ps.find((x) => x.slug === path2.split("/")[2]);
    return p ? detail(p, ps) : null;
  }
  const paged = path2.match(/^\/collections\/page\/([1-9][0-9]*)$/);
  if (paged || /^\/collections(\/[^/]+)?$/.test(path2)) {
    let s = paged ? "" : path2.split("/")[2], c = groups(ps).find((c2) => slug(c2) === s);
    if (s && !c) return null;
    const n = paged ? Number(paged[1]) : 1, total = Math.ceil(ps.length / 48);
    if (paged && (n < 2 || n > total)) return null;
    const selection = c ? ps.filter((p) => p.collection === c) : ps.slice((n - 1) * 48, n * 48);
    const pagination = !c && total > 1 ? `<nav class="group-links" aria-label="Halaman katalog">${Array.from({ length: total }, (_, i) => `<a href="${i ? "/collections/page/" + (i + 1) + "/" : "/collections/"}" ${i + 1 === n ? 'aria-current="page"' : ""}>${i + 1}</a>`).join("")}</nav>` : "";
    return layout(
      c ? "Korek ZENGAZ \xB7 Koleksi " + c : "Katalog korek ZENGAZ" + (paged ? " \xB7 Halaman " + n : ""),
      catalogue(selection, false, c, groups(ps), collections[c]) + pagination,
      path2 + "/",
      {
        schema: [itemList(selection)],
        desc: paged ? "Halaman " + n + " katalog korek ZENGAZ. Mulai dari " + selection[0].name + "." : c ? collections[c] || `Bandingkan desain koleksi ${c} dari ZENGAZ Indonesia.` : "Jelajahi koleksi korek api ZENGAZ Indonesia. Cari motif, kode produk dan foto dari dua sudut.",
        parent: c ? [["Koleksi", "/collections/"]] : []
      }
    );
  }
  if (path2 === "/lookbook")
    return layout("Lookbook", lookbook(ps), "/lookbook/", {
      desc: "Lihat desain korek ZENGAZ dalam foto kampanye Indonesia dan temukan koleksi yang muncul di setiap foto."
    });
  let title, body;
  const textPage = /* @__PURE__ */ __name((t, inner) => `<section class="prose"><h1>${e(t)}<span>.</span></h1>${inner}<p><a href="/collections/">Jelajahi koleksi \u2192</a></p></section>${path2 === "/about" ? `<div class="about-art"><img width="1350" height="1090" src="${staticAsset(art + "edit-5.webp")}" srcset="${staticAsset(art + "small-5.webp")} 640w, ${staticAsset(art + "edit-5.webp")} 1350w" sizes="(max-width:700px) 91vw, 40vw" alt="Motif ilustrasi dan grafis ZENGAZ"><a href="/lookbook/">Lihat lookbook ${arrow}</a></div>` : ""}`, "textPage");
  if (path2 === "/partnership") {
    title = "Kemitraan";
    body = `<section class="b2b-hero"><p class="eyebrow">BUSINESS / INDONESIA</p><h1>KEMITRAAN<span>.</span></h1><p>Jelajahi peluang kemitraan dan pengembangan bisnis bersama ZENGAZ.</p></section><section class="page b2b"><div><h2>Untuk calon mitra</h2><p>Kami membuka komunikasi untuk retailer, wholesaler dan calon mitra bisnis.</p><p>Ketentuan, harga grosir, dan ketersediaan dibahas setelah konfirmasi.</p><p><a href="/penawaran/">Minta penawaran grosir \u2197</a></p><a href="/panduan/permintaan-grosir/">Panduan untuk toko</a></div><form id="b2b" method="post"><p id="paused">Untuk membahas kerja sama, hubungi <a href="https://www.instagram.com/zengaz.id/">@zengaz.id \u2197</a>. Sertakan nama toko, kota, dan jenis koleksi yang diminati.</p><fieldset disabled><h2>Ajukan kemitraan</h2>${[
      ["name", "Nama lengkap", "text"],
      ["business", "Nama usaha", "text"],
      ["type", "Jenis usaha", "text"],
      ["city", "Kota / wilayah", "text"],
      ["phone", "Telepon", "tel"],
      ["email", "Email", "email"],
      ["requirement", "Estimasi kebutuhan (opsional)", "text"]
    ].map(
      ([n, l, t]) => `<label>${l}<input name="${n}" type="${t}" maxlength="200" ${n === "requirement" ? "" : "required"}></label>`
    ).join(
      ""
    )}<label>Pesan<textarea name="message" required maxlength="2000"></textarea></label><label class="check"><input name="consent" type="checkbox" required> Saya menyetujui penggunaan data sesuai <a href="/privacy/">kebijakan privasi</a>.</label><label class="trap" aria-hidden="true">Website<input name="website" tabindex="-1" autocomplete="off"></label><div id="captcha"></div><button class="button" type="submit" disabled>Kirim permintaan \u2197</button><p id="form-status" role="status"></p></fieldset></form></section>`;
  } else {
    const pages = {
      about: [
        "Tentang ZENGAZ",
        '<p>ZENGAZ Indonesia mempertemukan desain grafis dan benda sehari-hari dalam koleksi korek api. Pada <a href="/collections/shark/">seri Shark</a>, sambungan tutup membentuk mulut hiu. Di <a href="/collections/graphic/">Graphic</a>, bidang yang sama menjadi ruang untuk potret, kota, dan pola kecil.</p><p>Rangkaian global <a href="https://zengaz.com/collections/jet-lighters-1">ZENGAZ Jet Lighters</a> memuat berbagai model. Nama motif di katalog Indonesia membantu membedakan desain. Untuk mengenali model, cocokkan kode pada kemasan.</p><p>Lihat <a href="/lookbook/">foto kampanye</a> untuk menemukan motif dalam suasana berbeda. Setiap desain memiliki kode yang bisa digunakan saat menghubungi <a href="/contact/">ZENGAZ Indonesia</a>.</p>'
      ],
      faq: [
        "Pertanyaan umum",
        '<h2>Bagaimana cara memesan?</h2><p>Pilih desain yang tersedia, tentukan jumlah dan masukkan ke keranjang. Periksa tujuan pengiriman sebelum membayar. Untuk pembelian grosir, buat <a href="/penawaran/">daftar penawaran toko</a>.</p><h2>Apakah semua desain bisa dikirim?</h2><p>Pengiriman bergantung pada kondisi produk, tujuan dan persetujuan pengangkut. Konfirmasikan sebelum memesan.</p><h2>Bagaimana cara menyimpan korek?</h2><p>Jauhkan dari panas dan anak-anak. Ikuti label kemasan dan <a href="/safety/">panduan keselamatan</a>.</p><a href="/panduan/">Panduan lain</a>'
      ],
      contact: [
        "Kontak",
        '<p>Ikuti informasi ZENGAZ Indonesia melalui Instagram.</p><p><a href="' + ig2 + '">@zengaz.id \u2197</a></p><p>Untuk bisnis, lihat <a href="/partnership/">kemitraan</a>. Baca juga <a href="/faq/">pertanyaan umum</a>.</p>'
      ],
      safety: [
        "Keselamatan produk",
        "<p>Produk ditujukan bagi orang dewasa. Jauhkan dari anak-anak, panas berlebihan, api terbuka dan bahan mudah terbakar. Jangan arahkan api ke tubuh atau wajah. Ikuti petunjuk produsen pada kemasan. Jangan membongkar atau memodifikasi produk.</p><p>Jangan gunakan produk rusak atau bocor. Untuk penyimpanan koleksi, baca <a href='/panduan/merawat-desain/'>panduan menjaga motif</a>. Informasi ini bersifat umum dan tidak menggantikan petunjuk resmi setiap model.</p>"
      ],
      privacy: [
        "Kebijakan privasi",
        '<p>Nama, kontak, tujuan dan rincian permintaan digunakan untuk menanggapi pertanyaan, menyiapkan penawaran dan menangani pesanan. Data diproses melalui Cloudflare dan Supabase. Pembayaran diproses oleh Midtrans. Informasi tujuan dibagikan kepada penyedia pengiriman untuk memenuhi pesanan. Akses operasional dibatasi menurut tugas.</p><p>Daftar pilihan disimpan di peramban ini. Hapus pilihan dan data situs pada perangkat bersama. Jangan sertakan data kartu atau dokumen identitas. Hubungi <a href="/contact/">kami</a> untuk koreksi, akses atau penghapusan.</p>'
      ],
      terms: [
        "Ketentuan penggunaan",
        '<p>Katalog ditujukan bagi orang dewasa. Permintaan penawaran tidak mengikat. Harga eceran tercantum dalam rupiah. Periksa ongkos kirim dan total sebelum membayar melalui Midtrans. Untuk pembelian grosir, harga dan jumlah minimum mengikuti penawaran tertulis. Pengiriman memerlukan persetujuan pengangkut.</p><p>Untuk pembatalan, pengembalian atau keluhan, kirim nomor referensi melalui <a href="/contact/">kontak kami</a>. Jangan mengirim balik produk sebelum memperoleh petunjuk pengiriman yang aman. Hak konsumen sesuai ketentuan yang berlaku tetap dilindungi.</p>'
      ]
    };
    let p = pages[path2.slice(1)];
    if (!p) return null;
    [title, body] = [p[0], textPage(p[0], p[1])];
  }
  return layout(title, body, path2 + "/", {
    desc: excerpt(body)
  });
}
__name(page, "page");
var routes2 = /* @__PURE__ */ __name((ps) => [
  "/",
  "/collections",
  ...Array.from(
    { length: Math.max(0, Math.ceil(visible(ps).length / 48) - 1) },
    (_, i) => "/collections/page/" + (i + 2)
  ),
  "/about",
  "/lookbook",
  "/partnership",
  "/contact",
  "/safety",
  "/faq",
  "/panduan",
  ...[...guides, ...ps.articles || []].map((a) => "/panduan/" + a.slug),
  "/privacy",
  "/terms",
  ...groups(visible(ps)).map((c) => "/collections/" + slug(c)),
  ...visible(ps).map((p) => "/product/" + p.slug)
], "routes");
function render(path2, ps) {
  const k = path2.replace(/\/$/, "") + "/", opt = ps.meta?.[k] || {};
  let h = page(path2, ps);
  if (!h) return null;
  if (opt.title)
    h = h.replace(/<title>.*?<\/title>/, () => `<title>${e(opt.title)}</title>`).replace(
      /property="og:title" content="[^"]*"/,
      () => `property="og:title" content="${e(opt.title)}"`
    );
  if (opt.description)
    h = h.replace(
      /((?:name="description"|property="og:description") content=")[^"]*"/g,
      (_, a) => a + e(opt.description) + '"'
    );
  if (opt.noindex || opt.canonical && opt.canonical !== k)
    h = h.replace(
      "</head>",
      '<meta name="robots" content="noindex,follow"></head>'
    );
  if (opt.canonical)
    h = h.replace(
      /property="og:url" content="[^"]*"/,
      () => `property="og:url" content="${root + e(opt.canonical)}"`
    ).replace(
      /rel="canonical" href="[^"]+"/,
      () => `rel="canonical" href="${root + e(opt.canonical)}"`
    );
  if (opt.alt && k.startsWith("/product/"))
    h = h.replace(
      /(id="mainPhoto"[^>]+alt=")[^"]*"/,
      (_, a) => a + e(opt.alt) + '"'
    );
  return h;
}
__name(render, "render");
var sitemap = /* @__PURE__ */ __name((ps) => {
  const items = visible(ps);
  return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">${routes2(
    ps
  ).map((path2) => {
    const k = path2 === "/" ? "/" : path2 + "/", m = ps.meta?.[k], p = items.find((x) => prod(x) === k), a = ps.articles?.find((x) => path2 === "/panduan/" + x.slug);
    if (m?.omitSitemap || m?.noindex || m?.canonical && m.canonical !== k || p && !p.indexable)
      return "";
    return `<url><loc>${root + k}</loc>${a?.updated ? "<lastmod>" + e(a.updated) + "</lastmod>" : ""}${(p?.images || []).map((i) => `<image:image><image:loc>${e(absolute(i.src))}</image:loc></image:image>`).join("")}</url>`;
  }).join("")}</urlset>`;
}, "sitemap");

// ../src/global.mjs
var base = "/global-catalogue/";
var origin = "https://zengaz.id";
var e2 = /* @__PURE__ */ __name((v) => String(v ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";"), "e");
var path = /* @__PURE__ */ __name((m) => base + m.id.toLowerCase() + "/", "path");
var img2 = /* @__PURE__ */ __name((x) => "/assets/g27/" + Number(x) + ".webp", "img");
var intro = "Katalog internasional ZENGAZ menampilkan rangkaian model, desain, dan kemasan dari koleksi global. Ketersediaan produk di Indonesia dapat berbeda.";
var unique = /* @__PURE__ */ __name((a) => [...new Set(a.filter(Boolean))], "unique");
var assets = /* @__PURE__ */ __name((m) => [m.image, ...m.entries.flatMap((a) => a.images)], "assets");
var nav2 = /* @__PURE__ */ __name((html) => html.replaceAll('<a href="/lookbook/">Lookbook</a>', '<a href="/lookbook/">Lookbook</a><a href="' + base + '">Katalog Global</a>'), "nav");
var extend = /* @__PURE__ */ __name((xml, ms) => ms.length ? xml.replace("</urlset>", [base, ...ms.map(path)].map((u) => "<url><loc>" + origin + u + "</loc></url>").join("") + "</urlset>") : xml, "extend");
var photo = /* @__PURE__ */ __name((x, name, priority = false) => `<img src="${img2(x)}" alt="${e2(name)}" ${priority ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`, "photo");
function card2(m) {
  const tags = unique(m.entries.flatMap((a) => [a.pack, a.title, a.article]));
  return `<a class="gc" href="${path(m)}" data-tags="${e2([m.name, m.code, ...tags].join(" "))}" data-cat="${e2(m.category)}"><div>${photo(m.image, m.name)}</div><small>${e2(m.code || m.category)} \xB7 ${m.entries.length} lembar</small><h3>${e2(m.name)} \u2197</h3></a>`;
}
__name(card2, "card");
function entry(a, m) {
  const label = e2(a.title), first = a.images.length >= 5 && a.page !== 43;
  return `<article id="p${Number(a.page)}" data-tags="${e2([a.pack, a.title, a.article].join(" "))}"><div><small>2027 / HLM. ${Number(a.page)}</small><h2>${label}</h2><p>${e2(a.caption)}</p>
${[["Kemasan", a.pack], ["Ukuran", a.size], ["Artikel", !a.warning && a.article], ["Isi", a.quantity && a.quantity + " pcs"], ["Inner", a.inner], ["Karton", a.carton && a.carton + " pcs"]].map(([k, v]) => v ? `<div class="gline"><span>${k}</span><b>${e2(v)}</b></div>` : "").join("")}
${a.warning ? "<p>Identitas atau rincian kemasan masih dalam verifikasi.</p>" : ""}</div>
<div class="gphotos">${a.images.map((x, i) => `<button type="button" class="${i === 0 && first ? "gwide" : ""}" aria-label="Perbesar ${label} \xB7 ${i + 1}">${photo(x, m.name + " \u2014 " + a.title + " \xB7 " + (i + 1))}</button>`).join("")}</div></article>`;
}
__name(entry, "entry");
function globalPage(url, ms, preview = false) {
  if (!ms.length) return null;
  const m = ms.find((x) => path(x) === url);
  if (!m && url !== base) return null;
  const title = m ? m.seo || [m.name, m.code].filter(Boolean).join(" \xB7 ") : "Katalog Global ZENGAZ 2027";
  const description = m?.description || intro;
  const picks = m ? [m.image] : ms.slice().sort((a, b) => [664, 461, 238, ...ms.map((x) => x.image)].indexOf(a.image) - [664, 461, 238, ...ms.map((x) => x.image)].indexOf(b.image)).slice(0, 3).map((a) => a.image);
  const data = m ? m.entries : ms;
  const body = `<section class="g27"><div class="gbanner"><div><small>ZENGAZ / 2027 &nbsp; + &nbsp; ${e2(m?.code || m?.category || "GLOBAL EDITION")}</small><h1>${m ? e2(m.name) : "KATALOG<br>GLOBAL"}<em>.</em></h1><p>${e2(description)}</p><a href="${m ? base : "/collections/"}">${m ? "\u2190 Semua model" : "Koleksi Indonesia \u2197"}</a></div><div class="gstage">${picks.map((x) => photo(x, ms.find((o) => o.image === x)?.name, true)).join("")}</div></div>
<div class="gbar"><h2>${m ? "Detail & koleksi" : "Jelajahi katalog"}</h2><input type="search" id="gsearch" placeholder="${m ? "Seri, artikel, kemasan" : "Model, kode, seri, artikel"}" aria-label="Cari katalog global">
<select aria-label="Filter katalog" id="gfilter"><option value="">${m ? "Semua kemasan" : "Semua kategori"}</option>${unique(data.map((a) => m ? a.pack : a.category)).map((x) => "<option>" + e2(x) + "</option>").join("")}</select></div>
<p id="gempty" hidden role="status">Tidak ada hasil. Coba kata lain atau hapus filter.</p>
${m ? m.entries.map((a) => entry(a, m)).join("") : `<div class="ggrid">${ms.map(card2).join("")}</div>`}
${m ? `<div class="gfoot"><p>${intro}</p><a href="/collections/">Lihat koleksi Indonesia \u2197</a></div><div class="ggrid">${ms.filter((x) => x !== m && x.category === m.category).slice(0, 4).map(card2).join("")}</div>` : ""}
<dialog id="gzoom" aria-label="Detail foto"><button type="button">Tutup \xD7</button><img alt=""><p></p></dialog></section>`;
  return nav2(layout(title, body, url, { desc: description, noindex: preview, image: img2(picks[0]), parent: m ? [["Katalog Global", base]] : [], schema: [{ "@type": m ? "WebPage" : "CollectionPage", name: title, url: origin + url }] })).replace("</head>", '<link rel="stylesheet" href="/assets/global27.css"><script defer src="/assets/global27.js"><\/script></head>');
}
__name(globalPage, "globalPage");

// ../src/region-index.mjs
var region_index_default = { "11": ["Aceh", "b8c6360ce3bacab3f512782adb8fe8ed18abfffc16615fce9825e2303bfbbecb"], "12": ["Sumatera Utara", "2c086fd6949c3df3adddc3659fbfdf5cc3ca335f2275b991e24f7a065df3d088"], "13": ["Sumatera Barat", "f694bdea3c7d27e99eb9234565aad5cd6293aa4809d89019b90ed947a46ab384"], "14": ["Riau", "9ed8300828666bbe69567832f4917b8c25d91379eeeebadfadc0a1027d9b8c8c"], "15": ["Jambi", "8216c0132d08a66aebb935f42a9812bb57439bf169551b65cfd2274c190f7c0e"], "16": ["Sumatera Selatan", "19544c2ea462f73f338e0474e5abd9cba8acf1ae268f0ce052e353906056b87a"], "17": ["Bengkulu", "be9a903558c196a51c445b521bc6b797396679924f8c7119c8ddea25b2b3b340"], "18": ["Lampung", "50a6a813904b54a2a5d843d3cdd22ebac9476e384c06002ef57eece746958b9e"], "19": ["Kepulauan Bangka Belitung", "f79cf13f163b695a29a3074bf9a052ad44f08a7af57e1aac707b6812aa24a90d"], "21": ["Kepulauan Riau", "d397b077fc3631a8fb7db01aec6e40fd624c8eb2883fbd60aeb02cddbd3edaf5"], "31": ["Daerah Khusus Ibukota Jakarta", "acb96589356b8497de3661e10ea2cfe925570185b524ed90a8071536815b6271"], "32": ["Jawa Barat", "d40b83e2215687036dc12e78604d4a5f520bc258597d4a3d5ec672880617ca81"], "33": ["Jawa Tengah", "cb2cc0d880fb0ddb026717e0e1d3dd3c69a78c5cb638a7ee5e7398048511e4b0"], "34": ["Daerah Istimewa Yogyakarta", "5f528917957af1951a8f2fc9ea43b5ec353bc72f42f0ac4975402c85d942c9a5"], "35": ["Jawa Timur", "1100d66b4edab019211a094331e152f9d3801a9f1ce1418965a5e1ec10e7c01e"], "36": ["Banten", "4aa2061abf976e8154dd527b6ec187c4ed13d47773bb2e51d9d304beb525f27a"], "51": ["Bali", "5732ea4527668b8eb6388d926638bb5dd9d058bd49e81e15cd5372282ab942bb"], "52": ["Nusa Tenggara Barat", "a1ac9ebea6407e51fe31f5b6de3d42f64a5855a4cef50c9bc7f5deae073f93f1"], "53": ["Nusa Tenggara Timur", "a7b59ce58b8e7cdd7516b82413f591dc235c2b725a5f0494d9988e8541ac2bfa"], "61": ["Kalimantan Barat", "f9e3d01a5a3ca26d75719b4a99fc7d607aae8dd1ace01108924293a0a0f67317"], "62": ["Kalimantan Tengah", "f089489a3459cf8fae6ee2881da0ce88cfbaf327eab1f3865a2ea237a240721f"], "63": ["Kalimantan Selatan", "8fa828be219d32f59bc03fadc87c811b4503a3a7aae0f0b4d95f2ad8213b708d"], "64": ["Kalimantan Timur", "6bffbdd22444f4afcccb7c9306f40e258b92fa37355a11461bc97276b91f2cfb"], "65": ["Kalimantan Utara", "9e96cd9f565bddfa735c7708902ba70ce0c4e7fc5eded1add6bdfe05f33dcd55"], "71": ["Sulawesi Utara", "b7693144038ebf7595d19e48dba404a785a67a6b16d2480abdd1d79def862697"], "72": ["Sulawesi Tengah", "1dcb475e3f501901daa5be49fd2b208ccbb79518f9afc802e7ef10976071bcc2"], "73": ["Sulawesi Selatan", "414cb40e4ca56760b162649047a8bd73ee9942f97e974ae86a112f4377d32f05"], "74": ["Sulawesi Tenggara", "9cef5fcd73a458c1855413a12ed396ae0e5f9eeac7e4f9ccc84062b2abdbbe5a"], "75": ["Gorontalo", "2968eecead7de838e1aab956a86c0ffd804fd814f1b7322fae085689203660fc"], "76": ["Sulawesi Barat", "77b7ecba04864dee91f9d549f6b7f2dd2e770dddf43cadb0733e4ad7e43e3f55"], "81": ["Maluku", "f1f9f0f7df4114e11441b9265fba90e3cd6fec9aab3df2a830cbfa56f97a169b"], "82": ["Maluku Utara", "508b35397494dccad59bf3f6a7815295a16e98f349e4524132fbcb1114547f88"], "91": ["Papua", "348eecabc6d7ba05a9f2e8cff823fd672558f8ec051bc61e8836bb7b2c6c3b3f"], "92": ["Papua Barat", "9b31428e7880b82e24bc65320367e992513dcade9d83122e05478936eb89fe8e"], "93": ["Papua Selatan", "4a49eee625b8dcc159ca35c0ffa8c776045587724514a6d324dbabd66ab5e7a6"], "94": ["Papua Tengah", "bb7130cdcde71d4a90f1c522ae22f1db51023d221599e1fe2ef8b6a27c18649f"], "95": ["Papua Pegunungan", "ec6abdb81a3abf2d7dfa6a0eb2bb6ead4d8a0078e31a3aa1f8c1955b944df1c9"], "96": ["Papua Barat Daya", "0d5761feedea005f311316c60139493fb8fcf03fc18e57bfe6dcc65d964718b6"] };

// ../src/regions.mjs
async function region(env, origin2, b) {
  const code = b.villageCode;
  if (typeof code !== "string" || !/^\d\d\.\d\d\.\d\d\.\d{4}$/.test(code))
    throw Error("Village");
  const province = code.slice(0, 2);
  const entry2 = region_index_default[province];
  if (!entry2 || b.province !== entry2[0]) throw Error("Province");
  const r = await env.ASSETS.fetch(
    new Request(new URL("/assets/regions/" + province + ".json", origin2))
  );
  if (!r.ok) throw Error("Dataset");
  const bytes = await r.arrayBuffer();
  const digest = Array.from(
    new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
    (n) => n.toString(16).padStart(2, "0")
  ).join("");
  if (digest !== entry2[1]) throw Error("Dataset revision");
  const tree = JSON.parse(new TextDecoder().decode(bytes));
  let parent = province;
  for (const [end, label] of [
    [5, "city"],
    [8, "district"],
    [13, "village"]
  ]) {
    const row = tree[parent]?.find(([id]) => id === code.slice(0, end));
    if (!row || b[label] !== row[1] || end === 13 && row[2] !== b.postcode)
      throw Error("Region mismatch");
    parent = row[0];
  }
}
__name(region, "region");

// ../src/gateway.mjs
var json = /* @__PURE__ */ __name((x, status = 200) => new Response(JSON.stringify(x), {
  status,
  headers: {
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "X-Robots-Tag": "noindex, nofollow"
  }
}), "json");
var hits = /* @__PURE__ */ new Map();
async function limited(req, env, group) {
  const key = group + "-" + (req.headers.get("cf-connecting-ip") || "local");
  if (env.THROTTLE) return !(await env.THROTTLE.limit({ key })).success;
  const now = Date.now();
  if (hits.size >= 5e3) {
    for (const [k, x2] of hits) if (x2.until <= now) hits.delete(k);
  }
  if (hits.size >= 5e3 && !hits.has(key)) return true;
  let x = hits.get(key);
  if (!x || x.until <= now) {
    x = { until: now + 6e4, n: 0 };
    hits.set(key, x);
  }
  return ++x.n > (group === "admin" ? 180 : 10);
}
__name(limited, "limited");
async function bounded(request, max) {
  if (Number(request.headers.get("content-length") || 0) > max)
    throw Error("size");
  let stream = request.body?.getReader(), data = new Uint8Array(max), n = 0;
  if (!stream) return data.slice(0, 0);
  for (; ; ) {
    let { done, value } = await stream.read();
    if (done) break;
    if (n + value.length > max) {
      await stream.cancel();
      throw Error("size");
    }
    data.set(value, n);
    n += value.length;
  }
  return data.slice(0, n);
}
__name(bounded, "bounded");
function validImage(bytes) {
  const tag = /* @__PURE__ */ __name((i) => String.fromCharCode(...bytes.slice(i, i + 4)), "tag");
  if (bytes.length < 30 || bytes.length > 2e6 || tag(0) !== "RIFF" || tag(8) !== "WEBP" || tag(12) !== "VP8 ")
    return false;
  const d = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
  const size = d.getUint32(16, true), w = d.getUint16(26, true) & 16383, h = d.getUint16(28, true) & 16383;
  return d.getUint32(4, true) + 8 === bytes.length && size + size % 2 + 20 === bytes.length && bytes[23] === 157 && bytes[24] === 1 && bytes[25] === 42 && w > 0 && h > 0 && w <= 1600 && h <= 1600;
}
__name(validImage, "validImage");
var tables = "products user_roles inventory_balances inventory_movements warehouses partnership_inquiries price_history site_settings audit_logs stocktake_sessions stocktake_items collections product_images".split(
  " "
);
var commands = "global_save global_workspace manage_trade manage_site save_product batch_products manage_access add_collection add_warehouse record_movement initialize_opening_inventory promote_image submit_count review_count reverse_move".split(
  " "
);
function session(request, env) {
  const url = env.SUPABASE_URL, key = env.SUPABASE_PUBLISHABLE_KEY;
  const get = /* @__PURE__ */ __name((n) => request.headers.get("cookie")?.match(new RegExp("(?:^|; *)__Host-zg" + n + "=([^; ]+)"))?.[1] || "", "get");
  let access = get("a"), refresh = get("r"), changed = false;
  const send = /* @__PURE__ */ __name((path2, method = "GET", data, token = access) => fetch(url + path2, {
    method,
    headers: {
      apikey: key,
      ...token ? { authorization: "Bearer " + token } : {},
      "Content-Type": "application/json"
    },
    body: data === void 0 ? void 0 : JSON.stringify(data),
    redirect: "error"
  }), "send");
  const grant = /* @__PURE__ */ __name(async (kind, data) => {
    const r = await send("/auth/v1/token?grant_type=" + kind, "POST", data, "");
    if (!r.ok) return false;
    let v = await r.json();
    if (!v.access_token || !v.refresh_token) return false;
    access = v.access_token;
    refresh = v.refresh_token;
    changed = true;
    return true;
  }, "grant");
  const reply = /* @__PURE__ */ __name((x, status = 200) => {
    const res = json(x, status);
    if (changed)
      for (const [n, v, ttl] of [
        ["a", access, 3600],
        ["r", refresh, 28800]
      ])
        res.headers.append(
          "Set-Cookie",
          `__Host-zg${n}=${v}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${v ? ttl : 0}`
        );
    return res;
  }, "reply");
  async function call(...args) {
    if (!access && (!refresh || !await grant("refresh_token", { refresh_token: refresh })))
      return json({}, 401);
    let r = await send(...args);
    if (r.status === 401 && refresh && await grant("refresh_token", { refresh_token: refresh }))
      r = await send(...args);
    return r;
  }
  __name(call, "call");
  return {
    call,
    reply,
    grant,
    clear() {
      access = refresh = "";
      changed = true;
    }
  };
}
__name(session, "session");
async function gateway(request, env, p) {
  const u = new URL(request.url), method = request.method;
  if (method !== "POST") return json({}, 405);
  if (request.headers.get("origin") !== u.origin) return json({}, 403);
  if (!env.SUPABASE_URL || !env.SUPABASE_PUBLISHABLE_KEY) return json({}, 503);
  if (await limited(
    request,
    env,
    p === "/api/login" ? "login" : p === "/api/upload" ? "media" : "admin"
  ))
    return json({}, 429);
  const s = session(request, env);
  try {
    if (p === "/api/upload") {
      const filename = crypto.randomUUID() + ".webp", code = u.searchParams.get("sku"), caption = u.searchParams.get("label");
      if (!env.SUPABASE_SERVICE_ROLE_KEY) return json({}, 503);
      if (request.headers.get("content-type") !== "image/webp")
        return json({}, 415);
      if (!/^(ZG|CL)-[0-9]{4,}$/.test(code) || !caption?.trim() || caption.length > 120)
        return json({}, 400);
      let user = await s.call("/auth/v1/user");
      if (!user.ok) return s.reply({}, 401);
      const { id } = await user.json();
      const role = await s.call(
        "/rest/v1/user_roles?select=role&user_id=eq." + encodeURIComponent(id)
      );
      if (!role.ok || !["OWNER", "CATALOGUE_ADMIN"].includes((await role.json())[0]?.role))
        return s.reply({}, 403);
      let bytes = await bounded(request, 2e6);
      if (!validImage(bytes)) return s.reply({}, 415);
      const key = env.SUPABASE_SERVICE_ROLE_KEY, headers = { apikey: key, authorization: "Bearer " + key }, path3 = env.SUPABASE_URL + "/storage/v1/object/zg-private/" + filename;
      const upload = await fetch(path3, {
        method: "POST",
        body: bytes,
        headers: { ...headers, "Content-Type": "image/webp" }
      });
      if (!upload.ok) return s.reply({}, 503);
      const attach = await fetch(
        env.SUPABASE_URL + "/rest/v1/rpc/attach_media",
        {
          method: "POST",
          headers: { ...headers, "Content-Type": "application/json" },
          body: JSON.stringify({ account: id, code, filename, caption })
        }
      );
      if (!attach.ok) {
        await fetch(path3, { method: "DELETE", headers });
        return s.reply({}, 503);
      }
      return s.reply({ ok: true });
    }
    if (request.headers.get("content-type")?.split(";")[0] !== "application/json")
      return json({}, 415);
    const data = JSON.parse(
      new TextDecoder().decode(await bounded(request, 16e4))
    );
    if (p === "/api/login") {
      if (typeof data.email !== "string" || typeof data.password !== "string" || data.email.length > 320 || data.password.length > 1024)
        return json({}, 400);
      return await s.grant("password", {
        email: data.email,
        password: data.password
      }) ? s.reply({ ok: true }) : json({}, 401);
    }
    if (p === "/api/logout") {
      let ok = false;
      try {
        ok = (await s.call("/auth/v1/logout?scope=local", "POST")).ok;
      } finally {
        s.clear();
      }
      return s.reply({ ok }, ok ? 200 : 401);
    }
    if (p === "/api/me") {
      let r2 = await s.call("/auth/v1/user");
      return r2.ok ? s.reply({ id: (await r2.json()).id }) : s.reply({}, 401);
    }
    if (p !== "/api/admin") return json({}, 404);
    let { path: path2, verb, body } = data;
    if (typeof path2 !== "string" || path2.length > 1500 || !/^[a-z_/]+(?:\?[^#\s]*)?$/.test(path2))
      return json({}, 400);
    let [table] = path2.split("?");
    if (!(verb === "GET" && tables.includes(table) || verb === "POST" && path2.startsWith("rpc/") && commands.includes(path2.slice(4)) || verb === "PATCH" && /^(site_settings\?key=eq\.stock_visibility|partnership_inquiries\?id=eq\.[0-9a-f-]{36})$/.test(
      path2
    )))
      return json({}, 403);
    let r = await s.call(
      "/rest/v1/" + path2,
      verb,
      verb === "GET" ? void 0 : body
    );
    if (!r.ok) {
      let err = await r.json().catch(() => ({}));
      return s.reply(
        {
          error: err.code === "P0001" ? String(err.message).slice(0, 150) : "Operasi ditolak"
        },
        r.status
      );
    }
    let t = await r.text();
    return s.reply(t ? JSON.parse(t) : null);
  } catch (e3) {
    if (p === "/api/logout") s.clear();
    return s.reply(
      {},
      e3.message === "size" ? 413 : e3 instanceof SyntaxError ? 400 : 503
    );
  }
}
__name(gateway, "gateway");
async function media(request, env) {
  const p = new URL(request.url).pathname, name = p.split("/").pop();
  if (!/^[0-9a-f-]{36}\.webp$/.test(name) || !env.SUPABASE_SERVICE_ROLE_KEY)
    return json({}, 404);
  const key = env.SUPABASE_SERVICE_ROLE_KEY, headers = { apikey: key, authorization: "Bearer " + key };
  const r = await fetch(
    env.SUPABASE_URL + "/rest/v1/product_images?select=sku,products!inner(status)&src=eq." + encodeURIComponent(p),
    { headers }
  );
  if (!r.ok) return json({}, 503);
  const row = (await r.json())[0];
  if (!row) return json({}, 404);
  if (row.products.status !== "published") {
    let auth = await session(request, env).call(
      "/rest/v1/product_images?select=sku&src=eq." + encodeURIComponent(p)
    );
    if (!auth.ok || !(await auth.json()).length) return json({}, 404);
  }
  const blob = await fetch(
    env.SUPABASE_URL + "/storage/v1/object/authenticated/zg-private/" + name,
    { headers }
  );
  return blob.ok ? new Response(blob.body, {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex"
    }
  }) : json({}, 404);
}
__name(media, "media");

// ../src/payment.mjs
var channels = {
  other_qris: "QRIS",
  bca_va: "BCA Virtual Account",
  echannel: "Mandiri Bill Payment",
  bni_va: "BNI Virtual Account",
  bri_va: "BRI Virtual Account",
  permata_va: "Permata Virtual Account",
  cimb_va: "CIMB Virtual Account",
  bsi_va: "BSI Virtual Account",
  gopay: "GoPay",
  shopeepay: "ShopeePay"
};
function enabled(env) {
  return Object.fromEntries(
    Object.entries(channels).filter(
      ([key]) => (env.MIDTRANS_METHODS || "").split(",").map((x) => x.trim()).includes(key)
    )
  );
}
__name(enabled, "enabled");
function live(env) {
  return env.PAYMENT_MODE === "production" && !!env.MIDTRANS_PRODUCTION_KEY?.startsWith("Mid-server-") && [
    "MERCHANT_APPROVED",
    "CATEGORY_APPROVED",
    "SHIPPING_APPROVED",
    "LEGAL_APPROVED",
    "OWNER_LIVE_APPROVAL"
  ].every((k) => env[k] === "true");
}
__name(live, "live");
var encoder = new TextEncoder();
async function signatureOK(d, key) {
  if (!key || !/^\d{3}$/.test(d.status_code) || !/^[a-f0-9]{128}$/.test(d.signature_key))
    return false;
  const expected = new Uint8Array(
    await crypto.subtle.digest(
      "SHA-512",
      encoder.encode(d.order_id + d.status_code + d.gross_amount + key)
    )
  );
  let diff = 0;
  for (let i = 0; i < expected.length; i++)
    diff |= expected[i] ^ parseInt(d.signature_key.slice(i * 2, i * 2 + 2), 16);
  return diff === 0;
}
__name(signatureOK, "signatureOK");
function normalize(d, id) {
  if (d.order_id !== id || d.currency !== "IDR" || !/^\d{1,9}(\.00)?$/.test(d.gross_amount) || !d.transaction_id)
    throw Error("Invalid status");
  const state = d.transaction_status;
  const paid = ["settlement", "capture"].includes(state) && String(d.status_code) === "200" && (d.fraud_status === "accept" || !d.fraud_status && state === "settlement");
  return {
    op: "provider",
    id,
    transaction: d.transaction_id,
    amount: Number(d.gross_amount),
    status: paid ? "paid" : {
      expire: "expired",
      cancel: "cancelled",
      deny: "denied",
      pending: "pending",
      refund: "refunded",
      partial_refund: "refund_review",
      failure: "denied"
    }[state] || "review"
  };
}
__name(normalize, "normalize");
function provider(env) {
  const prod2 = live(env), key = prod2 ? env.MIDTRANS_PRODUCTION_KEY : env.MIDTRANS_SANDBOX_KEY;
  if (!prod2 && (env.PAYMENT_MODE !== "sandbox" || !key?.startsWith("SB-Mid-server-") || env.TEST_ELIGIBLE !== "true"))
    throw Error("Disabled");
  const suffix = prod2 ? "midtrans.com" : "sandbox.midtrans.com", app = "https://app." + suffix;
  async function send(url, body) {
    const r = await fetch(url, {
      redirect: "error",
      signal: AbortSignal.timeout(1e4),
      method: body ? "POST" : "GET",
      headers: {
        Authorization: "Basic " + btoa(key + ":"),
        "Content-Type": "application/json",
        Accept: "application/json"
      },
      body: body ? JSON.stringify(body) : void 0
    });
    if (!r.ok) throw Error("Provider");
    return r.json();
  }
  __name(send, "send");
  return {
    verify: /* @__PURE__ */ __name((d) => signatureOK(d, key), "verify"),
    async create(t) {
      if (!Object.hasOwn(enabled(env), t.method)) throw Error("Method");
      const minutes = Math.min(
        25,
        Math.floor((Date.parse(t.deadline) - Date.now()) / 6e4) - 1
      );
      if (!(minutes >= 1)) throw Error("Expired");
      const d = await send(app + "/snap/v1/transactions", {
        enabled_payments: [t.method],
        callbacks: {
          finish: "https://" + (prod2 ? "zengaz.id" : env.TEST_HOST) + "/pesanan/"
        },
        transaction_details: { order_id: t.id, gross_amount: t.total },
        expiry: { unit: "minutes", duration: minutes }
      });
      if (new URL(d.redirect_url).origin !== app)
        throw Error("Unexpected host");
      return d.redirect_url;
    },
    async status(id, expire = false) {
      const base2 = "https://api." + suffix + "/v2/" + encodeURIComponent(id);
      if (expire) await send(base2 + "/expire", {});
      return normalize(await send(base2 + "/status"), id);
    }
  };
}
__name(provider, "provider");

// ../src/commerce.mjs
var idPattern = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
function flags(env, url) {
  const site = env.TURNSTILE_SITE_KEY;
  const permitted = !!(env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY && site && env.TURNSTILE_SECRET_KEY && env.PRIVACY_APPROVED === "true");
  const methods = enabled(env);
  const production = permitted && live(env) && url.origin === "https://zengaz.id";
  const sandbox = permitted && url.hostname === env.TEST_HOST && !["zengaz.id", "www.zengaz.id"].includes(url.hostname) && env.INDEX_PUBLIC !== "true" && env.PAYMENT_MODE === "sandbox" && env.TEST_ELIGIBLE === "true" && !!env.MIDTRANS_SANDBOX_KEY?.startsWith("SB-Mid-server-");
  const payments = !!((production || sandbox) && env.TRADE_ACTOR);
  return {
    site,
    methods,
    payments,
    live: production,
    retail: !!(payments && permitted && Object.keys(methods).length && lanes(env).length),
    rfq: permitted && env.RFQ_ENABLED === "true"
  };
}
__name(flags, "flags");
function lanes(env) {
  try {
    return JSON.parse(env.SHIPPING_LANES).filter(
      (l) => l.approved === true && l.mode === env.PAYMENT_MODE && l.reference?.trim() && Date.parse(l.until) > Date.now() && l.service?.trim() && Number.isInteger(l.fee) && l.fee >= 0 && l.fee < 1e8 && Number.isInteger(l.maxUnits) && Array.isArray(l.skus)
    );
  } catch {
    return [];
  }
}
__name(lanes, "lanes");
function route(env, c, lines) {
  const lane = lanes(env).find(
    (l) => l.postcode === c.postcode && (!l.villageCodes || l.villageCodes.includes(c.villageCode)) && ["province", "city", "district"].every(
      (k) => c[k] && l[k]?.trim().toLowerCase() === c[k].trim().toLowerCase()
    ) && lines.every((x) => l.skus.includes(x.sku)) && lines.reduce((n, x) => n + x.qty, 0) <= l.maxUnits
  );
  if (!lane) throw Error("Destination");
  return { shipping: lane.fee, service: lane.service };
}
__name(route, "route");
function payload(b, op, env) {
  const contact = {};
  for (const k of [
    "name",
    "phone",
    "email",
    "address",
    "postcode",
    "notes",
    "company",
    "province",
    "village",
    "villageCode",
    "city",
    "district"
  ])
    contact[k] = typeof b[k] === "string" ? b[k].trim().slice(0, 180) : "";
  if (op !== "estimate" && b.consent !== "on" || !Array.isArray(b.lines) || !b.lines.length || b.lines.length > 50 || !idPattern.test(b.ticket) || !/^\d{5}$/.test(contact.postcode) || op !== "estimate" && !/^\S+@\S+\.\S+$/.test(contact.email))
    throw Error();
  if (op === "order" && (!Object.hasOwn(enabled(env), b.method) || !Number.isSafeInteger(b.expected) || contact.name.length < 2 || contact.address.length < 5 || !/^([+]62|0)8[0-9]{7,12}$/.test(contact.phone.replace(/[ -]/g, ""))))
    throw Error();
  const lines = b.lines.map(({ sku: sku2, qty }) => {
    if (!/^(ZG|CL)-\d{4,}$/.test(sku2) || !Number.isInteger(qty) || qty < 1 || qty > 999)
      throw Error();
    return { sku: sku2, qty };
  });
  return {
    op,
    ticket: b.ticket,
    lines,
    contact,
    ...op === "quote" ? { shipping: 0 } : route(env, contact, lines),
    ...op === "order" ? { method: b.method, expected: b.expected } : {}
  };
}
__name(payload, "payload");
async function commerce(req, env, op) {
  const u = new URL(req.url), ok = flags(env, u), hook = op === "notify", job = op === "sweep";
  if (req.method !== "POST") return json({}, 405);
  if (!hook && !job && req.headers.get("origin") !== u.origin)
    return json({}, 403);
  if (!req.headers.get("content-type")?.startsWith("application/json"))
    return json({}, 415);
  if (!ok.retail && !(ok.payments && ["notify", "read", "sweep", "reconcile", "expire", "cancel"].includes(op)) && !(ok.rfq && ["quote", "read"].includes(op)))
    return json({}, 503);
  if (!hook && await limited(req, env, "trade/" + op)) return json({}, 429);
  const key = env.SUPABASE_SERVICE_ROLE_KEY;
  const rpc = /* @__PURE__ */ __name(async (d) => {
    const r = await fetch(env.SUPABASE_URL + "/rest/v1/rpc/service_trade", {
      method: "POST",
      redirect: "error",
      headers: {
        apikey: key,
        authorization: "Bearer " + key,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ d: { ...d, actor: env.TRADE_ACTOR || null } })
    });
    if (!r.ok) throw Error("Conflict");
    return r.json();
  }, "rpc");
  try {
    const b = JSON.parse(new TextDecoder().decode(await bounded(req, 2e4)));
    if (["estimate", "order", "quote"].includes(op))
      await region(env, u.origin, b);
    if (op === "estimate") return json(await rpc(payload(b, op, env)));
    if (job) {
      if (!env.JOB_TOKEN || req.headers.get("authorization") !== "Bearer " + env.JOB_TOKEN)
        return json({}, 403);
      return json(await rpc({ op }));
    }
    if (hook) {
      const pay = provider(env);
      if (!idPattern.test(b.order_id) || !await pay.verify(b))
        return json({}, 403);
      const event = await pay.status(b.order_id);
      if (event.amount !== Number(b.gross_amount) || event.transaction !== b.transaction_id)
        return json({}, 409);
      await rpc(event);
      return json({ ok: true });
    }
    if (["reconcile", "expire", "convert"].includes(op)) {
      const s = session(req, env), res = await s.call("/rest/v1/rpc/manage_trade", "POST", {
        d: { op: "list" }
      });
      if (!res.ok || !idPattern.test(b.id)) return s.reply({}, 403);
      const t = (await res.json()).trades.find((x) => x.id === b.id);
      if (!t) return s.reply({}, 404);
      if (op === "convert") {
        const lane = route(env, t.contact, t.lines), method = Object.keys(ok.methods)[0];
        if (t.shipping !== lane.shipping) return s.reply({}, 409);
        const ticket = crypto.randomUUID();
        await rpc({ op, id: b.id, ticket, method, ...lane });
        return s.reply({ url: ticket });
      }
      if (t.kind !== "order") return s.reply({}, 409);
      await rpc(await provider(env).status(b.id, op === "expire"));
      return s.reply({ ok: true });
    }
    if (["quote", "order", "mine"].includes(op)) {
      const proof = await fetch(
        "https://challenges.cloudflare.com/turnstile/v0/siteverify",
        {
          method: "POST",
          body: new URLSearchParams({
            secret: env.TURNSTILE_SECRET_KEY,
            response: b["cf-turnstile-response"] || ""
          })
        }
      ).then((r) => r.json());
      if (!proof.success || proof.hostname !== u.hostname || b.consent !== "on")
        return json({}, 403);
      const data = op === "mine" ? { op } : payload(b, op, env);
      if (op === "mine" || op === "order" && b.password) {
        const auth = await fetch(
          env.SUPABASE_URL + "/auth/v1/token?grant_type=password",
          {
            method: "POST",
            redirect: "error",
            headers: {
              apikey: env.SUPABASE_PUBLISHABLE_KEY,
              "Content-Type": "application/json"
            },
            body: JSON.stringify({ email: b.email, password: b.password })
          }
        );
        if (!auth.ok) return json({}, 403);
        const grant = await auth.json();
        if (!grant.user?.email_confirmed_at) return json({}, 403);
        data.customer = grant.user.id;
        await fetch(env.SUPABASE_URL + "/auth/v1/logout?scope=local", {
          method: "POST",
          headers: {
            apikey: env.SUPABASE_PUBLISHABLE_KEY,
            authorization: "Bearer " + grant.access_token
          }
        });
      }
      const result = await rpc(data);
      if (op !== "order" || result.status !== "pending_payment")
        return json(result);
      try {
        const t = await rpc({ op: "claim", ticket: b.ticket });
        if (t.payment_url) return json({ ...result, url: t.payment_url });
        const url = await provider(env).create(t);
        await rpc({ op: "attach", id: t.id, url });
        return json({ ...result, url });
      } catch {
        return json({ ...result, attention: true }, 202);
      }
    }
    if (!idPattern.test(b.ticket)) return json({}, 400);
    if (["read", "cancel"].includes(op))
      return json(await rpc({ op, ticket: b.ticket }));
    if (op === "pay") {
      const t = await rpc({ op: "claim", ticket: b.ticket });
      if (t.payment_url) return json({ url: t.payment_url });
      const url = await provider(env).create(t);
      await rpc({ op: "attach", url, id: t.id });
      return json({ url });
    }
    return json({}, 404);
  } catch {
    return json({}, hook ? 503 : 409);
  }
}
__name(commerce, "commerce");

// [[path]].js
var defaults = {
  "Content-Type": "text/html; charset=utf-8",
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Frame-Options": "DENY",
  "Content-Security-Policy": "default-src 'self'; img-src 'self'; script-src 'self' https://challenges.cloudflare.com https://static.cloudflareinsights.com/beacon.min.js; style-src 'self'; connect-src 'self' https://challenges.cloudflare.com https://cloudflareinsights.com; frame-src https://challenges.cloudflare.com; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'"
};
async function onRequest(ctx) {
  const { request, env } = ctx, u = new URL(request.url), p = u.pathname.replace(/\/$/, "") || "/";
  const configured = !!(env.SUPABASE_URL && env.SUPABASE_PUBLISHABLE_KEY);
  const index = env.INDEX_PUBLIC === "true" && u.origin === "https://zengaz.id";
  const security = {
    ...defaults,
    ...index ? {} : { "X-Robots-Tag": "noindex, nofollow" }
  };
  if (["www.zengaz.id", "zengaz.id"].includes(u.hostname) && u.origin !== "https://zengaz.id") {
    u.protocol = "https:";
    u.host = "zengaz.id";
    u.port = "";
    if (!p.startsWith("/assets/") && !p.startsWith("/api/") && !p.includes("."))
      u.pathname = p === "/" ? "/" : p + "/";
    return Response.redirect(u.href, 308);
  }
  if (u.pathname.endsWith("/index.html") && !u.pathname.startsWith("/assets/")) {
    u.pathname = u.pathname.slice(0, -10);
    return Response.redirect(u.href, 308);
  }
  if (p.startsWith("/api/trade/")) return commerce(request, env, p.slice(11));
  if (u.search && !p.startsWith("/assets/") && p !== "/favicon.svg" || privatePaths.includes(p))
    security["X-Robots-Tag"] = "noindex, follow";
  if (p === "/api/config")
    return json({
      configured,
      turnstile: configured && env.B2B_ENABLED === "true" && env.TURNSTILE_SECRET_KEY && env.SUPABASE_SERVICE_ROLE_KEY ? env.TURNSTILE_SITE_KEY : ""
    });
  if ([
    "/api/login",
    "/api/logout",
    "/api/me",
    "/api/admin",
    "/api/upload"
  ].includes(p))
    return gateway(request, env, p);
  if (p === "/api/inquiry") {
    if (request.method !== "POST") return json({ error: "Method" }, 405);
    if (request.headers.get("origin") !== u.origin)
      return json({ error: "Origin" }, 403);
    if (!configured || !env.SUPABASE_SERVICE_ROLE_KEY || !env.TURNSTILE_SECRET_KEY || env.B2B_ENABLED !== "true")
      return json({ error: "Not configured" }, 503);
    if (await limited(request, env, "inquiry")) return json({}, 429);
    if (request.headers.get("content-type")?.split(";")[0] !== "application/json")
      return json({}, 415);
    if (Number(request.headers.get("content-length") || 0) > 1e4)
      return json({ error: "Too large" }, 413);
    try {
      const raw = new TextDecoder().decode(await bounded(request, 1e4));
      if (raw.length > 1e4) return json({ error: "Too large" }, 413);
      const d = JSON.parse(raw);
      if (d.website || d.consent !== "on")
        return json({ error: "Invalid" }, 400);
      const data = { consent: true };
      for (const k of [
        "name",
        "business",
        "type",
        "city",
        "phone",
        "email",
        "message",
        "requirement"
      ]) {
        let v = typeof d[k] === "string" ? d[k].trim() : "";
        if (!v && k !== "requirement" || v.length > (k === "message" ? 2e3 : 200))
          return json({ error: "Invalid" }, 400);
        data[k] = v;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email))
        return json({ error: "Email" }, 400);
      let t = await fetch(
        "https://challenges.cloudflare.com/turnstile/v0/siteverify",
        {
          method: "POST",
          body: new URLSearchParams({
            secret: env.TURNSTILE_SECRET_KEY,
            response: d["cf-turnstile-response"] || "",
            remoteip: request.headers.get("CF-Connecting-IP") || ""
          })
        }
      ).then((r2) => r2.json());
      if (!t.success || t.hostname !== u.hostname)
        return json({ error: "Verification" }, 403);
      let r = await fetch(env.SUPABASE_URL + "/rest/v1/partnership_inquiries", {
        method: "POST",
        headers: {
          apikey: env.SUPABASE_SERVICE_ROLE_KEY,
          Authorization: "Bearer " + env.SUPABASE_SERVICE_ROLE_KEY,
          "Content-Type": "application/json"
        },
        body: JSON.stringify(data)
      });
      return r.ok ? json({ ok: true }, 201) : json({ error: "Unavailable" }, 503);
    } catch (e3) {
      return json(
        { error: "Invalid request" },
        e3.message === "size" ? 413 : 400
      );
    }
  }
  if (p.startsWith("/api/") || p === "/assets/seed.json") return json({}, 404);
  if (!["GET", "HEAD"].includes(request.method)) return json({}, 405);
  const isGlobal = p === "/global-catalogue" || p.startsWith("/global-catalogue/");
  const globalAsset = p.startsWith("/assets/g27/");
  if (p === "/local-global.json" || (isGlobal || globalAsset) && env.GLOBAL_PUBLIC !== "true") return json({}, 404);
  let models = [];
  if (configured && env.GLOBAL_PUBLIC === "true" && (globalAsset || (!p.startsWith("/assets/") && !p.startsWith("/admin") && !p.includes(".") || p === "/sitemap.xml"))) {
    try {
      const res = await fetch(env.SUPABASE_URL + "/rest/v1/rpc/global_published", { method: "POST", headers: { apikey: env.SUPABASE_PUBLISHABLE_KEY, "Content-Type": "application/json" }, body: "{}" });
      if (res.ok) models = await res.json() || [];
    } catch {
      if (isGlobal || globalAsset) return json({}, 503);
    }
  }
  if (globalAsset) {
    if (!models.some((m) => assets(m).some((x) => p === "/assets/g27/" + x + ".webp"))) return json({}, 404);
    const file = await ctx.next();
    return new Response(file.body, { status: file.status, headers: { ...security, "Content-Type": "image/webp", "Cache-Control": "private, max-age=300" } });
  }
  if (p.startsWith("/assets/images/products/live/")) return media(request, env);
  if (p.startsWith("/assets/") || p === "/favicon.svg" || p === "/admin" || p.startsWith("/admin/")) {
    const response = await ctx.next();
    const r = new Response(response.body, response);
    for (const [k, v] of Object.entries(security))
      if (k !== "Content-Type") r.headers.set(k, v);
    if (p.startsWith("/admin"))
      r.headers.set("X-Robots-Tag", "noindex, nofollow");
    else if (response.ok)
      r.headers.set(
        "Cache-Control",
        /^\/assets\//.test(p) || p === "/favicon.svg" ? "public, max-age=31536000, immutable" : "public, max-age=0, must-revalidate"
      );
    return r;
  }
  if (p === "/robots.txt")
    return new Response(
      index ? "User-agent: *\nAllow: /\nSitemap: https://zengaz.id/sitemap.xml\n" : "User-agent: *\nDisallow: /\n",
      { headers: { "Content-Type": "text/plain" } }
    );
  if (!configured) return json({ error: "Configuration required" }, 503);
  try {
    const r = await fetch(env.SUPABASE_URL + "/rest/v1/rpc/site_v4", {
      method: "POST",
      headers: {
        apikey: env.SUPABASE_PUBLISHABLE_KEY,
        "Content-Type": "application/json"
      },
      body: "{}"
    });
    if (!r.ok) throw Error();
    const data = await r.json(), ps = Array.isArray(data) ? data : data.products;
    if (!Array.isArray(ps)) throw Error();
    ps.sort(
      (a, b) => (a.legacy_id || "~" + a.sku).localeCompare(
        b.legacy_id || "~" + b.sku,
        "en",
        { numeric: true }
      )
    );
    const aliases = /* @__PURE__ */ new Map();
    for (const item of ps) {
      const paths = (data.paths || []).filter((r2) => r2.sku === item.sku);
      const current = paths.find((r2) => r2.active);
      if (!current) continue;
      for (const s of [item.slug, ...paths.map((x) => x.slug)])
        if (s !== current.slug)
          aliases.set("/product/" + s + "/", "/product/" + current.slug + "/");
      item.slug = current.slug;
    }
    const resolvePath = /* @__PURE__ */ __name((x) => aliases.get(x) || x, "resolvePath");
    ps.flags = flags(env, u);
    for (const x of ps) {
      x.retail = !!(ps.flags.retail && x.available && x.checked && x.price);
      x.offerEligible = x.retail && ps.flags.live && env.SEARCH_OFFERS_APPROVED === "true";
    }
    ps.meta = {};
    ps.articles = [];
    for (const x of data.pages || [])
      if (x.kind === "article")
        ps.articles.push({
          ...x.data,
          slug: x.id.split("/")[2],
          updated: x.updated
        });
    const valid = new Set(
      routes2(ps).map((path2) => path2 === "/" ? path2 : path2 + "/")
    );
    for (const a of ps.articles)
      a.links = a.links.map(resolvePath).filter((l) => valid.has(l));
    const here = p === "/" ? "/" : p + "/";
    const redirected = resolvePath(here.replace(/^\/produk\//, "/product/"));
    if (redirected !== here && valid.has(redirected))
      return Response.redirect(u.origin + redirected + u.search, 308);
    for (const x of data.pages || []) {
      if (x.kind === "seo") {
        x.id = resolvePath(x.id);
        if (x.data.canonical) x.data.canonical = resolvePath(x.data.canonical);
      }
      if (x.kind === "redirect") x.data.target = resolvePath(x.data.target);
      if (x.kind === "seo" && valid.has(x.id) && (!x.data.canonical || valid.has(x.data.canonical)))
        ps.meta[x.id] = x.data;
      if (x.kind === "redirect" && x.id === here && !valid.has(here) && !privatePaths.includes(p) && valid.has(x.data.target))
        return Response.redirect(u.origin + x.data.target, 308);
    }
    for (const [k, v] of Object.entries(ps.meta))
      if (v.canonical && v.canonical !== k && (ps.meta[v.canonical]?.canonical || ps.meta[v.canonical]?.noindex))
        delete v.canonical;
    const alias = here.replace(/^\/produk\//, "/product/").replace(/^\/koleksi\//, "/collections/");
    if (alias !== here && valid.has(alias))
      return Response.redirect(u.origin + alias + u.search, 308);
    if (!Array.isArray(ps)) throw Error();
    if (p === "/sitemap.xml")
      return new Response(extend(sitemap(ps), models), {
        headers: { ...security, "Content-Type": "application/xml" }
      });
    let html = isGlobal ? globalPage(p + "/", models) : render(p, ps);
    if (html && !isGlobal && models.length) html = nav2(html);
    if (!html)
      return new Response(
        layout(
          "404",
          '<section class="page"><h1>404.</h1><a href="/collections/">Lihat koleksi</a></section>',
          "/404",
          { noindex: true }
        ),
        { status: 404, headers: security }
      );
    if (p !== "/" && u.pathname !== p + "/") {
      u.pathname = p + "/";
      return Response.redirect(u.href, 308);
    }
    if (html.includes('name="robots" content="noindex'))
      security["X-Robots-Tag"] = "noindex, nofollow";
    if (/^[\w-]{10,160}$/.test(env.SEARCH_CONSOLE_VERIFICATION || ""))
      html = html.replace(
        "</head>",
        '<meta name="google-site-verification" content="' + env.SEARCH_CONSOLE_VERIFICATION + '"></head>'
      );
    return new Response(request.method === "HEAD" ? null : html, {
      headers: security
    });
  } catch {
    return json({ error: "Catalogue unavailable" }, 503);
  }
}
__name(onRequest, "onRequest");

// ../.wrangler/tmp/pages-suuWoe/functionsRoutes-0.2585001538667402.mjs
var routes = [
  {
    routePath: "/:path*",
    mountPath: "/",
    method: "",
    middlewares: [],
    modules: [onRequest]
  }
];

// ../node_modules/path-to-regexp/dist.es2015/index.js
function lexer(str) {
  var tokens = [];
  var i = 0;
  while (i < str.length) {
    var char = str[i];
    if (char === "*" || char === "+" || char === "?") {
      tokens.push({ type: "MODIFIER", index: i, value: str[i++] });
      continue;
    }
    if (char === "\\") {
      tokens.push({ type: "ESCAPED_CHAR", index: i++, value: str[i++] });
      continue;
    }
    if (char === "{") {
      tokens.push({ type: "OPEN", index: i, value: str[i++] });
      continue;
    }
    if (char === "}") {
      tokens.push({ type: "CLOSE", index: i, value: str[i++] });
      continue;
    }
    if (char === ":") {
      var name = "";
      var j = i + 1;
      while (j < str.length) {
        var code = str.charCodeAt(j);
        if (
          // `0-9`
          code >= 48 && code <= 57 || // `A-Z`
          code >= 65 && code <= 90 || // `a-z`
          code >= 97 && code <= 122 || // `_`
          code === 95
        ) {
          name += str[j++];
          continue;
        }
        break;
      }
      if (!name)
        throw new TypeError("Missing parameter name at ".concat(i));
      tokens.push({ type: "NAME", index: i, value: name });
      i = j;
      continue;
    }
    if (char === "(") {
      var count = 1;
      var pattern = "";
      var j = i + 1;
      if (str[j] === "?") {
        throw new TypeError('Pattern cannot start with "?" at '.concat(j));
      }
      while (j < str.length) {
        if (str[j] === "\\") {
          pattern += str[j++] + str[j++];
          continue;
        }
        if (str[j] === ")") {
          count--;
          if (count === 0) {
            j++;
            break;
          }
        } else if (str[j] === "(") {
          count++;
          if (str[j + 1] !== "?") {
            throw new TypeError("Capturing groups are not allowed at ".concat(j));
          }
        }
        pattern += str[j++];
      }
      if (count)
        throw new TypeError("Unbalanced pattern at ".concat(i));
      if (!pattern)
        throw new TypeError("Missing pattern at ".concat(i));
      tokens.push({ type: "PATTERN", index: i, value: pattern });
      i = j;
      continue;
    }
    tokens.push({ type: "CHAR", index: i, value: str[i++] });
  }
  tokens.push({ type: "END", index: i, value: "" });
  return tokens;
}
__name(lexer, "lexer");
function parse(str, options) {
  if (options === void 0) {
    options = {};
  }
  var tokens = lexer(str);
  var _a = options.prefixes, prefixes = _a === void 0 ? "./" : _a, _b = options.delimiter, delimiter = _b === void 0 ? "/#?" : _b;
  var result = [];
  var key = 0;
  var i = 0;
  var path2 = "";
  var tryConsume = /* @__PURE__ */ __name(function(type) {
    if (i < tokens.length && tokens[i].type === type)
      return tokens[i++].value;
  }, "tryConsume");
  var mustConsume = /* @__PURE__ */ __name(function(type) {
    var value2 = tryConsume(type);
    if (value2 !== void 0)
      return value2;
    var _a2 = tokens[i], nextType = _a2.type, index = _a2.index;
    throw new TypeError("Unexpected ".concat(nextType, " at ").concat(index, ", expected ").concat(type));
  }, "mustConsume");
  var consumeText = /* @__PURE__ */ __name(function() {
    var result2 = "";
    var value2;
    while (value2 = tryConsume("CHAR") || tryConsume("ESCAPED_CHAR")) {
      result2 += value2;
    }
    return result2;
  }, "consumeText");
  var isSafe = /* @__PURE__ */ __name(function(value2) {
    for (var _i = 0, delimiter_1 = delimiter; _i < delimiter_1.length; _i++) {
      var char2 = delimiter_1[_i];
      if (value2.indexOf(char2) > -1)
        return true;
    }
    return false;
  }, "isSafe");
  var safePattern = /* @__PURE__ */ __name(function(prefix2) {
    var prev = result[result.length - 1];
    var prevText = prefix2 || (prev && typeof prev === "string" ? prev : "");
    if (prev && !prevText) {
      throw new TypeError('Must have text between two parameters, missing text after "'.concat(prev.name, '"'));
    }
    if (!prevText || isSafe(prevText))
      return "[^".concat(escapeString(delimiter), "]+?");
    return "(?:(?!".concat(escapeString(prevText), ")[^").concat(escapeString(delimiter), "])+?");
  }, "safePattern");
  while (i < tokens.length) {
    var char = tryConsume("CHAR");
    var name = tryConsume("NAME");
    var pattern = tryConsume("PATTERN");
    if (name || pattern) {
      var prefix = char || "";
      if (prefixes.indexOf(prefix) === -1) {
        path2 += prefix;
        prefix = "";
      }
      if (path2) {
        result.push(path2);
        path2 = "";
      }
      result.push({
        name: name || key++,
        prefix,
        suffix: "",
        pattern: pattern || safePattern(prefix),
        modifier: tryConsume("MODIFIER") || ""
      });
      continue;
    }
    var value = char || tryConsume("ESCAPED_CHAR");
    if (value) {
      path2 += value;
      continue;
    }
    if (path2) {
      result.push(path2);
      path2 = "";
    }
    var open = tryConsume("OPEN");
    if (open) {
      var prefix = consumeText();
      var name_1 = tryConsume("NAME") || "";
      var pattern_1 = tryConsume("PATTERN") || "";
      var suffix = consumeText();
      mustConsume("CLOSE");
      result.push({
        name: name_1 || (pattern_1 ? key++ : ""),
        pattern: name_1 && !pattern_1 ? safePattern(prefix) : pattern_1,
        prefix,
        suffix,
        modifier: tryConsume("MODIFIER") || ""
      });
      continue;
    }
    mustConsume("END");
  }
  return result;
}
__name(parse, "parse");
function match(str, options) {
  var keys = [];
  var re = pathToRegexp(str, keys, options);
  return regexpToFunction(re, keys, options);
}
__name(match, "match");
function regexpToFunction(re, keys, options) {
  if (options === void 0) {
    options = {};
  }
  var _a = options.decode, decode = _a === void 0 ? function(x) {
    return x;
  } : _a;
  return function(pathname) {
    var m = re.exec(pathname);
    if (!m)
      return false;
    var path2 = m[0], index = m.index;
    var params = /* @__PURE__ */ Object.create(null);
    var _loop_1 = /* @__PURE__ */ __name(function(i2) {
      if (m[i2] === void 0)
        return "continue";
      var key = keys[i2 - 1];
      if (key.modifier === "*" || key.modifier === "+") {
        params[key.name] = m[i2].split(key.prefix + key.suffix).map(function(value) {
          return decode(value, key);
        });
      } else {
        params[key.name] = decode(m[i2], key);
      }
    }, "_loop_1");
    for (var i = 1; i < m.length; i++) {
      _loop_1(i);
    }
    return { path: path2, index, params };
  };
}
__name(regexpToFunction, "regexpToFunction");
function escapeString(str) {
  return str.replace(/([.+*?=^!:${}()[\]|/\\])/g, "\\$1");
}
__name(escapeString, "escapeString");
function flags2(options) {
  return options && options.sensitive ? "" : "i";
}
__name(flags2, "flags");
function regexpToRegexp(path2, keys) {
  if (!keys)
    return path2;
  var groupsRegex = /\((?:\?<(.*?)>)?(?!\?)/g;
  var index = 0;
  var execResult = groupsRegex.exec(path2.source);
  while (execResult) {
    keys.push({
      // Use parenthesized substring match if available, index otherwise
      name: execResult[1] || index++,
      prefix: "",
      suffix: "",
      modifier: "",
      pattern: ""
    });
    execResult = groupsRegex.exec(path2.source);
  }
  return path2;
}
__name(regexpToRegexp, "regexpToRegexp");
function arrayToRegexp(paths, keys, options) {
  var parts = paths.map(function(path2) {
    return pathToRegexp(path2, keys, options).source;
  });
  return new RegExp("(?:".concat(parts.join("|"), ")"), flags2(options));
}
__name(arrayToRegexp, "arrayToRegexp");
function stringToRegexp(path2, keys, options) {
  return tokensToRegexp(parse(path2, options), keys, options);
}
__name(stringToRegexp, "stringToRegexp");
function tokensToRegexp(tokens, keys, options) {
  if (options === void 0) {
    options = {};
  }
  var _a = options.strict, strict = _a === void 0 ? false : _a, _b = options.start, start = _b === void 0 ? true : _b, _c = options.end, end = _c === void 0 ? true : _c, _d = options.encode, encode = _d === void 0 ? function(x) {
    return x;
  } : _d, _e = options.delimiter, delimiter = _e === void 0 ? "/#?" : _e, _f = options.endsWith, endsWith = _f === void 0 ? "" : _f;
  var endsWithRe = "[".concat(escapeString(endsWith), "]|$");
  var delimiterRe = "[".concat(escapeString(delimiter), "]");
  var route2 = start ? "^" : "";
  for (var _i = 0, tokens_1 = tokens; _i < tokens_1.length; _i++) {
    var token = tokens_1[_i];
    if (typeof token === "string") {
      route2 += escapeString(encode(token));
    } else {
      var prefix = escapeString(encode(token.prefix));
      var suffix = escapeString(encode(token.suffix));
      if (token.pattern) {
        if (keys)
          keys.push(token);
        if (prefix || suffix) {
          if (token.modifier === "+" || token.modifier === "*") {
            var mod = token.modifier === "*" ? "?" : "";
            route2 += "(?:".concat(prefix, "((?:").concat(token.pattern, ")(?:").concat(suffix).concat(prefix, "(?:").concat(token.pattern, "))*)").concat(suffix, ")").concat(mod);
          } else {
            route2 += "(?:".concat(prefix, "(").concat(token.pattern, ")").concat(suffix, ")").concat(token.modifier);
          }
        } else {
          if (token.modifier === "+" || token.modifier === "*") {
            throw new TypeError('Can not repeat "'.concat(token.name, '" without a prefix and suffix'));
          }
          route2 += "(".concat(token.pattern, ")").concat(token.modifier);
        }
      } else {
        route2 += "(?:".concat(prefix).concat(suffix, ")").concat(token.modifier);
      }
    }
  }
  if (end) {
    if (!strict)
      route2 += "".concat(delimiterRe, "?");
    route2 += !options.endsWith ? "$" : "(?=".concat(endsWithRe, ")");
  } else {
    var endToken = tokens[tokens.length - 1];
    var isEndDelimited = typeof endToken === "string" ? delimiterRe.indexOf(endToken[endToken.length - 1]) > -1 : endToken === void 0;
    if (!strict) {
      route2 += "(?:".concat(delimiterRe, "(?=").concat(endsWithRe, "))?");
    }
    if (!isEndDelimited) {
      route2 += "(?=".concat(delimiterRe, "|").concat(endsWithRe, ")");
    }
  }
  return new RegExp(route2, flags2(options));
}
__name(tokensToRegexp, "tokensToRegexp");
function pathToRegexp(path2, keys, options) {
  if (path2 instanceof RegExp)
    return regexpToRegexp(path2, keys);
  if (Array.isArray(path2))
    return arrayToRegexp(path2, keys, options);
  return stringToRegexp(path2, keys, options);
}
__name(pathToRegexp, "pathToRegexp");

// ../node_modules/wrangler/templates/pages-template-worker.ts
var escapeRegex = /[.+?^${}()|[\]\\]/g;
function getOriginalPathPrefix(requestPath, normalizedPrefix) {
  let end = 0;
  for (let index = 0; index < normalizedPrefix.length; index++) {
    end++;
    if (normalizedPrefix[index] === "/") {
      while (requestPath[end] === "/") {
        end++;
      }
    }
  }
  return requestPath.slice(0, end);
}
__name(getOriginalPathPrefix, "getOriginalPathPrefix");
function* executeRequest(request) {
  const requestPath = new URL(request.url).pathname;
  const normalizedRequestPath = requestPath.replace(/\/+/g, "/");
  for (const route2 of [...routes].reverse()) {
    if (route2.method && route2.method !== request.method) {
      continue;
    }
    const routeMatcher = match(route2.routePath.replace(escapeRegex, "\\$&"), {
      end: false
    });
    const mountMatcher = match(route2.mountPath.replace(escapeRegex, "\\$&"), {
      end: false
    });
    const matchResult = routeMatcher(requestPath) || routeMatcher(normalizedRequestPath);
    const originalMountMatch = mountMatcher(requestPath);
    const mountMatchResult = originalMountMatch || mountMatcher(normalizedRequestPath);
    if (matchResult && mountMatchResult) {
      const path2 = originalMountMatch ? originalMountMatch.path : getOriginalPathPrefix(requestPath, mountMatchResult.path);
      for (const handler of route2.middlewares.flat()) {
        yield {
          handler,
          params: matchResult.params,
          path: path2
        };
      }
    }
  }
  for (const route2 of routes) {
    if (route2.method && route2.method !== request.method) {
      continue;
    }
    const routeMatcher = match(route2.routePath.replace(escapeRegex, "\\$&"), {
      end: true
    });
    const mountMatcher = match(route2.mountPath.replace(escapeRegex, "\\$&"), {
      end: false
    });
    const matchResult = routeMatcher(requestPath);
    const mountMatchResult = mountMatcher(requestPath);
    if (matchResult && mountMatchResult && route2.modules.length) {
      for (const handler of route2.modules.flat()) {
        yield {
          handler,
          params: matchResult.params,
          path: matchResult.path
        };
      }
      break;
    }
  }
}
__name(executeRequest, "executeRequest");
var pages_template_worker_default = {
  async fetch(originalRequest, env, workerContext) {
    let request = originalRequest;
    const handlerIterator = executeRequest(request);
    let data = {};
    let isFailOpen = false;
    const next = /* @__PURE__ */ __name(async (input, init) => {
      if (input !== void 0) {
        let url = input;
        if (typeof input === "string") {
          url = new URL(input, request.url).toString();
        }
        request = new Request(url, init);
      }
      const result = handlerIterator.next();
      if (result.done === false) {
        const { handler, params, path: path2 } = result.value;
        const context = {
          request: new Request(request.clone()),
          functionPath: path2,
          next,
          params,
          get data() {
            return data;
          },
          set data(value) {
            if (typeof value !== "object" || value === null) {
              throw new Error("context.data must be an object");
            }
            data = value;
          },
          env,
          waitUntil: workerContext.waitUntil.bind(workerContext),
          passThroughOnException: /* @__PURE__ */ __name(() => {
            isFailOpen = true;
          }, "passThroughOnException")
        };
        const response = await handler(context);
        if (!(response instanceof Response)) {
          throw new Error("Your Pages function should return a Response");
        }
        return cloneResponse(response);
      } else if ("ASSETS") {
        const response = await env["ASSETS"].fetch(request);
        return cloneResponse(response);
      } else {
        const response = await fetch(request);
        return cloneResponse(response);
      }
    }, "next");
    try {
      return await next();
    } catch (error) {
      if (isFailOpen) {
        const response = await env["ASSETS"].fetch(request);
        return cloneResponse(response);
      }
      throw error;
    }
  }
};
var cloneResponse = /* @__PURE__ */ __name((response) => (
  // https://fetch.spec.whatwg.org/#null-body-status
  new Response(
    [101, 204, 205, 304].includes(response.status) ? null : response.body,
    response
  )
), "cloneResponse");
export {
  pages_template_worker_default as default
};
