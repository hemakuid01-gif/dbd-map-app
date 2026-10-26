# Panduan Login dan Fitur Sistem Surveilans DBD Jepara

Dokumen ini menjelaskan cara masuk, pendaftaran akun, pembagian peran, serta fitur yang tersedia pada Sistem Surveilans DBD Jepara. Sistem dirancang untuk digunakan bersama oleh **Dinas Kesehatan**, **Puskesmas**, **Rumah Sakit/Fasyankes**, dan petugas masing-masing fasilitas.

> **Prinsip utama:** satu laporan kasus mewakili **satu pasien**. Rekap kasus, kematian, tren, peta, dan prioritas penanggulangan dihitung dari laporan pasien tersebut.

## 1. Gambaran peran pengguna

| Peran | Siapa pengguna ini | Lingkup data | Tanggung jawab utama |
|---|---|---|---|
| **Admin Dinkes** | Operator Dinas Kesehatan Kabupaten Jepara | Semua fasilitas dan seluruh kasus | Mengawasi kasus lintas fasilitas, menyetujui Admin Utama, mengelola akun, serta melihat prioritas penanggulangan. |
| **Admin Utama Fasilitas** | Penanggung jawab satu Puskesmas atau RS/Fasyankes | Kasus di fasilitasnya | Melaporkan dan mengelola kasus fasilitas, menambah atau mengelola petugas, serta menyetujui pendaftaran petugas. |
| **Petugas Layanan Kesehatan** | Petugas jaga, surveilans, atau pencatat di fasilitas | Laporan yang dibuat sendiri pada fasilitasnya | Menginput laporan pasien dan memperbarui laporan miliknya sesuai wewenang. |
| **Pengunjung publik** | Masyarakat atau pengguna tanpa akun | Data agregat yang aman ditampilkan | Melihat peta, statistik, tren, serta peringatan tanpa identitas pasien. |

## 2. Cara masuk ke sistem

Buka halaman **Masuk Sistem** melalui `/login`, isi email dan kata sandi, lalu pilih **Masuk ke Sistem**. Sistem memeriksa apakah email terdaftar, akun telah disetujui, akun petugas masih aktif, dan kata sandi benar. Setelah berhasil, pengguna otomatis diarahkan ke halaman yang sesuai dengan perannya.

| Hasil login | Tujuan setelah masuk |
|---|---|
| Admin Dinkes | Dashboard Admin Dinkes |
| Admin Utama Fasilitas | Portal Fasilitas |
| Petugas | Portal Fasilitas |

Jika email tidak terdaftar, kata sandi salah, akun masih menunggu persetujuan, atau akun petugas sedang dinonaktifkan, form menampilkan pesan yang jelas dan animasi penanda kesalahan. Untuk mencegah percobaan login berulang, sistem membatasi percobaan yang gagal dan memberi tahu waktu tunggu bila akun terkena pembatasan.

Sesi login menggunakan cookie aman dan berlaku hingga 30 hari selama pengguna tidak keluar. Pada menu profil di kanan atas, pilih **Keluar**, lalu konfirmasi tindakan untuk mengakhiri sesi pada perangkat tersebut.

## 3. Pendaftaran dan persetujuan akun

Halaman `/login` memiliki tab **Daftar Akun Baru**. Pendaftar memilih jenis akun, jenis fasilitas, fasilitas yang terkait, nama, email, dan kata sandi minimal enam karakter.

### A. Mendaftar sebagai Admin Utama Fasilitas

Pilih **Admin Utama / Penanggung Jawab Fasilitas**, lalu pilih apakah fasilitas berupa Puskesmas atau RS/Fasyankes. Setiap fasilitas hanya dapat memiliki satu Admin Utama. Pendaftaran masuk ke **Account Approvals** milik Admin Dinkes.

Admin Dinkes dapat membuka detail pendaftar sebelum memilih **Setujui** atau **Tolak**. Setelah disetujui, Admin Utama dapat masuk dan mengelola petugas pada fasilitasnya.

### B. Mendaftar sebagai Petugas

Pilih **Petugas Layanan Kesehatan**, lalu pilih fasilitas tempat bertugas. Pendaftaran petugas **tidak** masuk ke persetujuan Dinkes. Permintaan masuk ke halaman **Kelola Petugas** milik Admin Utama pada fasilitas yang dipilih.

Admin Utama dapat menyetujui atau menolak pendaftaran tersebut. Setelah disetujui, petugas dapat masuk. Admin Utama juga dapat membuat akun petugas langsung dari halaman Kelola Petugas; akun yang dibuat langsung menjadi aktif.

| Jenis pendaftaran | Siapa yang menyetujui | Lokasi persetujuan |
|---|---|---|
| Admin Utama Fasilitas | Admin Dinkes | Account Approvals |
| Petugas yang mendaftar sendiri | Admin Utama fasilitas terkait | Kelola Petugas |
| Petugas yang dibuat langsung | Tidak perlu antre persetujuan | Kelola Petugas |

## 4. Fitur akun dan keamanan

