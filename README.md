# SegmaPlan — Sistem Perencanaan dan Evaluasi Kampanye Digital Berbasis Segmentasi Audiens

Aplikasi web SaaS untuk merencanakan kampanye digital, mengelola dan memvalidasi data audiens, melakukan segmentasi dan profiling, menyusun strategi pesan & media, memantau metrik serta menghitung **Engagement Rate (ER)** otomatis, menjalankan siklus optimasi, hingga mengekspor laporan evaluasi PDF.

## Alur Sistem (Sesuai Flowchart)
1. **Splash Screen** → Pengenalan aplikasi & transisi ke autentikasi.
2. **Login & Registrasi** → Validasi email & password; gagal memperbaiki login, berhasil masuk Dashboard.
3. **Dashboard & Navigasi** → Ringkasan KPI, grafik interaktif Recharts, dan sidebar responsif.
4. **Input Fokus & Tujuan Kampanye** → Validasi seluruh atribut kampanye + Target ER yang dapat diatur pengguna.
5. **Pengumpulan Data Audiens & Validasi Sistem/AI** → CRUD, pencarian, filter, impor CSV, cek data kosong/duplikat/format, serta analisis AI opsional.
6. **Segmentasi, Profiling & Validasi Kelayakan Audiens** → Tabel & grafik distribusi segmen, profil komunikasi, serta keputusan **Layak / Perlu Revisi / Tidak Layak**.
7. **Strategi Pesan & Media + Preview Konfirmasi** → Keputusan **Disetujui / Revisi Strategi**, lalu masuk ke **Pelaksanaan Kampanye**.
8. **Monitoring, Perhitungan ER & Keputusan ER Tinggi** → Hitung otomatis `ER = (Total Engagement / Total Reach) × 100%` (aman dari pembagian nol). Jika ER < target, masuk ke **Optimasi Kampanye** dan evaluasi ulang.
9. **Pembuatan Laporan & Ekspor PDF** → Laporan lengkap 10 bagian, cetak browser, serta unduh file `.pdf`.

## Struktur Proyek
```
├── server.ts                          # Server Express + Vite + endpoint AI opsional (/api/ai/*)
├── firestore.rules.template           # Template aturan keamanan Firestore per-user (9 koleksi)
├── .env.example                       # Template variabel lingkungan
└── src/
    ├── config/
    │   └── firebaseConfig.template.ts # Template konfigurasi Web App Firebase
    ├── context/AppContext.tsx         # State global, notifikasi, toast, & isolasi sesi
    ├── data/seedData.ts               # Data demonstrasi awal (2 kampanye & 16 audiens)
    ├── services/
    │   ├── authService.ts             # Validasi login & registrasi
    │   ├── storageService.ts          # Persistensi lokal 9 koleksi data
    │   ├── analyticsEngine.ts         # Validasi audiens, clustering segmen, kelayakan, ER
    │   └── pdfExportService.ts        # Generator PDF multi-bagian (jsPDF)
    ├── components/
    │   ├── AppShell.tsx               # Sidebar responsif, header, notifikasi, modal panduan
    │   ├── BrandLogo.tsx              # Logo SVG SegmaPlan
    │   └── FlowchartStepper.tsx       # Penunjuk progres flowchart & gerbang keputusan
    └── pages/
        ├── SplashScreen.tsx
        ├── AuthPage.tsx
        ├── DashboardPage.tsx
        ├── CampaignsPage.tsx
        ├── AudiencesPage.tsx
        ├── SegmentationPage.tsx
        ├── StrategyExecutionPage.tsx
        ├── MonitoringPage.tsx
        └── ReportsPage.tsx
```

## Menjalankan Aplikasi Secara Lokal
```bash
npm install
npm run dev
```
Buka `http://localhost:3000`. Untuk mencoba cepat pada halaman Login, klik **"Isi Akun Demo"** (`demo@segmaplan.id` / `demo1234`) atau daftarkan akun baru.

## Konfigurasi Firebase & API AI (Opsional)
1. **Firebase (Auth & Cloud Firestore)**:
   - Buat proyek di [Firebase Console](https://console.firebase.google.com).
   - Aktifkan **Authentication** dan **Cloud Firestore**.
   - Salin konfigurasi Web App ke file `.env` menggunakan variabel `VITE_FIREBASE_*` pada `.env.example`, dan gunakan `src/config/firebaseConfig.template.ts` serta `firestore.rules.template` sebagai acuan implementasi dan keamanan data per pengguna.
   - Apabila belum dihubungkan ke proyek Firebase, aplikasi secara otomatis menggunakan penyimpanan persisten lokal (`localStorage`) dan data demonstrasi agar seluruh fitur tetap berfungsi penuh saat halaman di-refresh.
2. **Gemini AI Server-Side (Opsional)**:
   - Atur `GEMINI_API_KEY` pada environment server (`.env` atau Secrets).
   - Endpoint `/api/ai/analyze-audiences` dan `/api/ai/recommend-strategy` akan otomatis aktif jika kunci tersedia. Jika belum dikonfigurasi, sistem secara jujur menampilkan status nonaktif dan menjalankan mesin pemrosesan algoritmik lokal.
