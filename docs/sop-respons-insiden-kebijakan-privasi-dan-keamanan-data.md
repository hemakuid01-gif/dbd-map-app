# SOP Respons Insiden, Kebijakan Privasi, dan Konfigurasi Keamanan
## Sistem Surveilans Digital DBD Kabupaten Jepara

**Status dokumen:** Draf untuk uji internal dan review hukum/kompliance  
**Pemilik sistem:** Dinas Kesehatan Kabupaten Jepara bersama fasilitas kesehatan peserta  
**Versi:** 1.0

> Dokumen ini adalah draf operasional dan teknis, bukan pendapat hukum. Sebelum dipakai untuk publik, tetapkan secara tertulis siapa pengendali data, prosesor data, narahubung privasi, masa retensi, serta dasar pemrosesan yang berlaku.

## 1. Status keamanan aplikasi saat ini

Aplikasi memakai React, Express/tRPC, MySQL/TiDB, dan Drizzle ORM. Laporan kasus menyimpan satu pasien per laporan. Akses dibagi menjadi Admin Dinkes, Admin Utama Fasilitas, dan Petugas. Peta publik hanya boleh menerima data agregat tanpa identitas pasien.

Pada implementasi saat ini, field sensitif pada laporan baru dienkripsi memakai AES-256-GCM sebelum disimpan. Rate limiting login masih berbasis `Map` di memori proses, dengan ambang lima kegagalan dan lockout 15 menit. Ini cukup untuk pengujian satu instance, tetapi belum memadai untuk deployment multi-instance atau restart server.

Sebelum rilis publik, selesaikan temuan berikut:

1. Gunakan kunci enkripsi data pasien yang terpisah dari `JWT_SECRET`, simpan di secret manager/KMS, dan siapkan rotasi kunci. **Sudah diterapkan pada tahap 2.**
2. Backfill data lama ke kolom terenkripsi, verifikasi hasilnya, lalu hapus kolom plaintext lama. Jangan membiarkan dua sumber data aktif. **Sudah diterapkan; database saat ini tidak memiliki kasus pasien lama.**
3. Ganti pencarian `LIKE` pada nama pasien dengan blind index HMAC atau batasi pencarian PII hanya setelah otorisasi. Ciphertext acak memang tidak dapat dicari dengan `LIKE`. **Blind index exact-match sudah diterapkan.**
4. Pindahkan rate limit ke Redis atau tabel database bersama. Rate limit harus memperhitungkan identitas akun dan IP yang sudah dinormalisasi/hash.
5. Pastikan ekspor CSV, Excel, PDF, audit log, backup, dan error log tidak memuat PII secara berlebihan.
6. Tambahkan pengujian integrasi untuk otorisasi lintas fasilitas, masking, migrasi enkripsi, rotasi kunci, dan ekspor.

Data kesehatan termasuk Data Pribadi Spesifik menurut UU No. 27 Tahun 2022. Nama, jenis kelamin, dan data yang dapat mengidentifikasi seseorang juga perlu diperlakukan sebagai data pribadi. [1] Karena itu, kontrol teknis di dokumen ini harus berjalan bersama kebijakan akses, retensi, dan respons insiden.

# Bagian A — SOP Respons Insiden

## 2. Tujuan dan ruang lingkup

SOP ini berlaku untuk insiden yang memengaruhi kerahasiaan, integritas, atau ketersediaan sistem, termasuk kebocoran NIK, nama, alamat, rekam medis/status klinis, kredensial, ekspor tidak sah, akun diambil alih, ransomware, perubahan data tanpa izin, dan gangguan peta atau database yang menghambat pelaporan.

## 3. Peran penanganan

**Koordinator insiden** memimpin keputusan, mencatat kronologi, dan mengesahkan penutupan insiden. **Penanggung jawab teknis** mengamankan akun, server, database, secret, log, dan backup. **Penanggung jawab Dinkes** menentukan dampak operasional dan komunikasi ke fasilitas kesehatan. **Narahubung privasi/hukum** menilai kewajiban pemberitahuan dan permintaan subjek data. **Admin fasilitas** membantu memverifikasi akun, pasien, dan laporan yang terdampak.

