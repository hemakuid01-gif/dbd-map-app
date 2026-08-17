# Alur Persetujuan Akun Fasilitas Kesehatan

## Tujuan

Menjaga agar setiap akun pelaporan DBD terikat pada fasilitas kesehatan yang benar, dengan tanggung jawab operasional yang jelas.

| Jenis akun | Cara dibuat | Persetujuan | Cakupan akses |
|---|---|---|---|
| Admin Dinkes | Dikelola oleh Dinkes | Tidak berlaku | Pengawasan, persetujuan, rekap lintas fasilitas, dan audit. |
| Admin Utama fasilitas | Mendaftar pada halaman login dengan memilih satu Puskesmas atau Fasyankes | Wajib disetujui Admin Dinkes melalui Account Approvals | Mengelola petugas dan semua laporan dari fasilitasnya. |
| Petugas fasilitas | Dibuat dari halaman Kelola Petugas oleh Admin Utama | Tidak memerlukan persetujuan Dinkes kedua | Membuat dan mengelola laporan sesuai fasilitas serta kewenangannya. |

## Konsekuensi pada Account Approvals

Account Approvals Dinkes hanya menampilkan pendaftaran **Admin Utama fasilitas**. Akun petugas tidak muncul di daftar tersebut karena dibuat internal oleh Admin Utama setelah fasilitas sudah memiliki penanggung jawab yang telah disetujui. Riwayat dan status petugas tetap dapat dikelola oleh Admin Utama melalui halaman **Kelola Petugas**.
