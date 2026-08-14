# Laporan Audit Codebase - DBD Jepara Surveillance System

**Tanggal Audit:** 08 Juli 2026
**Auditor:** Manus AI

## Tahap 1: Audit Menyeluruh

### Temuan Keamanan

| Temuan | Tingkat Risiko/Prioritas | Lokasi File | Rekomendasi |
|---|---|---|---|
| **Celah Otorisasi: Penggunaan `protectedProcedure` alih-alih `adminProcedure` untuk Mutasi Sensitif** | Kritis | `server/routers.ts`, `server/_core/trpc.ts` | Ganti `protectedProcedure` dengan `adminProcedure` untuk semua mutasi yang hanya boleh diakses oleh admin (`cases.create`, `cases.update`, `cases.delete`, `cases.updateVerification`, `cases.importBulk`, `admin.resetData`, `admin.exportData`, `admin.getCasesCount`, `alerts.markAsRead`, `alerts.setThreshold`). Ini akan memastikan otorisasi berbasis peran ditegakkan di tingkat tRPC middleware, bukan hanya di dalam handler, mengurangi risiko bypass dan meningkatkan konsistensi keamanan. Tambahkan unit test untuk memverifikasi bahwa user non-admin ditolak aksesnya. |
| **Data Pasien Sensitif Tanpa Proteksi Privasi** | Tinggi | `drizzle/schema.ts`, `server/db.ts`, `client/src/components/admin/CaseTable.tsx` | Implementasi enkripsi at-rest untuk kolom sensitif (`patientName`, `dateOfBirth`, `identityNumber`, `address`, `travelHistory`) di database. Terapkan masking data di UI untuk role non-admin atau batasi akses ke data sensitif. Tinjau kebijakan retensi data dan batasi siapa yang dapat mengekspor data sensitif (misalnya, hanya admin dengan otorisasi khusus). Pertimbangkan dampak UU PDP (UU No. 27/2022). |
| **Potensi SQL Injection via `sql.raw` di `getWeeklyTrend`** | Tinggi | `server/db.ts` (line 204-242) | Fungsi `getWeeklyTrend` menggunakan `sql.raw` untuk `whereClause` yang dibangun dari input `startDate`, `endDate`, atau `days`. Meskipun saat ini input divalidasi sebagai `z.date()` atau `z.number()`, penggunaan `sql.raw` dengan string yang dibangun secara dinamis selalu berisiko. Pastikan semua input yang masuk ke `sql.raw` telah disanitasi atau divalidasi secara ketat untuk mencegah SQL injection. Pertimbangkan untuk menggunakan Drizzle ORM's built-in query builder untuk semua kondisi `WHERE` jika memungkinkan. |

### Temuan Arsitektur & Kualitas Kode

| Temuan | Tingkat Risiko/Prioritas | Lokasi File | Rekomendasi |
|---|---|---|---|
| **Penggunaan `as any` dan `normalizedInput` di `cases.create`** | Sedang | `server/routers.ts` (line 103) | Penggunaan `as any` pada `normalizedInput` di `cases.create` mengurangi type safety dan dapat menyembunyikan potensi bug. Refactor input schema `cases.create` dan fungsi `createDBDCase` untuk secara langsung menerima tipe data yang sudah dinormalisasi, menghilangkan kebutuhan `as any`. |
| **Potensi N+1 Query di `getDBDCases`** | Sedang | `server/db.ts` (lines 125-181) | Fungsi `getDBDCases` mungkin berisiko mengalami N+1 query jika pengambilan nama provinsi/kabupaten dilakukan secara terpisah untuk setiap kasus. Pastikan fungsi ini menggunakan JOIN yang efisien (misalnya, `with` clause Drizzle) untuk mengambil semua data terkait dalam satu query. |
| **Kurangnya Indeks Database pada Kolom Kritis** | Sedang | `drizzle/schema.ts` (tabel `dbdCases`) | Kolom `regencyId`, `provinceId`, dan `reportDate` di tabel `dbdCases` kemungkinan sering digunakan untuk filtering dan agregasi. Menambahkan indeks pada kolom-kolom ini dapat secara signifikan meningkatkan performa query. |

### Temuan Kelengkapan Fitur vs Kebutuhan Sistem Surveilans Nyata