Satu orang boleh memegang lebih dari satu peran pada tahap awal, tetapi setiap keputusan penting tetap dicatat dengan waktu, pelaksana, dan alasan.

## 4. Klasifikasi tingkat insiden

- **P1 — Kritis:** indikasi data pasien terekspos, kunci enkripsi bocor, akun admin diambil alih, atau database tidak tersedia untuk seluruh layanan.
- **P2 — Tinggi:** akses lintas fasilitas, ekspor tidak sah, banyak login mencurigakan, atau perubahan kasus tanpa otorisasi.
- **P3 — Sedang:** akun individu bermasalah, laporan salah tetapi dapat dikoreksi, atau gangguan satu fasilitas.
- **P4 — Rendah:** bug UI atau error yang tidak membuka data dan tidak mengganggu pencatatan.

P1 dan P2 harus segera dieskalasikan kepada Koordinator Insiden dan penanggung jawab Dinkes. Jangan menunggu kepastian sempurna sebelum melakukan containment.

## 5. Alur respons

### 5.1 Deteksi dan pencatatan awal

Petugas yang menemukan masalah mencatat: waktu dan zona waktu, URL/fitur, akun yang digunakan, fasilitas, gejala, screenshot yang sudah disanitasi, dan tindakan yang telah dilakukan. Jangan memasukkan NIK, nama lengkap, alamat, token, password, atau ciphertext ke tiket umum.

Koordinator membuat nomor insiden, misalnya `DBD-2026-001`, lalu menentukan P1–P4. Audit login, aktivitas admin, case history, reverse proxy, database, dan storage dipreservasi dalam mode read-only bila memungkinkan.

### 5.2 Containment

Untuk dugaan akun bocor: nonaktifkan akun, cabut sesi aktif, reset password melalui prosedur admin, dan pertahankan audit trail. Untuk dugaan kebocoran kunci: hentikan akses dekripsi yang tidak perlu, rotasi secret setelah bukti diamankan, dan jangan menghapus kunci lama sebelum data serta backup yang sah berhasil dire-encrypt.

Untuk ekspor tidak sah: hentikan endpoint atau peran terkait sementara, catat filter dan waktu ekspor, identifikasi file yang dibuat, dan minta penghapusan terkontrol dari lokasi penerima. Jangan mengubah data kasus sebagai reaksi pertama.

### 5.3 Analisis dan pemulihan

Tentukan rentang waktu, akun, fasilitas, tabel, file ekspor, dan jenis data yang mungkin terdampak. Bandingkan audit log dengan backup dan riwayat kasus. Pulihkan dari backup yang tervalidasi, jalankan checksum, dan lakukan rekonsiliasi jumlah laporan sebelum layanan dibuka kembali.

Setelah pemulihan, uji login, RBAC, pembuatan laporan, pembatasan rate limit, query publik, ekspor, dan masking. Semua data yang dibuat selama periode offline harus direkonsiliasi oleh petugas berwenang.

### 5.4 Pemberitahuan

Narahubung privasi/hukum menilai apakah insiden merupakan pelanggaran data pribadi, siapa yang perlu diberi tahu, isi pemberitahuan, dan tenggatnya sesuai aturan yang berlaku. Komunikasi kepada fasilitas dan subjek data harus faktual: jenis data, periode kejadian, tindakan pengamanan, kanal kontak, dan langkah yang disarankan. Jangan mengirim daftar pasien melalui email biasa.

### 5.5 Penutupan dan perbaikan

Insiden hanya boleh ditutup setelah akar masalah, dampak, bukti, tindakan pemulihan, keputusan pemberitahuan, dan item pencegahan dicatat. Dalam maksimal 10 hari kerja internal setelah stabil, lakukan post-incident review. Hasil minimum: timeline, root cause, kontrol yang gagal, perubahan kode/konfigurasi, tes regresi, dan pemilik setiap tindakan.

