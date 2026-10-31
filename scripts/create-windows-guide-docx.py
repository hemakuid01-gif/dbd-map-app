from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.section import WD_SECTION
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_CELL_VERTICAL_ALIGNMENT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.enum.style import WD_STYLE_TYPE
from pathlib import Path

OUT = Path('docs/panduan-lengkap-setup-windows-vscode-dbd-jepara.docx')

def shade(cell, fill):
    tcPr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement('w:shd')
    shd.set(qn('w:fill'), fill)
    tcPr.append(shd)

def set_cell_text(cell, text, bold=False):
    cell.text = ''
    p = cell.paragraphs[0]
    r = p.add_run(str(text))
    r.bold = bold
    r.font.size = Pt(9)
    cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER

def add_table(doc, headers, rows, widths=None):
    table = doc.add_table(rows=1, cols=len(headers))
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.style = 'Table Grid'
    for i, h in enumerate(headers):
        set_cell_text(table.rows[0].cells[i], h, True)
        shade(table.rows[0].cells[i], 'D9EAF7')
    for row in rows:
        cells = table.add_row().cells
        for i, value in enumerate(row):
            set_cell_text(cells[i], value)
    if widths:
        for row in table.rows:
            for i, width in enumerate(widths):
                row.cells[i].width = Inches(width)
    doc.add_paragraph()
    return table

def add_code(doc, text):
    p = doc.add_paragraph(style='Code Block')
    p.paragraph_format.left_indent = Inches(0.25)
    p.paragraph_format.right_indent = Inches(0.25)
    p.add_run(text)
    return p

def add_bullet(doc, text, level=0):
    style = 'List Bullet' if level == 0 else 'List Bullet 2'
    doc.add_paragraph(text, style=style)

def add_num(doc, text):
    doc.add_paragraph(text, style='List Number')

def add_note(doc, label, text):
    p = doc.add_paragraph()
    r = p.add_run(f'{label}: ')
    r.bold = True
    r.font.color.rgb = RGBColor(156, 84, 0)
    p.add_run(text)

def heading(doc, text, level=1):
    doc.add_heading(text, level=level)

# Document setup
doc = Document()
sec = doc.sections[0]
sec.top_margin = Inches(0.65)
sec.bottom_margin = Inches(0.65)
sec.left_margin = Inches(0.8)
sec.right_margin = Inches(0.8)

styles = doc.styles
styles['Normal'].font.name = 'Aptos'
styles['Normal']._element.rPr.rFonts.set(qn('w:eastAsia'), 'Aptos')
styles['Normal'].font.size = Pt(10.5)
for name, size, color in [('Title', 24, '0B3954'), ('Heading 1', 16, '0B3954'), ('Heading 2', 13, '176B87'), ('Heading 3', 11, '333333')]:
    styles[name].font.name = 'Aptos Display'
    styles[name]._element.rPr.rFonts.set(qn('w:eastAsia'), 'Aptos Display')
    styles[name].font.size = Pt(size)
    styles[name].font.color.rgb = RGBColor.from_string(color)
if 'Code Block' not in styles:
    code_style = styles.add_style('Code Block', WD_STYLE_TYPE.PARAGRAPH)
else:
    code_style = styles['Code Block']
code_style.font.name = 'Consolas'
code_style._element.rPr.rFonts.set(qn('w:eastAsia'), 'Consolas')
code_style.font.size = Pt(8.5)
code_style.font.color.rgb = RGBColor(35, 35, 35)
code_style.paragraph_format.space_after = Pt(6)

# Header/footer
header = sec.header.paragraphs[0]
header.text = 'Sistem Surveilans Digital DBD Kabupaten Jepara — Panduan Setup Lokal'
header.alignment = WD_ALIGN_PARAGRAPH.RIGHT
header.runs[0].font.size = Pt(8)
header.runs[0].font.color.rgb = RGBColor(100, 100, 100)
footer = sec.footer.paragraphs[0]
footer.alignment = WD_ALIGN_PARAGRAPH.CENTER
footer.add_run('Dokumen setup lokal • Gunakan data dummy untuk pengujian • Jangan commit file .env.local').font.size = Pt(8)

