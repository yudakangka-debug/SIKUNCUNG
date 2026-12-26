/**
 * SIKUNCUNG - Sistem Informasi Kunjungan Cikancung
 * Database Engine & Storage Layer
 * Schema: Users (Admin, Pengguna), Kunjungan, Master Desa, Aspirasi, Audit Logs
 * Tema: Bandung BEDAS
 */

const DB_KEYS = {
  USERS: "SIKUNCUNG_DB_USERS_V1",
  KUNJUNGAN: "SIKUNCUNG_DB_KUNJUNGAN_V1",
  DESA: "SIKUNCUNG_DB_DESA_V1",
  PEJABAT: "SIKUNCUNG_DB_PEJABAT_V1",
  KOP_SURAT: "SIKUNCUNG_DB_KOP_SURAT_V1",
  SOCIAL_CONFIG: "SIKUNCUNG_DB_SOCIAL_CFG_V1",
  SOCIAL_LINKS: "SIKUNCUNG_DB_SOCIAL_LINKS_V1",
  ASPIRASI: "SIKUNCUNG_DB_ASPIRASI_V1",
  LOGS: "SIKUNCUNG_DB_LOGS_V1",
  SESSION: "SIKUNCUNG_AUTH_SESSION_V1"
};

const DEFAULT_KOP_SURAT = {
  logoKiri: "assets/img/sikuncung-emblem.png",
  logoKanan: "",
  tampilkanLogoKanan: false,
  instansiInduk: "PEMERINTAH KABUPATEN BANDUNG",
  namaOpd: "KECAMATAN CIKANCUNG",
  alamat: "Jl. Raya Ciluluk – Cikancung No. 12, Cikancung, Kabupaten Bandung 40396",
  kontak: "Telepon: (022) 7950-123 • Email: kecamatancikancung@bandungkab.go.id • Portal: SIKUNCUNG BEDAS",
  nomorSuratPrefix: "090/        /Kec.Ckc/" + new Date().getFullYear(),
  tempatTtd: "Cikancung",
  jabatanTtd: "CAMAT CIKANCUNG",
  namaTtd: "Dr. H. Aep Kurnia, M.Si",
  pangkatTtd: "Pembina Tk. I (IV/b)",
  nipTtd: "NIP. 19720514 199803 1 004"
};

const DEFAULT_SOCIAL_CONFIG = {
  facebookUrl: "https://www.facebook.com/",
  instagramHandle: "@kecamatan_cikancung",
  instagramUrl: "https://www.instagram.com/",
  wagName: "WAG Kecamatan Cikancung BEDAS",
  wagInviteUrl: "",
  hashtags: "#KecamatanCikancung #BandungBEDAS #KabupatenBandung #SIKUNCUNG"
};

// Seed Pengguna Awal (Admin & Pengguna)
const SEED_USERS = [
  {
    id: "USR-001",
    username: "admin",
    password: "admin123", // Password default
    nama: "Administrator Kecamatan",
    role: "admin", // Role: Admin (Akses Penuh)
    jabatan: "Kasubag Program & IT Kecamatan Cikancung",
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=160&q=80",
    status: "aktif",
    lastLogin: "2026-10-13 13:45 WIB"
  },
  {
    id: "USR-002",
    username: "pengguna",
    password: "user123", // Password default
    nama: "Petugas Monev Lapangan",
    role: "pengguna", // Role: Pengguna (Operasional Input & Monev)
    jabatan: "Surveyor & Pelaksana Lapangan Cikancung",
    avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=160&q=80",
    status: "aktif",
    lastLogin: "2026-10-13 11:20 WIB"
  },
  {
    id: "USR-003",
    username: "camat",
    password: "camat123",
    nama: "Dr. H. Aep Kurnia, M.Si",
    role: "camat", // Role: Camat (Pimpinan Eksekutif)
    jabatan: "Camat Cikancung (Pimpinan Eksekutif)",
    avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=160&q=80",
    status: "aktif",
    lastLogin: "2026-10-13 14:00 WIB"
  },
  {
    id: "USR-004",
    username: "trantibum",
    password: "trantibum123",
    nama: "Kasi Trantibum Kecamatan",
    role: "trantibum", // Role: Trantibum (Ketenteraman & Ketertiban Umum)
    jabatan: "Seksi Ketenteraman & Ketertiban Umum (Trantibum)",
    avatar: "https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=160&q=80",
    status: "aktif",
    lastLogin: "-"
  }
];

