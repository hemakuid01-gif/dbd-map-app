# Audit Teknis Read-only DBD Jepara Surveillance

Tanggal audit: 1 Desember 2026  
Checkpoint kode: `6e8a3a4`  
Mode: read-only. Tidak ada kode, database, migration, password, atau konfigurasi rahasia yang diubah selama audit ini.

## Kesimpulan singkat

Aplikasi sudah berada pada tahap **dapat dibangun dan diuji secara teknis**, tetapi belum tepat disebut sempurna atau siap dipublikasikan tanpa hardening tambahan. Alur login lokal, session, rate limiting, audit autentikasi, RBAC, input kasus, dashboard, peta, ekspor, dan perlindungan PII sudah memiliki implementasi nyata dan test.

Verifikasi aktual berhasil:

- TypeScript: lulus.
- Test: **41 file dan 145 test lulus**.
- Production build: lulus.
- `git diff --check`: lulus.
- `pnpm exec drizzle-kit check`: lulus.
- Git working tree bersih pada checkpoint `6e8a3a4`.

Estimasi penyelesaian berikut adalah **coverage audit**, bukan persentase kesiapan produksi. Dari 9 kelompok pemeriksaan utama, 7 sudah memiliki bukti implementasi dan pengujian, sedangkan 2 masih memerlukan hardening atau keputusan operasional. Jadi coverage teknis yang sudah terverifikasi sekitar **7/9 = 78%**. Angka ini tidak berarti aplikasi 78% aman untuk publik; risiko notifikasi publik, utilitas reset/seed, validasi referensi fasilitas, dan kesiapan operasional masih harus dibereskan.

## 1. Struktur proyek

- `client/src/App.tsx`: route frontend dan lazy loading halaman peta.
- `client/src/pages/`: halaman Home, Login, Map, Admin Dashboard, Report Case, persetujuan akun, pengguna, aktivitas, pengaturan akun, Portal Fasilitas, dan Kelola Petugas.
- `client/src/components/`: layout dashboard, form kasus, tabel pasien, komponen peta, ekspor, dialog, toast, loading state, dan komponen administrasi.
- `server/routers.ts`: kontrak tRPC untuk login, registrasi, akun, kasus, ekspor, analitik, alert, dan administrasi.
- `server/db.ts`: query database, scope fasilitas, enkripsi/dekripsi field pasien, perhitungan umur, dan agregasi.
- `server/_core/trpc.ts`: guard `protectedProcedure`, `adminProcedure`, dan `primaryAdminProcedure`.
- `drizzle/schema.ts`: schema tabel users, fasilitas, kasus DBD, audit, rate limit, alert, dan notifikasi.
- `drizzle/*.sql` serta `drizzle/meta/`: migration dan snapshot Drizzle.
- `scripts/`: utilitas seed, backup, verifikasi database lokal, recovery akun lokal, dan migrasi enkripsi.
- `docs/`: SOP, panduan Windows/VS Code, dan audit sebelumnya.

Struktur cukup jelas untuk dikembangkan, tetapi `server/routers.ts` masih sangat besar. Ini meningkatkan risiko regresi dan menyulitkan review keamanan. Pemecahan router berdasarkan domain sebaiknya menjadi pekerjaan menengah, bukan perbaikan darurat.

## 2. Status halaman dan fitur

### Selesai / terverifikasi

