# Inventaris dan checklist paket pemindahan

## Status sumber

- HEAD dasar: `6397e80f0059ac383c8f23810d2ad0f2863bed73`
- Branch paket: `chore/local-migration-package`
- Scope branch: dokumentasi/template saja.
- Database yang terbaca read-only: TiDB Serverless-compatible, bukan MySQL murni.
- Metadata database: 17 entri migration; repo memiliki 18 file SQL. `0017_strong_bloodscream.sql` belum tercatat, tetapi kolom `users.username` sudah ada.

## Environment dan layanan

| Nama | Dipakai di | Lokal wajib? | Dampak bila kosong | Penanganan |
|---|---|---:|---|---|
| `DATABASE_URL` | `server/_core/env.ts:5`, `drizzle.config.ts:4` | Ya | DB, login lokal, tRPC data gagal | Isi URL DB lokal; jangan commit |
| `JWT_SECRET` | `server/_core/env.ts:3`, SDK/session | Ya untuk session | cookie/session tidak aman/tidak jalan | Secret baru untuk dummy; rotasi untuk server |
| `RATE_LIMIT_SECRET` | server auth/rate-limit | Ya untuk rate limit konsisten | rate limit dapat gagal/berubah | Secret baru per lingkungan |
| `PATIENT_DATA_ENCRYPTION_KEY_B64` | `server/_core/env.ts:4`, `server/db.ts` | Ya untuk data pasien terenkripsi | pasien lama tidak dapat didekripsi/search | Harus identik dengan asal bila membawa data asli |
| `VITE_APP_ID`, `OAUTH_SERVER_URL`, `OWNER_OPEN_ID` | OAuth server/client | Tidak untuk local login | OAuth platform tidak jalan | Gunakan local login atau konfigurasi OAuth valid |
| `BUILT_IN_FORGE_API_URL`, `BUILT_IN_FORGE_API_KEY` | storage, maps, notification, LLM, voice | Tidak untuk core local login | upload screenshot, notifyOwner, map proxy, LLM/voice gagal | Stub/nonaktifkan fitur platform pada mode lokal |
| `VITE_FRONTEND_FORGE_API_URL`, `VITE_FRONTEND_FORGE_API_KEY` | frontend Forge client | Tidak untuk core local login | fitur Forge frontend gagal | Isi hanya jika platform proxy tersedia |
| `PORT`, `NODE_ENV` | `server/_core/index.ts` | `PORT` opsional | port default 3000 / mode salah | `PORT=3000`, `NODE_ENV=development` |
| `ALLOW_DATA_RESET`, `ALLOW_DESTRUCTIVE_SCRIPT`, `LOCAL_ADMIN_INITIAL_PASSWORD` | guard/scripts | Tidak | operasi destruktif lokal ditolak | Jangan isi pada server; hanya host lokal terpisah |

Catatan: `process.env` juga dibaca di `scripts/`, `drizzle.config.ts`, dan frontend mengakses `import.meta.env.DEV`, `VITE_FRONTEND_FORGE_API_URL`, serta `VITE_FRONTEND_FORGE_API_KEY`. Tidak ada `.env` yang dibawa ke branch.

## Checklist sebelum jalan

- [ ] Windows 10 22H2 atau Windows 11 23H2+, 64-bit.
- [ ] Node.js LTS; gunakan Node 22.x untuk mengikuti kompatibilitas pnpm 10 dan stack saat ini.
- [ ] pnpm tepat `10.4.1` dari `packageManager` dan lockfile v9.
- [ ] Git for Windows; VS Code; ekstensi TypeScript, ESLint/Prettier bila dipakai, Docker bila memakai Compose, dan MySQL client.
- [ ] MySQL 8.0.46 langsung atau Docker Desktop + WSL2.
- [ ] `pnpm install --frozen-lockfile` selesai.
- [ ] `.env.local` dibuat dari `.env.example`, tidak di-commit.
- [ ] Database lokal kosong dan terpisah dari database operasional.
- [ ] `pnpm db:migrate:local` hanya diarahkan ke database lokal.

## MySQL/TiDB compatibility

