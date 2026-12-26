# SIKUNCUNG — Sistem Informasi Kunjungan Cikancung (v2.6 BEDAS)

Platform **Web GIS, Profil Pejabat, Pengaduan Warga & Monitoring 5 Pilar** Pemerintah Kecamatan Cikancung, Kabupaten Bandung (*Bandung BEDAS: Bangkit, Edukatif, Dinamis, Agamis, Sejahtera*).

- **Portal Informasi & Pengaduan Warga (Tanpa Login):** https://yudakangka-debug.github.io/SIKUNCUNG/
- **Buku Panduan Pengguna:** https://yudakangka-debug.github.io/SIKUNCUNG/manual-book.html

## Arsitektur Sistem
- **Frontend (Web GIS & Portal Warga):** GitHub Pages (HTTPS enforced).
- **Database Cloud:** Google Spreadsheet (`Kunjungan`, `Master_Desa`, `Aspirasi`, `Pengguna`, `Audit_Logs`) melalui Google Apps Script API.
- **Dokumentasi Lapangan:** Google Drive.

## Keamanan Siber & Tata Kelola Admin
- **Kebijakan Keamanan & Pelaporan Kerentanan:** [SECURITY.md](./SECURITY.md)
- **Panduan Keamanan Siber Administrator (SOP):** [PANDUAN_KEAMANAN_SIBER_ADMIN.md](./PANDUAN_KEAMANAN_SIBER_ADMIN.md)
- **Panduan Deploy GitHub Pages + Google Sheets:** [PANDUAN_GITHUB_PAGES_GOOGLE_SHEETS.md](./PANDUAN_GITHUB_PAGES_GOOGLE_SHEETS.md)

> **Catatan Keamanan:** Demi keamanan siber, kredensial login staf/admin **tidak dipublikasikan** pada repository ini. Pengelolaan akun dan rotasi kata sandi dilakukan oleh Administrator resmi Kecamatan Cikancung melalui panel **Database & Pengguna** atau langsung di tab `Pengguna` pada Google Spreadsheet internal.