## 6. Checklist bukti minimum

- Nomor insiden dan klasifikasi.
- Timeline dalam UTC serta waktu lokal Jepara.
- Hash atau lokasi aman artefak log, bukan salinan PII di tiket.
- Daftar akun, fasilitas, endpoint, dan periode terdampak.
- Keputusan containment dan siapa yang menyetujuinya.
- Status backup, restore test, dan rekonsiliasi data.
- Keputusan pemberitahuan dan bukti pengiriman.
- Daftar tindakan pencegahan beserta pemilik dan tenggat.

# Bagian B — Draf Kebijakan Privasi

## 7. Identitas pengelola dan kontak

**Pengelola:** Dinas Kesehatan Kabupaten Jepara sebagai pengelola program surveilans, bersama fasilitas kesehatan yang memasukkan dan bertanggung jawab atas laporan di fasilitasnya. Penetapan formal pengendali/prosesor harus dituangkan dalam perjanjian kerja sama.

**Kontak privasi:** `[isi nama unit/narahubung]`  
**Alamat:** `[isi alamat resmi]`  
**Email:** `[isi email resmi]`  
**Tanggal berlaku:** `[isi tanggal]`

## 8. Data yang diproses

Sistem dapat memproses identitas dan kontak pengguna aplikasi, data fasilitas, data autentikasi dan audit, lokasi laporan, tanggal laporan, serta data pasien seperti nama, tanggal lahir, usia, jenis kelamin, NIK opsional, alamat, riwayat perjalanan, berat badan, status klinis, dan informasi kasus DBD.

Peta publik tidak menampilkan nama pasien, NIK, alamat, tanggal lahir, rekam medis, atau koordinat rumah pasien. Tampilan publik hanya menggunakan agregasi wilayah dan statistik yang telah disaring untuk mengurangi risiko identifikasi ulang.

## 9. Tujuan pemrosesan

Data digunakan untuk pencatatan dan pemantauan kasus DBD, analisis tren dan prioritas penanggulangan, koordinasi antar fasilitas, audit keamanan, pemenuhan kewajiban pemerintahan/kesehatan yang sah, pemulihan layanan, dan pembuatan laporan yang diminta oleh pihak berwenang.

Data tidak boleh dipakai untuk iklan, penilaian komersial, atau tujuan lain yang tidak berhubungan dengan surveilans tanpa dasar dan pemberitahuan baru yang sesuai.

## 10. Dasar, sumber, dan pembagian akses

Dasar pemrosesan harus ditetapkan oleh pengelola dengan mempertimbangkan tugas pelayanan publik/kesehatan, kewajiban hukum, dan ketentuan khusus data kesehatan. Data diperoleh dari fasilitas kesehatan dan pengguna yang berwenang.

Admin Dinkes dapat mengawasi seluruh wilayah sesuai kewenangan. Admin Utama hanya mengelola fasilitasnya. Petugas hanya mengelola laporan yang dibuatnya sesuai kebijakan. Penyedia hosting, database, storage, email, peta, atau observability hanya boleh menerima data minimum yang diperlukan dan harus terikat pengamanan serta instruksi tertulis.

## 11. Retensi dan pemusnahan

Tetapkan jadwal retensi berdasarkan kebutuhan surveilans dan arsip kesehatan yang berlaku. Contoh kebijakan awal: data aktif disimpan selama masih diperlukan untuk surveilans; backup dienkripsi dan memiliki masa retensi terpisah; ekspor lokal dihapus setelah tujuan selesai; akun tidak aktif ditinjau berkala; log keamanan disimpan lebih lama hanya bila diperlukan untuk audit atau investigasi.