| Temuan | Tingkat Risiko/Prioritas | Lokasi File | Rekomendasi |
|---|---|---|---|
| **Real-time Update Masih Menggunakan Polling** | Sedang | `client/src/components/NotificationCenter.tsx`, `client/src/hooks/usePolling.ts` | Sistem saat ini menggunakan polling (5 menit untuk data, 30 detik untuk notifikasi) bukan push (WebSocket/SSE). Untuk sistem surveilans wabah, pertimbangkan implementasi push real-time yang lebih cepat (misalnya via SSE atau WebSocket) terutama untuk notifikasi `alert threshold breach` agar respons lebih cepat terhadap situasi kritis. |
| **Kurangnya Fitur Manajemen Pengguna Admin** | Sedang | N/A (tidak ditemukan) | Tidak ada halaman atau alur untuk manajemen pengguna admin (menambah/menghapus admin, mengubah peran pengguna). Saat ini, perubahan peran harus dilakukan langsung di database. Perlu ditambahkan fitur ini untuk pengelolaan sistem yang lebih mandiri. |
| **Tidak Ada Fitur "Forgot Password"** | Rendah | N/A (tidak ditemukan) | Tidak ada alur "forgot password" atau reset password untuk pengguna. Meskipun Manus OAuth menangani otentikasi, penting untuk menyediakan mekanisme pemulihan akun jika pengguna kehilangan akses ke akun Manus mereka. |
| **Kurangnya Dokumentasi API Publik** | Rendah | N/A (tidak ditemukan) | Tidak ada dokumentasi API (seperti OpenAPI/Swagger) yang dihasilkan secara otomatis atau manual selain membaca langsung `server/routers.ts`. Ini menyulitkan integrasi dengan sistem eksternal atau pengembangan frontend oleh tim yang berbeda. |
| **ComponentShowcase.tsx Terlihat di Routing** | Rendah | `client/src/App.tsx`, `client/src/pages/ComponentShowcase.tsx` | `ComponentShowcase.tsx` adalah halaman demo/showcase yang seharusnya tidak ter-deploy ke production. Perlu dipastikan halaman ini tidak di-route di production atau dihapus sebelum deployment. |

### Temuan Testing

| Temuan | Tingkat Risiko/Prioritas | Lokasi File | Rekomendasi |
|---|---|---|---|
|
 **Cakupan Testing Terbatas** | Sedang | `server/*.test.ts` | Cakupan tes saat ini (~33 tes) hanya mencakup sebagian kecil dari fungsionalitas backend (cases, prediction, reset, auth logout). Belum ada tes untuk:
    - **Frontend Component Tests**: Memastikan komponen UI berfungsi dengan benar dan responsif.
    - **End-to-End (E2E) Tests**: Memverifikasi alur pengguna secara keseluruhan dari frontend hingga backend.
    - **Load Tests**: Menguji performa sistem dengan ribuan kasus atau banyak pengguna secara bersamaan.
    - **Integrasi Database**: Memastikan interaksi dengan database berjalan sesuai harapan, terutama untuk skenario kompleks.
    - **Validasi Input**: Tes spesifik untuk setiap validasi input di frontend dan backend.
    Rekomendasikan untuk meningkatkan cakupan tes secara signifikan, dimulai dengan tes unit untuk logika bisnis kritis dan tes integrasi untuk alur data. |

### Temuan Performa

| Temuan | Tingkat Risiko/Prioritas | Lokasi File | Rekomendasi |
|---|---|---|---|
| **Ukuran Bundle Frontend** | Rendah | `client/src/App.tsx` | Ukuran bundle frontend perlu dianalisis dan dioptimalkan. Implementasi lazy-loading untuk halaman admin dan komponen yang tidak langsung terlihat dapat mengurangi waktu muat awal. |
| **Optimasi Render Google Maps** | Sedang | `client/src/components/Map.tsx` | Dengan ratusan marker atau titik heatmap, performa render Google Maps bisa menurun. Pertimbangkan teknik seperti marker clustering yang lebih agresif, virtualisasi data peta, atau membatasi jumlah data yang ditampilkan secara bersamaan. |
| **Pagination Tidak Eksplisit di `cases.list`** | Sedang | `server/routers.ts`, `server/db.ts` | Endpoint `cases.list` memiliki parameter `limit` dan `offset` tetapi tidak ada pagination eksplisit yang terlihat di UI. Jika data kasus mencapai ribuan, ini bisa menjadi masalah performa dan UX. Implementasikan pagination di UI untuk `CaseTable` dan pastikan query database menggunakan `LIMIT` dan `OFFSET` secara efisien. |

### Temuan Dokumentasi

| Temuan | Tingkat Risiko/Prioritas | Lokasi File | Rekomendasi |
|---|---|---|---|
| **Klaim `todo.md` Tidak Selalu Akurat** | Rendah | `todo.md` | `todo.md` mengklaim banyak hal "100% COMPLETE" tetapi verifikasi terhadap kode aktual menunjukkan beberapa klaim tidak sepenuhnya akurat atau sudah usang. Rekomendasikan untuk secara rutin memverifikasi `todo.md` terhadap kondisi kode nyata dan memperbarui statusnya agar selalu mencerminkan kemajuan proyek yang sebenarnya. |
| **Tidak Ada CI/CD Configuration** | Rendah | N/A (tidak ditemukan) | Tidak ada konfigurasi CI/CD (misalnya, `.github/workflows`). Implementasi CI/CD akan mengotomatiskan proses build, test, dan deployment, memastikan kualitas kode dan konsistensi deployment. |
