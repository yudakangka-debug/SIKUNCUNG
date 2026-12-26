# SIKUNCUNG — Sistem Informasi Kunjungan Cikancung (v2.6 BEDAS)

Platform **Web GIS & Monitoring Kunjungan Kerja 4 Pilar** Pemerintah Kecamatan Cikancung, Kabupaten Bandung (*Bandung BEDAS: Bangkit, Edukatif, Dinamis, Agamis, Sejahtera*).

## Arsitektur Hosting (100% Gratis)
- **Frontend (Web App & GIS)**: Dihosting di **GitHub Pages** (`index.html`, `login.html`, `manual-book.html`, `css/`, `js/`, `assets/`).
- **Database Cloud**: **Google Spreadsheet** (5 Sheet otomatis: `Kunjungan`, `Master_Desa`, `Aspirasi`, `Pengguna`, `Audit_Logs`).
- **Penyimpanan Foto Lapangan**: **Google Drive** (otomatis terhubung melalui `google-apps-script/Code.gs`).

## Cara Deploy ke GitHub Pages + Google Spreadsheet
Baca panduan lengkap langkah demi langkah di:
👉 **[PANDUAN_GITHUB_PAGES_GOOGLE_SHEETS.md](./PANDUAN_GITHUB_PAGES_GOOGLE_SHEETS.md)**

Ringkasan cepat:
1. Pasang [`google-apps-script/Code.gs`](./google-apps-script/Code.gs) di [script.google.com](https://script.google.com), jalankan fungsi `setupSikuncungDatabaseAndDrive`, lalu **Deploy → Web App** (*Execute as: Me*, *Who has access: Anyone*).
2. Salin URL Web App (`https://script.google.com/macros/s/.../exec`) ke file [`js/config.js`](./js/config.js) pada properti `GOOGLE_SCRIPT_URL`.
3. Upload repository ini ke GitHub dan aktifkan **Settings → Pages → Branch: `main` (`/root`)**.

## Akun Login Default
| Role | Username | Password |
| :--- | :--- | :--- |
| Administrator | `admin` | `admin123` |
| Camat (Pimpinan) | `camat` | `camat123` |
| Petugas Lapangan | `pengguna` | `user123` |

*(Ganti password default setelah login melalui menu Profil Pengguna atau langsung di tab `Pengguna` pada Google Spreadsheet).*
