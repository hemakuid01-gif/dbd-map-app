# Menjalankan DBD Jepara di Windows dengan VS Code

Dokumen ini menjelaskan dua jalur yang berbeda. Jalur pertama membuat **database pengembangan kosong** untuk coding dan pengujian aman. Jalur kedua menyalin database produksi yang telah disetujui ke laptop untuk kebutuhan pemulihan atau investigasi terbatas. Jangan gunakan jalur kedua untuk penggunaan sehari-hari karena salinan dapat berisi data pasien terenkripsi.

> **Penting:** paket ini tidak mengekspor atau melampirkan data pasien produksi. Ekspor hanya dilakukan oleh pemilik yang berwenang pada komputer sumber terpercaya, lalu dipindahkan ke laptop yang telah diamankan.

## Mulai di sini: jalankan di PC dengan MySQL kosong

Untuk kebutuhan Anda sekarang, cukup lakukan bagian ini. **Kodenya** disimpan pada folder `dbd-map-app` dan dibuka dengan VS Code. **Databasenya** tidak disimpan di VS Code, tetapi di aplikasi MySQL Server yang terpasang di laptop. Kita membuat database baru yang masih kosong, lalu aplikasi akan membuat seluruh tabelnya sendiri. Data pasien produksi tidak disentuh.

| Urutan | Yang dikerjakan | Hasil yang diharapkan |
|---:|---|---|
| 1 | Pasang Node.js 22 LTS, Git, VS Code, MySQL Server, dan MySQL Workbench | Semua alat tersedia di laptop. |
| 2 | Clone kode dari repositori GitHub ke folder PC | Folder `dbd-map-app` terbuka di VS Code. |
| 3 | Buat database MySQL kosong | Database `dbd_jepara_local` tersedia. |
| 4 | Isi `.env.local` | Aplikasi tahu alamat database lokal dan password admin lokal. |
| 5 | Jalankan migrasi | Semua tabel aplikasi dibuat di MySQL. |
| 6 | Buat admin lokal lalu jalankan server | Website terbuka di `http://localhost:3000`. |

### Langkah 1 — Pasang aplikasi yang dibutuhkan

Pasang **Node.js 22 LTS**, **Git for Windows**, **Visual Studio Code**, serta **MySQL Community Server + MySQL Workbench**. Saat instalasi MySQL, buat password untuk akun `root` dan simpan di tempat aman. Setelah itu buka **PowerShell** dan cek Node serta Git:

```powershell
node -v
git --version
code --version
```

Hasil `node -v` harus dimulai dengan `v22`. Bila `code --version` tidak dikenali, buka VS Code lalu tekan `Ctrl+Shift+P`, jalankan perintah **Shell Command: Install 'code' command in PATH**, kemudian tutup dan buka lagi PowerShell. MySQL berjalan sebagai layanan Windows; periksa melalui aplikasi **Services** dengan nama yang biasanya diawali `MySQL`.

| Perangkat | Wajib | Cara pakai di proyek |
|---|---:|---|
| Node.js 22 LTS | Ya | Menjalankan backend, frontend, test, dan Drizzle Kit. |
| Git for Windows | Ya | Mengambil serta memperbarui source code. |
| Visual Studio Code | Ya | Membuka dan mengedit folder proyek. |
| MySQL Community Server 8.x | Ya | Menyimpan tabel dan data aplikasi di PC. |
| MySQL Workbench | Sangat dianjurkan | Membuat database, menjalankan SQL, dan memeriksa tabel. |
| pnpm | Ya, melalui Corepack | Diaktifkan dari Node.js dengan `corepack enable`. |
| Ekstensi VS Code: Prettier, Tailwind CSS IntelliSense, Vitest | Dianjurkan | Membantu format kode, class Tailwind, dan hasil test. |

### Langkah 2 — Ambil kode lalu buka VS Code

Di PowerShell, salin URL GitHub proyek dari panel GitHub proyek, lalu jalankan:

```powershell
git clone <URL-REPOSITORI-ANDA> dbd-map-app
cd dbd-map-app
corepack enable
corepack prepare pnpm@10.4.1 --activate
pnpm install --frozen-lockfile
code .
```

