# Cara aman menjalankan script database lokal

Script yang dapat menulis, memperbarui, atau menghapus database sekarang memakai guard yang sama di `scripts/destructive-script-guard.mjs`. Guard menolak eksekusi jika `DATABASE_URL` kosong/tidak valid, `NODE_ENV=production`, host bukan `localhost`, `127.0.0.1`, atau `::1`, atau flag eksplisit belum diberikan.

## Persiapan

1. Pastikan MySQL lokal berjalan dan gunakan database pengembangan, bukan database produksi.
2. Dari PowerShell, masuk ke folder proyek:

```powershell
cd C:\Users\<nama>\Documents\dbd-map-app
```

3. Set environment hanya pada sesi terminal tersebut. Isi password tetap berada di environment lokal dan tidak ditulis ke dokumentasi atau commit:

```powershell
$env:NODE_ENV = "development"
$env:DATABASE_URL = "mysql://USER:PASSWORD@127.0.0.1:3306/dbd_jepara_local"
$env:ALLOW_DESTRUCTIVE_SCRIPT = "yes"
```

4. Pastikan database sudah dibackup dan Anda memang siap menerima perubahan data sebelum menjalankan script.

## Script yang dilindungi

- `scripts/quick-seed.mjs` — menghapus isi `dbd_cases`, `regencies`, dan `provinces`, lalu mengisi data Jepara.
- `scripts/seed-jepara-only.mjs` — menghapus data master/kasus lalu mengisi data contoh Jepara.
- `scripts/seed-db.mjs` — menambahkan data master provinsi/regency.
- `scripts/migrate-patient-encryption.mjs` — memperbarui/mengenkripsi field data pasien.
- `scripts/recover-admin-local-account.mjs` — membuat atau memperbarui akun admin lokal; juga memerlukan `LOCAL_ADMIN_INITIAL_PASSWORD`.
- `scripts/repair-stage4-migration-journal.mjs` — dapat mengubah journal migration dan struktur legacy, sehingga diperlakukan sebagai script berisiko tinggi.

`scripts/create-stage4-backup.mjs` tidak menjalankan `DROP` ke database sumber; teks `DROP TABLE IF EXISTS` di dalamnya hanya ditulis ke file backup. Script tersebut tetap harus dipakai dengan hati-hati, tetapi tidak termasuk target guard ini.

`server/db-reset.ts` dan router reset aplikasi tidak diubah oleh pekerjaan ini. Keduanya tetap memiliki mekanisme konfirmasi dan backup sesuai implementasi yang sudah ada.

## Menjalankan

Jalankan hanya script yang memang diperlukan, misalnya:

```powershell
node scripts/quick-seed.mjs
```

Jangan menjalankan seed atau reset terhadap database produksi. Jika guard menolak, baca alasannya dan perbaiki environment lokal—jangan menghapus guard atau mengganti host produksi menjadi seolah-olah lokal.

Setelah selesai, hapus flag dari sesi terminal:

```powershell
Remove-Item Env:ALLOW_DESTRUCTIVE_SCRIPT
```

Guard tidak mencetak password atau URL database lengkap. Hanya nama host lokal dapat disebut pada pesan error.