Jangan menetapkan angka retensi final sebelum disetujui Dinkes, arsiparis, dan penasihat hukum. Pemusnahan harus dapat dibuktikan, termasuk pada file ekspor, cache, backup yang sudah melewati masa retensi, dan perangkat lokal.

## 12. Hak subjek data dan permintaan layanan

Subjek data dapat mengajukan permintaan akses, koreksi, informasi pemrosesan, atau hak lain yang berlaku melalui kontak privasi. Permintaan harus diverifikasi agar tidak membuka data kepada pihak yang salah. Setiap permintaan dicatat dengan tanggal masuk, identitas pemohon yang telah diverifikasi, ruang lingkup, keputusan, dan tanggal penyelesaian.

Bila data perlu dipertahankan karena kewajiban hukum atau keselamatan publik, jelaskan alasan dan batasannya kepada pemohon. Jangan menghapus laporan medis secara langsung tanpa pemeriksaan dampak integritas statistik dan kewajiban arsip.

## 13. Keamanan

Sistem menggunakan kontrol akses berbasis peran, password hashing, audit autentikasi, rate limiting, enkripsi aplikasi untuk field pasien, pembatasan ekspor, dan masking pada tampilan publik. TLS, enkripsi disk, backup terenkripsi, secret manager, patch keamanan, review akses berkala, dan uji pemulihan merupakan kontrol deployment yang wajib diaktifkan.

Pengguna dilarang membagikan akun, menyalin data pasien ke chat pribadi, menyimpan ekspor di folder sinkronisasi publik, atau mengirim PII melalui tiket bug. Dugaan insiden harus dilaporkan melalui kanal resmi.

## 14. Perubahan kebijakan

Kebijakan ini ditinjau minimal setahun sekali dan setiap ada perubahan tujuan, jenis data, vendor, dasar pemrosesan, atau insiden besar. Versi, tanggal perubahan, alasan, dan pihak yang menyetujui harus dicatat.

# Bagian C — Rate limiting dan enkripsi dengan Drizzle

## 15. Prinsip penting

Drizzle ORM mengatur schema, query, dan migration; Drizzle bukan mekanisme enkripsi. Enkripsi harus dilakukan di application layer sebelum `insert`/`update`, sedangkan kunci harus dikelola di secret manager atau KMS. Drizzle mendukung pola `generate` untuk membuat SQL migration lalu `migrate` untuk menerapkannya. [2]

OWASP merekomendasikan authenticated encryption seperti GCM, random IV, pengelolaan kunci formal, rotasi, dan pertahanan berlapis. [3] Untuk login, gunakan throttling/lockout yang mempertimbangkan akun dan IP, catat kegagalan, dan hindari pesan yang membocorkan apakah email terdaftar. [4]

## 16. Rate limiting produksi berbasis tabel

Implementasi saat ini memakai `Map` in-memory. Untuk satu proses ini berjalan, tetapi state hilang saat restart dan tidak terbagi antar instance. Tambahkan tabel bersama seperti berikut:

```ts
import { int, mysqlTable, timestamp, varchar, uniqueIndex } from "drizzle-orm/mysql-core";

export const loginRateLimits = mysqlTable(
  "login_rate_limits",
  {
    id: int("id").autoincrement().primaryKey(),
    keyHash: varchar("keyHash", { length: 128 }).notNull(),
    failedCount: int("failedCount").notNull().default(0),
    windowStartedAt: timestamp("windowStartedAt").notNull(),
    lockedUntil: timestamp("lockedUntil"),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  (table) => ({
    keyHashUnique: uniqueIndex("login_rate_limits_key_hash_unique").on(table.keyHash),
  }),
);
```

Jangan simpan email/IP mentah di tabel rate limit. Normalisasi email, ambil IP dari reverse proxy yang dipercaya, gabungkan `email + IP`, lalu hash dengan HMAC secret server. Gunakan transaksi atau atomic upsert agar dua request bersamaan tidak melewati batas.

Aturan awal yang dapat diuji:

- lima kegagalan per akun dalam 15 menit: lock sementara;
- batas tambahan per IP untuk mencegah password spraying;
- exponential backoff setelah lock berulang;
- reset counter setelah login berhasil;
- audit `login_failed`, `login_rate_limited`, dan `login_success` tanpa menyimpan password;
- pesan UI generik, misalnya “Email atau kata sandi tidak valid”, agar keberadaan akun tidak mudah ditebak.

Untuk trafik besar, Redis dengan TTL biasanya lebih cocok daripada tabel MySQL. Jika tetap memakai Drizzle, indeks unik, transaksi, dan pembersihan baris kedaluwarsa wajib diuji di bawah beban paralel.

## 17. Enkripsi field pasien

Pertahankan pola AES-256-GCM yang sudah ada, tetapi ubah sumber kunci menjadi secret khusus, misalnya `PATIENT_DATA_ENCRYPTION_KEY`, berformat 32 byte acak atau referensi KMS. Jangan memakai password manusia, jangan commit ke Git, dan jangan mencetak kunci ke log. Sertakan versi kunci pada ciphertext, misalnya `enc:v1:`.

Contoh inti application layer:

```ts
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12;

function getKey(): Buffer {
  const raw = process.env.PATIENT_DATA_ENCRYPTION_KEY_B64;
  if (!raw) throw new Error("PATIENT_DATA_ENCRYPTION_KEY_B64 is required");
  const key = Buffer.from(raw, "base64");
  if (key.length !== 32) throw new Error("Patient encryption key must be 32 bytes");
  return key;
}

export function encryptPatientValue(value: unknown): string | null {
  if (value === null || value === undefined || value === "") return null;
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv(ALGORITHM, getKey(), iv);
  const ciphertext = Buffer.concat([cipher.update(String(value), "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `enc:v1:${iv.toString("base64url")}.${tag.toString("base64url")}.${ciphertext.toString("base64url")}`;
}
```

Di layer database, kolom terenkripsi cukup bertipe `text`. Pada `createDBDCase` dan `update`, lakukan:

```ts
const encrypted = encryptPatientFields(input);
await db.insert(dbdCases).values({
  ...nonSensitiveFields,
  ...encrypted,
  patientName: null,
  dateOfBirth: null,
  gender: null,
  identityNumber: null,
  address: null,
  travelHistory: null,
});
```

Kembalikan field sensitif hanya setelah pemeriksaan RBAC di server. Jangan mengandalkan frontend untuk masking. Untuk pencarian nama/NIK, tambahkan kolom blind index seperti `identityNumberHash` dan `patientNameSearchHash` yang berisi HMAC normalisasi; gunakan hanya untuk exact match dan jangan tampilkan hash ke klien. Pencarian substring nama sebaiknya dihilangkan atau dipindahkan ke indeks pencarian yang didesain khusus dengan risiko yang terdokumentasi.

## 18. Migration yang disarankan

Urutan aman untuk data yang sudah ada:

1. Tambahkan kolom encrypted dan blind index melalui `drizzle-kit generate`.
2. Review SQL migration di folder `drizzle/`.
3. Terapkan dengan `drizzle-kit migrate` pada staging.
4. Jalankan backfill batch kecil: baca plaintext dengan akses admin terbatas, encrypt, tulis ciphertext dan index, lalu verifikasi decrypt satu per satu.
5. Audit jumlah baris, checksum sampel, dan error backfill.
6. Ubah semua query aplikasi agar membaca ciphertext melalui helper server.
7. Hapus atau kosongkan kolom plaintext lama melalui migration terpisah setelah backup terenkripsi tervalidasi.
8. Rotasi secret setelah prosedur pemulihan dan rotasi diuji.

Contoh alur proyek ini di Windows:

```powershell
pnpm check
pnpm db:generate:local
# baca dan review SQL baru di folder drizzle/
pnpm db:migrate:local
pnpm db:verify:local
pnpm test
```

