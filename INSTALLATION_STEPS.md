# 📦 Langkah-Langkah Instalasi DBD Jepara Surveillance System

## LANGKAH 1: Install Node.js

### Windows
1. Buka https://nodejs.org/
2. Download **LTS version** (versi stabil, bukan Current)
3. Jalankan file `.msi` yang sudah didownload
4. Ikuti wizard instalasi:
   - Klik "Next" beberapa kali
   - **PENTING:** Pastikan checkbox "Add to PATH" di-centang
   - Klik "Install"
   - Tunggu selesai

### Verifikasi Instalasi
Buka Command Prompt (Win + R, ketik `cmd`), lalu ketik:
```bash
node --version
npm --version
```

Jika muncul versi (misal: v18.16.0), berarti instalasi berhasil ✅

---

## LANGKAH 2: Install MySQL

### Windows
1. Buka https://dev.mysql.com/downloads/mysql/
2. Download **MySQL Community Server** (versi terbaru)
3. Jalankan file `.msi` yang sudah didownload
4. Ikuti wizard instalasi:
   - Pilih "Developer Default"
   - Pilih "MySQL Server" dan "MySQL Shell"
   - Port default: 3306
   - Pilih "Configure MySQL Server as a Windows Service"
   - Username: `root`
   - Password: **CATAT PASSWORD INI!** (misal: `root123`)
   - Klik "Execute" untuk menyelesaikan

### Verifikasi Instalasi
Buka Command Prompt, ketik:
```bash
mysql --version
```

Jika muncul versi MySQL, berarti instalasi berhasil ✅

---

## LANGKAH 3: Buat Database MySQL

### Buka MySQL Command Line
1. Buka Command Prompt
2. Ketik:
```bash
mysql -u root -p
```
3. Masukkan password yang Anda set tadi (misal: `root123`)
4. Tekan Enter

### Buat Database
Di MySQL prompt (ditandai `mysql>`), ketik:
```sql
CREATE DATABASE dbd_jepara;
EXIT;
```

Tekan Enter setelah setiap baris.

**Output yang akan muncul:**
```
Query OK, 1 row affected (0.01 sec)
```

---

## LANGKAH 4: Download Visual Studio Code

1. Buka https://code.visualstudio.com/
2. Download untuk Windows
3. Jalankan file `.exe` yang sudah didownload
4. Ikuti wizard instalasi
5. Buka VS Code setelah selesai

---

## LANGKAH 5: Download Source Code

### Opsi A: Download ZIP dari Manus
1. Saya akan memberikan file ZIP
2. Extract ke folder: `C:\Users\YourUsername\Documents\dbd-map-app`
3. Buka folder tersebut

### Opsi B: Clone dari GitHub (jika ada)
```bash
git clone <repository-url>
cd dbd-map-app
```

---

## LANGKAH 6: Setup Project di VS Code

### Buka Project
1. Buka Visual Studio Code
2. File → Open Folder
3. Pilih folder `dbd-map-app`
4. Tunggu VS Code selesai loading

### Buka Terminal
1. Tekan `Ctrl + Backtick` (tombol di atas Tab)
2. Atau: View → Terminal
3. Terminal akan muncul di bawah

---

## LANGKAH 7: Install Dependencies

Di terminal VS Code, ketik:
```bash
npm install
```

**Tunggu 5-10 menit** sampai selesai. Anda akan melihat output seperti:
```
added 500+ packages in 5m
```

---

## LANGKAH 8: Konfigurasi Environment Variables

### Buat File `.env.local`
1. Di VS Code, klik kanan di folder root
2. Pilih "New File"
3. Ketik nama: `.env.local`
4. Tekan Enter

### Copy Environment Variables
1. Buka file `ENV_TEMPLATE.txt` di project
2. Copy semua isinya
3. Paste ke `.env.local`
4. Edit sesuai konfigurasi Anda:
   - Ganti `root123` dengan password MySQL Anda
   - Ganti `localhost` jika MySQL di server lain
5. Tekan `Ctrl + S` untuk simpan

**Contoh `.env.local`:**
```env
DATABASE_URL=mysql://root:root123@localhost:3306/dbd_jepara
JWT_SECRET=your-secret-key-development-only-12345
VITE_APP_ID=dev-app-id
OAUTH_SERVER_URL=http://localhost:3000
VITE_OAUTH_PORTAL_URL=http://localhost:3000
OWNER_NAME=Admin
OWNER_OPEN_ID=admin-dev-id
BUILT_IN_FORGE_API_URL=http://localhost:3000
BUILT_IN_FORGE_API_KEY=dev-key
VITE_FRONTEND_FORGE_API_URL=http://localhost:3000
VITE_FRONTEND_FORGE_API_KEY=dev-key
VITE_ANALYTICS_ENDPOINT=http://localhost:3000
VITE_ANALYTICS_WEBSITE_ID=dev-site-id
```

---

## LANGKAH 9: Setup Database Schema

Di terminal VS Code, ketik:
```bash
npm run db:push
```

Ini akan:
1. Generate SQL migration files
2. Membuat tabel-tabel di database MySQL
3. Seed data Jepara dan sample cases

**Output yang akan muncul:**
```
✓ Migrations applied successfully
```