# Cover
p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
p.add_run('\n\n')
r = p.add_run('PANDUAN LENGKAP\nSETUP DI WINDOWS + VISUAL STUDIO CODE')
r.bold = True
r.font.size = Pt(25)
r.font.color.rgb = RGBColor(11, 57, 84)
p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = p.add_run('Sistem Surveilans Digital DBD Kabupaten Jepara')
r.font.size = Pt(16)
r.font.color.rgb = RGBColor(23, 107, 135)
p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
p.add_run('\nVersi panduan: 1.0\nTarget: Windows 10/11 64-bit\n\nPanduan ini menjelaskan instalasi dari nol sampai aplikasi berjalan di localhost, termasuk MySQL, Drizzle ORM, secret enkripsi, akun lokal, pengujian fitur, dan persiapan sebelum deployment online.').font.size = Pt(11)
doc.add_page_break()

heading(doc, '1. Tujuan dan batasan panduan', 1)
doc.add_paragraph('Panduan ini dibuat agar aplikasi dapat dijalankan sendiri di laptop menggunakan Visual Studio Code dan database MySQL lokal. Jalur utama memakai database kosong dan data dummy. Jangan memasukkan data pasien asli pada laptop pribadi sebelum ada persetujuan, enkripsi disk, kontrol akun Windows, backup, dan prosedur penghapusan yang jelas.')
add_note(doc, 'Penting', 'VS Code hanya dipakai untuk membuka dan menjalankan source code. Database tidak berada di dalam VS Code; database berjalan sebagai service MySQL di Windows.')
add_note(doc, 'Penting', 'Domain belum diperlukan untuk tahap ini. Gunakan localhost sampai semua fitur lulus pengujian.')

heading(doc, '2. Spesifikasi versi yang cocok dengan proyek', 1)
add_table(doc, ['Komponen', 'Versi yang direkomendasikan', 'Keterangan'], [
    ('Windows', 'Windows 10/11 64-bit', 'Windows 11 lebih disarankan; gunakan akun Windows yang memiliki password/PIN.'),
    ('Node.js', '22 LTS', 'Runtime backend, Vite, TypeScript, test, dan Drizzle Kit.'),
    ('pnpm', '10.4.1', 'Sesuai field packageManager pada package.json; aktifkan melalui Corepack.'),
    ('MySQL Server', '8.0 atau 8.4 LTS', 'Database lokal. Gunakan MySQL Community Server.'),
    ('MySQL Workbench', '8.x yang sesuai installer MySQL', 'Membuat database/user dan memeriksa tabel.'),
    ('Git for Windows', 'Versi stabil terbaru', 'Clone dan update source code.'),
    ('Visual Studio Code', 'Versi stable terbaru', 'Editor dan terminal proyek.'),
    ('Browser', 'Chrome atau Edge versi terbaru', 'Pengujian UI lokal.'),
], [1.2, 1.5, 3.7])
doc.add_paragraph('Versi dependency utama yang dikunci oleh proyek: React 19, Vite 7, TypeScript 5.9, Express 4, tRPC 11, Drizzle ORM 0.44, Drizzle Kit 0.31, mysql2 3.x, dan Vitest 2.x. Anda tidak perlu menginstalnya satu per satu; pnpm install akan memasangnya dari lockfile.')

heading(doc, '3. Perangkat lunak yang harus diunduh', 1)
for item in [
    'Node.js 22 LTS dari situs resmi Node.js. Pilih installer Windows x64 (.msi).',
    'Git for Windows dari situs resmi Git. Pilih installer 64-bit.',
    'Visual Studio Code versi User Installer 64-bit.',
    'MySQL Community Server 8.0/8.4 dan MySQL Workbench 8.x. MySQL Installer for Windows paling mudah untuk pemula.',
    'Browser Chrome atau Microsoft Edge terbaru.',
]: add_bullet(doc, item)
add_note(doc, 'Hindari', 'Jangan memasang Node.js versi Current untuk setup pertama. Jangan memakai XAMPP sebagai pengganti MySQL tanpa penyesuaian konfigurasi, karena panduan ini menggunakan MySQL Community Server.')

