# Temuan Awal Video Laporan Kesalahan

Tanggal peninjauan: 16 Agustus 2026.

Rekaman memperlihatkan pengguna memulai dari beranda sistem DBD, kemudian memilih akses admin. Alih-alih membuka halaman masuk lokal aplikasi, browser diarahkan ke layar pemilihan akun Manus OAuth bertajuk kelanjutan ke aplikasi Peta Digital Penyebaran DBD Real-time. Setelah itu, pengguna terlihat berada pada manajemen akun aktif lalu kembali ke layar login lokal aplikasi.

Hipotesis utama: tombol masuk pada beranda dan state tidak terautentikasi di layout masih memanggil `getLoginUrl()`, yang memulai Manus OAuth. Hal ini tidak selaras dengan alur login lokal yang telah dibangun pada `/login`, dan menjadi penyebab kebingungan atau kegagalan akses yang direkam.