class SikuncungDatabase {
  constructor() {
    this.initDatabase();
  }

  /**
   * Inisialisasi Tabel & Data Awal
   */
  initDatabase() {
    // 1. Inisialisasi Tabel Users
    if (!localStorage.getItem(DB_KEYS.USERS)) {
      localStorage.setItem(DB_KEYS.USERS, JSON.stringify(SEED_USERS));
    }

    // 2. Inisialisasi Tabel Kunjungan (kosong — sumber tunggal Google Spreadsheet)
    if (!localStorage.getItem("SIKUNCUNG_SHEETS_ONLY_KUNJUNGAN_V1")) {
      localStorage.setItem(DB_KEYS.KUNJUNGAN, JSON.stringify([]));
      localStorage.setItem("SIKUNCUNG_DATA_V1", JSON.stringify([]));
      localStorage.setItem("SIKUNCUNG_SHEETS_ONLY_KUNJUNGAN_V1", "1");
    } else if (!localStorage.getItem(DB_KEYS.KUNJUNGAN)) {
      localStorage.setItem(DB_KEYS.KUNJUNGAN, JSON.stringify([]));
    }

    // 3. Inisialisasi Master Desa
    if (!localStorage.getItem(DB_KEYS.DESA)) {
      const initialDesa = (typeof DAFTAR_DESA !== "undefined") ? DAFTAR_DESA : [];
      localStorage.setItem(DB_KEYS.DESA, JSON.stringify(initialDesa));
    }

    // 3b. Inisialisasi Profil Pejabat Struktural
    if (!localStorage.getItem(DB_KEYS.PEJABAT)) {
      const initialPejabat = (typeof PROFIL_PEJABAT_KECAMATAN !== "undefined") ? PROFIL_PEJABAT_KECAMATAN : [];
      localStorage.setItem(DB_KEYS.PEJABAT, JSON.stringify(initialPejabat));
    }

    // 3c. Inisialisasi Master Kop Surat Resmi
    if (!localStorage.getItem(DB_KEYS.KOP_SURAT)) {
      localStorage.setItem(DB_KEYS.KOP_SURAT, JSON.stringify(DEFAULT_KOP_SURAT));
    }

    if (!localStorage.getItem(DB_KEYS.SOCIAL_CONFIG)) {
      localStorage.setItem(DB_KEYS.SOCIAL_CONFIG, JSON.stringify(DEFAULT_SOCIAL_CONFIG));
    }

    // 4. Inisialisasi Aspirasi
    if (!localStorage.getItem(DB_KEYS.ASPIRASI)) {
      localStorage.setItem(DB_KEYS.ASPIRASI, JSON.stringify([
        {
          id: "ASP-001",
          nama: "Ujang Suherman",
          desa: "Cihanyir",
          pesan: "Mohon Bapak Camat meninjau perbaikan saluran drainase RW 04 Cihanyir karena rawan meluap saat hujan.",
          kategori: "Pembangunan",
          tanggal: "12 Okt 2026",
          status: "Ditindaklanjuti"
        },
        {
          id: "ASP-002",
          nama: "Eneng Rohaeti",
          desa: "Hegarmanah",
          pesan: "Alhamdulillah bibit kopi Arabika bantuan Pemkab Bedas tumbuh sangat subur. Hatur nuhun pembinaannya.",
          kategori: "Pemberdayaan",
          tanggal: "10 Okt 2026",
          status: "Selesai"
        }
      ]));
    }

    // 5. Inisialisasi Audit Logs
    if (!localStorage.getItem(DB_KEYS.LOGS)) {
      localStorage.setItem(DB_KEYS.LOGS, JSON.stringify([
        {
          waktu: "2026-10-13 14:00 WIB",
          user: "admin",
          aksi: "SISTEM_INIT",
          keterangan: "Inisialisasi Database SIKUNCUNG v2.6 Bandung Bedas berhasil."
        }
      ]));
    }
  }