heading(doc, '4. Instalasi Node.js 22 LTS', 1)
doc.add_paragraph('Jalankan installer Node.js sebagai administrator bila diminta. Pertahankan pilihan default, termasuk npm dan Add to PATH. Setelah instalasi selesai, tutup semua PowerShell/VS Code yang lama lalu buka PowerShell baru.')
add_code(doc, 'node -v\nnpm -v\nwhere.exe node')
doc.add_paragraph('Hasil node -v harus dimulai dengan v22. Jika Windows masih membaca versi lama, restart Windows atau periksa urutan PATH di Environment Variables.')

heading(doc, '5. Instalasi Git for Windows', 1)
doc.add_paragraph('Pasang Git dengan pilihan default. Pada opsi terminal, Git Bash boleh dipasang, tetapi langkah dalam panduan ini memakai PowerShell agar sama dengan lingkungan Windows umum.')
add_code(doc, 'git --version\nwhere.exe git')

heading(doc, '6. Instalasi Visual Studio Code', 1)
doc.add_paragraph('Pasang VS Code User Installer 64-bit. Saat installer menampilkan pilihan tambahan, centang opsi agar VS Code masuk PATH dan dapat dibuka dengan perintah code . Setelah selesai, buka PowerShell baru.')
add_code(doc, 'code --version')
doc.add_paragraph('Ekstensi yang disarankan: Prettier - Code formatter, Tailwind CSS IntelliSense, ESLint bila tersedia, dan Vitest Explorer. Ekstensi tidak wajib untuk menjalankan aplikasi, tetapi membantu saat mengedit code.')

heading(doc, '7. Instalasi MySQL Server dan Workbench', 1)
doc.add_paragraph('Gunakan MySQL Installer for Windows. Pilih setup Developer Default atau Custom yang mencakup MySQL Server 8.x dan MySQL Workbench 8.x. Saat konfigurasi server:')
for item in [
    'Pilih konfigurasi Development Computer.',
    'Port TCP/IP: 3306.',
    'Authentication: gunakan pilihan default MySQL 8 yang direkomendasikan installer.',
    'Buat password root yang kuat dan simpan di password manager.',
    'Biarkan MySQL berjalan sebagai Windows Service dan aktif otomatis saat Windows mulai.',
]: add_bullet(doc, item)
add_code(doc, 'Get-Service MySQL*\n# Bila service bernama MySQL80 tetapi belum Running:\nStart-Service MySQL80')
add_note(doc, 'Catatan', 'Nama service dapat berbeda, misalnya MySQL84. Gunakan nama yang tampil dari Get-Service MySQL*.')

heading(doc, '8. Mengambil source code dan membuka project', 1)
doc.add_paragraph('Anda membutuhkan URL repository GitHub proyek atau file ZIP source code yang sudah diekspor. Jika menggunakan GitHub:')
add_code(doc, 'cd C:\\Users\\NAMA_ANDA\\Documents\ngit clone <URL-REPOSITORY-ANDA> dbd-map-app\ncd dbd-map-app\ncode .')
doc.add_paragraph('Jika memakai ZIP, ekstrak sehingga struktur akhirnya tepat seperti ini:')
add_code(doc, 'C:\\Users\\NAMA_ANDA\\Documents\\dbd-map-app\\package.json\nC:\\Users\\NAMA_ANDA\\Documents\\dbd-map-app\\client\nC:\\Users\\NAMA_ANDA\\Documents\\dbd-map-app\\server\nC:\\Users\\NAMA_ANDA\\Documents\\dbd-map-app\\drizzle')
add_note(doc, 'Penting', 'Jangan membuka folder induk yang salah. Di VS Code, folder yang dibuka harus langsung berisi package.json.')

heading(doc, '9. Mengaktifkan pnpm dan memasang dependency', 1)
doc.add_paragraph('Buka Terminal > New Terminal di VS Code. Pastikan terminal memakai PowerShell dan lokasi terminal berada di folder dbd-map-app.')
add_code(doc, 'Get-Location\ncorepack enable\ncorepack prepare pnpm@10.4.1 --activate\npnpm -v\npnpm install --frozen-lockfile')
doc.add_paragraph('Jika pnpm -v menampilkan 10.4.1 dan pnpm install selesai tanpa error, dependency proyek sudah siap.')

