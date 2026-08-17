# Panduan Menjalankan DBD Jepara di Windows dengan VS Code

Dokumen ini untuk **menjalankan, menguji, dan mengembangkan salinan lokal** aplikasi. Situs produksi tetap berjalan pada domain Manus. Menjalankan proyek di laptop Windows tidak otomatis menggantikan situs online; perubahan baru harus diuji lalu dipublikasikan dari alur proyek yang terkelola.

## 1. Perangkat yang Dibutuhkan

| Komponen | Rekomendasi | Kegunaan |
|---|---:|---|
| Windows | Windows 10 atau 11 64-bit | Sistem operasi pengembangan. |
| Node.js | Versi 22 LTS atau lebih baru | Menjalankan server, Vite, dan test. |
| pnpm | Versi 10.4.1 | Manajer paket yang dipakai proyek. |
| Git | Versi terbaru | Mengambil dan menyimpan perubahan kode. |
| Visual Studio Code | Versi terbaru | Editor utama. |
| MySQL | MySQL 8.x atau TiDB lokal | Database pengembangan; jangan memakai database produksi untuk uji coba. |

Pasang Node.js dari situs resminya, Git for Windows, dan VS Code. Di VS Code, pasang ekstensi **Prettier**, **Tailwind CSS IntelliSense**, dan **Vitest**. Semua ekstensi tersebut hanya membantu penulisan kode; aplikasi tetap dijalankan oleh `pnpm`.

## 2. Mengambil Kode di Windows

Buka **PowerShell** lalu jalankan perintah berikut. Ganti URL repositori dengan URL GitHub proyek yang tersedia dari menu GitHub di pengelolaan proyek.

```powershell
git clone <URL-REPOSITORI-ANDA> dbd-map-app
cd dbd-map-app
corepack enable
corepack prepare pnpm@10.4.1 --activate
pnpm install --frozen-lockfile
code .
```

Skrip `dev` dan `start` sudah memakai `cross-env`, sehingga penetapan `NODE_ENV` bekerja di PowerShell, Command Prompt, maupun Linux. Sebelumnya sintaks `NODE_ENV=development ...` hanya nyaman dijalankan di lingkungan Unix; ini sudah diperbaiki agar sesuai dengan Windows.

## 3. Konfigurasi Lokal yang Aman

Buat berkas `.env.local` lalu isi nilai milik **lingkungan lokal** Anda sendiri. Berkas ini tidak disimpan di Git.

```powershell
New-Item .env.local -ItemType File
code .env.local
```

Masukkan template berikut ke `.env.local`, lalu ganti semua placeholder dengan nilai lokal Anda.

```dotenv
NODE_ENV=development
PORT=3000
DATABASE_URL=mysql://dbd_local_user:ganti-password-aman@127.0.0.1:3306/dbd_jepara_local
JWT_SECRET=ganti-dengan-random-string-panjang-minimum-32-karakter
VITE_APP_ID=dbd-jepara-local
OAUTH_SERVER_URL=
BUILT_IN_FORGE_API_URL=
BUILT_IN_FORGE_API_KEY=
```

| Variabel | Wajib | Catatan |
|---|---|---|
| `DATABASE_URL` | Ya | Gunakan database MySQL/TiDB khusus lokal, bukan database produksi. |
| `JWT_SECRET` | Ya | Buat string acak panjang; jangan gunakan nilai contoh. |
| `VITE_APP_ID` | Ya | Boleh memakai label lokal seperti `dbd-jepara-local`. |
| `PORT` | Tidak | Default `3000`; server akan mencoba port berikutnya bila port tersebut digunakan. |
| `OAUTH_SERVER_URL` | Hanya untuk OAuth Manus | Login lokal tidak memerlukannya. |
| `BUILT_IN_FORGE_API_URL` dan `BUILT_IN_FORGE_API_KEY` | Hanya untuk unggah foto profil lokal | Tanpa dua nilai ini, fitur unggah foto profil lokal tidak dapat diuji. |

> **Jangan pernah menyalin `JWT_SECRET`, kredensial database, atau token storage dari produksi ke `.env.local`.** Berkas `.env.local` sudah diabaikan oleh Git.

## 4. Menyiapkan Database Lokal

Buat database dan pengguna lokal terlebih dahulu melalui MySQL Workbench atau terminal MySQL. Contoh berikut memakai password contoh; ganti dengan password kuat sebelum dipakai.

```sql
CREATE DATABASE dbd_jepara_local CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'dbd_local_user'@'localhost' IDENTIFIED BY 'ganti-password-aman';
GRANT ALL PRIVILEGES ON dbd_jepara_local.* TO 'dbd_local_user'@'localhost';
FLUSH PRIVILEGES;
```

Setelah `DATABASE_URL` benar, buat dan terapkan migrasi. Saat skema berubah, selalu baca berkas SQL hasil generate sebelum menjalankannya.

```powershell
pnpm drizzle-kit generate
pnpm drizzle-kit migrate
```

Perintah `pnpm db:push` juga tersedia, tetapi untuk proyek data pasien lebih aman memakai dua perintah di atas agar SQL perubahan dapat diperiksa terlebih dahulu.

## 5. Menjalankan dari VS Code

Buka terminal terintegrasi VS Code pada folder proyek lalu jalankan:

```powershell
pnpm dev
```

Terminal akan menampilkan URL lokal seperti `http://localhost:3000`. Bila port 3000 sedang dipakai, aplikasi otomatis memilih port dari 3001 sampai 3019. Buka URL yang tertulis di terminal, bukan menebak nomor port.

Untuk memeriksa kualitas kode sebelum menyimpan perubahan, gunakan perintah berikut:

```powershell
pnpm test
pnpm check
pnpm build
```

