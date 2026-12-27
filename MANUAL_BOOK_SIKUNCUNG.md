# BUKU PANDUAN PENGGUNA (MANUAL BOOK)
## SIKUNCUNG v2.6 BEDAS — Signature Cloud Edition
**Sistem Informasi Kunjungan Cikancung — Pemerintah Kecamatan Cikancung, Kabupaten Bandung**

- **Portal Web Live (HTTPS):** https://yudakangka-debug.github.io/SIKUNCUNG/
- **Manual Book Web Interaktif (Siap Cetak PDF):** https://yudakangka-debug.github.io/SIKUNCUNG/manual-book.html
- **Unduh APK Android Resmi:** https://github.com/yudakangka-debug/SIKUNCUNG/releases/latest/download/SIKUNCUNG-Android.apk
- **Backend Database:** 100% Google Spreadsheet (`DATABASE_SIKUNCUNG_CIKANCUNG_BEDAS`) & Google Drive (`SIKUNCUNG_DOKUMENTASI_KUNJUNGAN`)

---

## 1. Gambaran Umum & 5 Pilar BEDAS
SIKUNCUNG v2.6 BEDAS adalah platform Web GIS, Monitoring Kunjungan Kerja, Pengaduan Warga, Penyusunan Laporan Kegiatan Berbantuan AI, dan Layanan Publik Digital untuk **9 Desa** di Kecamatan Cikancung (*Cikancung, Cihanyir, Cikasungka, Ciluluk, Hegarmanah, Mandalasari, Mekarlaksana, Srirahayu, Tanjunglaya*).

| 5 Pilar BEDAS | Warna | Kasi Penanggung Jawab | Ruang Lingkup |
|---|---|---|---|
| **1. Pemerintahan** | Biru | Kasi Pemerintahan | Pembinaan desa, APBDes, Adminduk, Musrenbangdes, BPD |
| **2. Pembangunan** | Oranye | Kasi Pembangunan | Jalan, drainase, TPT, jembatan, PJU, Rutilahu Bedas |
| **3. Pemberdayaan** | Hijau | Kasi Pemberdayaan Masyarakat | UMKM, BUMDes, kelompok tani, ketahanan pangan, Posyandu |
| **4. Sosial Budaya** | Merah Muda | Kasi Sosial Budaya | Bansos, kesehatan, pendidikan, keagamaan, budaya, kepemudaan |
| **5. Trantibum** | Merah | Kasi Trantibum | Ketenteraman & ketertiban umum, Satpol PP/Satlinmas, Perda, siaga bencana |

---

## 2. Portal Warga (Bebas Login) & Matriks Hak Akses (RBAC)
Warga langsung masuk ke **Portal Warga** tanpa layar login. Aparatur masuk lewat tombol **Login Staf** (desktop & mobile).

| Peran (Role) | Akses | Kunjungan | Pengaduan Warga | Panel Admin & Master |
|---|---|---|---|---|
| **Warga Publik** | Tanpa Login | Lihat Peta, Profil & Statistik | **Input Pengaduan** & pantau status | Tidak |
| **Perangkat Kecamatan/Desa** | Login Staf | Lihat GIS, Dashboard & Data | **Hanya Melihat** | Tidak |
| **Kasi Bidang & Kasi Trantibum** | Login Staf | Input, Edit & Laporan AI (A4) | **Tindak Lanjut** (`Diproses` → `Selesai`) | Tidak |
| **Petugas Monev / Surveyor** | Login Staf | Input, Edit & Draf Laporan | Melihat | Tidak |
| **Camat Cikancung** | Login Staf | Penuh + **Disposisi Camat** | Pantau & Arahan | Tidak |
| **Administrator** | Login Staf | Penuh (termasuk Hapus) | Penuh + **Pengaturan Hapus Aduan** | **Penuh** (Sheets, Drive, Power Backup) |

---