heading(doc, '10. Membuat database MySQL lokal', 1)
doc.add_paragraph('Buka MySQL Workbench, pilih Local instance MySQL, masukkan password root, lalu buka SQL Editor. Jalankan SQL berikut satu kali. Ganti PasswordLokalKuat123 dengan password lokal Anda sendiri dan gunakan huruf/angka untuk setup pertama.')
add_code(doc, "CREATE DATABASE dbd_jepara_local\n  CHARACTER SET utf8mb4\n  COLLATE utf8mb4_unicode_ci;\n\nCREATE USER 'dbd_local_user'@'localhost'\n  IDENTIFIED BY 'PasswordLokalKuat123';\n\nGRANT ALL PRIVILEGES ON dbd_jepara_local.*\n  TO 'dbd_local_user'@'localhost';\n\nFLUSH PRIVILEGES;")
doc.add_paragraph('Periksa database:')
add_code(doc, 'SHOW DATABASES;\nSELECT User, Host FROM mysql.user WHERE User = \'dbd_local_user\';')
add_note(doc, 'Jika sudah pernah dibuat', 'Jangan membuat database baru dengan nama lain. Pastikan password user dan DATABASE_URL cocok.')

heading(doc, '11. Membuat .env.local', 1)
doc.add_paragraph('Dari terminal VS Code:')
add_code(doc, 'notepad .env.local')
doc.add_paragraph('Sebelum mengisi file, buat dua secret dengan Node.js:')
add_code(doc, "node -e \"console.log('JWT_SECRET=' + require('crypto').randomBytes(48).toString('hex'))\"\nnode -e \"console.log('PATIENT_DATA_ENCRYPTION_KEY_B64=' + require('crypto').randomBytes(32).toString('base64'))\"")
doc.add_paragraph('Isi .env.local seperti contoh berikut. Ganti semua nilai yang ditandai:')
add_code(doc, 'NODE_ENV=development\nPORT=3000\nDATABASE_URL=mysql://dbd_local_user:PasswordLokalKuat123@127.0.0.1:3306/dbd_jepara_local\nJWT_SECRET=HASIL_SECRET_RANDOM_48_BYTE\nPATIENT_DATA_ENCRYPTION_KEY_B64=HASIL_SECRET_RANDOM_32_BYTE_BASE64\nLOCAL_ADMIN_INITIAL_PASSWORD=PasswordAdminLokalYangKuat\nVITE_APP_ID=dbd-jepara-local')
add_table(doc, ['Variabel', 'Wajib', 'Fungsi'], [
    ('DATABASE_URL', 'Ya', 'Alamat MySQL lokal dan database aplikasi.'),
    ('JWT_SECRET', 'Ya', 'Menandatangani sesi/cookie lokal; buat secret baru.'),
    ('PATIENT_DATA_ENCRYPTION_KEY_B64', 'Ya', 'Kunci AES-256-GCM untuk PII pasien; tepat 32 byte dalam Base64.'),
    ('LOCAL_ADMIN_INITIAL_PASSWORD', 'Ya', 'Password awal akun Admin Dinkes lokal; ganti setelah login.'),
    ('NODE_ENV/PORT/VITE_APP_ID', 'Ya', 'Mode development, port server, dan identitas aplikasi lokal.'),
], [2.0, 0.6, 3.8])
add_note(doc, 'Keamanan', 'Jangan commit .env.local, jangan memasukkannya ke ZIP publik, dan jangan mengirim secret melalui chat. Jangan mengganti kunci enkripsi setelah database berisi data pasien.')

heading(doc, '12. Menjalankan migration Drizzle', 1)
doc.add_paragraph('Migration SQL sudah tersedia di folder drizzle. Untuk database kosong, jangan membuat migration baru. Jalankan perintah berikut dari root project:')
add_code(doc, 'pnpm db:migrate:local\npnpm db:verify:local')
doc.add_paragraph('Perintah tersebut menggunakan .env.local, membuat seluruh tabel, dan memeriksa tabel inti. Periksa melalui Workbench bila perlu:')
add_code(doc, 'USE dbd_jepara_local;\nSHOW TABLES;')