### Langkah 3 — Buat database kosong melalui MySQL Workbench

Buka MySQL Workbench, pilih koneksi lokal `Local instance MySQL`, masukkan password `root`, lalu buka tab SQL baru. Jalankan blok berikut satu kali. Ganti `PasswordLokalKuat123` dengan password Anda sendiri; pakai kombinasi huruf besar, huruf kecil, dan angka tanpa spasi.

```sql
CREATE DATABASE dbd_jepara_local CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'dbd_local_user'@'localhost' IDENTIFIED BY 'PasswordLokalKuat123';
GRANT ALL PRIVILEGES ON dbd_jepara_local.* TO 'dbd_local_user'@'localhost';
FLUSH PRIVILEGES;
```

Jika muncul pesan bahwa database atau pengguna sudah ada, itu berarti perintah tersebut pernah dijalankan. Jangan membuat database baru lagi; lanjut ke langkah berikutnya.

### Langkah 4 — Buat berkas `.env.local`

Di terminal VS Code yang berada dalam folder `dbd-map-app`, jalankan `notepad .env.local`. Salin template di bawah dan **samakan password database** dengan password pada langkah sebelumnya.

```dotenv
NODE_ENV=development
PORT=3000
DATABASE_URL=mysql://dbd_local_user:PasswordLokalKuat123@127.0.0.1:3306/dbd_jepara_local
JWT_SECRET=buat-rahasia-acak-panjang-untuk-lokal-saja
PATIENT_DATA_ENCRYPTION_KEY_B64=buat-dengan-node-randomBytes-32-dan-base64
LOCAL_ADMIN_INITIAL_PASSWORD=AdminLokalKuat123
VITE_APP_ID=dbd-jepara-local
```

Simpan lalu tutup Notepad. File ini tidak boleh diunggah ke GitHub. Bila memakai karakter seperti `@`, `:`, `/`, atau `?` dalam password MySQL, URL database harus disandikan; agar langkah pertama lebih mudah, gunakan password kuat yang hanya berisi huruf dan angka.

#### Membuat secret lokal dengan aman

Jangan memakai teks contoh untuk `JWT_SECRET` atau `PATIENT_DATA_ENCRYPTION_KEY_B64`. Dari terminal VS Code, jalankan dua perintah berikut lalu salin hasilnya ke `.env.local`. Jangan membagikan hasilnya di chat, screenshot, GitHub, atau tiket dukungan.

```powershell
node -e "console.log('JWT_SECRET=' + require('crypto').randomBytes(48).toString('hex'))"
node -e "console.log('PATIENT_DATA_ENCRYPTION_KEY_B64=' + require('crypto').randomBytes(32).toString('base64'))"
```

Contoh `.env.local` yang benar untuk database kosong:

```dotenv
NODE_ENV=development
PORT=3000
DATABASE_URL=mysql://dbd_local_user:PasswordLokalKuat123@127.0.0.1:3306/dbd_jepara_local
JWT_SECRET=hasil-perintah-random-pertama
PATIENT_DATA_ENCRYPTION_KEY_B64=hasil-perintah-random-kedua
LOCAL_ADMIN_INITIAL_PASSWORD=PasswordAdminLokalYangKuat
VITE_APP_ID=dbd-jepara-local
```

`PATIENT_DATA_ENCRYPTION_KEY_B64` harus tepat berasal dari 32 byte acak. Jangan menggantinya setelah database lokal berisi data pasien, kecuali menjalankan prosedur rotasi kunci yang terencana; kunci berbeda membuat ciphertext lama tidak dapat dibaca.

### Langkah 5 — Buat tabel, akun admin, lalu jalankan website

Masih dari terminal VS Code di folder proyek, jalankan perintah ini **berurutan**:

```powershell
pnpm db:migrate:local
pnpm db:verify:local
pnpm local:admin:recover
pnpm dev:local
```

