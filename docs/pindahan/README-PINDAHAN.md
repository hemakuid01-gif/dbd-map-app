# Paket Pemindahan DBD Jepara

Dokumen ini menyiapkan jalur lokal Windows dari nol sampai aplikasi berjalan, lalu checklist persiapan server. Paket dibuat dari commit `6397e80f0059ac383c8f23810d2ad0f2863bed73` pada branch `chore/local-migration-package`. Branch ini sengaja hanya menambah dokumentasi, template environment, Docker Compose lokal, dan checklist. Tidak ada logika aplikasi, schema, folder `drizzle/`, akun, role, data operasional, `.env`, atau secret yang diubah.

## 1. Prasyarat Windows

Gunakan Windows 10 64-bit 22H2 build 19045 atau Windows 11 64-bit 23H2 build 22631 atau lebih baru. Untuk pilihan paling stabil terhadap lockfile saat ini, pasang Node.js 22.x LTS, Git for Windows, VS Code User Setup, dan MySQL 8.0.46. pnpm harus tepat 10.4.1 karena `package.json` mengunci `packageManager` ke `pnpm@10.4.1` dan lockfile memakai format 9.0.

Pasang Node.js dari installer resmi `.msi`, lalu buka terminal baru. Pasang/aktifkan pnpm dengan Corepack atau installer resmi dan pastikan `pnpm --version` menghasilkan `10.4.1`. Dependency yang perlu dibangun/test sudah didefinisikan di `package.json`: TypeScript 5.9.3, Vite 7.1.7, esbuild 0.25.x, Vitest 2.1.x, Drizzle Kit 0.31.x, MySQL2 3.15.x, React 19.x, Express 4.x, dan tRPC 11.x.

VS Code cukup dipasang dengan User Setup. Ekstensi yang berguna adalah built-in TypeScript/JavaScript, GitLens atau Git Graph secara opsional, Prettier, Docker, dan WSL bila memilih Docker. Jangan memasang ekstensi yang meminta atau mengunggah `.env`.