Setiap pengguna memiliki menu **Profil & Keamanan**. Di halaman ini pengguna dapat memperbarui nama tampilan, mengunggah foto profil, memotong foto sebelum disimpan, menghapus foto, atau memilih avatar bawaan. Perubahan foto dan avatar langsung dipakai pada header dan sidebar.

Pengguna juga dapat mengganti kata sandi dengan memasukkan kata sandi saat ini dan kata sandi baru. Tersedia indikator kekuatan kata sandi serta ikon mata untuk menampilkan atau menyembunyikan isi kata sandi saat mengetik.

| Kontrol keamanan | Fungsi |
|---|---|
| Hash kata sandi | Kata sandi tidak disimpan dalam bentuk teks biasa. |
| Pembatasan percobaan login | Mengurangi percobaan login berulang berdasarkan akun dan alamat IP; state disimpan bersama di database. |
| Audit autentikasi | Mencatat login berhasil, login gagal, pembatasan login, logout, perubahan profil, dan perubahan kata sandi. |
| Reset kata sandi admin | Admin Dinkes dapat mereset kata sandi akun yang dikelola bila diperlukan. |
| Enkripsi data pasien | Identitas pasien tertentu disimpan menggunakan AES-256-GCM. |

> **Catatan operasional:** pembatasan login menggunakan tabel `login_rate_limits` di database bersama. Key akun dan IP disimpan sebagai HMAC, bukan email atau IP mentah. Redis masih dapat dipertimbangkan bila trafik login meningkat sangat besar.

## 5. Portal dan menu Admin Dinkes

Setelah masuk, Admin Dinkes melihat sidebar dengan menu Beranda, Dashboard, Report New Case, Account Approvals, User Management, Activity History, dan Profil & Keamanan.

### Dashboard utama

Dashboard merangkum kondisi DBD dengan kartu statistik, daftar kasus, tren, rekap pasien, serta analitik. Bagian **Prioritas Penanggulangan Bulanan** menampilkan seluruh Kecamatan pada periode terpilih, termasuk Kecamatan tanpa laporan sebagai kondisi normal. Panah merah atau hijau memperlihatkan arah tren dibanding periode sebelumnya.

Level prioritas mencakup **Normal**, **Pantau**, **Tinggi**, dan **Sangat Tinggi**. Perhitungan mempertimbangkan jumlah pasien, kematian, tren dibanding bulan sebelumnya, serta sebaran fasilitas pelapor. Panel ini membantu Dinkes menentukan wilayah yang perlu ditindaklanjuti terlebih dahulu.

Dashboard juga menampilkan peringatan apabila sistem mendeteksi banyak percobaan login yang gagal, sehingga Admin Dinkes dapat meninjau kondisi keamanan akun.

### Persetujuan dan manajemen akun

Halaman **Account Approvals** menyediakan pencarian, filter, pagination, ekspor CSV, dan dialog detail pendaftar sebelum persetujuan atau penolakan. Badge angka pada sidebar serta notifikasi toast membantu Admin Dinkes mengetahui ada pendaftaran baru.

Halaman **User Management** berisi akun yang sudah disetujui. Admin Dinkes dapat mencari, memfilter, melihat kategori akun dan login terakhir, mengedit data akun, mengatur peran, menghapus akun, mereset kata sandi, dan mengekspor daftar akun. Sistem mencegah admin menurunkan akses admin dirinya sendiri secara tidak sengaja.

**Activity History** menampilkan riwayat aktivitas administratif seperti persetujuan, penolakan, perubahan akun, penghapusan akun, reset kata sandi, kegagalan login, dan pembatasan login. Data dapat dicari, difilter, dan ditampilkan secara bertahap.

## 6. Portal Admin Utama dan Petugas

Portal Fasilitas menunjukkan identitas fasilitas, peran pengguna, ringkasan laporan yang dapat diakses, dan daftar laporan terbaru. Semua laporan fasilitas dipisahkan dari fasilitas lain.

| Kemampuan | Admin Utama Fasilitas | Petugas |
|---|---:|---:|
| Melihat laporan fasilitas | Ya | Hanya laporan yang dibuat sendiri |
| Membuat laporan pasien | Ya | Ya |
| Mengubah laporan | Laporan fasilitasnya | Hanya laporan sendiri |
| Menghapus laporan | Ya, laporan fasilitasnya | Tidak |
| Menyetujui pendaftaran petugas | Ya | Tidak |
| Membuat akun petugas langsung | Ya | Tidak |
| Mengaktifkan/menonaktifkan petugas | Ya | Tidak |
| Mengelola profil dan kata sandi sendiri | Ya | Ya |

Halaman **Kelola Petugas** menyediakan antrian petugas yang menunggu persetujuan, formulir pembuatan petugas baru, pencarian nama atau email, filter status aktif, pengurutan, dan pagination. Saat akun petugas dinonaktifkan, petugas tidak dapat masuk sampai Admin Utama mengaktifkannya kembali.

## 7. Pelaporan pasien DBD

Menu **Report New Case** untuk Admin Dinkes dan **Catat Pasien DBD** untuk fasilitas membuka form satu halaman untuk mencatat satu pasien. Kasus baru otomatis tercatat sebagai laporan terverifikasi; tidak ada tahap verifikasi kasus tambahan yang perlu dilakukan pengguna.