Setelah muncul `Server running on http://localhost:3000/`, buka alamat tersebut di browser. Masuk menggunakan email **`admin.jepara@dinkes.go.id`** dan password yang Anda isi pada `LOCAL_ADMIN_INITIAL_PASSWORD`. Website, akun, dan tabel database sekarang berjalan dari laptop Anda. Untuk menghentikan server, tekan `Ctrl + C` pada terminal.

### Langkah 6 — Pemeriksaan bahwa aplikasi benar-benar memakai database lokal

Sebelum memasukkan data apa pun, pastikan terminal berada di folder proyek dan jalankan:

```powershell
Get-Location
pnpm db:verify:local
```

Output pemeriksa harus menyatakan koneksi berhasil dan tabel inti tersedia. Jika ingin memastikan layanan MySQL aktif, gunakan:

```powershell
Get-Service MySQL*
```

Status service yang dipakai harus `Running`. Nama service dapat berupa `MySQL80` atau variasi lain tergantung installer.

### Langkah 7 — Checklist uji fungsi lokal

Gunakan data dummy, bukan NIK atau identitas pasien asli. Jalankan checklist ini secara berurutan:

1. Login sebagai `admin.jepara@dinkes.go.id`.
2. Buka Dashboard dan pastikan halaman tidak menampilkan error koneksi.
3. Buat satu laporan pasien dummy dari **Report New Case**.
4. Pastikan jumlah kasus, grafik, tren, dan tabel berubah setelah penyimpanan.
5. Buka **Daftar Pasien DBD**, coba pencarian, status klinis, rentang tanggal, wilayah, pagination, dan pengurutan.
6. Uji ekspor CSV, Excel, PDF individu, dan PDF laporan; pastikan file dapat dibuka.
7. Buka peta publik dalam jendela private/incognito; pastikan tidak ada nama, NIK, alamat, atau tanggal lahir.
8. Buat akun Admin Utama dummy, lalu cek bahwa akun tersebut belum dapat masuk sebelum disetujui Admin Dinkes.
9. Setujui akun Admin Utama, masuk sebagai Admin Utama, dan pastikan hanya fasilitasnya yang terlihat.
10. Buat akun Petugas dummy dari alur pendaftaran atau Kelola Petugas; uji persetujuan, login, dan pembatasan laporan.
11. Uji ganti password, logout, login ulang, foto/avatar, dan pesan error password salah.
12. Jalankan `pnpm test` dan `pnpm check` sebelum menyimpulkan setup berhasil.

Setelah selesai, hapus data dummy bila diperlukan. Jangan menguji dengan data pasien sungguhan di laptop pribadi sebelum ada persetujuan, enkripsi disk, kontrol akses Windows, backup, dan prosedur penghapusan.

> **Catatan fitur:** login lokal dan database berjalan di PC. Layanan yang memang dikelola dari server produksi—seperti penyimpanan foto profil, notifikasi ke pemilik proyek, dan proxy Google Maps—membutuhkan konfigurasi layanan terpisah untuk bekerja penuh di luar platform. Jangan menyalin token produksi ke laptop.

Bagian **6. Memindahkan database produksi secara terkontrol** di bawah ini tidak perlu dipakai sekarang. Bagian tersebut baru relevan bila nanti Anda sudah ingin menyalin data nyata dengan persetujuan yang tepat.

## Migrasi schema MySQL dengan Drizzle ORM

> **Drizzle ORM tidak memindahkan data pasien produksi ke laptop.** Pada setup lokal kosong, Drizzle membaca file migration SQL yang sudah ada di repository lalu membuat struktur tabel yang sama pada database MySQL lokal. File schema TypeScript proyek berada di `drizzle/schema.ts`, sedangkan riwayat migration berada pada folder `drizzle/`.

Proyek ini menggunakan pendekatan **schema-first dengan migration SQL yang dilacak Git**. `drizzle-kit generate` membuat file SQL dari perubahan di `drizzle/schema.ts`; `drizzle-kit migrate` menerapkan file SQL yang belum tercatat pada database. [1] [2]

### A. Menyiapkan database lokal dari repository yang sudah ada