default_commands = 'pnpm db:generate:local\npnpm db:migrate:local\npnpm db:verify:local'
heading(doc, '13. Membuat akun Admin Dinkes lokal', 1)
add_code(doc, 'pnpm local:admin:recover')
doc.add_paragraph('Gunakan kredensial berikut:')
add_table(doc, ['Field', 'Nilai'], [
    ('Email', 'admin.jepara@dinkes.go.id'),
    ('Password', 'Nilai LOCAL_ADMIN_INITIAL_PASSWORD dari .env.local'),
    ('Role', 'Admin Dinkes / dinkes_admin'),
], [1.5, 4.9])

heading(doc, '14. Menjalankan aplikasi', 1)
add_code(doc, 'pnpm dev:local')
doc.add_paragraph('Buka browser ke:')
add_code(doc, 'http://localhost:3000')
doc.add_paragraph('Biarkan terminal tetap terbuka. Server akan restart otomatis saat file code berubah. Untuk menghentikan server tekan Ctrl + C.')

heading(doc, '15. Checklist pengujian fitur', 1)
doc.add_paragraph('Gunakan data dummy. Jangan gunakan NIK, alamat, atau identitas pasien sungguhan.')
checklist = [
    'Login Admin Dinkes berhasil dan dashboard tampil.',
    'Membuat laporan satu pasien dummy.',
    'Jumlah kasus, grafik tren, KPI, dan tabel berubah setelah data disimpan.',
    'Pencarian, status klinis, tanggal, wilayah, pagination, dan pengurutan bekerja.',
    'Konfirmasi muncul sebelum status klinis diubah menjadi Meninggal.',
    'Ekspor CSV, Excel, PDF individu, dan PDF laporan dapat dibuka.',
    'Peta publik dapat dibuka tanpa login dan tidak menampilkan PII pasien.',
    'Pendaftaran Admin Utama masuk ke Account Approvals Admin Dinkes.',
    'Admin Utama yang disetujui hanya melihat fasilitasnya sendiri.',
    'Pendaftaran Petugas masuk ke Kelola Petugas Admin Utama, bukan Account Approvals Dinkes.',
    'Petugas hanya melihat dan mengubah laporan sesuai scope-nya.',
    'Ganti password, logout, login ulang, avatar/foto, dan pesan password salah bekerja.',
    'Rate limiting aktif saat percobaan login gagal berulang.',
    'Backup wajib sebelum reset data dan aktivitas sensitif masuk audit.',
]
for item in checklist: add_bullet(doc, '☐ ' + item)

heading(doc, '16. Verifikasi otomatis sebelum dinyatakan berhasil', 1)
add_code(doc, 'pnpm test\npnpm check\npnpm build')
doc.add_paragraph('Hasil yang diharapkan: semua test lulus, TypeScript tidak memiliki error, dan production build selesai. Warning ukuran chunk peta bukan kegagalan build selama proses build berakhir sukses.')

heading(doc, '17. Perintah harian dan perubahan schema', 1)
add_table(doc, ['Kebutuhan', 'Perintah'], [
    ('Menjalankan aplikasi lokal', 'pnpm dev:local'),
    ('Memeriksa database lokal', 'pnpm db:verify:local'),
    ('Menjalankan test', 'pnpm test'),
    ('Memeriksa TypeScript', 'pnpm check'),
    ('Build produksi lokal', 'pnpm build'),
    ('Membuat migration setelah mengubah drizzle/schema.ts', 'pnpm check → pnpm db:generate:local → baca SQL → pnpm db:migrate:local → pnpm db:verify:local'),
], [2.4, 4.0])
add_note(doc, 'Jangan', 'Jangan mengubah tabel langsung di Workbench lalu mengabaikan drizzle/schema.ts. Schema dan migration harus tetap sinkron.')

heading(doc, '18. Troubleshooting Windows', 1)
troubles = [
    ('node is not recognized', 'Node.js belum masuk PATH atau terminal lama belum ditutup. Restart PowerShell/Windows.'),
    ('pnpm is not recognized', 'Jalankan corepack enable lalu corepack prepare pnpm@10.4.1 --activate.'),
    ('DATABASE_URL is required', 'Pastikan .env.local berada di root project dan gunakan command yang berakhiran :local.'),
    ('Access denied for user', 'Password DATABASE_URL tidak sama dengan password dbd_local_user atau GRANT belum diberikan.'),
    ('Unknown database', 'Jalankan CREATE DATABASE melalui MySQL Workbench.'),
    ('Port 3000 already in use', 'Gunakan netstat -ano | findstr :3000 atau ganti PORT=3001.'),
    ('Admin gagal login', 'Periksa email/password, lalu jalankan pnpm local:admin:recover.'),
    ('Peta/foto/notifikasi tidak sama seperti online', 'Beberapa layanan memakai service terkelola dan membutuhkan konfigurasi terpisah; jangan menyalin token produksi.'),
]
add_table(doc, ['Masalah', 'Solusi'], troubles, [2.1, 4.3])