- **Login lokal**: menerima email atau username; password memakai scrypt; ada status aktif/disetujui; rate limiting dan audit autentikasi tersedia. Bukti: `server/routers.ts`, `server/auth-security.ts`, test auth.
- **Session**: cookie httpOnly, SameSite/Secure, context membaca user dari session, dan `auth.me` tidak mengirim `passwordHash`. Alur redirect setelah login menuju `/` sudah diuji.
- **Home**: menyediakan akses ke Dashboard Admin Dinkes untuk Admin Dinkes dan Portal Fasilitas untuk akun fasilitas. Bukti: `client/src/pages/Home.tsx`.
- **RBAC backend**: Admin Dinkes ditentukan oleh kombinasi `role=admin` dan `organizationRole=dinkes_admin`; Admin Utama menambahkan `isPrimaryAdmin=true`. Bukti: `server/_core/trpc.ts`.
- **Perlindungan Admin Utama**: pembuatan Admin Dinkes tambahan dan tindakan sensitif memakai `primaryAdminProcedure`; test menolak facility staff yang mencoba membawa flag primary admin.
- **Portal fasilitas**: Admin Fasilitas dapat mengelola petugas fasilitas; Petugas Fasilitas tidak mendapatkan menu pengelolaan petugas. Scope juga diperiksa di backend.
- **Form kasus baru**: membuat satu baris per pasien, menghitung umur dari tanggal lahir, menyimpan status klinis, koordinat, fasilitas, dan tanggal laporan. `createDBDCase` mengatur `isVerified: true` secara eksplisit.
- **Perlindungan data pasien**: nama, tanggal lahir, gender, NIK, alamat, dan riwayat perjalanan diproses melalui enkripsi aplikasi; pencarian nama menggunakan blind index. Bukti: `drizzle/schema.ts`, helper crypto pasien, dan test patient crypto.
- **Peta publik**: response kasus publik memakai allowlist dan tidak mengirim PII pasien, pelapor, blind index, atau metadata internal. Bukti checkpoint Tahap 4 dan `server/public-case.test.ts`.
- **Manajemen kasus**: list internal, filter tanggal/wilayah/status, update/delete dengan pemeriksaan scope fasilitas, ekspor CSV admin, dan pembatasan import bulk 5.000 baris.
- **Dashboard dan analitik**: statistik, tren, rekap bulanan/tahunan, prioritas wilayah, risk assessment, tooltip/legend peta, loading state, dan ekspor grafik memiliki implementasi serta test terkait.
- **Ekspor**: CSV, Excel/PDF/gambar pada sisi frontend memiliki helper dan test. Ekspor pasien dibatasi guard admin pada endpoint CSV.
- **Migration**: journal berisi 18 entry dari `0000` sampai `0017`, jumlah file SQL juga 18, dan `drizzle-kit check` menyatakan schema/migration valid secara sintaks/journal.

### Setengah jadi / perlu hardening

- **Notifikasi dan alert**: `alerts.getActive`, `alerts.getRecentNotifications`, dan `alerts.getUnreadCount` masih memakai `publicProcedure`. Isi notifikasi memuat nama wilayah, jumlah kasus, ambang, pesan, dan severity. Untuk aplikasi publik ini terlalu terbuka; minimal perlu allowlist data publik yang jelas atau diubah menjadi endpoint terproteksi.
- **Status verifikasi schema**: kolom `dbd_cases.isVerified` default-nya masih `false`, walaupun jalur `createDBDCase` mengatur `true`. Ini dapat membingungkan saat ada import SQL, script lama, atau jalur penulisan baru. Kebijakan "semua kasus otomatis verified" belum tercermin konsisten di default schema.
- **Referensi fasilitas pada pembuatan kasus**: untuk akun Dinkes, `fasyankesName` dapat memicu `getOrCreateFasyankes`, sehingga nama bebas berpotensi membuat master fasilitas duplikat atau salah eja. Untuk data resmi, sebaiknya pilih ID master yang sudah ada dan batasi pembuatan master ke alur administrasi khusus.
- **Pemakaian akun fasilitas**: schema belum menunjukkan foreign key database yang kuat antara `users.facilityId` dan tabel puskesmas/fasyankes. Scope memang diperiksa di kode, tetapi integritas data masih bergantung pada aplikasi.
- **Audit log**: tersedia audit autentikasi, aktivitas akun, dan riwayat kasus. Namun field `details`, `previousData`, atau `newData` perlu ditinjau berkala agar tidak menyimpan PII mentah secara tidak sengaja.
- **Responsivitas dan accessibility**: kode menggunakan breakpoint, label, focus ring, skeleton, dan komponen Radix. Ini cukup baik secara statis, tetapi belum merupakan pengujian browser menyeluruh pada semua halaman, ukuran layar, keyboard-only, dan screen reader.
- **Pemisahan bundle**: peta sudah lazy-loaded, tetapi build masih menghasilkan chunk utama sekitar 1,28 MB dan chunk MapView sekitar 2,25 MB sebelum gzip. Ini warning performa, bukan kegagalan build.

### Belum dikerjakan / tidak terverifikasi

- Pengujian UAT lengkap empat role dengan database bersih dan data realistis belum selesai sebagai satu skenario end-to-end.
- Verifikasi produksi domain, HTTPS, cookie lintas domain, backup terjadwal, restore, monitoring, dan firewall bukan bagian yang dapat dinyatakan selesai dari test lokal ini.
- Constraint database untuk "satu Admin Fasilitas aktif per fasilitas" belum terbukti tersedia sebagai unique constraint/trigger database. Saat ini kebijakan terutama berada pada logika aplikasi.
- Tidak ada bukti audit ini bahwa semua data master puskesmas telah diverifikasi lengkap terhadap sumber resmi terbaru.