  // ==========================================
  // AUTHENTICATION & SESSION MANAGEMENT
  // ==========================================

  /**
   * Login Pengguna
   */
  login(username, password) {
    const users = this.getUsers();
    const user = users.find(u => 
      u.username.toLowerCase() === username.toLowerCase().trim() && 
      u.password === password
    );

    if (!user) {
      this.logActivity(username || "anonim", "LOGIN_GAGAL", "Percobaan login dengan password salah");
      return { success: false, message: "Username atau password salah! Coba username: admin atau pengguna." };
    }

    if (user.status !== "aktif") {
      return { success: false, message: "Akun ini telah dinonaktifkan oleh Administrator." };
    }

    // Simpan session
    const sessionData = {
      id: user.id,
      username: user.username,
      nama: user.nama,
      role: user.role, // 'admin' atau 'pengguna'
      jabatan: user.jabatan,
      avatar: user.avatar,
      loginTime: new Date().toLocaleString("id-ID")
    };

    localStorage.setItem(DB_KEYS.SESSION, JSON.stringify(sessionData));

    // Update last login di tabel user
    user.lastLogin = new Date().toLocaleString("id-ID") + " WIB";
    this.updateUser(user);

    this.logActivity(user.username, "LOGIN_BERHASIL", `User ${user.nama} berhasil masuk sebagai ${user.role.toUpperCase()}`);

    return { success: true, user: sessionData };
  }

  /**
   * Ambil Sesi Login Aktif
   */
  getCurrentUser() {
    const raw = localStorage.getItem(DB_KEYS.SESSION);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch (e) {
      return null;
    }
  }

  /**
   * Logout Pengguna
   */
  logout() {
    const current = this.getCurrentUser();
    if (current) {
      this.logActivity(current.username, "LOGOUT", `User ${current.nama} keluar dari sistem`);
    }
    localStorage.removeItem(DB_KEYS.SESSION);
  }

  /**
   * Cek Autentikasi & Proteksi Halaman
   */
  checkAuth(redirectToLogin = true) {
    const user = this.getCurrentUser();
    if (!user && redirectToLogin) {
      window.location.href = "login.html";
      return null;
    }
    return user;
  }

  // ==========================================
  // USER MANAGEMENT (CRUD USERS)
  // ==========================================

  getUsers() {
    try {
      return JSON.parse(localStorage.getItem(DB_KEYS.USERS)) || [];
    } catch (e) {
      return [];
    }
  }

  addUser(userData) {
    const users = this.getUsers();
    if (users.find(u => u.username.toLowerCase() === userData.username.toLowerCase())) {
      return { success: false, message: "Username sudah terdaftar! Gunakan username lain." };
    }

    const newUser = {
      id: `USR-${String(users.length + 1).padStart(3, "0")}`,
      username: userData.username.toLowerCase().trim(),
      password: userData.password || "123456",
      nama: userData.nama || userData.username,
      role: userData.role || "pengguna", // 'admin' atau 'pengguna'
      jabatan: userData.jabatan || "Petugas Lapangan",
      avatar: userData.avatar || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=160&q=80",
      status: "aktif",
      lastLogin: "-"
    };

    users.push(newUser);
    localStorage.setItem(DB_KEYS.USERS, JSON.stringify(users));
    this.logActivity("admin", "TAMBAH_USER", `Menambahkan user baru: ${newUser.username} (${newUser.role})`);

    return { success: true, user: newUser };
  }