Ini adalah perintah yang digunakan saat pertama kali menjalankan proyek pada database MySQL yang benar-benar kosong. Anda **tidak perlu** membuat migration baru.

```powershell
# Jalankan dari folder dbd-map-app
pnpm db:migrate:local
pnpm db:verify:local
```

Perintah pertama menerapkan seluruh migration di repository ke `dbd_jepara_local`. Perintah kedua hanya memeriksa koneksi dan tabel inti; tidak mengubah atau menambahkan data.

### B. Membuat migration baru setelah mengubah struktur database

Gunakan bagian ini hanya saat Anda atau developer menambah tabel, kolom, indeks, atau relasi baru. Jangan mengedit database langsung dari Workbench lalu berharap source code ikut berubah.

| Urutan | Langkah | Perintah atau lokasi |
|---:|---|---|
| 1 | Ubah deklarasi schema TypeScript | `drizzle/schema.ts` |
| 2 | Pastikan TypeScript valid | `pnpm check` |
| 3 | Buat SQL migration baru | `pnpm db:generate:local` |
| 4 | Baca file SQL yang baru dibuat | Folder `drizzle/` |
| 5 | Terapkan migration ke MySQL lokal | `pnpm db:migrate:local` |
| 6 | Periksa koneksi dan tabel inti | `pnpm db:verify:local` |
| 7 | Uji aplikasi | `pnpm test` lalu `pnpm dev:local` |

Contoh alurnya sebagai berikut:

```powershell
# 1. Edit drizzle/schema.ts di VS Code, lalu simpan
pnpm check

# 2. Drizzle membuat file SQL baru berdasarkan perbedaan schema
pnpm db:generate:local

# 3. Buka file SQL baru di folder drizzle dan periksa isinya

# 4. Setelah yakin, terapkan ke MySQL lokal
pnpm db:migrate:local
pnpm db:verify:local
```

Jangan memakai `pnpm db:push` untuk langkah lokal pertama. Skrip tersebut menjalankan `generate` dan `migrate` sekaligus, sedangkan `db:migrate:local` sengaja memuat `.env.local` dan hanya menerapkan migration yang sudah ada. Memisahkan `generate` dan `migrate` membuat SQL dapat ditinjau sebelum struktur database berubah.

## Pemecahan masalah umum

| Pesan atau kondisi | Penyebab yang mungkin | Langkah perbaikan |
|---|---|---|
| `'node' is not recognized` | Node.js belum terpasang atau terminal lama masih terbuka. | Pasang Node.js 22 LTS, tutup semua PowerShell, lalu buka kembali dan jalankan `node -v`. |
| `'pnpm' is not recognized` | Corepack belum aktif. | Jalankan `corepack enable`, lalu `corepack prepare pnpm@10.4.1 --activate`. |
| `DATABASE_URL is required` | Perintah dijalankan tanpa `.env.local` atau dari folder yang salah. | Pastikan terminal berada di `dbd-map-app`, `.env.local` ada, lalu gunakan perintah berakhiran `:local`. |
| `Access denied for user 'dbd_local_user'` | Password atau hak pengguna MySQL tidak sama dengan `.env.local`. | Ulangi SQL `CREATE USER`/`GRANT` dengan password yang sama, atau sesuaikan `DATABASE_URL`. |
| `Unknown database 'dbd_jepara_local'` | Database belum dibuat. | Jalankan SQL pada Langkah 3 melalui MySQL Workbench. |
| URL database tidak valid | Password MySQL mengandung karakter URL khusus seperti `@` atau `:`. | Gunakan password huruf dan angka untuk setup awal, atau URL-encode karakter khusus. |
| Port 3000 digunakan | Aplikasi lain sedang memakai port tersebut. | Tutup aplikasi yang memakai port, atau gunakan `PORT=3001` di `.env.local`; server juga akan mencoba port berikutnya. |
| Migration sudah pernah diterapkan | Database bukan kosong atau riwayat migration sudah ada. | Jalankan `pnpm db:verify:local`; jangan menghapus tabel atau riwayat migration pada database produksi. |
| Peta/foto profil tidak berfungsi penuh lokal | Fitur tersebut memakai layanan terkelola produksi. | Tetap gunakan database lokal untuk pengembangan; jangan menyalin token produksi. |

