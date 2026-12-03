# Checklist eksekusi lokal dan publikasi

## Lokal

- [ ] Clone bundle dan checkout `chore/local-migration-package`.
- [ ] Verifikasi `node --version`, `pnpm --version`, `git --version`, dan `mysql --version`.
- [ ] Buat database `dbd_jepara_local` terpisah.
- [ ] Isi `.env.local` melalui password manager.
- [ ] Jalankan `pnpm install --frozen-lockfile`.
- [ ] Jalankan `pnpm db:migrate:local` hanya ke database lokal.
- [ ] Jalankan `pnpm db:verify:local`.
- [ ] Jalankan `pnpm dev:local` dan buka port yang dicetak.
- [ ] Login local admin dummy tanpa memakai kredensial produksi.

## Smoke test per role

- [ ] Publik: home/map terbuka; tidak dapat membuka dashboard admin langsung.
- [ ] Admin Dinkes: dashboard dan analitik sesuai izin; tidak melihat fitur fasilitas internal yang bukan scope-nya.
- [ ] Admin Fasilitas: hanya fasilitas sendiri; URL fasilitas lain ditolak backend.
- [ ] Petugas: dapat menjalankan tindakan petugas yang diizinkan; endpoint admin ditolak backend.
- [ ] Logout: cookie sesi dibersihkan; refresh kembali ke login jika halaman terlindungi.
- [ ] Report issue/upload: tandai sebagai tidak tersedia bila Forge belum dikonfigurasi.

## Verifikasi teknis

- [ ] `pnpm exec tsc --noEmit`
- [ ] `pnpm test`
- [ ] `pnpm build`
- [ ] `pnpm exec drizzle-kit check`
- [ ] `git diff --check`
- [ ] Tidak ada `.env`, dump pasien, password, token, atau kunci di Git status.

## Deployment

- [ ] Server memakai HTTPS reverse proxy.
- [ ] Cookie secure/SameSite diuji di domain final.
- [ ] `trust proxy` dikunci sesuai reverse proxy.
- [ ] CORS/origin hanya domain yang disetujui.
- [ ] DB user bukan root; DB port private.
- [ ] Backup terenkripsi dan restore test berhasil.
- [ ] Monitoring/logging tanpa PII atau secret.
- [ ] Reset/destructive guard tidak aktif di production.
- [ ] Kunci enkripsi pasien dan secret session tersimpan di secret manager.
- [ ] Rotasi secret dan rencana revoke siap.