  updateUser(updatedUser) {
    let users = this.getUsers();
    users = users.map(u => u.id === updatedUser.id ? { ...u, ...updatedUser } : u);
    localStorage.setItem(DB_KEYS.USERS, JSON.stringify(users));
    return { success: true };
  }

  deleteUser(userId) {
    let users = this.getUsers();
    const target = users.find(u => u.id === userId);
    if (target && target.username === "admin") {
      return { success: false, message: "Akun Super Admin utama tidak boleh dihapus!" };
    }

    users = users.filter(u => u.id !== userId);
    localStorage.setItem(DB_KEYS.USERS, JSON.stringify(users));
    this.logActivity("admin", "HAPUS_USER", `Menghapus user ID: ${userId}`);

    return { success: true };
  }

  changePassword(usernameOrId, oldPassword, newPassword) {
    let users = this.getUsers();
    const user = users.find(u => 
      u.id === usernameOrId || u.username.toLowerCase() === String(usernameOrId).toLowerCase().trim()
    );

    if (!user) {
      return { success: false, message: "Pengguna tidak ditemukan!" };
    }

    if (user.password !== oldPassword) {
      return { success: false, message: "Kata sandi lama tidak sesuai!" };
    }

    if (!newPassword || newPassword.length < 6) {
      return { success: false, message: "Kata sandi baru minimal harus 6 karakter!" };
    }

    user.password = newPassword;
    this.updateUser(user);
    this.logActivity(user.username, "GANTI_PASSWORD", `User ${user.nama} berhasil memperbarui kata sandi`);

    return { success: true, message: "Kata sandi berhasil diperbarui!" };
  }

  resetPassword(userId, newPassword) {
    let users = this.getUsers();
    const user = users.find(u => u.id === userId);

    if (!user) {
      return { success: false, message: "Pengguna tidak ditemukan!" };
    }

    if (!newPassword || newPassword.length < 6) {
      return { success: false, message: "Kata sandi baru minimal harus 6 karakter!" };
    }

    user.password = newPassword;
    this.updateUser(user);
    this.logActivity("admin", "RESET_PASSWORD", `Admin mereset kata sandi akun ${user.username}`);

    return { success: true, message: `Kata sandi akun @${user.username} berhasil direset!` };
  }

  // ==========================================
  // MASTER DATA DESA CRUD
  // ==========================================

  getDesa() {
    try {
      const stored = localStorage.getItem(DB_KEYS.DESA);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
      const initial = (typeof DAFTAR_DESA !== "undefined") ? DAFTAR_DESA : [];
      localStorage.setItem(DB_KEYS.DESA, JSON.stringify(initial));
      return initial;
    } catch (e) {
      return (typeof DAFTAR_DESA !== "undefined") ? DAFTAR_DESA : [];
    }
  }

  saveDesa(list) {
    try {
      localStorage.setItem(DB_KEYS.DESA, JSON.stringify(list));
      if (typeof DAFTAR_DESA !== "undefined") {
        DAFTAR_DESA.length = 0;
        DAFTAR_DESA.push(...list);
      }
      return true;
    } catch (e) {
      console.warn("Error saving desa:", e);
      return false;
    }
  }

