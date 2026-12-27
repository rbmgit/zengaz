# ZENGAZ Indonesia — static website

## Jalankan lokal
Jalankan `python -m http.server 8000` dari folder ini, lalu buka http://localhost:8000. File index.html menggunakan fetch untuk data JSON, sehingga harus dijalankan melalui HTTP. Preview HTML mandiri terpisah dapat dibuka langsung.

## Deploy
- Cloudflare Pages: pilih Workers & Pages → Create → Pages → Direct Upload, upload folder hasil ekstrak ZIP atau ZIP yang berisi index.html pada root. Tidak perlu build command.
- Netlify: drag folder hasil ekstrak ke Netlify Drop atau pilih deploy manual.
- Vercel: import repositori berisi file ini, framework Other, build command kosong, output directory root. Jangan gunakan subfolder yang tidak berisi index.html.
- Hubungkan domain zengaz.id melalui pengaturan Custom Domains. Konfirmasi DNS dan HTTPS sebelum publikasi.

## Kelola produk
Edit `data/products.json`; harga berupa angka Rupiah (tanpa titik). Nama desain sementara dan harga awal belum disetujui. `collection` adalah grup tampilan internal, bukan nama koleksi resmi. `modelCandidate` adalah rujukan bentuk visual dari katalog, BUKAN konfirmasi model. `model` diisi setelah verifikasi SKU dengan pemasok; `specifications` dapat ditambah sebagai array objek {"label":"Dimensi","value":"..."} setelah verifikasi. `data/product-mapping.csv` adalah laporan pemetaan untuk spreadsheet, bukan sumber data runtime; jika mengubah CSV, sinkronkan ke JSON.

## Audit sumber
- ZENGAZ.zip: 75 gambar, 1–74 berpasangan berdasarkan motif dan posisi tutup (37 desain; 36 ZENGAZ dan satu CLIC by ZENGAZ). 75.png sepenuhnya putih, tidak ditampilkan. Salinan WebP arsip tersedia. Foto dikrop proporsional dan dioptimasi tanpa membuat ulang produk; hero menggunakan cutout foto 5, 27, 63.
- Katalog 2026: nama model dan dimensi referensi, terutama halaman 10 (ZL12 Royal Jet), 18 (Signature), dan 35–36 (CLIC by ZENGAZ). Tidak tersedia kode SKU atau pemetaan desain persis untuk foto pengguna. Karena itu dimensi belum dipublikasikan per varian; model kandidat hanya rujukan visual. CLIC tidak diberi klaim teknologi jet spesifik tanpa verifikasi.
- Brand Profile: halaman 2 dan 5 menyebut 70+ negara; halaman 9 menjelaskan kelompok resmi; halaman 11 menjelaskan refillable dan windproof untuk jet lighter. Informasi tersebut disampaikan pada tingkat merek, bukan klaim semua produk.
- HTML sebelumnya: logo asli dan alamat email zengazindonesia@gmail.com diambil dari file. Instagram sesuai URL yang diberikan pengguna. Tidak ada konfirmasi independen bahwa email masih aktif.

## Sebelum go-live
Konfirmasi harga dan SKU, hak penggunaan aset, status kemitraan, kontak, aturan produk dan kebijakan privasi sesuai operasional/hosting aktual. Website tidak mengklaim distributor resmi, garansi lokal, sertifikasi lokal, stok, atau checkout. Kebijakan privasi adalah naskah awal yang perlu disesuaikan bila menambah analytics, formulir, atau fitur transaksi.