## 3. Login, registrasi, dan hak akses

Bagian yang sudah benar:

- Login publik tidak langsung memberi akses dashboard; session harus terbentuk.
- Password tidak dikirim kembali pada `auth.me`.
- Rate limiting memakai state database dan hash key, bukan menyimpan identifier mentah sebagai key rate limit.
- Akun harus aktif dan disetujui sesuai jenis pendaftaran.
- Endpoint administrasi memakai guard backend, bukan hanya menyembunyikan menu frontend.
- Admin Dinkes tambahan tidak memenuhi `isPrimaryAdmin`, sehingga tidak dapat menjalankan endpoint Admin Utama.

Catatan penting: halaman frontend tetap menampilkan "Akses Ditolak" pada beberapa route ketika URL dibuka langsung oleh role yang salah. Ini bukan celah otorisasi karena endpoint backend tetap dijaga, tetapi sebaiknya route guard dipusatkan agar perilaku lebih konsisten.

## 4. Admin Utama ganda

Audit metadata sebelumnya menemukan dua akun yang memiliki kombinasi `role=admin`, `organizationRole=dinkes_admin`, dan `isPrimaryAdmin=true`, yaitu akun yang tercatat sebagai `dinkesjepara` dan `ervian`. Salah satu temuan historis juga berkaitan dengan akun yang memiliki metadata fasilitas tidak sesuai.

Checkpoint Stage 4A menyatakan bahwa flag Admin Utama pada akun `hemakuid01@gmail.com` sudah diturunkan tanpa mengubah password, role, organizationRole, atau data lain. Namun audit read-only ini tidak melakukan perubahan atau verifikasi ulang langsung terhadap data live. Karena itu, status yang aman untuk dilaporkan adalah: **pernah ada duplikasi dan perlu verifikasi database terpisah sebelum dianggap selesai**. Jangan mengubah organizationRole atau akun mana pun lagi tanpa keputusan eksplisit pemilik proyek.

## 5. Temuan bug dan risiko berdasarkan prioritas

### Prioritas Tinggi

1. **Endpoint notifikasi publik terlalu luas.** Notifikasi operasional dapat dibaca tanpa session. Risiko: informasi wilayah dan jumlah kasus dapat diambil publik tanpa kebutuhan yang jelas. Bukti: `server/routers.ts:1040-1053` dan `server/db-alerts.ts:161-221`.
2. **Belum ada bukti constraint database satu Admin Fasilitas aktif per fasilitas.** Dua akun admin aktif untuk satu fasilitas masih mungkin terjadi jika ada jalur data langsung atau race condition.
3. **Utilitas reset data bersifat destruktif.** `server/db-reset.ts` menghapus seluruh kasus; router memang memakai `primaryAdminProcedure`, konfirmasi teks, dan backup wajib, tetapi script seed lama melakukan `DELETE` terhadap data master/kasus. Script tersebut tidak boleh dijalankan pada database produksi.
4. **Log runtime/network perlu perlindungan.** Log lokal menyimpan response profil dan jejak request. Walaupun audit ini tidak menampilkan password, log aplikasi harus memiliki redaction, rotasi, retention, dan akses terbatas sebelum publikasi.
5. **Data pasien dapat diekspor oleh jalur Admin Dinkes.** Ini sesuai kebutuhan operasional, tetapi harus diperlakukan sebagai data sensitif: kontrol akses, audit unduhan, enkripsi penyimpanan file, dan penghapusan file sementara harus dipastikan pada deployment.

### Prioritas Sedang

1. Ubah default `isVerified` agar konsisten dengan kebijakan otomatis verified, atau hapus konsep verifikasi jika memang tidak lagi digunakan.
2. Hindari `getOrCreateFasyankes` dari nama bebas untuk data resmi; gunakan master facility ID.
3. Tambahkan foreign key atau validasi referensi fasilitas yang konsisten.
4. Pecah `server/routers.ts` menjadi router domain agar review keamanan dan pemeliharaan lebih aman.
5. Tambahkan test untuk endpoint notifikasi, race condition pembuatan admin fasilitas, dan validasi foreign key.
6. Kurangi chunk besar dengan pemecahan bundle ExcelJS, jsPDF/html2canvas, dan MapView yang lebih granular.
7. Periksa dependency langsung yang tampak belum digunakan: AWS SDK dan `framer-motion` terdeteksi tidak memiliki import aplikasi pada pemeriksaan cepat. Hapus hanya setelah konfirmasi penuh dengan lockfile dan kebutuhan deployment.