Sumber read-only saat inventaris mengembalikan `8.0.11-TiDB-v8.5.3-serverless`, `utf8mb4_bin`, `SYSTEM/UTC`, dan sql_mode strict. Target lokal yang direkomendasikan adalah MySQL Community 8.0.46 dengan `utf8mb4`; Compose menyetel `utf8mb4_0900_ai_ci`, sehingga collation perlu diputuskan sebelum impor. Untuk pencarian/hash dan perbandingan nama, perbedaan `utf8mb4_bin` versus `utf8mb4_0900_ai_ci` dapat mengubah sensitivitas huruf dan urutan.

TiDB menampilkan komentar `/*T!...*/`, memiliki perilaku distributed/transaction yang berbeda, dan dump standar gagal dengan `ROLLBACK TO SAVEPOINT sp does not exist (1305)`. Karena itu struktur diekspor dengan `SHOW CREATE TABLE`; jangan memakai dump tersebut sebagai migration otomatis tanpa review. SSL juga berbeda: TiDB Serverless biasanya memerlukan TLS/certificate dari provider, sedangkan MySQL localhost umumnya tidak. Database asal bukan MySQL murni; uji kompatibilitas di database terpisah.

## Migration

Urutan file: `0000_small_sentinel.sql` (users), `0001_misty_stingray.sql` (case history, cases, provinces, regencies), `0002_bright_chat.sql` (alerts, notifications), `0003_broken_sandman.sql` (risk assessments dan risk/patient awal), `0004_needy_blink.sql` (kolom pasien plaintext sementara), `0005_slimy_spencer_smythe.sql` (kolom pasien terenkripsi), `0006_right_wasp.sql` (puskesmas, fasyankes, relasi kasus), `0007_purple_firelord.sql` (verifikasi kasus lama), `0008_gifted_warlock.sql` (foto profil), `0009_silly_karma.sql` (avatar preset), `0010_skinny_tag.sql` (clinical status), `0011_cheerful_sersi.sql` (organisasi/fasilitas pengguna), `0012_lowly_mentallo.sql` (rate limit), `0013_perpetual_bedlam.sql` (hapus kolom plaintext pasien), `0014_purple_vector.sql` (blind/search hash nama), `0015_quick_marrow.sql` (indeks blind hash), `0016_powerful_wonder_man.sql` (primary admin), `0017_strong_bloodscream.sql` (username unique).

Repo journal `drizzle/meta/_journal.json` memiliki 18 entri. Database read-only hanya memiliki hash `0000` sampai `0016`; hash `0017` tidak ada. Kolom `users.isPrimaryAdmin` dan `users.username` terdeteksi ada. Ini adalah drift metadata yang harus direkonsiliasi secara manual sebelum migration apa pun; paket ini tidak memperbaikinya.

Untuk database lokal kosong, perintah yang disiapkan adalah:

```powershell
pnpm install --frozen-lockfile
Copy-Item .env.example .env.local
# isi DATABASE_URL ke dbd_jepara_local
pnpm db:migrate:local
pnpm db:verify:local
```

`repair-stage4-migration-journal.mjs` hanya untuk memperbaiki metadata journal pada kondisi stage tertentu setelah pemeriksaan manual. Database baru normal tidak perlu repair. Jangan menjalankannya di produksi atau TiDB tanpa prosedur backup, review SQL, dan persetujuan terpisah.

## Tabel dan jumlah baris read-only

Estimasi `TABLE_ROWS` dan ukuran InnoDB dari metadata, bukan `COUNT(*)` pasien:

| Tabel | Baris | Data+index perkiraan | Klasifikasi |
|---|---:|---:|---|
| `users` | 5 | 520+0 B | akun/PII akses |
| `dbd_cases` | 9 | 1,350+432 B | kasus; field pasien terenkripsi |
| `case_history` | 16 | 640+0 B | audit kasus |
| `auth_audit` | 99 | 1,584+0 B | audit login |
| `provinces` | 1 | 27+0 B | master wilayah |
| `regencies` | 16 | 560+0 B | master wilayah |
| `puskesmas` | 21 | 672+0 B | master fasilitas |
| `fasyankes` | 7 | 224+0 B | master fasilitas |
| `alerts` | 0 | 0 B | log/konfigurasi alert |
| `notifications` | 0 | 0 B | log notifikasi |
| `login_rate_limits` | 0 | 0 B | sementara, tidak dipindahkan |
| `risk_assessments` | 0 | 0 B | analitik |
| `__drizzle_migrations` | 17 | 408 B | metadata migration |