## 1. Batasan dan pilihan yang tepat

| Kebutuhan | Jalur yang dipakai | Data pasien produksi | Rahasia produksi |
|---|---|---:|---:|
| Belajar, memperbaiki UI, atau mencoba fitur | Database pengembangan kosong | Tidak disalin | Tidak disalin |
| Uji migrasi skema atau alur layanan | Database pengembangan kosong atau data tersamarkan | Tidak disalin | Tidak disalin |
| Pemulihan terverifikasi atau investigasi yang disetujui | Klon produksi terkontrol | Disalin sementara | Hanya `JWT_SECRET` yang sama, melalui password manager |

Nilai identitas pasien pada aplikasi ini dienkripsi menggunakan AES-256-GCM dengan `PATIENT_DATA_ENCRYPTION_KEY_B64`, yang terpisah dari `JWT_SECRET`. Karena itu, database produksi yang dipindahkan ke laptop **tidak dapat dibaca** bila laptop memakai kunci pasien yang berbeda. Menyalin kunci pasien produksi ke laptop hanya boleh dilakukan apabila klon data benar-benar telah disetujui, perangkat memakai enkripsi disk, dan salinan akan dihapus setelah pekerjaan selesai.

## 2. Perangkat yang diperlukan

| Komponen | Versi atau pilihan | Kegunaan |
|---|---|---|
| Windows | Windows 10/11 64-bit | Lingkungan kerja lokal. |
| Node.js | 22 LTS | Menjalankan server aplikasi dan tooling. |
| pnpm | 10.4.1 | Manajer paket proyek. |
| Git for Windows | Versi terbaru | Mengambil kode dari repositori. |
| Visual Studio Code | Versi terbaru | Editor dan terminal terintegrasi. |
| MySQL Community Server + Workbench | 8.x | Database lokal dan impor dump. |

Pasang ekstensi VS Code **Prettier**, **Tailwind CSS IntelliSense**, dan **Vitest**. Gunakan akun Windows pribadi yang terkunci. Bila memakai klon produksi, aktifkan enkripsi disk dan jangan menyimpan dump di folder sinkronisasi publik.

## 3. Mengambil kode proyek

Buka PowerShell, ambil URL GitHub proyek dari panel GitHub proyek, lalu jalankan perintah berikut.

```powershell
git clone <URL-REPOSITORI-ANDA> dbd-map-app
cd dbd-map-app
corepack enable
corepack prepare pnpm@10.4.1 --activate
pnpm install --frozen-lockfile
code .
```

## 4. Membuat konfigurasi lokal

Buat `.env.local`. Berkas ini sudah diabaikan Git dan secara khusus dipakai oleh perintah `*:local` di proyek.

```powershell
New-Item .env.local -ItemType File
code .env.local
```

Gunakan template berikut untuk database pengembangan kosong. Buat `JWT_SECRET` acak panjang melalui password manager, bukan dari nilai contoh ini.

```dotenv
NODE_ENV=development
PORT=3000
DATABASE_URL=mysql://dbd_local_user:ganti-password-kuat@127.0.0.1:3306/dbd_jepara_local
JWT_SECRET=ganti-dengan-rahasia-acak-panjang
LOCAL_ADMIN_INITIAL_PASSWORD=ganti-dengan-password-admin-lokal-kuat
VITE_APP_ID=dbd-jepara-local
```

| Variabel | Dibutuhkan untuk | Catatan keamanan |
|---|---|---|
| `DATABASE_URL` | Koneksi MySQL lokal | Gunakan pengguna khusus lokal, bukan pengguna produksi. |
| `JWT_SECRET` | Sesi lokal | Buat nilai baru untuk database kosong. Jangan commit. |
| `PATIENT_DATA_ENCRYPTION_KEY_B64` | Enkripsi PII pasien | Base64 dari 32 byte acak. Wajib diisi dan jangan commit. |
| `LOCAL_ADMIN_INITIAL_PASSWORD` | Membuat ulang admin lokal | Hanya untuk akun lokal. Ganti setelah login pertama. |
| `VITE_APP_ID` | Identitas aplikasi lokal | Gunakan label lokal. |