heading(doc, '19. Data produksi: jangan dipindahkan dulu', 1)
doc.add_paragraph('Untuk belajar dan menguji aplikasi, gunakan database kosong. Jangan menjalankan dump database produksi ke laptop pribadi hanya agar aplikasi terlihat berisi data. Data pasien adalah data sensitif. Jika suatu hari ada kebutuhan pemulihan/investigasi, harus ada persetujuan tertulis, enkripsi disk, user Windows terpisah, password manager, kunci enkripsi pasien yang tepat, backup, batas waktu penyimpanan, dan penghapusan terverifikasi.')

heading(doc, '20. Kapan membeli domain dan menyiapkan online', 1)
doc.add_paragraph('Domain dibeli setelah setup lokal dan uji dummy berhasil. Domain saja belum cukup. Deployment membutuhkan server/VPS/cloud, MySQL production, environment variable production, reverse proxy, HTTPS, backup terjadwal, monitoring, firewall, dan prosedur restore.')
add_table(doc, ['Tahap', 'Status yang harus dicapai'], [
    ('Lokal', 'Aplikasi berjalan di localhost dan semua test lulus.'),
    ('UAT internal', 'Dinkes/fasilitas menguji alur dengan data dummy atau data tersamarkan.'),
    ('Produksi', 'Server online, HTTPS, backup/restore, secret produksi, logging, dan kontrol akses selesai.'),
    ('Domain', 'DNS diarahkan ke server setelah aplikasi online siap.'),
], [1.2, 5.2])

heading(doc, '21. Checklist akhir setup', 1)
for item in [
    'Node.js 22 LTS terdeteksi.',
    'pnpm 10.4.1 aktif.',
    'MySQL Server berjalan pada port 3306.',
    'MySQL Workbench dapat terhubung.',
    'Folder yang dibuka VS Code langsung berisi package.json.',
    'pnpm install --frozen-lockfile selesai.',
    '.env.local dibuat dan tidak di-commit.',
    'JWT_SECRET dan PATIENT_DATA_ENCRYPTION_KEY_B64 dibuat secara acak.',
    'Migration Drizzle selesai.',
    'db:verify:local berhasil.',
    'Admin Dinkes lokal dapat login.',
    'pnpm test, pnpm check, dan pnpm build berhasil.',
    'Pengujian fitur utama dengan data dummy selesai.',
]: add_bullet(doc, '☐ ' + item)

heading(doc, '22. Struktur folder penting', 1)
add_code(doc, '''dbd-map-app/
├─ client/                 Frontend React
├─ server/                 Backend Express + tRPC
├─ drizzle/                Schema dan migration SQL
├─ scripts/                Utility migration dan akun lokal
├─ docs/                   Dokumentasi proyek
├─ package.json            Scripts dan dependency
├─ pnpm-lock.yaml          Lockfile dependency
└─ .env.local              Secret lokal (JANGAN DI-COMMIT)''')

doc.add_paragraph('Dokumen ini dibuat berdasarkan konfigurasi aktual proyek DBD Jepara: Node.js 22 LTS, pnpm 10.4.1, MySQL 8.x, Drizzle ORM/MySQL, React 19, Express 4, tRPC 11, dan scripts lokal yang tersedia pada package.json.')

# Core properties
props = doc.core_properties
props.title = 'Panduan Lengkap Setup Sistem Surveilans DBD Jepara di Windows dan VS Code'
props.subject = 'Instalasi, konfigurasi MySQL, Drizzle ORM, dan pengujian lokal'
props.author = 'Manus'
props.keywords = 'DBD Jepara, Windows, VS Code, MySQL, Drizzle, setup lokal'

OUT.parent.mkdir(parents=True, exist_ok=True)
doc.save(OUT)
print(OUT.resolve())