## 3. PROBIS (Alur Proses Bisnis) Beranimasi per Akun Staf
Setiap staf yang login otomatis melihat **Strip PROBIS Beranimasi** sesuai role-nya (dan tombol **PROBIS** di header):
- **Camat:** Dashboard & GIS → Telaah Temuan & Foto → Disposisi Pimpinan → Monitor Aduan Urgent → TTD Mengetahui & Rekap A4.
- **Administrator:** Kelola Akun RBAC → Kelola Master Google Sheets → Monitor Kuota Drive & Audit → Moderasi Data → Power Backup (`.xlsx`).
- **Kasi Bidang:** Cek Notif Aduan → Monev & Input GPS + Multi-Foto → Tindak Lanjut Aduan → Susun Laporan AI (A4) → Share WAG, FB & IG.
- **Kasi Trantibum:** Deteksi Alert Darurat → Patroli & Kunci GPS → Dokumentasi Multi-Foto ≤ 500 KB → Tuntaskan Aduan & Laporan AI → Lapor Cepat WAG.
- **Petugas Monev:** Cek Peta 9 Desa → Input Data & GPS Presisi → Upload Multi-Foto ≤ 500 KB → Siapkan Draf Laporan AI → Share Progres ke WAG.
- **Perangkat Kecamatan/Desa:** Pantau GIS 9 Desa → Tinjau Dashboard & Trafik → Pantau Aduan (Lihat) → Cek Struktur SOTK → Teruskan Info ke WAG Warga.

---

## 4. Profil Pejabat & Struktur Organisasi (SOTK 2-Sayap)
- **Puncak:** Camat Cikancung.
- **Sayap Kiri (Kesekretariatan):** Sekretaris Kecamatan (Sekcam) melapor ke Camat dan membawahi langsung **Kasubbag Program & Keuangan** serta **Kasubbag Umum & Kepegawaian**.
- **Sayap Kanan (5 Kepala Seksi — Langsung ke Camat):** Kasi Pemerintahan, Kasi Pembangunan, Kasi Pemberdayaan Masyarakat, Kasi Sosial Budaya, dan Kasi Trantibum.
- Dikelola Admin di subtab **Pejabat Struktural** dan tersimpan di sheet `Pejabat_Struktural` Google Spreadsheet.

---

## 5. Peta Web GIS Spasial 9 Desa
Menampilkan poligon batas 9 desa di atas citra Satelit Google HD, CartoDB Dark, dan ESRI, dilengkapi pencarian, filter 5 Pilar, pop-up foto & jumlah dokumentasi, tombol **Share WAG/FB/IG**, dan rute Google Maps.

---

## 6. Input Kunjungan: GPS Presisi Tinggi v2 & Upload Multi-Foto ≤ 500 KB
- **4 Mode GPS Akurat:** (1) Kunci GPS Presisi GNSS Averaging + Geo-Fence Cikancung; (2) Tempel Link Google Maps / koordinat; (3) Geser Pin di Peta Satelit HD + Chip Zoom 9 Desa; (4) Ekstraksi otomatis GPS EXIF dari foto jepretan kamera HP (±3 meter).
- **Upload Multi-Foto ≤ 500 KB:** Unggah hingga **6 foto sekaligus** (galeri / kamera berulang / drag & drop). Setiap foto otomatis dikompresi iteratif hingga **≤ 500 KB**, mendukung pilih **Foto Utama (Cover)**, dan tersimpan di Google Drive.
- **Bantu Deskripsikan dengan AI:** Tombol di atas kolom deskripsi untuk merangkai uraian hasil & rekomendasi tindak lanjut secara otomatis.

---

## 7. Form Laporan Kegiatan Berbantuan AI, Master Kop Surat & Cetak A4
- Klik ikon dokumen pada baris **Data Kunjungan** atau tombol **Susun Laporan AI & Cetak A4** di Detail Kegiatan.
- AI menyusun lengkap **I. Dasar Pelaksanaan**, **II. Maksud & Tujuan**, **III. Uraian Hasil Lengkap**, **IV. Evaluasi/Kendala & Tindak Lanjut**, dan **V. Penutup** (3 gaya bahasa + opsional Gemini API Key).
- **Seluruh isi dapat dikoreksi bebas** oleh pembuat laporan sebelum disimpan & dicetak A4.
- **Blok Tanda Tangan Resmi:**
  - **Kiri (Mengetahui):** `CAMAT CIKANCUNG` (otomatis dari Master Kop Surat & Pejabat).
  - **Kanan (Penanggung Jawab):** `KEPALA SEKSI` sesuai 5 Pilar kegiatan (lengkap dropdown pilih Kasi, Nama, Pangkat & NIP).
- **Master Kop Surat & Logo:** Dikelola Admin di subtab **Master Kop Surat & Laporan** (Logo Kiri, Logo Kanan opsional, nama OPD, alamat, nomor surat, TTD Camat) dengan *Live Preview*.

---