Fitur peta, notifikasi pemilik, dan unggah profil menggunakan layanan terkelola pada produksi. Jangan menyalin token Forge atau kredensial storage produksi ke laptop. Saat token lokal tidak tersedia, fitur tersebut memang tidak dapat diuji sepenuhnya secara lokal.

## 5. Menyiapkan database pengembangan kosong

Masuk ke MySQL Workbench sebagai administrator MySQL, lalu buat database dan pengguna lokal berikut. Ganti password contoh sebelum menjalankannya.

```sql
CREATE DATABASE dbd_jepara_local CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'dbd_local_user'@'localhost' IDENTIFIED BY 'ganti-password-kuat';
GRANT ALL PRIVILEGES ON dbd_jepara_local.* TO 'dbd_local_user'@'localhost';
FLUSH PRIVILEGES;
```

Terapkan migrasi yang sudah ada, lalu periksa koneksi. Jangan menjalankan `db:generate:local` kecuali memang ada perubahan schema yang Anda buat; migrasi lama sudah tersedia di repositori.

```powershell
pnpm db:migrate:local
pnpm db:verify:local
pnpm local:admin:recover
pnpm dev:local
```

Perintah terakhir menampilkan URL seperti `http://localhost:3000`. Masuk memakai akun admin lokal yang dibuat oleh `local:admin:recover`, kemudian ubah kata sandinya dari halaman Profil & Keamanan.

## 6. Memindahkan database produksi secara terkontrol

Lakukan bagian ini **hanya setelah pemilik data menyetujui tujuan, perangkat tujuan, periode retensi, dan pihak yang memperoleh akses**. Jika tujuan Anda hanya agar aplikasi berjalan di VS Code, lewati bagian ini dan gunakan database kosong pada bagian sebelumnya.

### 6.1 Persiapan dan pemeriksaan

Catat commit Git, versi migrasi, waktu ekspor, dan nama operator. Siapkan database tujuan baru, misalnya `dbd_jepara_local_clone`, dan pengguna MySQL lokal terpisah. Jangan menimpa database pengembangan yang sedang dipakai.

Konfirmasi bahwa laptop memakai enkripsi disk dan akun Windows tidak dibagikan. Simpan file dump hanya pada folder lokal terenkripsi, jangan di chat, email biasa, repository Git, atau penyimpanan cloud bersama. Ambil detail koneksi sumber hanya melalui panel database proyek atau kanal administrator yang sah; jangan pernah menempelkan URL database maupun secret ke tiket, source code, atau percakapan.

### 6.2 Ekspor pada komputer sumber terpercaya

`mysqldump` membuat backup logis berbentuk SQL yang dapat dimuat kembali pada server MySQL lain. Pada Windows, gunakan `--result-file` alih-alih operator `>` agar dump tidak menjadi UTF-16 dan gagal dimuat. [1] [2]

Jalankan perintah berikut **pada komputer yang memang memiliki akses database sumber**, bukan pada laptop tujuan bila laptop tidak seharusnya mengakses produksi. Ganti placeholder, lalu masukkan password saat diminta; jangan menambahkan password ke baris perintah.

```powershell
mysqldump --host=<HOST_SUMBER> --port=<PORT_SUMBER> --user=<PENGGUNA_SUMBER> --ssl-mode=REQUIRED --single-transaction --routines --triggers --events --set-gtid-purged=OFF --no-tablespaces --default-character-set=utf8mb4 --result-file="$env:USERPROFILE\Downloads\dbd_jepara_produksi_YYYYMMDD.sql" <NAMA_DATABASE_SUMBER>
Get-FileHash "$env:USERPROFILE\Downloads\dbd_jepara_produksi_YYYYMMDD.sql" -Algorithm SHA256
```

