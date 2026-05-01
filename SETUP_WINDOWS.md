# 📋 Panduan Setup DBD Jepara Surveillance System di Windows

## TAHAP 1: Persiapan & Download Tools

### 1.1 Download Node.js
- Buka: https://nodejs.org/
- Download **LTS version** (Long Term Support) - versi stabil
- Pilih installer `.msi` untuk Windows
- Jalankan installer dan ikuti langkah-langkahnya
- **Pastikan centang:** "Add to PATH" saat instalasi

**Verifikasi instalasi:**
```bash
node --version
npm --version
```

### 1.2 Download Visual Studio Code
- Buka: https://code.visualstudio.com/
- Download untuk Windows
- Jalankan installer dan ikuti langkah-langkahnya

### 1.3 Download MySQL
- Buka: https://dev.mysql.com/downloads/mysql/
- Download **MySQL Community Server** (versi terbaru)
- Pilih installer `.msi` untuk Windows
- Jalankan installer

**Saat instalasi MySQL, perhatikan:**
- Setup Type: pilih "Developer Default"
- MySQL Server: port default 3306
- MySQL Shell: centang untuk install
- Accounts and Roles: 
  - Username: `root`
  - Password: `root123` (atau sesuai keinginan Anda)
- Windows Service: centang "Configure MySQL Server as a Windows Service"

---

## TAHAP 2: Download Source Code

### 2.1 Buat Folder Project
1. Buka File Explorer
2. Buat folder baru di `C:\Users\YourUsername\Documents\` dengan nama `dbd-map-app`
3. Buka folder tersebut

### 2.2 Download File dari Manus
- Saya akan memberikan file ZIP source code
- Extract ke folder `dbd-map-app` yang sudah dibuat
- Struktur folder akan terlihat seperti:
```
dbd-map-app/
├── client/
├── server/
├── drizzle/
├── scripts/
├── package.json
├── tsconfig.json
└── ... (file lainnya)
```

---

## TAHAP 3: Setup Database MySQL

### 3.1 Buka MySQL Command Line
1. Tekan `Win + R`
2. Ketik: `cmd`
3. Ketik command berikut:
```bash
mysql -u root -p
```
4. Masukkan password yang Anda set saat instalasi (default: `root123`)

### 3.2 Buat Database
Ketik command berikut di MySQL prompt:
```sql
CREATE DATABASE dbd_jepara;
EXIT;
```

### 3.3 Catat Connection String
Anda akan membutuhkan ini nanti:
```
mysql://root:root123@localhost:3306/dbd_jepara
```
(Sesuaikan `root123` dengan password Anda)

---

## TAHAP 4: Setup Project di Visual Studio Code

### 4.1 Buka Project di VS Code
1. Buka Visual Studio Code
2. File → Open Folder
3. Pilih folder `dbd-map-app`
4. Tunggu VS Code load project

### 4.2 Buka Terminal di VS Code
1. Tekan `Ctrl + Backtick` (tombol di atas Tab)
2. Atau: View → Terminal
3. Terminal akan terbuka di bawah

### 4.3 Install Dependencies
Di terminal VS Code, ketik:
```bash
npm install
```

**Tunggu proses selesai** (bisa 5-10 menit tergantung kecepatan internet)

---

## TAHAP 5: Konfigurasi Environment Variables

### 5.1 Buat File `.env.local`
1. Di VS Code, buka folder root project
2. Buat file baru dengan nama `.env.local`
3. Copy-paste kode berikut:

```env
# Database Connection
DATABASE_URL=mysql://root:root123@localhost:3306/dbd_jepara

# JWT Secret (bisa apa saja, untuk development)
JWT_SECRET=your-secret-key-development-only-12345

# OAuth (untuk login, bisa dummy untuk development)
VITE_APP_ID=dev-app-id
OAUTH_SERVER_URL=http://localhost:3000
VITE_OAUTH_PORTAL_URL=http://localhost:3000

# Owner Info
OWNER_NAME=Admin
OWNER_OPEN_ID=admin-dev-id

# Manus APIs (untuk development, gunakan dummy values)
BUILT_IN_FORGE_API_URL=http://localhost:3000
BUILT_IN_FORGE_API_KEY=dev-key
VITE_FRONTEND_FORGE_API_URL=http://localhost:3000
VITE_FRONTEND_FORGE_API_KEY=dev-key

# Analytics (optional)
VITE_ANALYTICS_ENDPOINT=http://localhost:3000
VITE_ANALYTICS_WEBSITE_ID=dev-site-id
```

**PENTING:** Sesuaikan `root123` dengan password MySQL Anda!

### 5.2 Simpan File
Tekan `Ctrl + S` untuk simpan

---

## TAHAP 6: Setup Database Schema

### 6.1 Generate & Apply Migrations
Di terminal VS Code, ketik:
```bash
npm run db:push
```

Ini akan generate dan apply SQL migration files ke database MySQL Anda.

---

## TAHAP 7: Jalankan Development Server

### 7.1 Start Dev Server
Di terminal VS Code, ketik:
```bash
npm run dev
```

**Output yang akan Anda lihat:**
```
Server running on http://localhost:3000/
```

### 7.2 Buka di Browser Chrome
1. Buka Google Chrome
2. Ketik di address bar: `http://localhost:3000`
3. Tekan Enter