Aplikasi tidak mendefinisikan event, view, trigger, procedure, atau function SQL pada migration. `SHOW` read-only juga mengembalikan tidak ada view, trigger, atau event.

## Master data

Script yang terkait: `scripts/seed-db.mjs`, `scripts/quick-seed.mjs`, `scripts/parse-jepara-data.py`, `scripts/import-jepara-data.py`, dan `scripts/extract-jepara-cases.py`. Script tersebut tidak dijalankan dalam paket ini. Ekspor data-only master yang aman harus membatasi tabel ke `provinces`, `regencies`, `puskesmas`, dan `fasyankes`; jangan menyertakan `users`, `dbd_cases`, `case_history`, atau `auth_audit`.

Contoh perintah manual setelah memilih target file aman, tidak untuk database operasional:

```powershell
mysqldump --no-create-info --skip-triggers --single-transaction --default-character-set=utf8mb4 `
  dbd_jepara_local provinces regencies puskesmas fasyankes > master-data-only.sql
```

Untuk TiDB Serverless, gunakan exporter `SHOW/SELECT` khusus; `mysqldump` standar gagal pada savepoint. File master-only hasil inventaris berada di luar repo dan tidak dicommit.

## Jalur dummy dan admin lokal

Jalur dummy: database kosong → migration → master seed yang telah direview → buat akun lokal pertama melalui mekanisme resmi, bukan password hard-code → login → smoke test. `recover-admin-local-account.mjs` memerlukan `LOCAL_ADMIN_INITIAL_PASSWORD`, `DATABASE_URL`, `NODE_ENV` bukan production, host database lokal, dan `ALLOW_DESTRUCTIVE_SCRIPT=yes`; ia melakukan upsert akun admin lokal, sehingga hanya boleh dipakai pada DB dummy baru dan setelah memastikan belum ada akun yang perlu dipertahankan. Flag tidak boleh diset di server.

Jalur data asli belum diizinkan. Setelah konfirmasi terpisah, siapkan backup terenkripsi, kunci enkripsi pasien yang sama, validasi jumlah baris, dan uji dekripsi tanpa menaruh pasien ke laporan. Hapus dump secara aman setelah restore terverifikasi.

## Bundle dan clone

Bundle Git diverifikasi lengkap di luar repo. Clone di Windows:

```powershell
git clone C:\path\dbd-map-app.bundle C:\Users\<user>\Documents\dbd-map-app
git -C C:\Users\<user>\Documents\dbd-map-app switch --track -c chore/local-migration-package refs/heads/chore/local-migration-package
```

Jika clone menampilkan branch remote bundle, checkout commit `6397e80f0059ac383c8f23810d2ad0f2863bed73` atau branch paket tersebut.

## Operasi lokal Windows

```powershell
cd C:\Users\<user>\Documents\dbd-map-app
corepack enable
corepack prepare pnpm@10.4.1 --activate
pnpm --version
pnpm install --frozen-lockfile
Copy-Item .env.example .env.local
pnpm db:migrate:local
pnpm dev:local
```

Buka `http://localhost:3000`. Jika port sibuk, server mencari port berikutnya sampai 20 port (`server/_core/index.ts:22-29`). Production local: `pnpm build`, lalu `pnpm start`. Test: `pnpm test`; TypeScript: `pnpm exec tsc --noEmit`; migration lint: `pnpm exec drizzle-kit check`.

Dua test yang memakai guard database dapat skip tanpa DB. Jalankan test tersebut hanya setelah membuat database test terpisah dan mengarahkan `DATABASE_URL` test; jangan gunakan DB operasional. Nama test/skip harus dibaca dari output Vitest saat verifikasi branch ini.

Smoke test: publik hanya map dan endpoint publik; Admin Dinkes dapat dashboard/analitik yang diizinkan; Admin Fasilitas hanya facility scope; Petugas hanya input/kelola sesuai facility scope. Uji URL langsung, bukan hanya menu.

## Deployment checklist

