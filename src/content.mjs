import { esc, slug } from "./format.mjs";
const notes =
  `Astronaut hijau|Garis hijau membingkai helm astronaut. Titik merah dan kuning mengisi ruang hitam di sekelilingnya.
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
Mata hijau|Tiga mata tersusun vertikal di atas badan hijau terang. Aksen biru pada bagian kepala mengulang warna garis di sekitar mata.`
    .split("\n")
    .map((s) => s.split("|"));
export function display(p) {
  const n = Number(p.sku.slice(3)),
    pair = notes[n - 1],
    original =
      pair &&
      p.images.length === 2 &&
      p.images.every(
        (i) =>
          Number(i.src.match(/products\/(\d+)\.webp$/)?.[1]) >= 2 * n - 1 &&
          Number(i.src.match(/products\/(\d+)\.webp$/)?.[1]) <= 2 * n,
      );
  const ok = p.checked === true;
  const price =
    (ok || p.owner_retail) && p.price_status === "approved" && p.price > 0
      ? p.price
      : null;
  return {
    ...p,
    price,
    stock: ok ? p.stock : null,
    name: ok || p.owner_retail ? p.name : original ? pair[0] : p.sku,
    description:
      ok &&
      p.description &&
      !/sementara|^Varian |indikatif/i.test(p.description)
        ? p.description
        : original
          ? pair[1]
          : "Lihat foto dan gunakan kode " + p.sku + " saat menghubungi kami.",
    indexable: !!(ok || original),
    seo_title: ok ? p.seo_title : null,
    seo_description: ok ? p.seo_description : null,
    images: p.images.map((i) => ({
      ...i,
      src: original
        ? i.src.replace(/(\d+)\.webp$/, "zengaz-" + slug(pair[0]) + "-$1.webp")
        : i.src,
    })),
  };
}
export const collections = {
  Graphic:
    "Potret, pola berulang, atau satu pemandangan kecil? Lihat bagaimana ilustrasi berubah saat garis tutup memisahkan dua bagian gambar.",
  Shark:
    "Empat warna, satu ciri khas. Garis tutup menjadi rahang hiu. Bandingkan kontras gigi putih pada dasar sian, merah, putih dan hitam.",
  Slim: "Pada bidang yang sempit, arah garis terasa lebih kuat. Bandingkan ritme mendatar pada motif kucing dengan garis bersudut pada labirin.",
  "Metal & Texture":
    "Dari perak berbintik hingga gradasi limau, kelompok ini menonjolkan tampilan permukaan. Perbesar foto untuk membandingkan pola halus dan perubahan warna.",
  "CLIC by ZENGAZ":
    "Kenali CLIC dari tiga ilustrasi mata di atas warna hijau terang. Foto kedua memperlihatkan posisi bagian kepala dari sudut berbeda.",
};
export const guides = [
  {
    slug: "merawat-desain",
    title: "Menjaga motif korek saat disimpan",
    description:
      "Cara memisahkan koleksi dari benda yang menggores, mendokumentasikan kondisi motif, dan memeriksa petunjuk pada kemasan.",
    links: ["/safety/", "/panduan/membaca-motif/"],
    body: `Mulai dari sisi yang paling sering bergesekan. Kalau kunci atau uang logam menyentuh permukaan bergambar, pisahkan benda-benda itu sebelum menyimpan koleksi. Simpan kemasan asli bersama kode desain agar petunjuk modelnya mudah ditemukan.

Untuk mencatat kondisi awal, foto kedua sisi di bawah cahaya tidak langsung. Ambil satu foto tambahan di dekat sambungan tutup. Saat membandingkan foto, gunakan arah cahaya yang sama. Pada pola perak dan gradasi, pantulan cahaya bisa menyerupai perubahan warna.

Jangan menyimpulkan bahan pelapis dari foto katalog. Sebelum memakai cairan pembersih, cek petunjuk produsen untuk model tersebut. Jika petunjuk tidak tersedia, jangan bereksperimen dengan pelarut atau bahan abrasif. Hindari panas dan simpan jauh dari jangkauan anak-anak.`,
  },
  {
    slug: "membaca-motif",
    title: "Bagaimana motif berubah saat tutup dibuka?",
    description:
      "Bandingkan mulut hiu, helm astronaut dan langit kota melalui dua foto dari setiap desain korek ZENGAZ.",
    links: ["/collections/shark/", "/collections/graphic/"],
    body: `Garis sambungan bisa menjadi bagian dari ilustrasi. Mulailah dengan Shark Cyan. Dalam posisi tertutup, kedua baris gigi hampir bertemu. Ganti foto dan perhatikan bagaimana bagian atas mulut bergerak bersama tutup. Bandingkan dengan Shark White untuk melihat perbedaan kontras di tepi gigi.

Pada Blue Astronaut, pusat gambar berada di badan. Garis di belakang helm justru berlanjut ke tutup. Pada City Sunset, garis sambungan melewati langit, sehingga cakrawala dan matahari tetap terlihat bersama.

Saat membandingkan dua desain, lihat dahulu bentuk besarnya pada kartu kecil. Kemudian buka detail dan perbesar bagian yang bertemu dengan garis tutup. Simpan tautan desain agar pilihan warna dan kode produknya tetap berpasangan.`,
  },
  {
    slug: "permintaan-grosir",
    title: "Cara menyusun permintaan harga untuk toko",
    description:
      "Siapkan daftar motif, jumlah per desain dan tujuan pengiriman agar penawaran grosir ZENGAZ mudah dibandingkan.",
    links: ["/partnership/", "/collections/"],
    body: `Catat kode di bawah nama setiap desain. Dua motif hiu dengan warna berbeda memiliki kode berbeda. Tuliskan jumlah per warna agar tim dapat memeriksa setiap baris secara terpisah.

Pilih Minta penawaran grosir di halaman produk. Kembali ke koleksi untuk menambah desain lain. Sebelum mengirim daftar, periksa nama toko, kontak penanggung jawab dan tujuan. Sebutkan jika pilihan warna tertentu tidak boleh diganti.

Saat menerima penawaran, periksa jumlah minimum per desain, harga satuan, potongan, masa berlaku dan biaya yang termasuk. Minta konfirmasi tertulis tentang rute pengiriman sebelum menyepakati pesanan. Jangan mengirim data kartu atau kode pembayaran melalui pesan.`,
  },
  {
    slug: "sejarah-zengaz",
    title: "Sejarah ZENGAZ: membaca rekam jejak yang tersedia",
    description:
      "Pisahkan catatan merek publik, pernyataan resmi global dan informasi yang belum terverifikasi sebelum menulis sejarah ZENGAZ.",
    links: ["/about/", "/panduan/"],
    source: "https://furm.com/trademarks/zengaz-86289636",
    body: `Riwayat ZENGAZ yang dapat diverifikasi publik perlu dibaca sebagai rekam jejak sumber, bukan sebagai cerita pendiri yang belum dikonfirmasi. Catatan merek publik untuk ZENGAZ dengan serial 86289636 menunjukkan pengajuan pada 22 Mei 2014 dan pendaftaran pada 22 September 2015. Catatan tersebut juga menampilkan riwayat entitas yang terkait dengan dokumen merek.

Sumber publik yang tersedia belum memberi dasar yang cukup untuk menyimpulkan nama pendiri, lokasi pendirian, negara manufaktur, atau struktur perusahaan di Indonesia. Situs regional ZENGAZ dan situs global dapat digunakan untuk membaca katalog dan bahasa merek, tetapi klaim sejarah tetap harus diberi atribusi, tanggal, dan cakupan geografis.

Karena itu, halaman ini membedakan tiga lapisan: fakta dokumen merek, pernyataan resmi dari situs global, dan informasi yang masih menunggu sumber primer. Jangan mengubah informasi yang belum terverifikasi menjadi klaim korporat atau lokal.`,
  },
  {
    slug: "zengaz-worldwide",
    title: "ZENGAZ Worldwide dan jejak internasional",
    description:
      "Memahami pernyataan jangkauan global ZENGAZ tanpa mengubah materi pemasaran menjadi klaim distribusi Indonesia.",
    links: ["/about/", "/contact/"],
    source: "https://zengaz.com/",
    body: `Situs global ZENGAZ memuat pernyataan mengenai aktivitas internasional, jumlah desain, kolaborasi dan jangkauan geografis. Angka seperti lebih dari 70 negara, enam benua, lebih dari 1.000 desain dan lebih dari 100 kolaborasi harus dibaca sebagai pernyataan resmi merek global pada sumber dan waktu yang dirujuk.

Pernyataan global tidak otomatis membuktikan ketersediaan produk di Indonesia, status distributor, cakupan garansi, stok, atau hak eksklusif penjualan lokal. Untuk pertanyaan tersebut, gunakan informasi yang diterbitkan oleh ZENGAZ Indonesia dan konfirmasi melalui kanal kontak yang tersedia.

Halaman ini memakai istilah ZENGAZ Worldwide untuk membedakan referensi global dari katalog komersial Indonesia. Produk global yang belum dipetakan secara resmi tetap berada di bagian referensi, bukan di keranjang atau inventori lokal.`,
  },
  {
    slug: "filosofi-desain",
    title: "Filosofi desain ZENGAZ: motif sebagai identitas",
    description:
      "Panduan membaca desain ZENGAZ melalui komposisi, sambungan tutup dan bahasa visual yang terlihat pada katalog.",
    links: ["/collections/", "/lookbook/"],
    source: "https://zengaz.com/pages/range",
    body: `Situs global ZENGAZ menempatkan desain dan pilihan koleksi sebagai bagian penting dari identitas produknya. Di katalog Indonesia, pendekatan tersebut paling mudah dibaca melalui dua foto: satu saat tutup tertutup dan satu saat tutup terbuka.

Perhatikan garis sambungan, arah pola, kontras warna dan elemen yang berpindah ke tutup. Pada Graphic, ilustrasi dapat dibaca sebagai satu bidang. Pada Shark, sambungan tutup membantu membentuk kesan rahang. Pengamatan ini menjelaskan tampilan desain tanpa mengklaim bahan, proses cetak, atau spesifikasi teknis yang tidak tercantum.

Gunakan nama, SKU, koleksi dan pasangan foto secara bersamaan ketika menyimpan atau membagikan sebuah desain. Motif adalah penanda visual; identitas model tetap membutuhkan rujukan resmi.`,
  },
  {
    slug: "inovasi-teknologi",
    title: "Inovasi dan teknologi: apa yang boleh disimpulkan",
    description:
      "Membedakan keluarga produk global dan atribut yang benar-benar terverifikasi dari data komersial Indonesia.",
    links: ["/collections/", "/safety/"],
    source: "https://zengaz.com/pages/range",
    body: `Halaman range resmi ZENGAZ mengelompokkan produk global ke dalam keluarga seperti Jet Lighters, Jet Torches dan gas refill. Pengelompokan tersebut berguna sebagai referensi, tetapi tidak boleh dipakai untuk menebak model setiap produk Indonesia.

Atribut seperti dapat diisi ulang, jenis api atau konstruksi hanya boleh ditulis pada halaman produk bila sumber resmi untuk model tersebut menyatakannya secara jelas. Tiga puluh tujuh produk lokal dipertahankan dengan nama, harga, foto dan status verifikasi yang ada. Kandidat model tidak diperlakukan sebagai model resmi.

Untuk penggunaan sehari-hari, ikuti petunjuk pada kemasan dan halaman keselamatan. Jangan membongkar, memodifikasi, mengisi ulang, atau menyimpulkan kemampuan produk hanya dari bentuk foto.`,
  },
  {
    slug: "koleksi-desain",
    title: "Koleksi desain ZENGAZ Indonesia",
    description:
      "Kenali lima kelompok katalog Indonesia dan gunakan foto berpasangan untuk membandingkan motif secara akurat.",
    links: ["/collections/", "/panduan/membaca-motif/"],
    source: "https://zengaz.id/collections/",
    body: `Katalog ZENGAZ Indonesia saat ini mengelompokkan desain ke dalam Graphic, Shark, Slim, Metal & Texture dan CLIC by ZENGAZ. Kelompok tersebut adalah taksonomi katalog Indonesia yang membantu pencarian dan perbandingan; kelompok ini tidak otomatis sama dengan keluarga produk global.

Graphic menampilkan ilustrasi, potret dan pola. Shark menonjolkan empat variasi motif hiu. Slim berisi desain pada bidang yang lebih sempit. Metal & Texture memperlihatkan permukaan bertekstur atau perubahan warna. CLIC by ZENGAZ dipisahkan sebagai satu kelompok lokal karena identitas desainnya tercatat demikian di katalog.

Gunakan halaman koleksi untuk memeriksa nama, SKU, harga ritel yang disetujui dan foto. Ketersediaan online atau detail model tidak boleh diasumsikan dari nama koleksi saja.`,
  },
  {
    slug: "identifikasi-model",
    title: "Cara mengidentifikasi model ZENGAZ",
    description:
      "Langkah praktis mencocokkan SKU, foto, koleksi dan rujukan resmi tanpa memaksakan padanan model yang belum dikonfirmasi.",
    links: ["/collections/", "/contact/"],
    source: "https://zengaz.id/collections/",
    body: `Mulai dari SKU yang tampil di halaman produk dan cocokkan dengan kode pada kemasan. Setelah itu, bandingkan kedua foto: bentuk badan, posisi sambungan tutup, warna, motif dan detail pada bagian atas. Nama desain dan koleksi membantu pencarian, tetapi bukan pengganti kode.

Jika model resmi tercatat dan status verifikasinya sudah jelas, gunakan model tersebut. Jika data hanya menyebut kandidat, pertahankan sebagai kandidat. Kemiripan visual dengan halaman global tidak cukup untuk mengubah identitas, spesifikasi, harga atau ketersediaan produk Indonesia.

Saat menghubungi ZENGAZ Indonesia, kirim nama desain, SKU, koleksi dan foto yang relevan. Jangan mengirim data kartu, kode pembayaran atau dokumen identitas melalui pesan katalog.`,
  },
  {
    slug: "kolaborasi-internasional",
    title: "Kolaborasi internasional dan standar pembuktian",
    description:
      "Cara membaca referensi kolaborasi ZENGAZ secara hati-hati tanpa menyimpulkan eksklusivitas atau hubungan dagang lokal.",
    links: ["/about/", "/partnership/"],
    source: "https://zengaz.com/pages/wholesale",
    body: `Situs global ZENGAZ menyediakan rujukan koleksi dan kanal wholesale untuk konteks internasional. Nama kolaborator, lisensi, periode kampanye dan wilayah penjualan harus dikonfirmasi dari halaman resmi yang menyebutkannya secara langsung.

Sebuah logo, gambar produk atau penyebutan di katalog tidak dengan sendirinya membuktikan eksklusivitas, distributor resmi di Indonesia, hak penggunaan merek, atau keberlanjutan kerja sama. Karena itu, halaman Indonesia hanya menyebut kolaborasi ketika sumber primer, tanggal dan cakupan geografisnya dapat ditunjukkan.

Untuk calon mitra toko, fokuskan permintaan pada SKU, jumlah, tujuan pengiriman dan ketentuan penawaran. Jangan menjanjikan hak eksklusif atau ketersediaan produk global sebelum ada konfirmasi tertulis.`,
  },
  {
    slug: "sustainability-zengaz",
    title: "Sustainability ZENGAZ: klaim dan batas bukti",
    description:
      "Membedakan atribut produk yang dapat mengurangi pemakaian sekali pakai dari klaim sustainability yang memerlukan bukti program.",
    links: ["/safety/", "/contact/"],
    source: "https://zengaz.eu/",
    body: `Atribut seperti dapat diisi ulang hanya boleh diterapkan pada model yang menyatakannya secara resmi. Secara prinsip, produk yang dapat diisi ulang dapat mengurangi kebutuhan membuang unit sekali pakai, tetapi hubungan tersebut bukan sertifikasi lingkungan dan bukan bukti program sustainability perusahaan.

Sumber publik yang dibuka untuk proyek ini belum cukup untuk menerbitkan klaim tentang target emisi, material daur ulang, sertifikasi, program penanaman pohon, atau dampak terukur ZENGAZ Indonesia. Jika sumber baru tersedia, catat URL, tanggal, pemilik klaim dan wilayah program sebelum memasukkannya ke halaman publik.

Di sisi pengguna, simpan produk dengan aman, ikuti petunjuk model dan jangan mengisi ulang produk yang tidak dinyatakan dapat diisi ulang. Keselamatan penggunaan tetap lebih penting daripada asumsi ramah lingkungan.`,
  },
];
export function article(a) {
  return (
    '<article class="prose"><p class="eyebrow">Panduan ZENGAZ</p><h1>' +
    esc(a.title) +
    "</h1>" +
    (a.image
      ? '<img width="640" height="640" src="' +
        esc(a.image) +
        '" alt="' +
        esc(a.alt) +
        '">'
      : "") +
    (a.author ? "<small>" + esc(a.author) + "</small>" : "") +
    (a.updated ? "<time> · " + esc(a.updated.slice(0, 10)) + "</time>" : "") +
    a.body
      .split(/\n+/)
      .filter(Boolean)
      .map((t) => "<p>" + esc(t) + "</p>")
      .join("") +
    "<h2>Baca juga</h2>" +
    a.links
      .map(
        (l) =>
          '<p><a href="' +
          esc(l) +
          '">' +
          esc(
            {
              "/collections/": "Semua desain",
              "/safety/": "Keselamatan produk",
              "/panduan/membaca-motif/": "Cara membaca motif",
              "/collections/shark/": "Koleksi Shark",
              "/collections/graphic/": "Koleksi Graphic",
              "/partnership/": "Kemitraan untuk toko",
            }[l] ||
              l.split("/").filter(Boolean).join(" · ").replaceAll("-", " "),
          ) +
          " ↗</a></p>",
      )
      .join("") +
    (a.source
      ? '<a href="' + esc(a.source) + '">Sumber rujukan ↗</a>'
      : '<p>Sumber · <a href="/collections/">Katalog foto ZENGAZ Indonesia</a></p>') +
    '<p><a href="/panduan/">Semua panduan</a></p></article>'
  );
}