**Selamat!** Aplikasi sudah berjalan! 🎉

---

## TAHAP 8: Struktur Folder & File Penting

```
dbd-map-app/
├── client/                    # Frontend React code
│   ├── src/
│   │   ├── pages/            # Halaman aplikasi
│   │   │   ├── Home.tsx      # Halaman utama
│   │   │   ├── MapView.tsx   # Halaman peta
│   │   │   └── AdminDashboard.tsx
│   │   ├── components/       # Reusable components
│   │   ├── App.tsx           # Main app component
│   │   └── index.css         # Global styles
│   └── index.html
│
├── server/                    # Backend Express & tRPC code
│   ├── routers.ts            # API endpoints
│   ├── db.ts                 # Database queries
│   └── _core/                # Framework internals
│
├── drizzle/                  # Database schema
│   ├── schema.ts             # Table definitions
│   └── migrations/           # SQL migration files
│
├── scripts/                  # Utility scripts
│   └── seed-jepara.mjs      # Data seeding
│
├── package.json              # Dependencies
├── tsconfig.json             # TypeScript config
├── .env.local                # Environment variables
└── vite.config.ts            # Vite bundler config
```

---

## TAHAP 9: Editing Code di VS Code

### 9.1 Struktur File untuk Edit

**Untuk edit tampilan (UI):**
- `client/src/pages/` - Edit halaman
- `client/src/components/` - Edit components
- `client/src/index.css` - Edit styling

**Untuk edit backend (API):**
- `server/routers.ts` - Edit API endpoints
- `server/db.ts` - Edit database queries

**Untuk edit database:**
- `drizzle/schema.ts` - Edit tabel struktur
- Setelah edit, jalankan: `npm run db:push`

### 9.2 Tips Editing

**Hot Reload (Auto Refresh):**
- Saat Anda save file (Ctrl + S), aplikasi akan auto-refresh di browser
- Tidak perlu restart server

**Debugging:**
- Buka Chrome DevTools: `F12`
- Tab "Console" untuk melihat error
- Tab "Network" untuk melihat API calls

---

## TAHAP 10: Troubleshooting

### Error: "Cannot find module 'mysql2'"
**Solusi:**
```bash
npm install
```

### Error: "Port 3000 already in use"
**Solusi:** Port sudah dipakai aplikasi lain
- Tutup aplikasi lain yang pakai port 3000
- Atau edit `vite.config.ts` untuk gunakan port lain

### Error: "Database connection failed"
**Solusi:**
1. Pastikan MySQL service running (Services → MySQL80)
2. Cek DATABASE_URL di `.env.local`
3. Pastikan database `dbd_jepara` sudah dibuat
4. Cek username/password MySQL benar

### Error: "npm: command not found"
**Solusi:**
- Node.js belum terinstall dengan benar
- Restart komputer setelah install Node.js
- Pastikan "Add to PATH" di-centang saat instalasi

---

## TAHAP 11: Menjalankan Tests

### 11.1 Jalankan Unit Tests
```bash
npm run test
```

Ini akan menjalankan semua vitest tests dan menampilkan hasil.

---

## TAHAP 12: Build untuk Production (Opsional)

### 12.1 Build Project
```bash
npm run build
```

Ini akan membuat folder `dist/` dengan file production-ready.

### 12.2 Start Production Server
```bash
npm start
```

---

## Checklist Setup

- [ ] Node.js terinstall
- [ ] Visual Studio Code terinstall
- [ ] MySQL terinstall dan running
- [ ] Database `dbd_jepara` dibuat
- [ ] Source code di-extract
- [ ] `.env.local` dibuat dengan konfigurasi benar
- [ ] `npm install` selesai
- [ ] `npm run db:push` selesai
- [ ] `npm run dev` berjalan tanpa error
- [ ] Browser membuka `http://localhost:3000` dengan sukses

---

## Fitur Aplikasi

### 🏠 Home Page
- Informasi tentang DBD Jepara
- Statistik overview
- Link ke Map dan Admin Dashboard

### 🗺️ Map View
- Peta interaktif Google Maps fokus Jepara
- Heatmap visualisasi kasus DBD
- Filter berdasarkan kecamatan dan severity
- Statistik real-time
- Alert notifications

### 👨‍💼 Admin Dashboard
- **Overview Tab**: Statistik dan metrics
- **Data Management Tab**: CRUD operasi untuk kasus DBD
- **Trends Tab**: Chart visualisasi tren mingguan
- **Prediction Tab**: Analisis Apriori & K-Means clustering

### 📊 Features
- Real-time data sync (setiap 5 menit)
- Alert system untuk kasus melebihi threshold
- Patient name dan custom coordinates
- CSV export data
- K-Means clustering untuk risk assessment
- Apriori analysis untuk pattern detection

---

## Support & Next Steps

Jika ada error atau pertanyaan:
1. Baca error message di terminal VS Code
2. Cek `.env.local` sudah benar
3. Pastikan MySQL running
4. Coba restart terminal dan server

Selamat mengembangkan! Happy coding! 🚀