  addDesa(desaData) {
    const list = this.getDesa();
    const cleanNama = (desaData.nama || "").trim();
    if (!cleanNama) {
      return { success: false, message: "Nama desa wajib diisi!" };
    }
    if (list.find(d => d.nama.toLowerCase() === cleanNama.toLowerCase())) {
      return { success: false, message: `Desa ${cleanNama} sudah ada di dalam database!` };
    }

    const id = cleanNama.toLowerCase().replace(/[^a-z0-9]/g, "");
    const lat = parseFloat(desaData.lat) || -6.9922;
    const lng = parseFloat(desaData.lng) || 107.8275;

    // Generate poligon kotak default (~1.2 km) di sekitar koordinat titik
    const offsetLat = 0.009;
    const offsetLng = 0.009;
    const defaultPolygon = [
      [lat + offsetLat, lng - offsetLng],
      [lat + offsetLat, lng + offsetLng],
      [lat - offsetLat, lng + offsetLng],
      [lat - offsetLat, lng - offsetLng],
      [lat + offsetLat, lng - offsetLng]
    ];

    const newDesa = {
      id: id || `desa_${Date.now()}`,
      nama: cleanNama,
      kepalaDesa: desaData.kepalaDesa ? desaData.kepalaDesa.trim() : "Belum Ditentukan",
      kantorDesa: desaData.kantorDesa ? desaData.kantorDesa.trim() : `Kantor Desa ${cleanNama}`,
      lat: lat,
      lng: lng,
      luasWilayah: desaData.luasWilayah ? (desaData.luasWilayah.includes("km") ? desaData.luasWilayah : `${desaData.luasWilayah} km²`) : "3.50 km²",
      jumlahPenduduk: desaData.jumlahPenduduk ? (String(desaData.jumlahPenduduk).includes("Jiwa") ? desaData.jumlahPenduduk : `${Number(desaData.jumlahPenduduk).toLocaleString('id-ID')} Jiwa`) : "10.000 Jiwa",
      jumlahRW: parseInt(desaData.jumlahRW) || 12,
      jumlahRT: parseInt(desaData.jumlahRT) || 45,
      warna: desaData.warna || "#10b981",
      polygon: (Array.isArray(desaData.polygon) && desaData.polygon.length) ? desaData.polygon : defaultPolygon
    };

    list.push(newDesa);
    this.saveDesa(list);
    this.logActivity("admin", "TAMBAH_DESA", `Menambahkan master data Desa ${newDesa.nama} (Kades: ${newDesa.kepalaDesa})`);

    return { success: true, desa: newDesa };
  }

  updateDesa(updatedDesa) {
    let list = this.getDesa();
    list = list.map(d => d.id === updatedDesa.id ? { ...d, ...updatedDesa } : d);
    this.saveDesa(list);
    this.logActivity("admin", "UPDATE_DESA", `Memperbarui profil Desa ${updatedDesa.nama}`);
    return { success: true };
  }

  deleteDesa(desaId) {
    let list = this.getDesa();
    if (list.length <= 1) {
      return { success: false, message: "Minimal harus ada 1 desa di Kecamatan Cikancung!" };
    }
    const target = list.find(d => d.id === desaId);
    list = list.filter(d => d.id !== desaId);
    this.saveDesa(list);
    this.logActivity("admin", "HAPUS_DESA", `Menghapus master data Desa: ${target ? target.nama : desaId}`);
    return { success: true };
  }

  // ==========================================
  // PEJABAT STRUKTURAL KECAMATAN CRUD
  // ==========================================

  getPejabat() {
    try {
      const stored = localStorage.getItem(DB_KEYS.PEJABAT);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
      const initial = (typeof PROFIL_PEJABAT_KECAMATAN !== "undefined") ? PROFIL_PEJABAT_KECAMATAN : [];
      localStorage.setItem(DB_KEYS.PEJABAT, JSON.stringify(initial));
      return initial;
    } catch (e) {
      return (typeof PROFIL_PEJABAT_KECAMATAN !== "undefined") ? PROFIL_PEJABAT_KECAMATAN : [];
    }
  }

  savePejabat(list) {
    try {
      localStorage.setItem(DB_KEYS.PEJABAT, JSON.stringify(list));
      if (typeof PROFIL_PEJABAT_KECAMATAN !== "undefined") {
        PROFIL_PEJABAT_KECAMATAN.length = 0;
        PROFIL_PEJABAT_KECAMATAN.push(...list);
      }
      return true;
    } catch (e) {
      console.warn("Error saving pejabat:", e);
      return false;
    }
  }

