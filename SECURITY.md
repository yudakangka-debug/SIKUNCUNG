# Kebijakan Keamanan Siber (Security Policy) — SIKUNCUNG

Pemerintah Kecamatan Cikancung, Kabupaten Bandung berkomitmen menjaga keamanan informasi, integritas data, dan ketersediaan layanan aplikasi **SIKUNCUNG (Sistem Informasi Kunjungan Cikancung)**.

## Versi yang Didukung
| Versi | Status Dukungan Keamanan |
| :--- | :--- |
| `v2.6 BEDAS` (`main`) | :white_check_mark: Didukung penuh |
| `< 2.6` | :x: Tidak didukung |

## Kontrol Keamanan yang Diterapkan
- **Transport Encryption:** Enkripsi penuh HTTPS (TLS) pada GitHub Pages & Google Apps Script API.
- **Proteksi XSS:** Sanitasi HTML otomatis pada seluruh input pengaduan publik warga (`js/security.js`).
- **Proteksi Brute-Force & Sesi:** Kunci sementara 60 detik setelah 5 percobaan login gagal + auto-logout sesi staf setelah 30 menit tidak aktif.
- **Audit Trail:** Seluruh aktivitas login, tambah/hapus data, dan tindak lanjut tercatat otomatis pada tab `Audit_Logs`.
- **Automated CI Security Scan:** Pemindaian otomatis kebocoran token/secret & validasi sintaks JS di setiap push ke branch `main`.
- **Perlindungan Data Pribadi:** Tidak menyimpan data pribadi sensitif warga (NIK/KK/rekening) pada repository publik.

## Melaporkan Kerentanan Keamanan
Jika Anda menemukan celah keamanan, kebocoran kredensial, atau potensi penyalahgunaan pada sistem SIKUNCUNG:
1. **Jangan** mempublikasikan detail eksploitasi secara terbuka di GitHub Issues publik.
2. Laporkan secara bertanggung jawab kepada **Administrator IT Kecamatan Cikancung** atau **Diskominfo / CSIRT Kabupaten Bandung** dengan menyertakan deskripsi singkat, langkah reproduksi, dan dampak yang ditemukan.
3. Tim pengelola akan menindaklanjuti sesuai **SOP Tanggap Insiden Siber** di [PANDUAN_KEAMANAN_SIBER_ADMIN.md](./PANDUAN_KEAMANAN_SIBER_ADMIN.md).