Sumber resmi: [Node.js](https://nodejs.org/en/download), [pnpm](https://pnpm.io/installation), [Docker Desktop Windows](https://docs.docker.com/desktop/setup/install/windows-install/), [VS Code Windows](https://code.visualstudio.com/docs/setup/windows), [MySQL Installer 8.0.46](https://dev.mysql.com/downloads/installer/), dan [Git for Windows](https://git-scm.com/download/win).

### Dua jalur database

Jalur yang direkomendasikan untuk laptop adalah Docker Compose karena versi MySQL, charset, timezone, dan volume dapat dikunci. Jalankan `docker compose -f docker-compose.local.yml up -d`, lalu gunakan user aplikasi lokal dari Compose. Docker Desktop pada Windows membutuhkan WSL2 atau Hyper-V, virtualisasi CPU, dan minimal 8 GB RAM menurut dokumentasi resminya.

Jalur kedua adalah MySQL Installer 8.0.46. Pilih MySQL Server, MySQL Shell/Client, buat database `dbd_jepara_local`, dan buat user aplikasi non-root. Untuk kedua jalur, gunakan `utf8mb4`. Sumber TiDB saat inventaris memakai `utf8mb4_bin`, sedangkan template Compose memakai `utf8mb4_0900_ai_ci`; pilihan collation harus diputuskan sebelum membawa data karena perbandingan huruf dapat berbeda. Waktu sumber terbaca `SYSTEM/UTC`; persistence aplikasi harus UTC dan tampilan lokal boleh Asia/Jakarta.

Contoh `my.cnf`/parameter yang perlu disamakan pada instalasi langsung adalah `character-set-server=utf8mb4`, `collation-server=utf8mb4_0900_ai_ci` atau keputusan `utf8mb4_bin`, `default-time-zone=+00:00` untuk server, dan sql_mode strict: `ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION`. Jangan mengaktifkan `ALLOW_DATA_RESET` atau `ALLOW_DESTRUCTIVE_SCRIPT` pada server.

## 2. Instalasi dan menjalankan lokal

Clone bundle dari folder ekspor:

```powershell
git clone C:\path\dbd-map-app.bundle C:\Users\<user>\Documents\dbd-map-app
cd C:\Users\<user>\Documents\dbd-map-app
git switch --track -c chore/local-migration-package refs/heads/chore/local-migration-package
corepack enable
corepack prepare pnpm@10.4.1 --activate
pnpm install --frozen-lockfile
```

Salin `docs/pindahan/env.example.template` secara manual menjadi `.env.local`, lalu isi secret melalui password manager. `.env.local` tidak boleh masuk Git. File `.env.example` root tidak dapat ditulis melalui mekanisme proyek saat ini karena diproteksi sebagai file environment; fallback template yang boleh disalin ada di `docs/pindahan/env.example.template`. Isinya hanya nama variable dan placeholder.

Untuk database Docker, jalankan:

```powershell
docker compose -f docker-compose.local.yml up -d
pnpm db:migrate:local
pnpm db:verify:local
pnpm dev:local
```

Aplikasi biasanya tersedia di `http://localhost:3000`. Jika port itu sibuk, server mencari port berikutnya sampai 20 port. Untuk mode produksi lokal, jalankan `pnpm build` kemudian `pnpm start`. Perintah pemeriksaan adalah `pnpm exec tsc --noEmit`, `pnpm test`, `pnpm exec drizzle-kit check`, dan `git diff --check`.

## 3. Environment dan ketergantungan platform

`DATABASE_URL` wajib untuk database dan Drizzle. `JWT_SECRET` wajib untuk cookie/session. `RATE_LIMIT_SECRET` menjaga identitas rate-limit tetap konsisten. `PATIENT_DATA_ENCRYPTION_KEY_B64` wajib sama persis dengan lingkungan asal jika data pasien lama dipindahkan; bila berbeda, ciphertext lama tidak dapat didekripsi dan blind index lama tidak dapat dicari. Untuk database dummy, buat kunci 32-byte baru dan jangan pernah mencampurnya dengan kunci produksi.

OAuth memakai `VITE_APP_ID`, `OAUTH_SERVER_URL`, dan `OWNER_OPEN_ID`. Storage, upload screenshot laporan masalah, notifikasi owner, Google Maps proxy, LLM, image generation, dan voice transcription menggunakan `BUILT_IN_FORGE_API_URL`, `BUILT_IN_FORGE_API_KEY`, serta pasangan `VITE_FRONTEND_FORGE_*`. Tanpa Forge, local login, database, dan fitur inti dapat diuji, tetapi OAuth platform, upload screenshot, notifikasi owner, map proxy, LLM/voice/image akan gagal atau harus dinonaktifkan sementara. Jangan mengganti kode pada paket ini; gunakan stub/config lokal hanya setelah ada keputusan produk.

Pemakaian environment dapat dilacak pada `server/_core/env.ts`, `server/_core/index.ts`, `server/_core/sdk.ts`, `server/storage.ts`, `server/_core/storageProxy.ts`, `server/_core/map.ts`, `server/_core/notification.ts`, `server/_core/llm.ts`, `server/_core/voiceTranscription.ts`, `server/_core/imageGeneration.ts`, `client/src/main.tsx`, dan script lokal. `import.meta.env` yang terdeteksi adalah `DEV`, `VITE_FRONTEND_FORGE_API_URL`, dan `VITE_FRONTEND_FORGE_API_KEY`.

## 4. Database, migration, dan drift metadata

Repo menggunakan Drizzle dialect MySQL dengan schema `drizzle/schema.ts` dan output `drizzle/`. Ada 18 migration dari `0000` sampai `0017`; ringkasan lengkap ada di `INVENTARIS-DAN-CHECKLIST.md`. Database yang tersedia read-only adalah TiDB Serverless-compatible (`8.0.11-TiDB-v8.5.3-serverless`), bukan MySQL murni. `__drizzle_migrations` berisi 17 entri dengan hash untuk `0000`–`0016`. Hash `0017_strong_bloodscream.sql` belum ada, tetapi `information_schema` mengonfirmasi kolom `users.username varchar(64)` dan `users.isPrimaryAdmin tinyint(1)` sudah ada. Ini drift metadata, bukan alasan untuk menjalankan migration otomatis. Rekonsiliasi harus menjadi keputusan terpisah.

Database kosong lokal normalnya tidak memerlukan `repair-stage4-migration-journal.mjs`; gunakan `pnpm db:migrate:local` setelah memastikan `DATABASE_URL` benar-benar lokal. Script repair hanya untuk kasus journal stage tertentu setelah backup dan inspeksi manual. Jangan jalankan script repair, seed, reset, atau migrate terhadap database operasional.

TiDB berbeda dari MySQL 8 pada lapisan distributed transaction, komentar/metadata DDL, kompatibilitas savepoint, dan kebutuhan TLS. `mysqldump` 8.0.46 diuji read-only dan gagal pada `ROLLBACK TO SAVEPOINT sp does not exist (1305)`. Karena itu dump struktur dibuat dengan `SHOW CREATE TABLE` per tabel di luar repo: `/home/ubuntu/dbd-jepara-migration-export/dbd_jepara_schema_show_create.sql`. File ini tidak berisi baris data.

## 5. Jalur dummy, master, dan data asli

Jalur dummy adalah database kosong → migration → master data contoh yang telah direview → admin lokal pertama → login dan smoke test. Script `recover-admin-local-account.mjs` hanya untuk database lokal, memerlukan password yang diberikan melalui `LOCAL_ADMIN_INITIAL_PASSWORD`, dan ditolak bila `NODE_ENV=production`, host bukan localhost/127.0.0.1/::1, atau `ALLOW_DESTRUCTIVE_SCRIPT` bukan `yes`. `ALLOW_DESTRUCTIVE_SCRIPT=yes` tidak boleh disimpan permanen; set hanya pada satu perintah PowerShell dan hapus setelah selesai.

Master data saat inventaris berjumlah `provinces=1`, `regencies=16`, `puskesmas=21`, dan `fasyankes=7`. Angka ini berasal dari metadata/count dan tidak disertai isi kolom teks. Script pengisi yang ada adalah `scripts/seed-db.mjs`, `scripts/quick-seed.mjs`, `scripts/parse-jepara-data.py`, `scripts/import-jepara-data.py`, dan `scripts/extract-jepara-cases.py`; tidak ada yang dijalankan oleh paket ini. Karena instruksi terbaru melarang membaca kolom teks bebas, ekspor data-only master tidak dijalankan; cara ekspornya tetap disiapkan di bawah dan hanya boleh memuat empat tabel master.

Jalur data asli belum dijalankan dan belum diizinkan. Bila kelak mendapat konfirmasi eksplisit, gunakan dump terenkripsi di disk terpisah, bukan chat/email, dengan backup sebelum impor, kunci enkripsi yang sama, dan verifikasi jumlah baris/dekripsi. Jangan pernah menyertakan `users`, `dbd_cases`, `case_history`, atau `auth_audit` dalam master-only export. Setelah restore tervalidasi, hapus dump dengan secure erase sesuai kebijakan organisasi.

Perintah dump master-only yang disiapkan, tetapi tidak dijalankan pada sesi ini karena akan membaca kolom teks master:

```powershell
mysqldump --no-create-info --skip-triggers --single-transaction --default-character-set=utf8mb4 `
  dbd_jepara_local provinces regencies puskesmas fasyankes > master-data-only.sql
```

Untuk TiDB, gunakan exporter `SELECT` terkontrol setelah izin membaca master diberikan; jangan sertakan `users`, `dbd_cases`, `case_history`, atau `auth_audit`.

Perintah dump penuh yang hanya disiapkan untuk keputusan terpisah, bukan untuk dijalankan sekarang:

```powershell
mysqldump --single-transaction --routines --triggers --events --hex-blob --default-character-set=utf8mb4 --set-gtid-purged=OFF -h <host> -P <port> -u <user> -p <database> > full-backup.sql
```

`create-stage4-backup.mjs` harus dievaluasi sebagai helper aplikasi, bukan pengganti backup DBA: cek apakah ia mengunci transaksi, menutup koneksi, menyimpan output terenkripsi, dan dapat direstore sebelum mengandalkannya. Jangan menimpa backup lama.

## 6. Keamanan operasi dan deployment

Cookie berada di `server/_core/cookies.ts:42-50`: `httpOnly=true`, `sameSite=none`, dan `secure` pada production atau request HTTPS. Express memakai `trust proxy=true` pada `server/_core/index.ts:33-35`; pada deployment nyata proxy yang dipercaya harus dibatasi sesuai arsitektur. HTTPS reverse proxy, CORS/origin, logging, dan redirect HTTPS harus diuji di domain final.

Server production wajib memakai user DB minimal non-root, port DB private, secret manager, rotasi secret, backup terenkripsi, dan restore drill. `ALLOW_DATA_RESET` serta `ALLOW_DESTRUCTIVE_SCRIPT` harus unset. Logging tidak boleh menyimpan passwordHash, token, URL database, kunci enkripsi, atau data pasien. Buat user DB lokal dengan hak minimal di dokumentasi saja; contoh SQL ada di `INVENTARIS-DAN-CHECKLIST.md`.

## 7. Pemeriksaan keamanan dan error inventory

Peringatan integritas instruksi muncul setelah tool `functions.exec` bernama `migration-readonly-compare-2` dan output metadata. Query yang dijalankan hanya `SELECT id, hash, created_at FROM __drizzle_migrations` serta query `information_schema.COLUMNS` untuk `users.isPrimaryAdmin` dan `users.username`; kolom yang terlibat hanya metadata migration dan dua kolom users tersebut. Sebelumnya tool `migration-structure-export` menjalankan `SHOW CREATE TABLE` untuk semua base table; tool itu hanya menghasilkan DDL. Tidak ada output instruksi yang diikuti.

Hasil static/error inventory yang relevan adalah drift migration `0017` di metadata, incompatibility TiDB pada mysqldump savepoint, dan ketergantungan Forge di luar platform. Build/dev/test harus dijalankan ulang di Windows setelah clone. Error yang muncul karena hak akses terbaru perlu diuji per role: publik tidak boleh memanggil analytics protected; Admin Fasilitas/Petugas harus memakai facility scope; Admin Dinkes memakai endpoint analitik yang diizinkan. Temuan privasi Item 6 tetap read-only dan tidak diubah oleh paket.

## 8. Riwayat Git dan file ekspor

Bundle Git lengkap berada di `/home/ubuntu/dbd-jepara-migration-export/dbd-map-app.bundle` dan `git bundle verify` menyatakan bundle lengkap/valid. Zip kode tanpa `.git` tetap dapat dipulihkan riwayatnya dengan bundle. `data/jepara-dbd-2023.json` pernah ter-commit pada `860916b`; perlakukan sebagai historis sensitif dan jangan menambahkannya ke laporan/data dump.

Remote `user_github` menunjuk ke repository GitHub organisasi/akun `hemakuid01-gif`, tetapi status privat/public tidak dapat dipastikan dari bundle lokal. Cek Visibility di GitHub repository settings tanpa membagikan token. Pencarian riwayat nama file sensitif hanya menemukan `server/admin-secret.test.ts` pada commit `d8ff21f22449a83aec9132fe329f51b896aaf00a`; tidak ada `.env*` yang terdeteksi dalam riwayat yang dipindai. Nilai rahasia tidak dibuka.

## 9. Batas paket dan keputusan berikutnya

Paket ini tidak membuat dump data pasien, tidak menjalankan migration/seed/reset, dan tidak mengubah database, akun, role, schema, `.env`, secret, atau logika. Keputusan yang tersisa adalah pilihan MySQL versus Docker, collation target, rekonsiliasi migration `0017`, mode lokal tanpa Forge/OAuth, status privat GitHub, dan apakah suatu saat data asli memang akan dipindahkan. Konfirmasi `ya, buat dump data` diperlukan sebelum proses data asli apa pun.
