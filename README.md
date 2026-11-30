# Absensi-RSKK (Portal Absensi Digital RSKK)
Antarmuka aplikasi berbasis web untuk mendukung pengelolaan presensi pegawai pada Portal Absensi Digital RSKK (2026).
## 1. Tujuan
Menyediakan antarmuka web yang fungsional dan responsif untuk proses autentikasi (login) dan pemantauan absensi pegawai melalui dashboard yang terintegrasi dengan layanan REST API backend.
## 2. Struktur Proyek & Etika Data
• Modul frontend (frontend-absensirskk/) dibangun menggunakan Next.js, React, TypeScript, CSS, dan Axios pada lingkungan Node.js, berdampingan dengan layanan API backend (backendabsensirskk-main/).
• Struktur utama frontend mencakup folder kode sumber (src/ untuk halaman login dan dashboard), komponen antarmuka (components/), serta aset publik (public/).
• Etika & Keamanan Data: Repository ini tidak menyimpan data pribadi pegawai, token rahasia, maupun kredensial produksi. Seluruh konfigurasi menggunakan berkas variabel lingkungan contoh (.env.local.example dan .env.example) serta data uji coba (dummy).
## 3. Cara Menjalankan
1. Clone repository: git clone https://github.com/dzikrailham78-wq/Absensi-RSKK.git
2. Masuk ke folder frontend & instal dependensi: cd frontend-absensirskk && npm install
3. Salin .env.local.example menjadi .env.local lalu isi URL endpoint REST API backend.
4. Jalankan mode pengembangan: npm run dev
5. Deployment server Linux (PM2): npm run build && pm2 start npm --name "absensi-rskk" -- start
## 4. Hasil & Fitur Utama
• Halaman login untuk autentikasi pengguna dan dashboard presensi pegawai dengan tata letak CSS yang rapi.
• Integrasi penuh ke layanan backend melalui REST API (Axios) serta siap dijalankan pada server Linux dengan PM2.
## 5. Kontribusi Tim
• Dzikra Ilham Illahi (Frontend Developer): Pengembangan antarmuka halaman login & dashboard (Next.js, React, TypeScript, CSS), integrasi REST API (Axios), serta konfigurasi dan deployment server Linux (PM2).
• Hanif (Backend Developer): Pengembangan layanan backend, pengelolaan basis data, dan penyediaan endpoint REST API.
## 6. Lisensi
Kode pada repository ini disediakan untuk keperluan dokumentasi proyek dan pembelajaran sesuai lisensi MIT. Tidak diperkenankan menggunakan aset atau nama instansi terkait tanpa izin.
## 7. Keterbatasan
• Fokus dokumentasi pada README ini adalah sisi frontend (frontend-absensirskk/) yang memerlukan layanan REST API backend aktif agar seluruh fitur berjalan penuh.
• Demonstrasi publik menggunakan lingkungan uji coba dan data sampel, sehingga tidak menampilkan data presensi operasional asli.
