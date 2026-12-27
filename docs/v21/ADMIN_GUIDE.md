# Panduan admin

1. Preview: buka `previews/admin-preview.html`; label demonstrasi menjelaskan perubahan sementara. Untuk staging, masuk `/admin/` dengan akun Supabase yang sudah diberi peran.
2. Produk > cari SKU/nama > Edit. Ubah nama internal, kategori, deskripsi, status, harga (owner), dan status verifikasi. Perubahan harga wajib alasan. Model verified perlu nama, halaman referensi dan catatan. Jangan verifikasi sebelum konfirmasi pemasok. Untuk produk baru owner membuat draf dahulu, kemudian unggah foto, baru publish. Archive alih-alih hapus.
3. Media > unggah foto WebP derivative (live only). Saat ini upload menyimpan versi maksimum 800px, belum menyimpan original baru dan belum ada reordering/replacement UI. Foto sumber ZIP lama tetap tersedia.
4. Persediaan > Mutasi stok. Owner mencatat opening balance (termasuk nol aktual), adjustment dan stocktake. Operator mencatat transaksi masuk/keluar, reservasi/release/fulfill, retur, damage atau transfer. Tujuan transfer harus sudah punya saldo pembukaan. Histori tidak diedit; koreksi lewat transaksi baru.
5. Kemitraan > buka inquiry, ubah status, catatan dan tanggal follow-up. Aktif hanya saat backend B2B dikonfigurasi. User role assignment lewat Supabase dashboard/SQL. Pengaturan stok publik: none/status/exact. Audit log hanya owner. Analitik belum terhubung.
6. Ekspor CSV produk, persediaan, mutasi tersedia. Impor CSV, bulk editing dan manajemen pengguna dari UI belum tersedia.