---

## LANGKAH 10: Jalankan Development Server

Di terminal VS Code, ketik:
```bash
npm run dev
```

**Output yang akan muncul:**
```
Server running on http://localhost:3000/
```

**Jangan tutup terminal ini!** Terminal harus tetap terbuka agar server terus berjalan.

---

## LANGKAH 11: Buka di Browser Chrome

1. Buka Google Chrome
2. Ketik di address bar: `http://localhost:3000`
3. Tekan Enter

**Selamat! Aplikasi sudah berjalan!** 🎉

---

## LANGKAH 12: Mulai Editing Code

### Struktur File
```
dbd-map-app/
├── client/src/pages/           # Halaman aplikasi
│   ├── Home.tsx               # Halaman utama
│   ├── MapView.tsx            # Halaman peta
│   └── AdminDashboard.tsx     # Admin panel
├── client/src/components/      # Reusable components
├── server/routers.ts           # API endpoints
├── server/db.ts                # Database queries
└── drizzle/schema.ts           # Database schema
```

### Edit Halaman (UI)
1. Buka file di `client/src/pages/`
2. Edit code
3. Tekan `Ctrl + S` untuk simpan
4. Browser akan auto-refresh (Hot Reload)

### Edit Backend (API)
1. Buka file di `server/routers.ts` atau `server/db.ts`
2. Edit code
3. Tekan `Ctrl + S` untuk simpan
4. Server akan auto-restart

### Edit Database
1. Buka `drizzle/schema.ts`
2. Edit table definitions
3. Tekan `Ctrl + S` untuk simpan
4. Di terminal, jalankan:
```bash
npm run db:push
```

---

## Troubleshooting

### Error: "npm: command not found"
**Solusi:**
- Node.js belum terinstall dengan benar
- Restart komputer setelah install Node.js
- Pastikan "Add to PATH" di-centang saat instalasi

### Error: "Port 3000 already in use"
**Solusi:**
- Ada aplikasi lain yang pakai port 3000
- Tutup aplikasi tersebut
- Atau gunakan port lain dengan edit `vite.config.ts`

### Error: "Database connection failed"
**Solusi:**
1. Pastikan MySQL service running
   - Buka Services (Win + R, ketik `services.msc`)
   - Cari "MySQL80" atau "MySQL"
   - Pastikan status "Running"
2. Cek DATABASE_URL di `.env.local`
3. Pastikan database `dbd_jepara` sudah dibuat
4. Cek username/password MySQL benar

### Error: "Cannot find module 'mysql2'"
**Solusi:**
```bash
npm install
```

### Error: TypeScript atau Build errors
**Solusi:**
```bash
npm run check      # Lihat semua error
npm run format     # Auto-fix formatting
```

---

## Perintah Penting

```bash
# Development
npm run dev              # Jalankan dev server
npm run test            # Jalankan tests
npm run check           # Check TypeScript errors

# Database
npm run db:push         # Generate & apply migrations
npm run db:studio       # Buka Drizzle Studio GUI

# Production
npm run build           # Build untuk production
npm start               # Jalankan production server

# Code Quality
npm run format          # Format code dengan Prettier
npm run lint            # Lint code (jika ada)
```

---

## Checklist Instalasi

- [ ] Node.js terinstall
- [ ] MySQL terinstall
- [ ] Visual Studio Code terinstall
- [ ] Database `dbd_jepara` dibuat
- [ ] Source code di-extract
- [ ] `.env.local` dibuat
- [ ] `npm install` selesai
- [ ] `npm run db:push` selesai
- [ ] `npm run dev` berjalan
- [ ] Browser membuka `http://localhost:3000`

---

## Fitur Aplikasi

### 🏠 Home Page (`http://localhost:3000/`)
- Informasi tentang DBD Jepara
- Statistik overview
- Link ke Map dan Admin Dashboard

### 🗺️ Map View (`http://localhost:3000/map`)
- Peta interaktif Google Maps
- Heatmap visualisasi kasus DBD
- Filter berdasarkan kecamatan
- Statistik real-time
- Alert notifications

### 👨‍💼 Admin Dashboard (`http://localhost:3000/admin`)
- **Overview Tab**: Statistik dan metrics
- **Data Management Tab**: Tambah/edit/hapus kasus DBD
- **Trends Tab**: Chart tren mingguan
- **Prediction Tab**: Analisis Apriori & K-Means

---

## Tips Pengembangan

1. **Hot Reload**: Saat save file, browser auto-refresh
2. **DevTools**: Tekan F12 di Chrome untuk debugging
3. **Console**: Lihat error di tab "Console"
4. **Network**: Lihat API calls di tab "Network"
5. **Watch Mode**: Jalankan `npm run test:watch` untuk auto-test

---

## Dokumentasi Lengkap

Untuk panduan lebih detail, baca:
- `SETUP_WINDOWS.md` - Setup guide lengkap
- `README_DEVELOPMENT.md` - Development workflow
- `README.md` - Project overview

---

## Support

Jika ada pertanyaan atau error:
1. Baca error message di terminal
2. Cek `.env.local` sudah benar
3. Pastikan MySQL running
4. Cek browser console (F12)

Selamat mengembangkan! 🚀