### Data lokasi dan fasilitas

Pengguna memilih provinsi dan kabupaten, memasukkan atau menentukan latitude/longitude melalui peta, serta memilih informasi Puskesmas dan/atau Fasyankes yang berkaitan. Untuk pengguna fasilitas, identitas fasilitas pelapor dipaksakan oleh sistem sesuai akun yang masuk sehingga tidak dapat diarahkan ke fasilitas lain.

### Data pasien dan status klinis

Form mendukung nama pasien, tanggal lahir, jenis kelamin, nomor identitas opsional, alamat, riwayat perjalanan, berat badan, informasi tambahan, tanggal laporan, dan status klinis. Usia ditampilkan dari tanggal lahir saat data digunakan. Status klinis meliputi **Rawat Jalan**, **Rawat Inap**, **Sembuh**, dan **Meninggal**.

Setiap laporan menyumbang satu pasien pada rekap kasus. Bila status klinis adalah **Meninggal**, laporan menyumbang satu pada metrik kematian dan antarmuka meminta konfirmasi sebelum perubahan status sensitif ini disimpan.

### Daftar pasien dan tindakan lanjutan

Tabel Daftar Pasien DBD mendukung pencarian, filter wilayah, status klinis, rentang tanggal, pengurutan, dan pagination. Grafik tren serta rekap diperbarui dari data laporan yang tersimpan. Detail pasien dapat diunduh atau dicetak ke PDF dengan penanda kerahasiaan.

Pembuatan, perubahan, dan penghapusan laporan dicatat pada audit. Admin Dinkes dapat mengelola seluruh laporan; Admin Utama hanya laporan fasilitasnya; petugas hanya laporan yang dibuat sendiri.

## 8. Peta surveilans publik

Halaman `/map` dapat dibuka tanpa login. Peta dirancang untuk menampilkan informasi agregat tanpa menampilkan nama, nomor identitas, alamat, tanggal lahir, atau data pribadi pasien.

| Fitur peta | Kegunaan |
|---|---|
| Loading overlay dan skeleton | Memberi tanda saat SDK peta dan data wilayah sedang disiapkan. |
| Pencarian lokasi | Mencari Kecamatan, desa, atau kota lalu menggeser dan memperbesar peta. |
| Filter provinsi dan tingkat kasus | Memfokuskan marker atau data wilayah yang ingin dilihat. |
| Heatmap dan choropleth GeoJSON | Menampilkan persebaran serta intensitas jumlah laporan per wilayah. |
| Tooltip hover wilayah | Menampilkan nama wilayah dan jumlah kasus saat kursor diarahkan ke wilayah GeoJSON. |
| Legenda interaktif | Menjelaskan warna kategori GeoJSON dan dapat dipakai untuk memfilter tingkat kasus. |
| Statistik, tren, peringatan, dan ekspor | Membantu membaca kondisi umum serta menyegarkan atau mengekspor data yang ditampilkan. |

Peta dan aset GeoJSON dimuat hanya saat halaman peta dibuka agar halaman lain tetap lebih ringan. Apabila peta gagal dimuat, pengguna dapat memilih **Muat ulang peta**.

## 9. Penanganan kesalahan dan pelaporan masalah

Sistem mengelompokkan masalah koneksi, akses ditolak, gangguan server, dan kesalahan tidak dikenal dalam bahasa Indonesia. Toast dapat memberikan tindakan **Muat ulang** bila sesuai.

Jika terjadi error tampilan yang lebih serius, halaman fallback menyediakan tombol **Coba lagi**, **Kembali ke beranda**, dan **Laporkan Masalah**. Pengguna dapat menambahkan keterangan opsional hingga 500 karakter. Sebelum dikirim ke admin, email dan nomor telepon dalam keterangan disamarkan; detail teknis seperti stack trace tidak dikirim dari perangkat pengguna. Untuk mencegah penyalahgunaan, satu IP hanya dapat mengirim laporan masalah sekali setiap menit.

## 10. Batasan dan praktik penggunaan yang baik

Gunakan akun sesuai peran dan jangan berbagi kata sandi. Pastikan Admin Utama hanya menyetujui petugas yang benar-benar bertugas di fasilitasnya. Periksa kembali status klinis, lokasi, dan fasilitas sebelum menyimpan laporan.

Untuk penggunaan harian, gunakan situs online yang dipublikasikan. Setup lokal di VS Code dipakai untuk pengembangan dan pengujian. Peta, penyimpanan foto profil, dan notifikasi pemilik memerlukan layanan terkelola yang sesuai agar berfungsi penuh di lingkungan lokal.

## Rujukan implementasi

Panduan ini disusun berdasarkan kontrak API dan halaman aplikasi pada proyek ini, khususnya [router akun dan kasus](../server/routers.ts), [router laporan masalah](../server/_core/systemRouter.ts), [halaman login](../client/src/pages/LoginPage.tsx), [navigasi berbasis peran](../client/src/components/DashboardLayout.tsx), dan [rute aplikasi](../client/src/App.tsx).