### Prioritas Rendah

1. Bersihkan TODO/template lama yang masih tersisa agar tidak membingungkan pengembang berikutnya.
2. Hilangkan atau pindahkan halaman/component showcase dan tautan `/components` jika bukan bagian produk.
3. Tambahkan dokumentasi runbook: backup, restore, rotasi secret, incident response, dan prosedur menonaktifkan akun.
4. Tambahkan pengujian visual/browser untuk mobile, keyboard, dan screen reader.

## 6. Data dummy, seed, route mati, dan warning

Repository masih memiliki script seed yang dapat menghapus data sebelum memasukkan data contoh, termasuk `scripts/quick-seed.mjs` dan `scripts/seed-jepara-only.mjs`. Ini sesuai pola pengembangan lokal, tetapi berbahaya jika dijalankan dengan `DATABASE_URL` produksi. Script tersebut perlu diberi guard environment yang tegas atau dipindahkan dari jalur deployment.

Pencarian route menemukan referensi `/components` dari `client/src/pages/ComponentShowcase.tsx`, tetapi route itu tidak terdaftar di `client/src/App.tsx`. Jika halaman showcase tidak diperlukan, tautannya sebaiknya dihapus; jika diperlukan untuk internal, beri route khusus development dan jangan tampilkan pada produk.

Build lulus, tetapi memberi warning chunk besar. `pnpm` juga memberi warning bahwa field `pnpm` pada `package.json` diabaikan oleh versi pnpm yang sedang digunakan. Ini belum mematahkan build, tetapi konfigurasi overrides/patch sebaiknya dipindahkan ke format pnpm yang didukung sebelum deployment reproducible.

## 7. Perhitungan kesiapan

Untuk menghindari angka yang menyesatkan, penilaian dipisah menjadi tiga:

- **Kebenaran build dan test:** 100% pada verifikasi ini karena typecheck, 145 test, build, diff check, dan migration check lulus.
- **Coverage fitur yang diaudit:** sekitar 78% berdasarkan 7 dari 9 kelompok pemeriksaan yang sudah memiliki implementasi dan bukti test.
- **Kesiapan publik:** belum dapat dinyatakan 100% karena endpoint notifikasi publik, constraint admin fasilitas yang belum terbukti di database, utilitas destruktif, hardening log, backup/restore, dan UAT produksi masih perlu ditutup.

## 8. Urutan perbaikan yang disarankan

1. Lindungi endpoint notifikasi atau batasi response-nya menjadi data publik yang memang disetujui.
2. Verifikasi ulang database untuk memastikan hanya ada satu Primary Admin valid; jangan mengubah akun tanpa persetujuan.
3. Terapkan aturan satu Admin Fasilitas aktif per fasilitas dengan desain database yang aman dan rencana menangani data konflik lama.
4. Tambahkan guard environment untuk semua seed/reset dan pastikan hanya database lokal yang boleh menjadi target.
5. Audit log dan ekspor agar PII tidak bocor melalui file sementara, network log, atau monitoring.
6. Konsistenkan `isVerified` dan validasi master fasilitas.
7. Jalankan UAT empat role, browser test mobile/keyboard, backup-restore drill, dan pengujian cookie pada domain final.
8. Baru setelah itu lakukan optimasi bundle dan pembersihan dependency/template.

## 9. File dan database yang berubah

Selama audit read-only terbaru: **tidak ada file kode, schema, migration, database, password, atau secret yang diubah**. File laporan ini adalah artefak audit baru. Checkpoint kode tetap `6e8a3a4`.

## Bukti pemeriksaan utama

- `client/src/App.tsx`
- `client/src/pages/Home.tsx`
- `client/src/components/DashboardLayout.tsx`
- `client/src/pages/AdminDashboard.tsx`
- `client/src/pages/FacilityPortalPage.tsx`
- `server/_core/trpc.ts`
- `server/routers.ts`
- `server/db.ts`
- `server/db-alerts.ts`
- `server/db-reset.ts`
- `server/auth-security.ts`
- `drizzle/schema.ts`
- `drizzle/meta/_journal.json`
- `server/admin-primary-access.test.ts`
- `server/public-case.test.ts`
- `server/patient-crypto.test.ts`
- `server/reset.test.ts`
- `docs/sop-respons-insiden-kebijakan-privasi-dan-keamanan-data.md`

Audit ini selesai pada tahap pemeriksaan. Perbaikan kode, perubahan schema, perubahan database, dan penanganan akun Primary Admin harus menjadi instruksi terpisah.
