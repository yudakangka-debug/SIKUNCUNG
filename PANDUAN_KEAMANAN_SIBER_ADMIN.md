# Panduan Keamanan Siber Administrator — SIKUNCUNG (Kecamatan Cikancung)

Dokumen ini adalah **Standar Operasional Prosedur (SOP) Keamanan Siber Resmi** bagi Administrator pengelola aplikasi **SIKUNCUNG (GitHub Pages + Google Spreadsheet + Google Drive)**.

---

## 1. Kewajiban Segera Setelah Go-Live (Prioritas Tinggi)
1. **Ganti Seluruh Kata Sandi Bawaan (Default):**
   - Login sebagai Administrator → klik profil kanan atas → **Profil & Ganti Password**.
   - Ganti juga kata sandi akun `camat`, `trantibum`, dan `pengguna` di **Database & Pengguna → Manajemen Pengguna** (atau langsung di tab `Pengguna` pada Google Spreadsheet).
   - **Standar Kata Sandi Kuat:** Minimal **10–12 karakter**, gabungan huruf besar, huruf kecil, angka, dan simbol (contoh format: `Ckc!Bedas#2026`).
2. **Aktifkan Verifikasi 2 Langkah (2FA) di Dua Akun Utama:**
   - **Akun GitHub (`yudakangka-debug`):** Buka *GitHub → Settings → Password and authentication → Two-factor authentication (2FA)* menggunakan aplikasi Authenticator (Google Authenticator / Microsoft Authenticator) atau Passkey.
   - **Akun Google/Gmail Pengelola Spreadsheet & Apps Script:** Buka [myaccount.google.com/security](https://myaccount.google.com/security) → aktifkan **Verifikasi 2 Langkah**.

---

## 2. Pengamanan Database Google Spreadsheet & Google Drive
1. **Prinsip Hak Akses Minimal (*Least Privilege*):**
   - File `DATABASE_SIKUNCUNG_CIKANCUNG_BEDAS` **jangan dibagikan publik (*Anyone with the link*)**. Biarkan akses file Spreadsheet hanya **Pribadi / Khusus Akun Dinas Admin** (Aplikasi web tetap bisa mengaksesnya dengan aman lewat Google Apps Script karena GAS berjalan *Execute as: Me*).
   - Hanya folder foto `SIKUNCUNG_DOKUMENTASI_KUNJUNGAN` yang berizin *Viewer* agar foto dokumentasi dapat tampil di peta GIS.
2. **Jangan Simpan Data Pribadi Sensitif Warga:**
   - Jangan mencatat **NIK, Nomor KK, atau nomor rekening pribadi** di kolom deskripsi kunjungan atau pengaduan publik agar mematuhi **UU Perlindungan Data Pribadi (UU PDP No. 27 Tahun 2022)**.
3. **Backup & Pemulihan Rutin:**
   - Lakukan unduh **Backup DB (JSON)** di tab *Database & Pengguna* minimal **1 kali per bulan** dan simpan di komputer/flashdisk kantor.
   - Jika terjadi kesalahan input/penghapusan massal, gunakan fitur **File → Riwayat Versi (Version History)** di Google Spreadsheet untuk mengembalikan data ke titik waktu sebelumnya.

---

## 3. Pengamanan Repository GitHub (`yudakangka-debug/SIKUNCUNG`)
1. **Dilarang Keras Commit Rahasia (*Zero Secrets Policy*):**
   - Karena repository bersifat publik untuk GitHub Pages, **jangan pernah menuliskan password, API Key berbayar, token WhatsApp, atau kunci rahasia** di dalam file kode, `README.md`, maupun komentar kode.
2. **Fitur Keamanan GitHub yang Harus Selalu Aktif:**
   - **Enforce HTTPS** pada GitHub Pages (enkripsi TLS wajib aktif).
   - **Dependabot Alerts & Security Updates** (`.github/dependabot.yml`).
   - **Secret Scanning & Push Protection** (otomatis memblokir push jika ada token/secret yang tidak sengaja ikut ter-commit).
   - **Branch Protection pada `main`** (mencegah *force-push* dan penghapusan branch `main` secara tidak sengaja).
   - **Automated Security Scan Workflow** (`.github/workflows/security-scan.yml` berjalan otomatis di setiap push untuk mendeteksi kebocoran rahasia & kesalahan syntax).

---

## 4. Proteksi Bawaan di Aplikasi SIKUNCUNG
SIKUNCUNG telah dilengkapi lapisan pertahanan otomatis di [js/security.js](js/security.js):
- **Sanitasi XSS (Cross-Site Scripting):** Seluruh teks input pengaduan warga otomatis disanitasi (`escapeHtml`) sebelum ditampilkan agar tidak dapat disisipi kode JavaScript berbahaya.
- **Proteksi Brute-Force Login:** Form login otomatis terkunci **60 detik** setelah **5 kali percobaan sandi salah berturut-turut** dan tercatat di **Audit Log**.
- **Auto-Logout Sesi Staf (30 Menit):** Sesi staf/admin yang dibiarkan tidak aktif selama 30 menit otomatis keluar demi mencegah penyalahgunaan di komputer kantor bersama.
- **Zero Password Cache di LocalStorage:** Data daftar pengguna yang disinkronkan dari Google Sheets otomatis dibersihkan dari kolom password sebelum masuk ke cache peramban.
- **Security Headers (`Referrer-Policy`):** Mencegah kebocoran informasi halaman ke situs eksternal.

---

## 5. SOP 5 Langkah Tanggap Insiden Siber (Darurat)
Jika terindikasi akun dibobol, data dirusak, atau ada aktivitas mencurigakan:
1. **Isolasi Akun:** Segera ganti password akun Admin SIKUNCUNG, akun Google pengelola, dan akun GitHub; keluarkan seluruh sesi perangkat aktif yang tidak dikenal.
2. **Audit Forensik Awal:** Periksa **Database & Pengguna → Audit Log Sistem** dan tab `Audit_Logs` pada Google Spreadsheet untuk melihat waktu, aksi, dan username pelaku.
3. **Rotasi Endpoint API:** Jika URL Web App Google Apps Script disalahgunakan, buka [script.google.com](https://script.google.com) → **Terapkan → Kelola penerapan → Arsipkan** deployment lama → buat deployment baru → perbarui `js/config.js`.
4. **Pulihkan Data:** Kembalikan Google Spreadsheet lewat **Riwayat Versi** atau gunakan tombol **Restore DB** dari file backup JSON terakhir.
5. **Eskalasi Resmi:** Laporkan kronologi dan bukti log kepada **Diskominfo / Tim Tanggap Insiden Siber (CSIRT) Kabupaten Bandung**.