| Perintah | Fungsi | Kapan dipakai |
|---|---|---|
| `pnpm dev` | Menjalankan server pengembangan dan pembaruan otomatis. | Saat membuat atau meninjau perubahan. |
| `pnpm test` | Menjalankan test otomatis. | Setelah mengubah fitur. |
| `pnpm check` | Memeriksa kesalahan TypeScript. | Sebelum commit atau publish. |
| `pnpm build` | Membuat build produksi. | Sebelum publish. |
| `pnpm start` | Menjalankan build produksi lokal. | Setelah `pnpm build`, untuk uji production mode. |

## 6. Konfigurasi VS Code yang Disarankan

Buat folder `.vscode` secara lokal apabila belum ada. File ini boleh dipakai pribadi dan saat ini diabaikan Git.

**`.vscode/settings.json`**

```json
{
  "editor.formatOnSave": true,
  "editor.defaultFormatter": "esbenp.prettier-vscode",
  "typescript.tsdk": "node_modules/typescript/lib",
  "terminal.integrated.defaultProfile.windows": "PowerShell",
  "files.eol": "\n"
}
```

**`.vscode/launch.json`** untuk menjalankan dari panel Run and Debug:

```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "name": "DBD Jepara: Development Server",
      "type": "node-terminal",
      "request": "launch",
      "command": "pnpm dev",
      "cwd": "${workspaceFolder}"
    }
  ]
}
```

## 7. Uji Fungsional Sebelum Dipakai

Jalankan pengecekan singkat berikut menggunakan akun uji dan database lokal, bukan akun atau data pasien nyata.

| Alur | Hasil yang harus terlihat |
|---|---|
| Login salah | Pesan error jelas dan animasi getar form. |
| Pendaftaran Admin Utama | Masuk ke Account Approvals Admin Dinkes. |
| Pendaftaran petugas | Masuk ke Kelola Petugas milik Admin Utama fasilitas terkait. |
| Persetujuan petugas | Setelah disetujui, petugas dapat login; sebelum itu login ditolak dengan pesan menunggu persetujuan. |
| Catat pasien | Fasilitas pelapor terkunci sesuai akun yang login. |
| Isolasi data | Petugas tidak dapat melihat atau mengubah laporan fasilitas lain. |
| Profil | Ganti nama, kata sandi, dan tampil/sembunyikan kata sandi berjalan. |
| Dashboard Dinkes | Rekap serta prioritas Kecamatan muncul tanpa memuat data pasien pribadi pada peta publik. |

## 8. Cara Bekerja yang Aman

Gunakan satu cabang Git per perubahan, misalnya `feature/perbaikan-petugas`. Jalankan test, typecheck, dan build sebelum membuat pull request atau checkpoint. Hindari menjalankan `git reset --hard`; jika perubahan besar bermasalah, gunakan riwayat versi proyek untuk rollback. Data pasien nyata tidak boleh dipakai di laptop pengembang tanpa kebijakan akses, enkripsi disk, dan persetujuan operasional yang memadai.

## 9. Produksi dan Windows Lokal

Untuk penggunaan harian oleh Puskesmas, RS, dan Dinkes, gunakan situs online yang sudah dipublikasikan. Windows VS Code adalah tempat untuk **mengembangkan dan menguji**, bukan pengganti hosting produksi. Koneksi database, secret, storage foto profil, dan HTTPS produksi tetap dikelola melalui konfigurasi deployment, bukan disalin ke komputer pribadi.

## 10. Prioritas Perbaikan Sebelum Dipakai Banyak Fasilitas

| Prioritas | Perbaikan | Alasan dan langkah awal |
|---|---|---|
| Tinggi | Backup database dan uji pemulihan | Jadwalkan backup terenkripsi, tentukan retensi, lalu uji restore di database terpisah. Backup tanpa uji restore belum cukup. |
| Tinggi | Rate limiting bersama | Pembatasan login saat ini berbasis memori satu server. Untuk banyak pengguna dan autoscaling, pindahkan counter ke Redis atau database. |
| Tinggi | Pemecahan bundle peta | Aset GeoJSON Jepara membuat halaman awal cukup besar. Muat peta dan aset geografis secara dinamis hanya saat pengguna membuka peta. |
| Tinggi | Monitoring operasional | Tambahkan pelacakan error, alert kesehatan, pemantauan pemakaian database, dan log audit yang mudah ditinjau Dinkes. |
| Sedang | Validasi kualitas data pasien | Tambahkan pemeriksaan data ganda berbasis identitas terproteksi, tanggal lahir, dan fasilitas; hasilnya harus ditinjau petugas, bukan dihapus otomatis. |
| Sedang | Import data historis | Gunakan tabel staging dan laporan hasil validasi sebelum data Excel lama masuk ke data produksi. |
| Sedang | Proses operasional fasilitas | Buat SOP singkat untuk persetujuan Admin Utama, persetujuan petugas, koreksi data, reset password, dan penanganan akun nonaktif. |
| Rendah | Pembaruan real-time | Polling 30 detik sudah berfungsi. Bila kebutuhan notifikasi makin cepat, pertimbangkan Server-Sent Events atau WebSocket. |

Urutan paling aman adalah menyelesaikan **backup/pemulihan**, **monitoring**, dan **rate limiting bersama** sebelum memperluas jumlah fasilitas. Setelah itu, optimalkan bundle peta dan data historis agar pengalaman penggunaan tetap ringan.

## Referensi

[1]: https://nodejs.org/en/download "Node.js Downloads"
[2]: https://pnpm.io/installation "pnpm Installation"
[3]: https://code.visualstudio.com/docs/setup/windows "Visual Studio Code on Windows"
[4]: https://orm.drizzle.team/docs/kit-overview "Drizzle Kit Overview"