  addPejabat(data) {
    const list = this.getPejabat();
    const newItem = {
      id: data.id || `pejabat-${Date.now()}`,
      level: parseFloat(data.level) || 3,
      jabatan: (data.jabatan || "").trim() || "Pejabat Struktural",
      nama: (data.nama || "").trim() || "Belum Diisi",
      pangkat: (data.pangkat || "").trim(),
      bidang: (data.bidang || "").trim() || "Kecamatan Cikancung",
      warna: data.warna || "#10b981",
      icon: data.icon || "fa-user-tie",
      avatar: data.avatar || "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80",
      tupoksi: (data.tupoksi || "").trim()
    };
    list.push(newItem);
    this.savePejabat(list);
    this.logActivity("admin", "TAMBAH_PEJABAT", `Menambahkan pejabat struktural: ${newItem.jabatan} (${newItem.nama})`);
    return { success: true, pejabat: newItem };
  }

  updatePejabat(updated) {
    let list = this.getPejabat();
    list = list.map(p => String(p.id) === String(updated.id) ? { ...p, ...updated } : p);
    this.savePejabat(list);
    this.logActivity("admin", "UPDATE_PEJABAT", `Memperbarui profil pejabat: ${updated.jabatan} (${updated.nama})`);
    return { success: true };
  }

  deletePejabat(pejabatId) {
    let list = this.getPejabat();
    if (list.length <= 1) {
      return { success: false, message: "Minimal harus ada 1 data pejabat struktural!" };
    }
    const target = list.find(p => String(p.id) === String(pejabatId));
    list = list.filter(p => String(p.id) !== String(pejabatId));
    this.savePejabat(list);
    this.logActivity("admin", "HAPUS_PEJABAT", `Menghapus pejabat struktural: ${target ? target.jabatan : pejabatId}`);
    return { success: true };
  }

  // ==========================================
  // MASTER KOP SURAT RESMI & PENANDATANGAN
  // ==========================================

  getKopSurat() {
    try {
      const raw = localStorage.getItem(DB_KEYS.KOP_SURAT);
      if (raw) {
        return { ...DEFAULT_KOP_SURAT, ...JSON.parse(raw) };
      }
    } catch (e) {}
    return { ...DEFAULT_KOP_SURAT };
  }

  saveKopSurat(kopData) {
    try {
      const merged = { ...DEFAULT_KOP_SURAT, ...kopData };
      localStorage.setItem(DB_KEYS.KOP_SURAT, JSON.stringify(merged));
      this.logActivity("admin", "UPDATE_KOP_SURAT", `Memperbarui Master Kop Surat (${merged.namaOpd})`);
      return { success: true, kop: merged };
    } catch (e) {
      return { success: false, message: "Gagal menyimpan Kop Surat: " + e.message };
    }
  }

  resetKopSurat() {
    localStorage.setItem(DB_KEYS.KOP_SURAT, JSON.stringify(DEFAULT_KOP_SURAT));
    this.logActivity("admin", "RESET_KOP_SURAT", "Master Kop Surat dikembalikan ke standar Kecamatan Cikancung");
    return { success: true, kop: { ...DEFAULT_KOP_SURAT } };
  }

  // ==========================================
  // KUNJUNGAN CRUD
  // ==========================================

  getKunjungan() {
    try {
      return JSON.parse(localStorage.getItem(DB_KEYS.KUNJUNGAN)) || [];
    } catch (e) {
      return [];
    }
  }

