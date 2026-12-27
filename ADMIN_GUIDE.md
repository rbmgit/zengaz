# Panduan admin ZENGAZ V3

## Sebelum mulai

Buka START.html untuk belajar. Demo menampilkan data awal dan menghapus perubahan saat berpindah halaman atau memuat ulang. Sesi opname, unggahan, akun dan audit produksi memerlukan koneksi. Untuk penggunaan operasional masuk ke /admin/ pada lingkungan yang dikonfigurasi. Di ponsel ketuk Menu + untuk navigasi dan keluar.

| Peran | Pekerjaan |
|---|---|
| OWNER | Semua modul, pembuatan SKU, harga, persetujuan, pembalikan, pengguna, gudang dan visibilitas stok |
| CATALOGUE_ADMIN | Edit produk yang sudah ada, koleksi dan media. Tidak dapat mengubah angka harga maupun persetujuan harga. |
| WAREHOUSE_OPERATOR | Baca produk, mutasi operasional dan pengajuan opname |
| B2B_ADMIN | Permintaan kemitraan, status, catatan, tanggal tindak lanjut dan ekspor |
| READ_ONLY | Produk, koleksi, saldo, riwayat dan ringkasan cakupan katalog |

## Produk dan harga

1. Cari SKU atau nama. Filter status dan koleksi. Daftar menampilkan 10 produk per halaman. Pemilik membuat SKU permanen dengan format ZG- atau CL- diikuti minimal empat angka. Simpan sebagai draft. Periksa slug yang dibentuk dari nama awal. Mengganti nama tidak mengganti URL.
2. Masukkan deskripsi, ambang stok, judul SEO dan deskripsi SEO. Spesifikasi menerima objek JSON datar, misalnya `{}` bila belum ada data. Status verified memerlukan model, halaman sumber dan catatan. Periksa bukti supplier sebelum menerbitkan data. Model kandidat tetap internal.
3. Di Media, unggah PNG, JPEG atau WebP hingga 8 MB. Gunakan latar yang sesuai, simpan master terpisah. Sistem membuat turunan WebP berukuran maksimal 1600 px dan 2 MB. Tombol Geser memindahkan foto satu posisi ke depan. Foto pertama tampil sebagai sampul. Minimal satu foto untuk status published. Gunakan archived agar riwayat tetap utuh.
4. Pemilik mengubah harga dan mengisi alasan. Perubahan angka mengembalikan status ke preliminary. Buka kembali setelah verifikasi untuk memilih approved. Cek riwayat 200 perubahan terbaru. Jika muncul Stale product, muat ulang dan bandingkan ulang.
5. Tambahkan nama koleksi di Koleksi. Untuk memindah produk, centang beberapa baris, pilih Edit terpilih, periksa selisih dan tulis alasan. Koleksi kosong tidak muncul di katalog. Nama yang menghasilkan slug duplikat ditolak.
6. Ekspor daftar terfilter sebagai CSV. Untuk impor gunakan UTF-8, pemisah koma, header sku dan minimal satu kolom name, collection, price atau status. Gunakan bilangan rupiah tanpa pemisah. Satu baris per SKU yang sudah ada. Batas 120 KB dan 200 baris. Hapus kolom yang tidak ingin diubah. Periksa seluruh perbedaan sebelum menerapkan. Satu kesalahan database membatalkan satu batch. Ekspor diperlakukan sebagai data teks untuk mengurangi risiko formula spreadsheet.

## Persediaan

- Tambahkan gudang jika diperlukan. Pilih gudang lalu catat opening berdasarkan hitungan layak jual, termasuk nol jika sudah dihitung. Tanpa saldo berarti belum diketahui. Fisik = layak jual + rusak. Tersedia = layak jual − reservasi. Ambang berlaku per SKU. Ringkasan menghitung total gudang yang sudah tercatat.
- incoming dan customer_return menambah stok layak jual. outgoing dan supplier_return menguranginya. reserve menahan unit, release melepaskan, fulfill mengurangi stok dan reservasi. Reservasi bersifat agregat. Catat referensi untuk rekonsiliasi. damage memindahkan unit ke rusak. adjustment adalah selisih bertanda dengan alasan. transfer memerlukan saldo awal kedua gudang.
- Opname memakai jumlah layak jual termasuk unit reservasi. Masukkan satu pasangan SKU,jumlah per baris. Cocokkan fisik rusak secara terpisah. Operator mengajukan, pemilik lain menyetujui atau menolak. Jika stok berubah sejak pengajuan, tolak sesi dan hitung lagi. Persetujuan menghasilkan mutasi per SKU dalam satu transaksi.
- Cek Mutasi stok, 200 baris per halaman. Pembalikan hanya untuk mutasi terakhir yang memenuhi syarat pada gudang terkait. Saldo awal dan pembalikan tidak bisa dibalik. Tulis alasan dan cek ID referensinya. Jika mutasi lebih baru sudah ada, rekonsiliasi bersama pemilik. Jangan menghapus baris. Bila jaringan terputus, periksa riwayat sebelum membuka formulir baru.

## Pengaturan dan data

Buat akun di Supabase Auth lalu tetapkan UUID melalui Pengguna. REVOKE menghapus peran aplikasi. Hapus juga sesi lewat penyedia autentikasi bila akses harus segera dicabut. Pemilik tidak boleh mencabut dirinya sendiri. Tampilan stok publik awal none. Ubah ke status atau exact hanya setelah semua gudang terkait diverifikasi. Analitik hanya menghitung cakupan katalog. File CSV kemitraan berisi data pribadi, batasi akses, penyimpanan dan masa retensinya. Audit log merekam tindakan dan kunci catatan, bukan salinan lengkap sebelum dan sesudah setiap edit.
