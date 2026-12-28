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
