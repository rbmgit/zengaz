# ZENGAZ Indonesia V6 • tinjauan internal
Versi aplikasi asal di package.json tetap 4.2.0. Ikuti catatan ini untuk V6. Dokumen lain merekam keputusan pada versi sebelumnya. ZIP memuat satu root. Ekstrak ke folder kosong. Simpan folder D:/GITHUB/zengaz saat ini dan commit lokal yang belum terkirim.

## Meninjau di Windows
Gunakan Node.js 24 dan npm sesuai lockfile. Jalankan perintah di folder yang berisi package.json.

    npm ci
    npm run build
    npm test
    npm run review

Buka http://127.0.0.1:8080/ lalu pilih Katalog Global. Lihat /global-catalogue/zl-12/ dan /admin/global/. Server hanya mendengarkan di loopback. Mode demo tidak mengirim transaksi atau mengubah Supabase. Perubahan admin hilang saat dimuat ulang. Gunakan Ctrl+C untuk berhenti. npm run review:html menghasilkan previews/public-preview.html dan previews/admin-preview.html. Browser yang memblokir akses lokal dapat memakai npm run review.

npm run build menulis dist untuk Worker. npm run dev melayani dist secara statis. Folder review dan previews hanya untuk tinjauan internal. Jangan unggah folder tersebut ke hosting. Untuk membuat ulang bukti DB gunakan PostgreSQL lokal dengan initdb, Bash dan npm run test:db pada mesin pengembangan. Pengujian membuat klaster terpisah.