  saveKunjungan(list) {
    try {
      localStorage.setItem(DB_KEYS.KUNJUNGAN, JSON.stringify(list));
      localStorage.setItem("SIKUNCUNG_DATA_V1", JSON.stringify(list)); // sinkronisasi global
    } catch (e) {
      console.warn("Storage quota limit reached when saving kunjungan to localStorage:", e);
      try {
        // Fallback: hapus foto base64 jika terlalu panjang agar data tekstual tetap tersimpan
        const lightList = list.map(item => {
          if (item.foto && item.foto.startsWith("data:") && item.foto.length > 300000) {
            return { ...item, foto: "https://images.unsplash.com/photo-1541888946425-d0fbb1861593?w=500&q=80" };
          }
          return item;
        });
        localStorage.setItem(DB_KEYS.KUNJUNGAN, JSON.stringify(lightList));
        localStorage.setItem("SIKUNCUNG_DATA_V1", JSON.stringify(lightList));
      } catch (err2) {
        console.warn("Fallback storage error:", err2);
      }
    }
  }

  deleteKunjungan(id) {
    let list = this.getKunjungan();
    const target = list.find(v => v.id === id);
    list = list.filter(v => v.id !== id);
    this.saveKunjungan(list);
    this.logActivity("admin", "HAPUS_KUNJUNGAN", `Menghapus kegiatan: ${target ? target.judul : id}`);
    return { success: true };
  }

  deleteAspirasi(id) {
    try {
      let list = JSON.parse(localStorage.getItem(DB_KEYS.ASPIRASI)) || [];
      list = list.filter(a => a.id !== id);
      localStorage.setItem(DB_KEYS.ASPIRASI, JSON.stringify(list));
      localStorage.setItem("SIKUNCUNG_ASPIRASI_V1", JSON.stringify(list));
      this.logActivity("admin", "HAPUS_ASPIRASI", `Menghapus aspirasi warga ID: ${id}`);
      return { success: true };
    } catch (e) {
      return { success: false, message: e.message };
    }
  }

  // ==========================================
  // AUDIT LOGS
  // ==========================================

  getLogs() {
    try {
      return JSON.parse(localStorage.getItem(DB_KEYS.LOGS)) || [];
    } catch (e) {
      return [];
    }
  }

  logActivity(username, aksi, keterangan) {
    const logs = this.getLogs();
    const newLog = {
      waktu: new Date().toLocaleString("id-ID") + " WIB",
      user: username,
      aksi: aksi,
      keterangan: keterangan
    };
    logs.unshift(newLog);
    if (logs.length > 100) logs.pop(); // Batasi 100 log terakhir
    localStorage.setItem(DB_KEYS.LOGS, JSON.stringify(logs));
  }

  // ==========================================
  // BACKUP & RESTORE / EXPORT IMPORT
  // ==========================================

