# Panduan Deploy SIKUNCUNG di GitHub Pages + Database Google Spreadsheet

Dengan arsitektur ini:
- **Tampilan Web SIKUNCUNG** diakses lewat alamat bersih **GitHub Pages** (`https://<username>.github.io/<nama-repo>/`) — cepat, layar penuh tanpa banner Google, responsif di HP & PC.
- **Database** tersimpan real-time di **Google Spreadsheet** (`DATABASE_SIKUNCUNG_CIKANCUNG_BEDAS`) dengan 5 tab otomatis: `Kunjungan`, `Master_Desa`, `Aspirasi`, `Pengguna`, dan `Audit_Logs`.
- **Foto Dokumentasi Kunjungan** otomatis terunggah ke folder **Google Drive** (`SIKUNCUNG_DOKUMENTASI_KUNJUNGAN`).

---

## BAGIAN 1: Setup Database Google Spreadsheet (Hanya 1 File: `Code.gs`)

Karena tampilan depan ada di GitHub Pages, Anda **hanya perlu menyalin 1 file saja** (`Code.gs`) ke Google Apps Script!

1. Buka **[https://script.google.com/home/start](https://script.google.com/home/start)** dan login dengan akun Google/Gmail Kecamatan.
2. Klik **+ Proyek Baru (New Project)**, lalu beri nama proyek: `API Database SIKUNCUNG`.
3. Buka file **`google-apps-script/Code.gs`** di folder komputer Anda (`d:\SIKUNCUNGV1\google-apps-script\Code.gs`), salin (**Ctrl+A → Ctrl+C**) seluruh isinya.
4. Hapus seluruh isi bawaan `Code.gs` di browser, lalu tempel (**Ctrl+V**) kode tadi dan klik **Simpan (Ctrl+S)**.
5. **Buat Database Spreadsheet Otomatis (1 Klik):**
   - Di toolbar atas editor Google Apps Script, ubah dropdown fungsi ke **`setupSikuncungDatabaseAndDrive`**.
   - Klik tombol **▶ Jalankan (Run)**.
   - Klik **Tinjau Izin (Review Permissions)** → pilih akun Google Anda → klik **Lanjutan (Advanced)** → klik **Buka API Database SIKUNCUNG (tidak aman)** → klik **Izinkan (Allow)**.
   - Tunggu 3–5 detik. Google otomatis membuat file Spreadsheet **`DATABASE_SIKUNCUNG_CIKANCUNG_BEDAS`** dan folder Drive **`SIKUNCUNG_DOKUMENTASI_KUNJUNGAN`** di Google Drive Anda!
6. **Deploy sebagai Web App API:**
   - Klik tombol biru **Terapkan (Deploy)** di kanan atas → pilih **Penerapan baru (New deployment)**.
   - Klik ikon roda gigi di samping *Pilih jenis* → pilih **Aplikasi Web (Web App)**.
   - Isi pengaturan berikut:
     - **Deskripsi**: `SIKUNCUNG Sheets API v2.6`
     - **Jalankan sebagai (Execute as)**: **Saya (Me)**
     - **Yang memiliki akses (Who has access)**: **Siapa saja (Anyone)** *(wajib agar GitHub Pages bisa membaca & menulis data tanpa diblokir CORS/login Google)*
   - Klik **Terapkan (Deploy)**.
   - **SALIN URL Aplikasi Web** yang muncul (bentuknya `https://script.google.com/macros/s/AKfycb.../exec`).

> **Tips Uji Cepat:** Coba buka URL `.../exec` tersebut langsung di tab browser baru. Jika muncul teks JSON `"status":"online"` beserta nama spreadsheet-nya, artinya database Google Sheets Anda sudah **100% AKTIF**!

---

## BAGIAN 2: Hubungkan URL Google Sheets ke SIKUNCUNG

Buka file **`js/config.js`** di folder proyek Anda, lalu tempel URL `.../exec` tadi ke dalam `GOOGLE_SCRIPT_URL`:

```javascript
window.SIKUNCUNG_CONFIG = {
  GOOGLE_SCRIPT_URL: "https://script.google.com/macros/s/TEMPEL_URL_ANDA_DISINI/exec",
  AUTO_SYNC_ON_LOAD: true,
  APP_VERSION: "2.6 BEDAS"
};
```

Simpan file `js/config.js`.
*(Dengan mengisi `js/config.js`, setiap perangkat — Laptop Camat, PC Admin, HP Petugas Lapangan, maupun Warga — yang membuka alamat GitHub Pages akan **otomatis terhubung** ke Google Spreadsheet yang sama!)*

> **Alternatif via Pengaturan Admin:** Anda juga bisa menempelkan/mengganti URL Google Sheets langsung dari dalam aplikasi melalui menu **Database & Pengguna → Konfigurasi API & Cadangan → Database Cloud Google Spreadsheet**.

---

## BAGIAN 3: Upload SIKUNCUNG ke GitHub & Aktifkan GitHub Pages

### Cara A — Upload Langsung via Browser GitHub (Tanpa Install Git)
1. Buka **[https://github.com](https://github.com)** lalu login (atau buat akun gratis jika belum punya).
2. Klik tombol **+** di kanan atas → **New repository**.
3. Isi:
   - **Repository name**: `sikuncung` (atau nama lain sesuai keinginan)
   - Pilih **Public** *(agar GitHub Pages gratis bisa aktif)*
   - Klik **Create repository**.
4. Di halaman repository baru, klik tautan **"uploading an existing file"**.
5. Drag & drop file dan folder penting dari `d:\SIKUNCUNGV1` ke browser:
   - `index.html`
   - `login.html`
   - `manual-book.html`
   - `.nojekyll`
   - `README.md`
   - `PANDUAN_GITHUB_PAGES_GOOGLE_SHEETS.md`
   - Folder **`assets/`**
   - Folder **`css/`**
   - Folder **`js/`** *(pastikan `js/config.js` sudah diisi URL `/exec`!)*
   - Folder **`google-apps-script/`** *(opsional, sebagai arsip backend)*
6. Scroll ke bawah, klik tombol hijau **Commit changes**.
7. **Aktifkan GitHub Pages:**
   - Masuk ke tab **Settings** di repository GitHub Anda.
   - Di menu sebelah kiri, klik **Pages**.
   - Pada bagian **Build and deployment → Source**, pilih **Deploy from a branch**.
   - Pada **Branch**, pilih **`main`** dan folder **`/ (root)`**, lalu klik **Save**.
8. Tunggu 1–2 menit lalu refresh halaman Settings → Pages. Alamat website resmi SIKUNCUNG Anda akan muncul di atas:
   **`https://<username-github-anda>.github.io/sikuncung/`**

### Cara B — Menggunakan Git CLI (Jika Git Sudah Terpasang di PC)
Jika Anda ingin menggunakan terminal/CMD (install dulu Git dari [git-scm.com](https://git-scm.com/download/win)):

```powershell
cd d:\SIKUNCUNGV1
git init
git add index.html login.html manual-book.html .nojekyll .gitignore README.md PANDUAN_GITHUB_PAGES_GOOGLE_SHEETS.md assets css js google-apps-script
git commit -m "Deploy SIKUNCUNG v2.6 BEDAS dengan Database Google Spreadsheet"
git branch -M main
git remote add origin https://github.com/<USERNAME>/<NAMA-REPO>.git
git push -u origin main
```
Lalu aktifkan **Settings → Pages → Branch `main` (`/root`)**.

---

## BAGIAN 4: Cek Koneksi & Upload 20 Data Kunjungan Awal ke Google Sheets

1. Buka alamat GitHub Pages SIKUNCUNG Anda (`https://<username>.github.io/sikuncung/`).
2. Login sebagai Administrator (`admin` / `admin123`).
3. Perhatikan indikator cloud di bagian atas header: akan berubah menjadi **`SHEETS ONLINE`** (hijau).
4. Jika sheet `Kunjungan` di Google Spreadsheet masih kosong (0 baris), masuk ke tab **Database & Pengguna → Konfigurasi API & Cadangan**, lalu klik:
   - **Tes Koneksi & Tarik Data (Pull)** → memunculkan tautan langsung **Buka Google Sheet** dan **Folder Foto Drive**.
   - **Upload Data Awal ke Google Sheets** → otomatis mengisi 20 data kunjungan awal ke tab `Kunjungan` di Google Spreadsheet Anda!
5. Setelah itu, setiap kali petugas menginput kunjungan, mengedit disposisi Camat, menambah/edit desa, mengirim aspirasi warga, atau mengelola akun pengguna di GitHub Pages, datanya langsung tersimpan **real-time** di Google Spreadsheet!

---

## Pemecahan Masalah Umum (Troubleshooting)

| Gejala | Penyebab & Solusi |
| :--- | :--- |
| Status di header bertuliskan **MODE LOKAL** | `GOOGLE_SCRIPT_URL` di `js/config.js` masih kosong. Isi dengan URL `/exec` dari Google Apps Script. |
| Muncul error **Respon bukan JSON valid** | Saat Deploy Web App di Google Apps Script, pastikan *Who has access* diset ke **Anyone (Siapa saja)**, bukan *Only myself*. |
| Setelah edit `Code.gs`, perubahan tidak terasa | Di Google Apps Script, klik **Terapkan → Kelola penerapan (Manage deployments) → ikon pensil (Edit) → Versi: Versi baru (New version) → Terapkan**. |
| Website GitHub Pages menampilkan 404 | Pastikan `index.html` berada tepat di folder paling luar (`root`) repository, bukan di dalam subfolder lagi. |