## 8. Publikasi 1-Klik ke WAG (WhatsApp Group), Facebook & Instagram
- **Kirim ke WAG:** Format siaran WhatsApp resmi + link GPS Google Maps + *Deep-Link* `?kunjungan=ID`.
- **Bagikan Facebook:** Auto-copy caption resmi + buka Facebook Share.
- **Posting Instagram + Poster PNG 1080×1080:** Render otomatis Poster 1080×1080 berlogo Kecamatan + unduh PNG + salin caption & tagar + buka Instagram.
- **Share Poster (HP):** Native Share Android/iOS untuk kirim Poster + teks sekaligus.
- **Link Postingan FB & IG:** Dapat ditautkan pada setiap kegiatan dan tampil di Detail Kegiatan.

---

## 9. Pengaduan Warga, Skala Prioritas URGENT & Notifikasi
- Skala prioritas `URGENT`, `TINGGI`, `SEDANG`, `BIASA` + deteksi otomatis kata kunci darurat (*banjir, longsor, kebakaran, ambruk, jalan putus, tawuran, darurat*).
- Lonceng notifikasi + banner peringatan merah untuk laporan **URGENT** di bilah atas staf.
- Pengaturan kebijakan penghapusan pengaduan khusus **Administrator**.

---

## 10. Dashboard Eksekutif & Analitik Trafik Pengunjung
- Metrik KPI 5 Pilar, grafik distribusi desa, ranking desa teraktif.
- **Statistik Pengunjung:** Penghitung pengunjung di banner Portal Warga + Panel Analitik Trafik di Dashboard (Total Kunjungan, Hari Ini, Pengunjung Unik, Rasio HP vs PC, Grafik 7 Hari, Menu Terpopuler, Log Akses, & Google Analytics 4 opsional).

---

## 11. Panel Administrator: 9 Sheet Google Spreadsheet, Status Google Drive & Power Backup (.xlsx)
- **9 Sheet Google Spreadsheet (100% tanpa file JSON):** `Kunjungan`, `Master_Desa`, `Pejabat_Struktural`, `Master_Kop_Surat`, `Master_Medsos`, `Aspirasi`, `Pengguna`, `Audit_Logs`, `Traffic_Pengunjung`.
- **Status Penyimpanan Google Drive:** Menampilkan status `AMAN`/`PERINGATAN`/`KRITIS`, kuota GB terpakai/sisa, jumlah file foto di folder `SIKUNCUNG_DOKUMENTASI_KUNJUNGAN`, estimasi daya tampung foto (≤ 500 KB), serta tombol **Buka Folder Drive** & **Refresh Kuota**.
- **Power Backup (`.xlsx` Multi-Sheet) & Power Restore Keseluruhan:** Unduh 1 file Excel berisi 9 sheet lengkap untuk arsip offline, dan pulihkan menyeluruh ke aplikasi **sekaligus Google Spreadsheet** kapan saja (dilengkapi opsi **Snapshot Arsip Google Drive**).

---

## 12. Aplikasi Android Resmi (`SIKUNCUNG-Android.apk`) & PWA
- Unduh APK dari tombol **Unduh APK Android** di Portal Warga atau GitHub Releases (`SIKUNCUNG-Android.apk`).
- Mendukung izin GPS native, Kamera & Upload Multi-Foto, integrasi langsung WhatsApp/Facebook/Instagram/Google Maps, serta Print PDF bawaan Android.

---

## 13. Keamanan Siber Administrator & SOP Tanggap Insiden
- Dilengkapi sanitasi XSS, proteksi brute-force 60 detik, auto-logout 30 menit, Dependabot, Secret Scanning, dan workflow `SIKUNCUNG Security Scan`.
- SOP 5 Langkah Tanggap Insiden tersedia lengkap di **Admin → Panduan Keamanan Siber**.

---

## 14. Pembaruan Backend Google Apps Script (`Code.gs`)
Agar seluruh sheet baru (`Pejabat_Struktural`, `Master_Kop_Surat`, `Master_Medsos`, `Traffic_Pengunjung`), pemantau kuota Google Drive real-time, dan Power Restore Cloud aktif penuh:
1. Salin seluruh isi `google-apps-script/Code.gs` ke proyek Google Apps Script Anda → **Save**.
2. Jalankan fungsi `setupSikuncungDatabaseAndDrive`.
3. Klik **Deploy → Manage deployments → Edit → Version: New version → Deploy**.