Jangan memakai `db:push` pada produksi sebagai pengganti migration yang ditinjau. Untuk deployment, jalankan migration sebagai langkah rilis yang terkontrol dan simpan hasilnya di log deployment tanpa secret.

## 19. Checklist go-live

- [ ] Pengendali/prosesor dan narahubung privasi ditetapkan.
- [ ] Kebijakan privasi serta retensi disetujui.
- [ ] TLS, secure cookie, security headers, dan enkripsi disk aktif.
- [x] Kunci pasien terpisah dari `JWT_SECRET`, memiliki backup recovery dan prosedur rotasi.
- [x] Tidak ada plaintext PII tersisa setelah backfill.
- [ ] Peta publik, log, audit, error, dan ekspor telah diuji bebas PII berlebih.
- [ ] Rate limit diuji lintas instance dan saat restart.
- [ ] RBAC diuji untuk semua kombinasi peran/fasilitas.
- [ ] Backup restore dan incident drill berhasil.
- [ ] Penghapusan ekspor dan retensi diuji.
- [ ] Vulnerability scan, dependency update, typecheck, test, dan production build lulus.
- [ ] SOP pelaporan insiden diketahui Admin Dinkes, Admin Utama, dan petugas.

## 20. Kontrol backup dan tindakan destruktif

Ekspor data pasien dan reset data hanya tersedia untuk Admin Dinkes. Aktivitas ekspor dicatat pada audit autentikasi dengan jumlah baris dan akun/IP pelaksana, tanpa menyimpan isi pasien di detail audit. Reset data harus menyertakan backup dan teks konfirmasi `RESET_ALL_DATA`; server membuat payload backup sebelum penghapusan dan mencatat jumlah data yang dihapus. Backup yang diunduh tetap harus disimpan terenkripsi, diberi masa retensi, dan dihapus setelah kebutuhan operasional selesai.

## 21. Response publik dan minimisasi data

Endpoint peta publik menggunakan allowlist yang hanya memuat ID wilayah, koordinat laporan, jumlah kasus/kematian, tingkat keparahan, status klinis agregat, tanggal laporan, dan level risiko. Field pasien, blind index, ID fasilitas, pelapor, catatan bebas, dan timestamp internal tidak dikirim ke browser publik. Kontrol ini diuji melalui regression test agar perubahan query tidak dapat membocorkan field baru secara tidak sengaja.

## 22. RBAC lintas fasilitas

Procedure Admin Dinkes harus memvalidasi `role=admin` dan `organizationRole=dinkes_admin`. Akun fasilitas tidak boleh memperoleh akses global hanya karena salah konfigurasi pada role teknis. Admin Utama dibatasi pada `facilityKind` dan `facilityId` miliknya, sedangkan Petugas dibatasi pada laporan yang dibuatnya. Aksi ubah/hapus wajib memeriksa ulang kepemilikan di server, bukan hanya menyembunyikan tombol di frontend.

## 23. Impor massal

Impor CSV/Excel hanya tersedia untuk Admin Dinkes dan dibatasi maksimal 5.000 baris per permintaan. Validasi ukuran dilakukan di server sebelum proses database, sehingga pembatasan tidak dapat dilewati hanya dengan memanipulasi frontend. Setelah proses selesai, audit hanya mencatat jumlah baris berhasil/gagal dan akun/IP pelaksana, bukan isi pasien.

## References

[1]: https://peraturan.bpk.go.id/Details/229798/uu-no-27-tahun-2022 "Undang-Undang Nomor 27 Tahun 2022 tentang Pelindungan Data Pribadi"

[2]: https://orm.drizzle.team/docs/migrations "Drizzle ORM Migrations"

[3]: https://cheatsheetseries.owasp.org/cheatsheets/Cryptographic_Storage_Cheat_Sheet.html "OWASP Cryptographic Storage Cheat Sheet"

[4]: https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html "OWASP Authentication Cheat Sheet"
