# Verifikasi Browser Phase 684

Rute `/map` menampilkan fallback **"Menyiapkan peta DBD Jepara…"** saat modul peta lazy dimuat. Setelah modul selesai dimuat, halaman peta tampil dengan kontrol filter, statistik, heatmap, choropleth, dan peta Google aktif. Verifikasi dilakukan pada 18 Agustus 2026 menggunakan server pengembangan setelah restart.

Build produksi memindahkan modul peta dan GeoJSON ke chunk `MapView` terpisah sebesar sekitar **2,25 MB / 552 KB gzip**. Chunk awal aplikasi turun dari sekitar **3,91 MB / 959 KB gzip** menjadi sekitar **1,66 MB / 408 KB gzip**, sehingga pengguna yang hanya membuka login, dashboard, atau portal fasilitas tidak perlu mengunduh aset peta tersebut.