- [ ] HTTPS reverse proxy dan redirect HTTP ditetapkan.
- [ ] Cookie `httpOnly`, `sameSite=none`, dan `secure` production tervalidasi (`server/_core/cookies.ts:42-50`).
- [ ] `trust proxy` hanya mempercayai proxy yang benar, bukan jaringan publik sembarang (`server/_core/index.ts:33-35`).
- [ ] CORS/origin reverse proxy diuji; endpoint tRPC tidak dibuka tanpa HTTPS.
- [ ] Gunakan user DB non-root dengan hak minimal; port DB tidak terbuka ke internet.
- [ ] Backup terenkripsi dan restore drill terjadwal.
- [ ] Rotasi `JWT_SECRET`, `RATE_LIMIT_SECRET`, dan kunci platform.
- [ ] `ALLOW_DATA_RESET` dan `ALLOW_DESTRUCTIVE_SCRIPT` kosong/unset di production.
- [ ] `PATIENT_DATA_ENCRYPTION_KEY_B64` dipindahkan lewat secret manager dan sama persis bila membawa data asli.
- [ ] Logging tidak menulis password, token, URL DB, atau pasien.

SQL contoh user lokal, tidak dijalankan:

```sql
CREATE USER 'dbd_app'@'localhost' IDENTIFIED BY '<LOCAL_PASSWORD_FROM_SECRET_STORE>';
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, INDEX, REFERENCES ON dbd_jepara_local.* TO 'dbd_app'@'localhost';
FLUSH PRIVILEGES;
```

## Masalah umum dan error inventory

- Versi Node/pnpm berbeda: gunakan Node 22.x dan pnpm 10.4.1; `packageManager` memiliki hash integrity. `pnpm.patchedDependencies`/`pnpm.overrides` di `package.json` menghasilkan warning pada pnpm baru karena konfigurasi lama tidak dibaca; jangan mengganti lockfile dalam paket ini. Patch `wouter@3.7.1` dan override `tailwindcss>nanoid=3.3.7` harus dipertahankan.
- Charset/collation/timezone: samakan `utf8mb4`, tinjau `utf8mb4_bin` versus `utf8mb4_0900_ai_ci`, dan gunakan UTC untuk persistence sesuai kode.
- Path Windows: gunakan PowerShell, hindari path file upload Linux, dan pastikan `code`/`pnpm` ada di PATH.
- Kunci enkripsi berbeda: data pasien lama tidak bisa dibaca/search.
- Native dependency/port: reinstall dengan lockfile; cek port 3000–3019.
- TiDB dump: `mysqldump` gagal `ROLLBACK TO SAVEPOINT sp`; gunakan `SHOW CREATE TABLE` untuk struktur.

Inventaris statis platform menunjukkan upload screenshot `system.reportIssue` dan `notifyOwner` bergantung Forge; OAuth bergantung `OAUTH_SERVER_URL`; maps memakai Google Maps proxy; LLM/voice/image storage memakai Forge. Di luar platform, fitur-fitur itu tidak tersedia tanpa pengganti minimal atau mode lokal.

Pencarian riwayat Git hanya menemukan `server/admin-secret.test.ts` pada commit `d8ff21f22449a83aec9132fe329f51b896aaf00a`; tidak ada file `.env*`, dan nilai secret tidak dibuka. `data/jepara-dbd-2023.json` pernah ter-commit pada commit `860916b` dan harus diperlakukan sebagai data historis sensitif walaupun tidak dimasukkan ke paket. Remote GitHub terlihat pada remote `user_github`; status privat/public tidak dapat dipastikan dari bundle lokal saja dan harus dicek di GitHub repository settings tanpa membagikan URL/token.

## Keputusan yang masih dibutuhkan

1. Target lokal: MySQL 8.0.46 langsung atau Docker Compose.
2. Collation target: `utf8mb4_0900_ai_ci` atau samakan `utf8mb4_bin` dengan sumber TiDB.
3. Apakah membawa data pasien asli; belum ada dump data asli dibuat.
4. Rekonsiliasi metadata migration `0017` yang belum tercatat walaupun kolom sudah ada.
5. Pengganti layanan Forge/OAuth untuk mode lokal.
6. Konfirmasi status privat repository GitHub.