  exportDatabaseJson() {
    const fullBackup = {
      app: "SIKUNCUNG - Sistem Informasi Kunjungan Cikancung",
      versi: "2.6 BEDAS",
      exportedAt: new Date().toISOString(),
      tables: {
        users: this.getUsers(),
        kunjungan: this.getKunjungan(),
        desa: JSON.parse(localStorage.getItem(DB_KEYS.DESA) || "[]"),
        pejabat: this.getPejabat(),
        kopSurat: this.getKopSurat(),
        socialConfig: this.getSocialConfig(),
        socialLinks: this.getAllVisitSocialLinks(),
        aspirasi: JSON.parse(localStorage.getItem(DB_KEYS.ASPIRASI) || "[]"),
        logs: this.getLogs()
      }
    };

    const jsonStr = JSON.stringify(fullBackup, null, 2);
    const blob = new Blob([jsonStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `SIKUNCUNG_DATABASE_BACKUP_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    this.logActivity(this.getCurrentUser()?.username || "admin", "EXPORT_DATABASE", "Ekspor backup database JSON selesai");
  }

  importDatabaseJson(jsonData) {
    try {
      const data = typeof jsonData === "string" ? JSON.parse(jsonData) : jsonData;
      if (!data.tables) {
        return { success: false, message: "Format file JSON tidak valid untuk database SIKUNCUNG!" };
      }

      if (data.tables.users) localStorage.setItem(DB_KEYS.USERS, JSON.stringify(data.tables.users));
      if (data.tables.kunjungan) this.saveKunjungan(data.tables.kunjungan);
      if (data.tables.desa) localStorage.setItem(DB_KEYS.DESA, JSON.stringify(data.tables.desa));
      if (data.tables.pejabat) this.savePejabat(data.tables.pejabat);
      if (data.tables.kopSurat) this.saveKopSurat(data.tables.kopSurat);
      if (data.tables.socialConfig) this.saveSocialConfig(data.tables.socialConfig);
      if (data.tables.socialLinks) localStorage.setItem(DB_KEYS.SOCIAL_LINKS, JSON.stringify(data.tables.socialLinks));
      if (data.tables.aspirasi) localStorage.setItem(DB_KEYS.ASPIRASI, JSON.stringify(data.tables.aspirasi));

      this.logActivity("admin", "IMPORT_DATABASE", "Restorasi database dari file JSON berhasil");
      return { success: true };
    } catch (e) {
      return { success: false, message: "Gagal memproses data JSON: " + e.message };
    }
  }

  resetFactoryDatabase() {
    localStorage.setItem(DB_KEYS.USERS, JSON.stringify(SEED_USERS));
    this.saveKunjungan([]);
    this.logActivity("admin", "RESET_FACTORY", "Database lokal direset (Data kunjungan tetap bersumber dari Google Spreadsheet)");
    return { success: true };
  }

  // ==========================================
  // MASTER MEDIA SOSIAL (FACEBOOK, INSTAGRAM) & WAG
  // ==========================================

  getSocialConfig() {
    try {
      const raw = localStorage.getItem(DB_KEYS.SOCIAL_CONFIG);
      const parsed = raw ? JSON.parse(raw) : {};
      return { ...DEFAULT_SOCIAL_CONFIG, ...(parsed || {}) };
    } catch (e) {
      return { ...DEFAULT_SOCIAL_CONFIG };
    }
  }

  saveSocialConfig(cfg) {
    try {
      const merged = { ...DEFAULT_SOCIAL_CONFIG, ...(cfg || {}) };
      localStorage.setItem(DB_KEYS.SOCIAL_CONFIG, JSON.stringify(merged));
      const actor = this.getCurrentUser()?.username || "admin";
      this.logActivity(actor, "UPDATE_MEDSOS", `Memperbarui konfigurasi Media Sosial (FB/IG/WAG): ${merged.instagramHandle}`);
      return { success: true, data: merged };
    } catch (e) {
      return { success: false, message: "Gagal menyimpan konfigurasi Medsos: " + e.message };
    }
  }

  getAllVisitSocialLinks() {
    try {
      const raw = localStorage.getItem(DB_KEYS.SOCIAL_LINKS);
      return raw ? JSON.parse(raw) : {};
    } catch (e) {
      return {};
    }
  }

  getVisitSocialLinks(visitId) {
    if (!visitId) return { fb: "", ig: "" };
    const all = this.getAllVisitSocialLinks();
    return all[String(visitId)] || { fb: "", ig: "" };
  }

  saveVisitSocialLinks(visitId, links) {
    if (!visitId) return;
    try {
      const all = this.getAllVisitSocialLinks();
      all[String(visitId)] = {
        fb: String(links?.fb || "").trim(),
        ig: String(links?.ig || "").trim()
      };
      localStorage.setItem(DB_KEYS.SOCIAL_LINKS, JSON.stringify(all));
    } catch (e) {
      console.warn("saveVisitSocialLinks error:", e);
    }
  }
}

// Inisialisasi Singleton Instance Database
const sikuncungDb = new SikuncungDatabase();
window.sikuncungDb = sikuncungDb;