Perintah tersebut tidak mencantumkan `--databases`, sehingga dump dapat diimpor ke nama database lokal yang berbeda. Opsi `--single-transaction` sesuai untuk tabel transaksional; lakukan pada waktu beban rendah dan hentikan bila tim menemukan tabel non-transaksional yang tidak boleh berubah selama ekspor. Operator sumber harus memastikan akunnya memiliki hak dump yang diperlukan. [1]

### 6.3 Transfer dan impor ke MySQL lokal

Pindahkan dump melalui media atau kanal terenkripsi yang disetujui. Bandingkan SHA-256 di laptop dengan nilai dari komputer sumber sebelum impor. Buat database tujuan, lalu gunakan MySQL Workbench: **Server → Data Import → Import from Self-Contained File**, pilih file dump, pilih schema tujuan `dbd_jepara_local_clone`, lalu mulai impor. Setelah selesai, ubah `DATABASE_URL` dalam `.env.local` ke schema klon dan jalankan:

```powershell
pnpm db:verify:local
```

Jika data pasien perlu dibaca pada klon, `PATIENT_DATA_ENCRYPTION_KEY_B64` di `.env.local` harus cocok dengan kunci sumber. Salin nilai tersebut hanya melalui password manager yang disetujui dan jangan pernah mengirimkannya melalui chat atau commit Git. Bila tidak ada persetujuan untuk membawa rahasia produksi, jangan impor data pasien produksi; gunakan database kosong atau data tersamarkan.

### 6.4 Penutupan dan pemulihan

Setelah pekerjaan selesai, hapus dump, hapus database klon, hapus rahasia produksi dari `.env.local`, dan catat bahwa penghapusan telah dilakukan. Untuk kembali ke mode pengembangan kosong, arahkan `DATABASE_URL` kembali ke `dbd_jepara_local`, gunakan `JWT_SECRET` lokal baru, lalu jalankan `pnpm db:verify:local`.

## 7. Perintah kerja harian di VS Code

| Perintah | Fungsi |
|---|---|
| `pnpm dev:local` | Menjalankan server pengembangan dengan `.env.local`. |
| `pnpm db:migrate:local` | Menerapkan file migrasi yang sudah ada ke database lokal. |
| `pnpm db:verify:local` | Menguji koneksi lokal dan memeriksa tabel inti tanpa menampilkan URL rahasia. |
| `pnpm local:admin:recover` | Membuat atau mengatur ulang akun Admin Dinkes pada database lokal. |
| `pnpm test` | Menjalankan test otomatis. |
| `pnpm check` | Memeriksa TypeScript. |
| `pnpm build` | Membuat build produksi untuk pengujian. |

Buat konfigurasi debug VS Code berikut bila ingin menjalankan dari panel **Run and Debug**.

```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "name": "DBD Jepara: Local Development",
      "type": "node-terminal",
      "request": "launch",
      "command": "pnpm dev:local",
      "cwd": "${workspaceFolder}"
    }
  ]
}
```

## 8. Checklist sebelum penggunaan lokal

| Pemeriksaan | Hasil yang diharapkan |
|---|---|
| `pnpm db:verify:local` | Koneksi berhasil dan tabel inti tersedia. |
| Login lokal | Pesan kredensial salah dan alur persetujuan tetap berjalan. |
| Laporan pasien | Data tersimpan dengan scope fasilitas yang benar. |
| `pnpm test && pnpm check && pnpm build` | Semua test, typecheck, dan build berhasil. |
| Klon produksi, bila ada | Dump dan schema klon dihapus setelah periode kerja berakhir. |

## Referensi

[1]: https://dev.mysql.com/doc/en/mysqldump.html "MySQL: mysqldump — A Database Backup Program"
[2]: https://dev.mysql.com/doc/refman/8.4/en/mysqldump-sql-format.html "MySQL: Dumping Data in SQL Format with mysqldump"
[3]: https://nodejs.org/en/download "Node.js Downloads"
[4]: https://pnpm.io/installation "pnpm Installation"
[5]: https://code.visualstudio.com/docs/setup/windows "Visual Studio Code on Windows"
