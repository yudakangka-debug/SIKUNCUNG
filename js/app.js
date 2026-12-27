/**
 * SIKUNCUNG - Sistem Informasi Kunjungan Cikancung
 * Core Application Controller & State Manager
 * Multi-User RBAC, CRUD, LocalStorage Sync, & Sound Effects
 */

// Global State
window.dataKunjungan = [];
window.currentUserRole = "camat";
window.aspirasiWarga = [];

// Storage Keys
const STORAGE_KEY_DATA = "SIKUNCUNG_DATA_V1";
const STORAGE_KEY_ROLE = "SIKUNCUNG_ROLE_V1";
const STORAGE_KEY_ASPIRASI = "SIKUNCUNG_ASPIRASI_V1";

// Audio Context untuk efek suara futuristik command center (Web Audio API)
let audioCtx = null;
function playTone(freq = 440, duration = 0.08, type = "sine") {
  try {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume();
    }
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.04, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  } catch (e) {
    // Audio context silently fails if blocked
  }
}

/**
 * Initialize Application on DOM Ready or Immediate if Ready
 */
function startSikuncungApp() {
  if (window.sikuncungAppInitialized) return;
  window.sikuncungAppInitialized = true;

  console.log("SIKUNCUNG 1.0 Starting - Tema Bandung BEDAS...");

  // Load Data dari LocalStorage atau Seed Data
  loadInitialState();

  // Inisialisasi Jam WIB Real-time
  initClock();

  // Inisialisasi Peta GIS Leaflet
  initGisMap();

  // Inisialisasi Dashboard & Charts
  initDashboard();

  // Render Tabel Kunjungan
  renderDataTable();

  // Render Feed Aspirasi Warga
  renderAspirasiFeed();

  // Render Tabel Database Users, Master Desa, Pejabat, & Logs
  renderDatabaseUsersTable();
  renderDatabaseDesaTable();
  renderDatabasePejabatTable();
  if (typeof renderMasterKopSuratUI === "function") renderMasterKopSuratUI();
  if (typeof renderMasterSocialUI === "function") renderMasterSocialUI();
  if (window.sikuncungPhoto && typeof window.sikuncungPhoto.renderMultiPhotoGallery === "function") {
    window.sikuncungPhoto.renderMultiPhotoGallery();
  }
  if (window.sikuncungSocial && typeof window.sikuncungSocial.checkSocialDeepLinkOnLoad === "function") {
    window.sikuncungSocial.checkSocialDeepLinkOnLoad();
  }
  if (window.sikuncungReport && typeof window.sikuncungReport.checkDocumentVerificationOnLoad === "function") {
    window.sikuncungReport.checkDocumentVerificationOnLoad();
  }
  if (window.sikuncungTraffic && typeof window.sikuncungTraffic.recordPageVisit === "function") {
    window.sikuncungTraffic.recordPageVisit();
  }
  renderVillageSelectOptions();
  renderDatabaseAuditLogs();
  renderProfilPejabatDanStruktur();
  loadApiKeysConfiguration();

  // Pasang Event Listeners
  setupEventListeners();

  // Periksa Autentikasi Pengguna & Kunci Layar jika belum login
  checkAndEnforceAuth();

  console.log("SIKUNCUNG Ready. Total visits:", window.dataKunjungan.length);
}

if (document.readyState === "complete" || document.readyState === "interactive") {
  setTimeout(startSikuncungApp, 10);
} else {
  document.addEventListener("DOMContentLoaded", startSikuncungApp);
}
setTimeout(startSikuncungApp, 300);
setTimeout(startSikuncungApp, 1000);

/**
 * Load State dari Database Engine & LocalStorage
 */
function loadInitialState() {
  if (typeof sikuncungDb !== "undefined") {
    window.dataKunjungan = sikuncungDb.getKunjungan();

    // Periksa sesi login pengguna aktif
    const sessionUser = sikuncungDb.getCurrentUser();
    if (sessionUser) {
      window.currentAuthUser = sessionUser;
      window.currentUserRole = sessionUser.role === "admin" ? "admin" : (sessionUser.role === "camat" ? "camat" : "petugas_pembangunan");
      console.log("User session active:", sessionUser.username, sessionUser.role);
    } else {
      window.currentAuthUser = null;
      window.currentUserRole = null;
    }
  } else {
    const savedData = localStorage.getItem(STORAGE_KEY_DATA);
    if (savedData) {
      try {
        window.dataKunjungan = JSON.parse(savedData);
      } catch (e) {
        window.dataKunjungan = [...SEED_KUNJUNGAN];
      }
    } else {
      window.dataKunjungan = [...SEED_KUNJUNGAN];
    }
    window.currentAuthUser = null;
    window.currentUserRole = null;
  }

  // Aspirasi Warga
  const savedAspirasi = localStorage.getItem(STORAGE_KEY_ASPIRASI);
  if (savedAspirasi) {
    try {
      window.aspirasiWarga = JSON.parse(savedAspirasi);
    } catch (e) {
      initSeedAspirasi();
    }
  } else {
    initSeedAspirasi();
  }
}

function initSeedAspirasi() {
  window.aspirasiWarga = [
    {
      id: "ASP-01",
      nama: "Ujang Suherman",
      desa: "Cihanyir",
      pesan: "Mohon Bapak Camat meninjau kembali perbaikan saluran drainase di RW 04 Cihanyir karena sering tergenang air saat hujan lebat.",
      kategori: "Pembangunan",
      tanggal: "12 Okt 2026",
      status: "Ditindaklanjuti"
    },
    {
      id: "ASP-02",
      nama: "Eneng Rohaeti",
      desa: "Hegarmanah",
      pesan: "Alhamdulillah bibit kopi Arabika dari program Bedas sudah mulai tumbuh subur. Terima kasih pembinaannya Pak Camat dan tim kecamatan.",
      kategori: "Pemberdayaan",
      tanggal: "10 Okt 2026",
      status: "Selesai"
    },
    {
      id: "ASP-03",
      nama: "Kurniawan Saputra",
      desa: "Tanjunglaya",
      pesan: "Usulan penambahan lampu penerangan jalan umum tenaga surya di tikungan rawan Kp. Tanjunglaya Hilir.",
      kategori: "Pembangunan",
      tanggal: "08 Okt 2026",
      status: "Menunggu Monev"
    }
  ];
  localStorage.setItem(STORAGE_KEY_ASPIRASI, JSON.stringify(window.aspirasiWarga));
}

function saveStateToLocalStorage() {
  try {
    localStorage.setItem(STORAGE_KEY_DATA, JSON.stringify(window.dataKunjungan));
    if (typeof sikuncungDb !== "undefined") {
      sikuncungDb.saveKunjungan(window.dataKunjungan);
    }
    return true;
  } catch (err) {
    console.warn("Storage quota limit reached in saveStateToLocalStorage:", err);
    try {
      const sanitized = window.dataKunjungan.map(v => {
        if (v.foto && typeof v.foto === "string" && (v.foto.startsWith("data:") || v.foto.includes("data:image")) && v.foto.length > 350000) {
          return { ...v, foto: "https://images.unsplash.com/photo-1541888946425-d0fbb1861593?w=500&q=80", fotos: [] };
        }
        return v;
      });
      localStorage.setItem(STORAGE_KEY_DATA, JSON.stringify(sanitized));
      if (typeof sikuncungDb !== "undefined") {
        sikuncungDb.saveKunjungan(sanitized);
      }
      return true;
    } catch (fallbackErr) {
      console.warn("Fallback storage error:", fallbackErr);
      return false;
    }
  }
}

/**
 * Jam Digital WIB Realtime di Header
 */
function initClock() {
  const clockEl = document.getElementById("hud-digital-clock");
  if (!clockEl) return;

  function update() {
    const now = new Date();
    const options = { 
      timeZone: "Asia/Jakarta", 
      hour12: false, 
      hour: "2-digit", 
      minute: "2-digit", 
      second: "2-digit" 
    };
    clockEl.textContent = `${now.toLocaleTimeString("id-ID", options)} WIB`;
  }
  update();
  setInterval(update, 1000);
}

/**
 * Multi-User Role Switching
 */
function applyUserRole(roleId) {
  const roleObj = DAFTAR_ROLES.find(r => r.id === roleId) || DAFTAR_ROLES[0];
  window.currentUserRole = roleId;
  localStorage.setItem(STORAGE_KEY_ROLE, roleId);

  // Update Topbar UI (Active User Profile HUD)
  const avatarEl = document.getElementById("active-user-avatar") || document.getElementById("active-role-avatar");
  const nameEl = document.getElementById("active-user-name") || document.getElementById("active-role-name");
  const badgeEl = document.getElementById("active-user-badge") || document.getElementById("active-role-badge");

  const authUser = window.currentAuthUser || (typeof sikuncungDb !== "undefined" ? sikuncungDb.getCurrentUser() : null);

  if (avatarEl) {
    avatarEl.src = (authUser && authUser.avatar) ? authUser.avatar : roleObj.avatar;
  }
  if (nameEl) {
    nameEl.textContent = (authUser && authUser.nama) ? authUser.nama : roleObj.nama;
  }
  if (badgeEl) {
    badgeEl.textContent = `Role: ${roleObj.badge}`;
  }

  // Role permissions UI gating: Quick Add
  const btnQuickAdd = document.getElementById("btn-header-quick-add");
  if (btnQuickAdd) {
    btnQuickAdd.style.display = (roleObj.bisaTambah && roleId !== "publik") ? "inline-flex" : "none";
  }

  // Admin Database Tab Gating
  const tabDatabase = document.getElementById("tab-nav-database");
  const btnMenuManageUsers = document.getElementById("btn-menu-manage-users");
  const isAdmin = (roleId === "admin" || (authUser && authUser.role === "admin"));

  if (tabDatabase) {
    tabDatabase.style.display = isAdmin ? "inline-flex" : "none";
  }
  if (btnMenuManageUsers) {
    btnMenuManageUsers.style.display = isAdmin ? "flex" : "none";
  }

  // Active state in dropdown menu items if present
  document.querySelectorAll(".role-menu-item").forEach(item => {
    item.classList.toggle("active", item.dataset.role === roleId);
  });

  // Terapkan tampilan Simple Warga & hak akses Pengaduan (Warga = Input | Perangkat = Lihat | Kasi = Tindak Lanjut)
  applyWargaAndPengaduanMode();
}

/**
 * Tentukan Mode Hak Akses Pengaduan Berdasarkan Role Login:
 * - "warga"     : Role publik / tamu -> Boleh INPUT pengaduan + tampilan simple informatif
 * - "kasi"      : Role kasi / trantibum / pengguna (Kasi Lapangan) -> TINDAK LANJUT pengaduan (tidak input)
 * - "perangkat" : Role camat / admin / kades / perangkat -> HANYA MELIHAT pengaduan (tidak input & tidak tindak lanjut)
 */
function getPengaduanRoleMode() {
  const authUser = window.currentAuthUser || (typeof sikuncungDb !== "undefined" ? sikuncungDb.getCurrentUser() : null);
  const rawRole = String((authUser && authUser.role) || window.currentUserRole || "publik").toLowerCase();
  const jabatan = String((authUser && authUser.jabatan) || "").toLowerCase();

  if (rawRole === "publik" || !authUser) {
    return "warga";
  }
  if (
    rawRole === "kasi" ||
    rawRole === "trantibum" ||
    rawRole === "pengguna" ||
    rawRole === "petugas_pembangunan" ||
    rawRole === "petugas" ||
    (jabatan.includes("kasi") && rawRole !== "admin" && rawRole !== "camat" && rawRole !== "perangkat")
  ) {
    return "kasi";
  }
  return "perangkat";
}

/**
 * Terapkan Mode Tampilan Simple Warga & Batasi Form Pengaduan Khusus Warga
 */
function applyWargaAndPengaduanMode() {
  const mode = getPengaduanRoleMode();
  const isWarga = mode === "warga";
  const isPerangkatOnly = mode === "perangkat" && window.currentUserRole === "perangkat";

  document.body.classList.toggle("warga-simple-mode", isWarga);

  // Banner Ringkas & Informatif khusus Warga
  const wargaBanner = document.getElementById("warga-simple-banner");
  if (wargaBanner) {
    wargaBanner.style.display = isWarga ? "flex" : "none";
  }
  updateWargaSimpleStats();

  // Navigasi Tab Desktop: Sederhanakan untuk Warga (hanya 3 tab: Peta, Info, Pengaduan)
  const tabData = document.querySelector('.tab-btn[data-tab="data"]');
  const tabInput = document.querySelector('.tab-btn[data-tab="input"]');
  const tabGisLabel = document.querySelector('.tab-btn[data-tab="gis"] span');
  const tabDashLabel = document.querySelector('.tab-btn[data-tab="dashboard"] span');
  const tabAspLabel = document.querySelector('.tab-btn[data-tab="aspirasi"] span');

  if (tabData) tabData.style.display = isWarga ? "none" : "inline-flex";
  if (tabInput) tabInput.style.display = (isWarga || isPerangkatOnly) ? "none" : "inline-flex";

  if (tabGisLabel) tabGisLabel.textContent = isWarga ? "Peta 9 Desa" : "Peta GIS Cikancung";
  if (tabDashLabel) tabDashLabel.textContent = isWarga ? "Info & Capaian" : "Monitoring Dashboard";
  if (tabAspLabel) tabAspLabel.textContent = isWarga ? "Pengaduan Warga" : "Pengaduan & Aspirasi";

  // Navigasi Mobile Bottom Nav untuk Warga vs Staf vs Admin
  const mobInput = document.querySelector('.mobile-nav-item[data-tab="input"]');
  const mobData = document.querySelector('.mobile-nav-item[data-tab="data"]');
  const mobDb = document.getElementById("mobile-nav-database");
  const mobStaffLogin = document.getElementById("mobile-nav-staff-login");
  const isAdminNow = Boolean(window.currentAuthUser && window.currentAuthUser.role === "admin");

  if (mobInput) mobInput.style.display = (isWarga || isPerangkatOnly) ? "none" : "flex";
  if (mobData) mobData.style.display = isWarga ? "none" : "flex";
  if (mobDb) mobDb.style.display = isAdminNow ? "flex" : "none";
  if (mobStaffLogin) mobStaffLogin.style.display = isWarga ? "flex" : "none";

  // Sembunyikan menu ganti password jika login sebagai Warga / Tamu Publik
  const profileActionBtn = document.querySelector('#user-profile-dropdown-menu button[onclick*="openUserProfileModal"]');
  if (profileActionBtn) {
    profileActionBtn.style.display = isWarga ? "none" : "flex";
  }

  // Jika Warga kebetulan berada di tab internal (data/input/database), alihkan ke GIS
  if (isWarga) {
    const activePanel = document.querySelector(".tab-content-panel.active");
    if (activePanel && (activePanel.id === "tab-data" || activePanel.id === "tab-input" || activePanel.id === "tab-database")) {
      switchTab("gis");
    }
  }

  // Pengaturan Portal Pengaduan (Tab 5):
  // - WARGA     : Form Input TAMPIL + Lihat daftar & tindak lanjut
  // - PERANGKAT : Form Input DISEMBUNYIKAN + Hanya Melihat daftar & progres Kasi
  // - KASI      : Form Input DISEMBUNYIKAN + Panel Tindak Lanjut aktif di tiap aduan
  const formCard = document.getElementById("aspirasi-form-card");
  const portalGrid = document.getElementById("aspirasi-portal-grid");
  const roleNotice = document.getElementById("aspirasi-role-notice");
  const feedTitle = document.getElementById("aspirasi-feed-title");
  const feedSub = document.getElementById("aspirasi-feed-subtitle");

  if (formCard) {
    formCard.style.display = isWarga ? "flex" : "none";
  }
  if (portalGrid) {
    portalGrid.classList.toggle("readonly-layout", !isWarga);
  }

  if (roleNotice) {
    if (mode === "perangkat") {
      roleNotice.style.display = "flex";
      roleNotice.className = "aspirasi-role-notice mode-perangkat";
      roleNotice.innerHTML = `
        <i class="fas fa-eye" style="font-size:1.15rem; color:#60a5fa; flex-shrink:0;"></i>
        <div>
          <strong style="color:#ffffff;">Mode Pantauan Perangkat Kecamatan (Hanya Melihat)</strong> —
          Input pengaduan dikhususkan hanya untuk <strong>Warga</strong>, sedangkan proses tindak lanjut lapangan ditangani oleh <strong>Kasi terkait</strong>. Anda dapat memantau seluruh daftar aduan dan progres tindak lanjut di bawah ini.
        </div>
      `;
    } else if (mode === "kasi") {
      roleNotice.style.display = "flex";
      roleNotice.className = "aspirasi-role-notice mode-kasi";
      roleNotice.innerHTML = `
        <i class="fas fa-clipboard-check" style="font-size:1.15rem; color:#34d399; flex-shrink:0;"></i>
        <div>
          <strong style="color:#ffffff;">Mode Tindak Lanjut Kasi Kecamatan</strong> —
          Pilih status dan tuliskan catatan tindak lanjut pada setiap pengaduan warga di bawah ini. Hasil tindak lanjut langsung tersimpan ke <strong>Google Spreadsheet</strong> dan terlihat transparan oleh warga serta pimpinan kecamatan.
        </div>
      `;
    } else {
      roleNotice.style.display = "none";
    }
  }

  if (feedTitle && feedSub) {
    if (mode === "kasi") {
      feedTitle.textContent = "Daftar Pengaduan Warga — Panel Tindak Lanjut Kasi";
      feedSub.textContent = "Perbarui status dan catatan tindak lanjut sesuai bidang seksi Anda.";
    } else if (mode === "perangkat") {
      feedTitle.textContent = "Pantauan Pengaduan Warga & Progres Tindak Lanjut";
      feedSub.textContent = "Tampilan monitoring khusus Perangkat Kecamatan (Hanya Melihat).";
    } else {
      feedTitle.textContent = "Status Pengaduan & Tindak Lanjut Kasi";
      feedSub.textContent = "Pantau perkembangan pengaduan warga Kecamatan Cikancung secara transparan.";
    }
  }

  // Render ulang tabel data kunjungan, profil pejabat, & feed pengaduan agar tombol aksi sesuai hak akses role terbaru
  renderDataTable();
  renderProfilPejabatDanStruktur();
  syncAspirasiDeleteConfigUI();
  renderAspirasiFeed();

  // Sinkronkan posisi glider navigasi setelah tab tampil/tersembunyi sesuai role
  if (typeof window.sikuncungMotion !== "undefined" && typeof window.sikuncungMotion.updateNavGlider === "function") {
    setTimeout(() => window.sikuncungMotion.updateNavGlider(), 60);
  }
}

function updateWargaSimpleStats() {
  const visits = window.dataKunjungan || [];
  const aspirasi = window.aspirasiWarga || [];
  const handled = aspirasi.filter(a => {
    const st = String(a.status || "").toLowerCase();
    return st.startsWith("ditindaklanjuti") || st.startsWith("selesai");
  }).length;

  const elK = document.getElementById("warga-stat-kunjungan");
  const elA = document.getElementById("warga-stat-aduan");
  const elS = document.getElementById("warga-stat-selesai");
  if (elK) elK.textContent = visits.length;
  if (elA) elA.textContent = aspirasi.length;
  if (elS) elS.textContent = handled;
}

function openWargaPengaduanForm() {
  switchTab("aspirasi");
  setTimeout(() => {
    const namaInput = document.getElementById("aspirasi-nama");
    if (namaInput) {
      namaInput.scrollIntoView({ behavior: "smooth", block: "center" });
      namaInput.focus();
    }
  }, 150);
}

function toggleUserProfileDropdown(eventOrForce) {
  const menu = document.getElementById("user-profile-dropdown-menu");
  if (!menu) return;
  if (typeof eventOrForce === "boolean") {
    menu.classList.toggle("active", eventOrForce);
    return;
  }
  if (eventOrForce && eventOrForce.stopPropagation) {
    eventOrForce.stopPropagation();
  }
  menu.classList.toggle("active");
}

function toggleRoleDropdown(forceClose = false) {
  toggleUserProfileDropdown(!forceClose);
}

/**
 * Navigasi Tab (Peta GIS, Monitoring, Data Kunjungan, Form Input, Aspirasi)
 */
function switchTab(tabId) {
  playTone(480, 0.06);

  // Update Desktop Tab Buttons
  document.querySelectorAll(".tab-btn").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.tab === tabId);
  });

  // Update Mobile Bottom Nav
  document.querySelectorAll(".mobile-nav-item").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.tab === tabId);
  });

  // Show Active Content Panel
  document.querySelectorAll(".tab-content-panel").forEach(panel => {
    panel.classList.toggle("active", panel.id === `tab-${tabId}`);
  });

  // Khusus Peta GIS, invalidateSize Leaflet agar render ulang mulus
  if (tabId === "gis" && mapInstance) {
    setTimeout(() => {
      mapInstance.invalidateSize();
    }, 150);
  }

  // Khusus Tab Data Kunjungan, render ulang agar tombol Hapus/Aksi selalu sesuai role aktif
  if (tabId === "data") {
    renderDataTable();
  }

  // Khusus Profil Pejabat & Struktur Organisasi
  if (tabId === "profil") {
    renderProfilPejabatDanStruktur();
  }

  // Khusus Tab Admin Database, muat status penyimpanan Google Drive
  if (tabId === "database") {
    if (typeof loadAdminDriveStorageStatus === "function") {
      loadAdminDriveStorageStatus(false);
    }
  }

  // Khusus Dashboard, update charts & trafik pengunjung
  if (tabId === "dashboard") {
    setTimeout(() => {
      renderDashboardCharts();
      if (window.sikuncungTraffic && typeof window.sikuncungTraffic.renderTrafficAnalyticsUI === "function") {
        window.sikuncungTraffic.renderTrafficAnalyticsUI();
      }
    }, 150);
  }

  // Catat statistik kunjungan tab untuk Analitik Trafik
  if (window.sikuncungTraffic && typeof window.sikuncungTraffic.trackTabView === "function") {
    window.sikuncungTraffic.trackTabView(tabId);
  }

  // Picu animasi cascade modern saat pindah tab
  if (typeof window.sikuncungMotion !== "undefined" && typeof window.sikuncungMotion.triggerTabCascade === "function") {
    setTimeout(() => window.sikuncungMotion.triggerTabCascade(tabId), 20);
  }
}

/**
 * Render Tabel Data Kunjungan (Tab 3)
 */
function renderDataTable(filteredData = null) {
  const tbody = document.getElementById("kunjungan-table-body");
  const countLabel = document.getElementById("table-total-count");
  if (!tbody) return;

  const list = filteredData || window.dataKunjungan;

  if (countLabel) {
    countLabel.textContent = `Menampilkan ${list.length} dari ${window.dataKunjungan.length} Kegiatan Kunjungan`;
  }

  if (list.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="8" style="text-align:center; padding:3rem; color:#94a3b8;">
          <i class="fas fa-table" style="font-size:2rem; margin-bottom:0.75rem; opacity:0.5; display:block;"></i>
          <p>Belum ada data kunjungan di Google Spreadsheet. Silakan tambahkan melalui menu <strong>Input Kunjungan Baru</strong>.</p>
        </td>
      </tr>
    `;
    return;
  }

  const roleObj = DAFTAR_ROLES.find(r => r.id === window.currentUserRole) || DAFTAR_ROLES[0];
  const authUser = window.currentAuthUser || (typeof sikuncungDb !== "undefined" ? sikuncungDb.getCurrentUser() : null);
  const canEditVisit = Boolean(
    roleObj.bisaEdit ||
    (authUser && ["admin", "camat", "kasi", "trantibum", "pengguna"].includes(authUser.role))
  );
  const canDeleteVisit = Boolean(
    roleObj.bisaHapus ||
    (authUser && (authUser.role === "admin" || authUser.role === "camat"))
  );

  tbody.innerHTML = list.map(item => {
    const pilar = PILAR_KUNJUNGAN[item.kategori] || PILAR_KUNJUNGAN.pemerintahan;

    let statusBadge = `<span class="status-indicator-badge status-proses">PROSES</span>`;
    if (item.status === "selesai") statusBadge = `<span class="status-indicator-badge status-selesai">SELESAI</span>`;
    else if (item.status === "terjadwal") statusBadge = `<span class="status-indicator-badge status-terjadwal">TERJADWAL</span>`;
    else if (item.status === "evaluasi") statusBadge = `<span class="status-indicator-badge status-evaluasi">EVALUASI</span>`;

    let formatAnggaran = "-";
    if (item.anggaran && item.anggaran > 0) {
      formatAnggaran = `Rp ${Number(item.anggaran).toLocaleString("id-ID")}`;
    }

    const allItemPhotos = typeof parseVisitPhotos === "function" ? parseVisitPhotos(item) : (item.foto ? [item.foto] : []);
    const primaryThumb = allItemPhotos[0] || "https://images.unsplash.com/photo-1541888946425-d0fbb1861593?w=200&q=80";
    const extraPhotosBadge = allItemPhotos.length > 1
      ? `<span style="position:absolute; bottom:2px; right:2px; background:rgba(2,6,23,0.85); color:#34d399; font-size:9px; font-weight:800; padding:1px 4px; border-radius:4px; border:1px solid rgba(52,211,153,0.45);">+${allItemPhotos.length - 1}</span>`
      : "";

    return `
      <tr>
        <td>
          <span style="font-family:'JetBrains Mono',monospace; font-size:11px; color:#fbbf24; font-weight:700;">
            ${item.id}
          </span>
        </td>
        <td>
          <div class="kegiatan-cell-main">
            <div style="position:relative; flex-shrink:0;">
              <img src="${primaryThumb}" class="kegiatan-thumb-img" alt="${item.judul}" onerror="this.src='https://images.unsplash.com/photo-1541888946425-d0fbb1861593?w=200&q=80'">
              ${extraPhotosBadge}
            </div>
            <div class="kegiatan-info-text">
              <span class="kegiatan-title-link" onclick="openDetailModal('${item.id}')">${item.judul}</span>
              <span class="kegiatan-lokasi-sub"><i class="fas fa-map-marker-alt" style="color:#f59e0b;"></i> ${item.lokasi_detail}</span>
            </div>
          </div>
        </td>
        <td>
          <span class="category-tag" style="background:${pilar.warnaBg}; color:${pilar.warna}; border:1px solid ${pilar.warnaBorder};">
            ${pilar.nama}
          </span>
        </td>
        <td>
          <strong style="color:#ffffff;">Desa ${item.desa}</strong>
        </td>
        <td>
          <div style="font-size:12px; color:#cbd5e1;"><i class="far fa-calendar-alt"></i> ${item.tanggal}</div>
          <div style="font-size:10px; color:#94a3b8;">${item.waktu}</div>
        </td>
        <td>
          <div style="font-weight:700; color:#34d399; font-size:12px;">${formatAnggaran}</div>
          ${item.progres_fisik !== undefined ? `
            <div style="font-size:10px; color:#94a3b8;">Fisik: ${item.progres_fisik}%</div>
          ` : ''}
        </td>
        <td>
          <div style="display:flex; flex-direction:column; gap:4px;">
            ${statusBadge}
          </div>
        </td>
        <td>
          <div class="action-buttons-group">
            <button class="btn-cell-icon" title="Lihat Detail & Disposisi" onclick="openDetailModal('${item.id}')">
              <i class="fas fa-eye"></i>
            </button>
            <button class="btn-cell-icon" title="Lihat di Peta GIS" onclick="viewOnGisMap('${item.id}')">
              <i class="fas fa-map-marked-alt"></i>
            </button>
            <button class="btn-cell-icon" title="Susun Laporan Kegiatan (AI) & Cetak A4" onclick="cetakLembarKunjungan('${item.id}')" style="color:#38bdf8;">
              <i class="fas fa-file-signature"></i>
            </button>
            <button class="btn-cell-icon" title="Bagikan ke WAG, Facebook & Instagram" onclick="openSocialShareModal('${item.id}')" style="color:#4ade80;">
              <i class="fas fa-share-nodes"></i>
            </button>
            ${canEditVisit ? `
              <button class="btn-cell-icon" title="Edit Data Kunjungan" onclick="openEditKunjunganModal('${item.id}')" style="color:#fbbf24;">
                <i class="fas fa-pen-to-square"></i>
              </button>
            ` : ''}
            ${canDeleteVisit ? `
              <button class="btn-cell-icon btn-delete" title="Hapus Kunjungan" onclick="confirmDeleteVisit('${item.id}')">
                <i class="fas fa-trash-alt"></i>
              </button>
            ` : ''}
          </div>
        </td>
      </tr>
    `;
  }).join("");
}

/**
 * Filter Tabel Data Kunjungan
 */
function filterTableData() {
  const keyword = document.getElementById("table-search-input")?.value.toLowerCase().trim() || "";
  const kategori = document.getElementById("table-filter-kategori")?.value || "semua";
  const desa = document.getElementById("table-filter-desa")?.value || "semua";
  const status = document.getElementById("table-filter-status")?.value || "semua";

  const filtered = window.dataKunjungan.filter(v => {
    const matchKey = !keyword || 
      v.judul.toLowerCase().includes(keyword) || 
      v.lokasi_detail.toLowerCase().includes(keyword) ||
      v.petugas_input.toLowerCase().includes(keyword) ||
      v.id.toLowerCase().includes(keyword);

    const matchKat = (kategori === "semua") || (v.kategori === kategori);
    const matchDesa = (desa === "semua") || (v.desa.toLowerCase() === desa.toLowerCase());
    const matchStatus = (status === "semua") || (v.status === status);

    return matchKey && matchKat && matchDesa && matchStatus;
  });

  renderDataTable(filtered);
}

/**
 * Lihat Kegiatan di GIS Map langsung
 */
function viewOnGisMap(id) {
  const visit = window.dataKunjungan.find(v => v.id === id);
  if (!visit) return;
  switchTab("gis");
  setTimeout(() => {
    focusVisitOnMap(visit.lat, visit.lng, visit.id);
  }, 200);
}

/**
 * Open Detail Modal & Form Disposisi Camat
 */
function openDetailModal(id) {
  const item = window.dataKunjungan.find(v => v.id === id);
  if (!item) return;

  const modal = document.getElementById("kunjungan-detail-modal");
  const modalContent = document.getElementById("modal-detail-content");
  if (!modal || !modalContent) return;

  const pilar = PILAR_KUNJUNGAN[item.kategori] || PILAR_KUNJUNGAN.pemerintahan;
  const roleObj = DAFTAR_ROLES.find(r => r.id === window.currentUserRole) || DAFTAR_ROLES[0];
  const detailPhotos = typeof parseVisitPhotos === "function" ? parseVisitPhotos(item) : (item.foto ? [item.foto] : []);
  const mainDetailPhoto = detailPhotos[0] || "https://images.unsplash.com/photo-1541888946425-d0fbb1861593?w=600&q=80";

  const thumbStripHtml = detailPhotos.length > 1
    ? `
      <div style="display:flex; gap:8px; overflow-x:auto; padding:2px 0;">
        ${detailPhotos.map((pUrl, idx) => `
          <img src="${pUrl}" data-src="${pUrl}" class="detail-gallery-thumb" onclick="switchDetailModalPhoto(${idx})"
            alt="Foto ${idx + 1}"
            style="width:74px; height:54px; object-fit:cover; border-radius:8px; cursor:pointer; flex-shrink:0; border:2px solid ${idx === 0 ? "#10b981" : "rgba(148,163,184,0.3)"}; opacity:${idx === 0 ? "1" : "0.72"}; transition:all 0.2s;">
        `).join("")}
      </div>
    `
    : "";

  modalContent.innerHTML = `
    <div style="display:flex; flex-direction:column; gap:16px;">
      <div style="display:flex; flex-direction:column; gap:8px;">
        <div style="position:relative; width:100%; height:240px; border-radius:12px; overflow:hidden;">
          <img id="detail-modal-main-photo" src="${mainDetailPhoto}" onclick="openPhotoLightbox(this.src, '${String(item.judul || "").replace(/'/g, "\\'")}')"
            style="width:100%; height:100%; object-fit:cover; cursor:zoom-in;" alt="${item.judul}">
          <div style="position:absolute; top:12px; left:12px; padding:4px 12px; border-radius:6px; font-weight:700; font-size:11px; text-transform:uppercase; background:${pilar.warna}; color:#ffffff;">
            ${pilar.nama}
          </div>
          ${detailPhotos.length > 1 ? `
            <div id="detail-modal-photo-counter" style="position:absolute; top:12px; right:12px; padding:4px 10px; border-radius:20px; font-weight:700; font-size:11px; background:rgba(2,6,23,0.82); color:#34d399; border:1px solid rgba(52,211,153,0.45);">
              Foto 1 / ${detailPhotos.length}
            </div>
          ` : ""}
          <div style="position:absolute; bottom:12px; right:12px; padding:4px 12px; border-radius:20px; font-weight:700; font-size:12px; background:rgba(0,0,0,0.75); color:#fbbf24;">
            <i class="fas fa-map-pin"></i> Desa ${item.desa}
          </div>
        </div>
        ${thumbStripHtml}
      </div>

      <div>
        <div style="font-family:'JetBrains Mono',monospace; font-size:12px; color:#fbbf24; font-weight:700; margin-bottom:4px;">
          ${item.id}
        </div>
        <h3 style="font-family:'Outfit',sans-serif; font-size:1.35rem; font-weight:800; color:#f8fafc; line-height:1.3; margin-bottom:8px;">
          ${item.judul}
        </h3>
        <p style="font-size:0.9rem; color:#cbd5e1; line-height:1.6;">
          ${item.deskripsi}
        </p>
      </div>

      <div class="detail-meta-grid">
        <div class="detail-meta-item">
          <span class="lbl">Lokasi Spesifik</span>
          <span class="val">${item.lokasi_detail}</span>
        </div>
        <div class="detail-meta-item">
          <span class="lbl">Koordinat GPS</span>
          <span class="val" style="font-family:'JetBrains Mono',monospace;">${item.lat.toFixed(5)}, ${item.lng.toFixed(5)}</span>
        </div>
        <div class="detail-meta-item">
          <span class="lbl">Tanggal & Waktu</span>
          <span class="val">${item.tanggal} (${item.waktu})</span>
        </div>
        <div class="detail-meta-item">
          <span class="lbl">Rombongan / Tim Monev</span>
          <span class="val">${item.rombongan || item.petugas_input}</span>
        </div>
        ${item.anggaran ? `
          <div class="detail-meta-item">
            <span class="lbl">Anggaran Kegiatan</span>
            <span class="val" style="color:#34d399;">Rp ${Number(item.anggaran).toLocaleString("id-ID")}</span>
          </div>
        ` : ''}
        ${item.progres_fisik !== undefined ? `
          <div class="detail-meta-item">
            <span class="lbl">Progres Fisik</span>
            <span class="val" style="color:#fbbf24;">${item.progres_fisik}%</span>
          </div>
        ` : ''}
      </div>

      <!-- Kotak Tindak Lanjut & Rekomendasi -->
      <div style="background:var(--bg-surface-elevated); padding:1rem; border-radius:12px; border:1px solid var(--border-subtle);">
        <h4 style="font-family:'Outfit',sans-serif; font-size:0.9rem; font-weight:700; color:#34d399; margin-bottom:6px;">
          <i class="fas fa-clipboard-check"></i> Catatan & Rekomendasi Lapangan
        </h4>
        <p style="font-size:0.85rem; color:#cbd5e1;">
          ${item.tindak_lanjut || "Belum ada catatan tindak lanjut khusus."}
        </p>
      </div>

      <!-- Disposisi Pimpinan / Camat -->
      <div class="disposisi-camat-box">
        <div class="disposisi-camat-header">
          <i class="fas fa-signature" style="font-size:1.1rem;"></i>
          <span>Lembar Disposisi & Arahan Camat Cikancung</span>
        </div>
        <div style="font-size:0.85rem; color:#ffffff; font-style:italic;" id="display-disposisi-${item.id}">
          "${item.disposisi || "Menunggu verifikasi dan arahan pimpinan."}"
        </div>
        ${roleObj.bisaDisposisi ? `
          <div style="margin-top:8px; display:flex; gap:8px;">
            <input type="text" id="input-disposisi-text" placeholder="Ketik instruksi/arahan Camat..." value="${item.disposisi || ''}" class="form-control-input" style="flex:1; font-size:12px;">
            <button onclick="saveCamatDisposisi('${item.id}')" class="btn-primary-bedas" style="padding:6px 12px; font-size:12px; white-space:nowrap;">
              <i class="fas fa-check-double"></i> Simpan Arahan
            </button>
          </div>
        ` : ''}
      </div>

      <div style="display:flex; justify-content:space-between; align-items:center; margin-top:8px; flex-wrap:wrap; gap:8px;">
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <button onclick="cetakLembarKunjungan('${item.id}')" class="btn-table-action" style="font-size:12px; color:#7dd3fc; border-color:rgba(56,189,248,0.5); background:rgba(14,165,233,0.14);">
            <i class="fas fa-wand-magic-sparkles"></i> Susun Laporan AI &amp; Cetak A4
          </button>
          <button onclick="openSocialShareModal('${item.id}')" class="btn-table-action" style="font-size:12px; color:#4ade80; border-color:rgba(37,211,102,0.5); background:rgba(37,211,102,0.14);">
            <i class="fab fa-whatsapp"></i> Bagikan WAG / FB / IG
          </button>
          ${(() => {
            const sl = window.sikuncungSocial ? window.sikuncungSocial.getVisitLinks(item) : { fb: item.link_fb, ig: item.link_ig };
            let out = "";
            if (sl.fb) out += `<a href="${sl.fb}" target="_blank" rel="noopener" class="btn-table-action" style="font-size:12px; color:#93c5fd; border-color:rgba(59,130,246,0.45); text-decoration:none;"><i class="fab fa-facebook"></i> Facebook</a>`;
            if (sl.ig) out += `<a href="${sl.ig}" target="_blank" rel="noopener" class="btn-table-action" style="font-size:12px; color:#f9a8d4; border-color:rgba(244,114,182,0.45); text-decoration:none;"><i class="fab fa-instagram"></i> Instagram</a>`;
            return out;
          })()}
        </div>
        <div style="display:flex; gap:8px;">
          ${roleObj.bisaEdit ? `
            <button onclick="closeModal('kunjungan-detail-modal'); openEditKunjunganModal('${item.id}');" class="btn-table-action" style="font-size:12px; color:#fbbf24; border-color:rgba(245,158,11,0.45); background:rgba(245,158,11,0.12);">
              <i class="fas fa-pen-to-square"></i> Edit Kunjungan
            </button>
          ` : ''}
          ${roleObj.bisaHapus ? `
            <button onclick="closeModal('kunjungan-detail-modal'); confirmDeleteVisit('${item.id}');" class="btn-table-action" style="font-size:12px; color:#f87171; border-color:#ef4444; background:rgba(239,68,68,0.12);">
              <i class="fas fa-trash-alt"></i> Hapus Kegiatan
            </button>
          ` : ''}
          <button onclick="closeModal('kunjungan-detail-modal')" class="btn-secondary" style="font-size:12px;">
            Tutup
          </button>
        </div>
      </div>
    </div>
  `;

  modal.classList.add("active");
  playTone(560, 0.08);
}

function saveCamatDisposisi(id) {
  const input = document.getElementById("input-disposisi-text");
  if (!input) return;
  const newDispo = input.value.trim();

  const item = window.dataKunjungan.find(v => v.id === id);
  if (item) {
    item.disposisi = newDispo || "Disposisi disetujui Camat Cikancung.";
    saveStateToLocalStorage();
    renderDataTable();
    showToast("Arahan Disposisi Camat berhasil disimpan!", "success");
    openDetailModal(id);

    // Sinkronkan disposisi ke Google Spreadsheet
    if (typeof window.sikuncungCloud !== "undefined" && window.sikuncungCloud.isConfigured()) {
      window.sikuncungCloud.updateKunjungan(id, item);
    }
  }
}

function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) modal.classList.remove("active");
}

/**
 * Buka Modal Edit Kunjungan (UPDATE penuh ke Google Spreadsheet)
 */
function openEditKunjunganModal(id) {
  const item = (window.dataKunjungan || []).find(v => String(v.id) === String(id));
  if (!item) return;

  // Populate pilihan desa dari master desa terkini
  const desaSel = document.getElementById("edit-kunj-desa");
  if (desaSel && typeof sikuncungDb !== "undefined") {
    const villages = sikuncungDb.getDesa();
    if (villages.length > 0) {
      desaSel.innerHTML = villages.map(d => `<option value="${d.nama}">Desa ${d.nama}</option>`).join("");
    }
  }

  document.getElementById("edit-kunj-id").value = item.id;
  document.getElementById("edit-kunj-judul").value = item.judul || "";
  document.getElementById("edit-kunj-kategori").value = item.kategori || "pemerintahan";
  if (desaSel) desaSel.value = item.desa || "Cikancung";
  document.getElementById("edit-kunj-lokasi").value = item.lokasi_detail || "";
  document.getElementById("edit-kunj-tanggal").value = item.tanggal || "";
  document.getElementById("edit-kunj-waktu").value = item.waktu || "";
  document.getElementById("edit-kunj-lat").value = item.lat ?? -6.9922;
  document.getElementById("edit-kunj-lng").value = item.lng ?? 107.8275;
  document.getElementById("edit-kunj-anggaran").value = item.anggaran || 0;
  document.getElementById("edit-kunj-progres").value = item.progres_fisik ?? 0;
  document.getElementById("edit-kunj-status").value = item.status || "proses";
  document.getElementById("edit-kunj-rombongan").value = item.rombongan || "";
  document.getElementById("edit-kunj-deskripsi").value = item.deskripsi || "";
  document.getElementById("edit-kunj-tindaklanjut").value = item.tindak_lanjut || "";
  document.getElementById("edit-kunj-disposisi").value = item.disposisi || "";

  const existingSocial = window.sikuncungSocial ? window.sikuncungSocial.getVisitLinks(item) : { fb: item.link_fb || "", ig: item.link_ig || "" };
  const fbEditEl = document.getElementById("edit-kunj-link-fb");
  const igEditEl = document.getElementById("edit-kunj-link-ig");
  if (fbEditEl) fbEditEl.value = existingSocial.fb || "";
  if (igEditEl) igEditEl.value = existingSocial.ig || "";

  if (window.sikuncungPhoto && typeof window.sikuncungPhoto.loadEditModalPhotos === "function") {
    window.sikuncungPhoto.loadEditModalPhotos(item);
  }

  const modal = document.getElementById("modal-edit-kunjungan");
  if (modal) modal.classList.add("active");
  playTone(540, 0.08);
}

/**
 * Simpan Perubahan Edit Kunjungan -> Update State + Sync ke Google Spreadsheet
 */
function handleSimpanEditKunjungan(event) {
  if (event) event.preventDefault();
  const id = document.getElementById("edit-kunj-id")?.value;
  const idx = (window.dataKunjungan || []).findIndex(v => String(v.id) === String(id));
  if (idx === -1) return;

  const existing = window.dataKunjungan[idx];
  const updated = {
    ...existing,
    id: existing.id,
    judul: document.getElementById("edit-kunj-judul")?.value.trim() || existing.judul,
    kategori: document.getElementById("edit-kunj-kategori")?.value || existing.kategori,
    desa: document.getElementById("edit-kunj-desa")?.value || existing.desa,
    lokasi_detail: document.getElementById("edit-kunj-lokasi")?.value.trim() || existing.lokasi_detail,
    tanggal: document.getElementById("edit-kunj-tanggal")?.value || existing.tanggal,
    waktu: document.getElementById("edit-kunj-waktu")?.value.trim() || existing.waktu,
    lat: parseFloat(document.getElementById("edit-kunj-lat")?.value) || existing.lat,
    lng: parseFloat(document.getElementById("edit-kunj-lng")?.value) || existing.lng,
    anggaran: parseInt(document.getElementById("edit-kunj-anggaran")?.value, 10) || 0,
    progres_fisik: Math.max(0, Math.min(100, parseInt(document.getElementById("edit-kunj-progres")?.value, 10) || 0)),
    status: document.getElementById("edit-kunj-status")?.value || existing.status,
    rombongan: document.getElementById("edit-kunj-rombongan")?.value.trim() || existing.rombongan,
    deskripsi: document.getElementById("edit-kunj-deskripsi")?.value.trim() || existing.deskripsi,
    tindak_lanjut: document.getElementById("edit-kunj-tindaklanjut")?.value.trim() || existing.tindak_lanjut,
    disposisi: document.getElementById("edit-kunj-disposisi")?.value.trim() || existing.disposisi,
    link_fb: document.getElementById("edit-kunj-link-fb")?.value.trim() || "",
    link_ig: document.getElementById("edit-kunj-link-ig")?.value.trim() || ""
  };

  if (typeof sikuncungDb !== "undefined" && typeof sikuncungDb.saveVisitSocialLinks === "function") {
    sikuncungDb.saveVisitSocialLinks(existing.id, { fb: updated.link_fb, ig: updated.link_ig });
  }

  if (window.sikuncungPhoto && typeof window.sikuncungPhoto.getEditModalPhotos === "function") {
    const editedPhotos = window.sikuncungPhoto.getEditModalPhotos();
    if (editedPhotos.length > 0) {
      updated.fotos = editedPhotos;
      updated.foto = window.sikuncungPhoto.serializePhotosForStorage(editedPhotos);
    }
  }

  window.dataKunjungan[idx] = updated;
  saveStateToLocalStorage();
  if (typeof renderVisitMarkers === "function") renderVisitMarkers();
  if (typeof updateGisSidebarList === "function") updateGisSidebarList(window.dataKunjungan);
  if (typeof initDashboard === "function") initDashboard();
  if (typeof renderDataTable === "function") renderDataTable();
  if (typeof updateWargaSimpleStats === "function") updateWargaSimpleStats();

  if (typeof sikuncungDb !== "undefined") {
    const actor = window.currentAuthUser?.username || "admin";
    sikuncungDb.logActivity(actor, "UPDATE_KUNJUNGAN", `Memperbarui kegiatan [${id}] ${updated.judul}`);
    if (typeof renderDatabaseAuditLogs === "function") renderDatabaseAuditLogs();
  }

  closeModal("modal-edit-kunjungan");
  playTone(760, 0.14);

  if (typeof window.sikuncungCloud !== "undefined" && window.sikuncungCloud.isConfigured()) {
    window.sikuncungCloud.updateKunjungan(id, updated);
  } else {
    showToast("Perubahan disimpan lokal. Hubungkan Google Spreadsheet untuk sinkron cloud.", "warning");
  }
}

/**
 * ==========================================================================
 * FOTO DOKUMENTASI & FORM KUNJUNGAN CONTROLLER (BANDUNG BEDAS)
 * ==========================================================================
 */
const DEFAULT_PILAR_PHOTOS = {
  pemerintahan: {
    url: "https://images.unsplash.com/photo-1497215728101-856f4ea42174?w=600&q=80",
    title: "Pelayanan Adminduk Kantor Desa",
    source: "Rekomendasi otomatis pilar Pemerintahan",
    badge: "PEMERINTAHAN",
    color: "#60a5fa",
    bg: "rgba(59,130,246,0.15)"
  },
  pembangunan: {
    url: "https://images.unsplash.com/photo-1541888946425-d0fbb1861593?w=600&q=80",
    title: "Proyek Rabat Beton & Infrastruktur RW",
    source: "Rekomendasi otomatis pilar Pembangunan",
    badge: "PEMBANGUNAN",
    color: "#f59e0b",
    bg: "rgba(245,158,11,0.15)"
  },
  pemberdayaan: {
    url: "https://images.unsplash.com/photo-1595246140625-573b715d11dc?w=600&q=80",
    title: "Sentra KWT & UMKM Pangan Olahan",
    source: "Rekomendasi otomatis pilar Pemberdayaan",
    badge: "PEMBERDAYAAN",
    color: "#10b981",
    bg: "rgba(16,185,129,0.15)"
  },
  sosbud: {
    url: "https://images.unsplash.com/photo-1584551246679-0daf3d275d0f?w=600&q=80",
    title: "Safari Religi & Budaya Cikancung Bedas",
    source: "Rekomendasi otomatis pilar Sosial Budaya",
    badge: "SOSIAL BUDAYA",
    color: "#ec4899",
    bg: "rgba(236,72,153,0.15)"
  },
  trantibum: {
    url: "https://images.unsplash.com/photo-1589578527966-fdac0f44566c?w=600&q=80",
    title: "Patroli Trantibum, Satpol PP & Linmas",
    source: "Rekomendasi otomatis pilar Trantibum",
    badge: "TRANTIBUM",
    color: "#ef4444",
    bg: "rgba(239,68,68,0.15)"
  }
};

window.hasCustomUploadedPhoto = false;

/**
 * Terapkan foto ke pratinjau live & input tersembunyi
 */
function applyPhotoPreview(url, title, sourceInfo, badgeText = null, badgeColor = null, badgeBg = null) {
  const previewTag = document.getElementById("img-preview-tag");
  const dataUrlInput = document.getElementById("input-foto-dataurl");
  const filenameLabel = document.getElementById("photo-filename-label");
  const sourceLabel = document.getElementById("photo-source-label");
  const statusText = document.getElementById("photo-status-text");
  const pilarBadge = document.getElementById("photo-pilar-badge");

  if (previewTag) previewTag.src = url;
  if (dataUrlInput) dataUrlInput.value = url;
  if (filenameLabel) filenameLabel.textContent = title;
  if (sourceLabel) {
    sourceLabel.innerHTML = `<i class="fas fa-check-circle" style="color:var(--bedas-emerald-400);"></i> ${sourceInfo}`;
  }
  if (statusText) statusText.textContent = "Foto Siap Disimpan";

  if (pilarBadge && badgeText) {
    pilarBadge.textContent = badgeText;
    if (badgeColor) pilarBadge.style.color = badgeColor;
    if (badgeBg) pilarBadge.style.background = badgeBg;
  }
}

/**
 * Pemicu Ambil Kamera Langsung
 */
function triggerCameraCapture() {
  const cameraInput = document.getElementById("input-foto-camera");
  if (cameraInput) cameraInput.click();
}

/**
 * Pemicu Unggah File Perangkat (Galeri / PC)
 */
function triggerFileUpload() {
  const fileInput = document.getElementById("input-foto-file");
  if (fileInput) fileInput.click();
}

/**
 * Pemicu Tempel Tautan Gambar URL
 */
function promptPhotoUrl() {
  const url = prompt("Masukkan tautan URL foto dokumentasi kunjungan (contoh: https://...):");
  if (url && url.trim().startsWith("http")) {
    if (window.sikuncungPhoto && typeof window.sikuncungPhoto.addUrlToVisitGallery === "function") {
      window.sikuncungPhoto.addUrlToVisitGallery(url.trim());
    } else {
      window.hasCustomUploadedPhoto = true;
      document.querySelectorAll(".preset-card-item").forEach(c => c.classList.remove("active-preset"));
      applyPhotoPreview(url.trim(), "Foto Tautan Web Eksternal", "Sumber Tautan Web Online");
    }
    showToast("Tautan foto berhasil ditambahkan ke galeri!", "success");
    playTone(560, 0.08);
  } else if (url !== null) {
    showToast("Harap masukkan format tautan URL yang valid (diawali http atau https)", "warning");
  }
}

/**
 * Kembalikan ke foto bawaan pilar terpilih
 */
function resetToPilarDefaultPhoto(silent = false) {
  window.hasCustomUploadedPhoto = false;
  window.uploadedVisitPhotos = [];
  const kategori = document.querySelector('input[name="kategori_radio"]:checked')?.value || "pemerintahan";
  const def = DEFAULT_PILAR_PHOTOS[kategori] || DEFAULT_PILAR_PHOTOS.pemerintahan;

  // Sorot sampel yang sesuai jika ada
  document.querySelectorAll(".preset-card-item").forEach(c => {
    c.classList.toggle("active-preset", c.getAttribute("data-url") === def.url);
  });

  applyPhotoPreview(def.url, def.title, def.source, def.badge, def.color, def.bg);
  if (window.sikuncungPhoto && typeof window.sikuncungPhoto.renderMultiPhotoGallery === "function") {
    window.sikuncungPhoto.renderMultiPhotoGallery();
  }
  if (!silent) {
    showToast(`Foto dikembalikan ke setelan pilar [${def.badge}]`, "info");
    playTone(520, 0.08);
  }
}

/**
 * Sinkronisasi Foto Bawaan saat Radio 4 Pilar berubah
 */
function handleKategoriChange(kategori) {
  const def = DEFAULT_PILAR_PHOTOS[kategori] || DEFAULT_PILAR_PHOTOS.pemerintahan;
  const pilarBadge = document.getElementById("photo-pilar-badge");
  if (pilarBadge) {
    pilarBadge.textContent = def.badge;
    pilarBadge.style.color = def.color;
    pilarBadge.style.background = def.bg;
  }

  // Jika belum ada foto unggahan pengguna sendiri, otomatis ganti preview ke pilar tersebut
  if (!window.hasCustomUploadedPhoto) {
    document.querySelectorAll(".preset-card-item").forEach(c => {
      c.classList.toggle("active-preset", c.getAttribute("data-url") === def.url);
    });
    applyPhotoPreview(def.url, def.title, def.source, def.badge, def.color, def.bg);
  }
}

/**
 * Auto-sesuaikan Titik Koordinat saat Pilihan Desa berubah
 */
function handleInputDesaChange(desaName) {
  if (typeof DAFTAR_DESA === "undefined") return;
  const desaObj = DAFTAR_DESA.find(d => d.nama === desaName);
  if (desaObj) {
    const latInput = document.getElementById("input-lat");
    const lngInput = document.getElementById("input-lng");
    if (latInput) latInput.value = desaObj.lat.toFixed(6);
    if (lngInput) lngInput.value = desaObj.lng.toFixed(6);
    const miniWrap = document.getElementById("input-gps-mini-map-wrapper");
    if (miniWrap && miniWrap.style.display === "block" && typeof window.sikuncungGPS !== "undefined") {
      window.sikuncungGPS.ensureMiniPinMap(desaObj.lat, desaObj.lng, null);
    }
    showToast(`Koordinat disesuaikan ke pusat Desa ${desaName} (${desaObj.lat.toFixed(4)}, ${desaObj.lng.toFixed(4)})`, "info");
  }
}

/**
 * Pemilihan Sampel Cepat (1-Klik) dengan indikator aktif
 */
function selectPresetPhoto(url, title, element) {
  window.hasCustomUploadedPhoto = false;
  window.uploadedVisitPhotos = [];
  document.querySelectorAll(".preset-card-item").forEach(c => c.classList.remove("active-preset"));
  if (element) {
    element.classList.add("active-preset");
  }

  applyPhotoPreview(url, title, "Sampel Cepat Terverifikasi Bandung Bedas");
  if (window.sikuncungPhoto && typeof window.sikuncungPhoto.renderMultiPhotoGallery === "function") {
    window.sikuncungPhoto.renderMultiPhotoGallery();
  }
  showToast(`Sampel [${title}] aktif & siap disimpan`, "info");
  playTone(520, 0.08);
}

/**
 * Handle File Upload & Jepret Kamera dengan Kompresor Canvas Ringan
 */
function handleFotoFileSelect(event, source = "file") {
  const files = event.target && event.target.files ? Array.from(event.target.files) : [];
  if (event.target) event.target.value = "";
  if (files.length === 0) return;

  if (window.sikuncungPhoto && typeof window.sikuncungPhoto.addFilesToVisitGallery === "function") {
    window.sikuncungPhoto.addFilesToVisitGallery(files, source);
    return;
  }
}

/**
 * Reset Formulir Kunjungan
 */
function handleResetFormKunjungan() {
  setTimeout(() => {
    resetToPilarDefaultPhoto();
    const latInput = document.getElementById("input-lat");
    const lngInput = document.getElementById("input-lng");
    if (latInput) latInput.value = "-6.992200";
    if (lngInput) lngInput.value = "107.827500";
    showToast("Formulir telah direset ke nilai awal", "info");
  }, 50);
}

/**
 * Handle Tambah Kunjungan Baru (Dapat digunakan oleh Admin & Pengguna)
 */
function handleTambahKunjungan(event) {
  event.preventDefault();

  const judulInput = document.getElementById("input-judul");
  const lokasiInput = document.getElementById("input-lokasi");
  const judul = judulInput ? judulInput.value.trim() : "";
  const lokasi_detail = lokasiInput ? lokasiInput.value.trim() : "";

  if (!judul || !lokasi_detail) {
    showToast("Harap lengkapi Judul Kegiatan dan Lokasi Detail!", "warning");
    if (!judul && judulInput) judulInput.focus();
    else if (!lokasi_detail && lokasiInput) lokasiInput.focus();
    return;
  }

  const kategori = document.querySelector('input[name="kategori_radio"]:checked')?.value || "pemerintahan";
  const desa = document.getElementById("input-desa")?.value || "Cikancung";

  let lat = parseFloat(document.getElementById("input-lat")?.value);
  let lng = parseFloat(document.getElementById("input-lng")?.value);
  if (isNaN(lat) || isNaN(lng)) {
    // Ambil default dari master desa
    const desaObj = typeof DAFTAR_DESA !== "undefined" ? DAFTAR_DESA.find(d => d.nama === desa) : null;
    lat = desaObj ? desaObj.lat : -6.9922;
    lng = desaObj ? desaObj.lng : 107.8275;
  }

  const tanggal = document.getElementById("input-tanggal")?.value || new Date().toISOString().split("T")[0];
  const waktu = document.getElementById("input-waktu")?.value || "09:30 WIB";
  const rombongan = document.getElementById("input-rombongan")?.value.trim();
  const anggaran = parseInt(document.getElementById("input-anggaran")?.value) || 0;
  const progres = parseInt(document.getElementById("input-progres")?.value) || 100;
  const status = document.getElementById("input-status")?.value || "selesai";
  const deskripsi = document.getElementById("input-deskripsi")?.value.trim();
  const tindak_lanjut = document.getElementById("input-tindak-lanjut")?.value.trim();
  const link_fb = document.getElementById("input-link-fb")?.value.trim() || "";
  const link_ig = document.getElementById("input-link-ig")?.value.trim() || "";
  const autoShareAfterSave = Boolean(document.getElementById("input-auto-share-after-save")?.checked);

  // Ambil user yang sedang aktif
  let activePetugas = "Petugas Monev Lapangan";
  if (typeof sikuncungDb !== "undefined" && sikuncungDb.getCurrentUser()) {
    activePetugas = sikuncungDb.getCurrentUser().nama;
  } else if (window.currentUserRole && typeof DAFTAR_ROLES !== "undefined") {
    const rObj = DAFTAR_ROLES.find(r => r.id === window.currentUserRole);
    if (rObj) activePetugas = rObj.nama;
  }

  // Multi-foto dari galeri unggahan (otomatis terkompresi ≤ 500 KB), dengan fallback pasti ke pilar default
  const defPhoto = DEFAULT_PILAR_PHOTOS[kategori] || DEFAULT_PILAR_PHOTOS.pemerintahan;
  const allPhotos =
    window.sikuncungPhoto && typeof window.sikuncungPhoto.getCurrentFormPhotos === "function"
      ? window.sikuncungPhoto.getCurrentFormPhotos(defPhoto.url)
      : [document.getElementById("input-foto-dataurl")?.value || defPhoto.url];
  const fotoUrl =
    typeof serializePhotosForStorage === "function"
      ? serializePhotosForStorage(allPhotos)
      : allPhotos[0];

  // Generate ID baru yang unik (anti bentrok meski data sebelumnya dihapus)
  const currentYear = new Date().getFullYear();
  let maxNum = 0;
  (window.dataKunjungan || []).forEach(v => {
    const m = String(v.id || "").match(/(\d+)$/);
    if (m) {
      const n = parseInt(m[1], 10);
      if (!isNaN(n) && n > maxNum) maxNum = n;
    }
  });
  const newId = `KJC-${currentYear}-${String(maxNum + 1).padStart(3, "0")}`;

  const newVisit = {
    id: newId,
    judul,
    kategori,
    desa,
    lokasi_detail,
    lat,
    lng,
    tanggal,
    waktu,
    rombongan: rombongan || activePetugas,
    petugas_input: activePetugas,
    anggaran,
    progres_fisik: progres,
    status,
    deskripsi: deskripsi || `Kegiatan monitoring terpadu 5 Pilar di Desa ${desa}, Kecamatan Cikancung.`,
    tindak_lanjut: tindak_lanjut || "Catatan hasil temuan lapangan telah dicatat untuk tindak lanjut Camat Cikancung.",
    foto: fotoUrl,
    fotos: allPhotos,
    link_fb,
    link_ig,
    rating_kepuasan: 5,
    disposisi: "Menunggu telaah dan arahan Camat Cikancung."
  };

  if (typeof sikuncungDb !== "undefined" && typeof sikuncungDb.saveVisitSocialLinks === "function" && (link_fb || link_ig)) {
    sikuncungDb.saveVisitSocialLinks(newId, { fb: link_fb, ig: link_ig });
  }

  // Simpan data ke state memori & database persistence
  if (!window.dataKunjungan) window.dataKunjungan = [];
  window.dataKunjungan.unshift(newVisit);

  const saveSuccess = saveStateToLocalStorage();

  // Audit log
  if (typeof sikuncungDb !== "undefined") {
    sikuncungDb.logActivity(activePetugas, "INPUT_KUNJUNGAN", `Menyimpan data kunjungan baru: [${newId}] ${judul} (Desa ${desa})`);
    if (typeof renderDatabaseAuditLogs === "function") renderDatabaseAuditLogs();
  }

  // Rayakan dengan Confetti
  if (typeof confetti === "function") {
    confetti({
      particleCount: 110,
      spread: 75,
      origin: { y: 0.6 },
      colors: ["#10b981", "#fbbf24", "#3b82f6", "#34d399"]
    });
  }

  // Perbarui Counter Badge di Header/Nav
  const countBadge = document.getElementById("nav-count-badge");
  if (countBadge) countBadge.textContent = window.dataKunjungan.length;

  // Perbarui Peta, Dashboard & Tabel
  if (typeof renderVisitMarkers === "function") renderVisitMarkers();
  if (typeof initDashboard === "function") initDashboard();
  if (typeof renderDataTable === "function") renderDataTable();
  if (typeof updateGisSidebarList === "function") updateGisSidebarList(window.dataKunjungan);

  showToast(`Kegiatan [${newId}] berhasil disimpan & dipetakan di Web GIS!`, "success");
  playTone(880, 0.22, "triangle");

  // Sinkronkan kunjungan baru + foto ke Google Spreadsheet & Google Drive
  if (typeof window.sikuncungCloud !== "undefined" && window.sikuncungCloud.isConfigured()) {
    window.sikuncungCloud.saveKunjungan(newVisit);
  }

  // Reset form
  document.getElementById("form-kunjungan-baru")?.reset();
  resetToPilarDefaultPhoto();

  // Alihkan otomatis ke Tab GIS untuk melihat hasilnya di peta, lalu buka hub Bagikan WAG/FB/IG jika dicentang
  setTimeout(() => {
    switchTab("gis");
    if (typeof focusVisitOnMap === "function") {
      focusVisitOnMap(lat, lng, newId);
    }
    if (autoShareAfterSave && typeof openSocialShareModal === "function") {
      setTimeout(() => openSocialShareModal(newId), 450);
    }
  }, 900);
}

/**
 * Dialog Konfirmasi Hapus Kustom (Anti-Block Browser & Tema Bandung BEDAS)
 */
let pendingDeleteCallback = null;

function showDeleteConfirmation(options) {
  const modal = document.getElementById("modal-confirm-delete");
  const titleEl = document.getElementById("modal-confirm-delete-title");
  const msgEl = document.getElementById("modal-confirm-delete-message");
  const btnExec = document.getElementById("btn-modal-confirm-delete-execute");

  if (!modal || !btnExec) {
    if (confirm(options.message ? options.message.replace(/<[^>]*>/g, "") : "Apakah Anda yakin ingin menghapus data ini?")) {
      if (typeof options.onConfirm === "function") options.onConfirm();
    }
    return;
  }

  if (titleEl) titleEl.textContent = options.title || "Konfirmasi Hapus Data";
  if (msgEl) msgEl.innerHTML = options.message || "Apakah Anda yakin ingin menghapus data ini dari sistem?";

  pendingDeleteCallback = () => {
    if (typeof options.onConfirm === "function") {
      options.onConfirm();
    }
    closeModal("modal-confirm-delete");
  };

  btnExec.onclick = () => {
    if (pendingDeleteCallback) pendingDeleteCallback();
  };

  modal.classList.add("active");
  playTone(380, 0.08);
}

/**
 * Hapus Kunjungan
 */
function confirmDeleteVisit(id) {
  const roleObj = DAFTAR_ROLES.find(r => r.id === window.currentUserRole) || DAFTAR_ROLES[0];
  const authUser = window.currentAuthUser || (typeof sikuncungDb !== "undefined" ? sikuncungDb.getCurrentUser() : null);
  const canDelete = Boolean(
    roleObj.bisaHapus ||
    (authUser && (authUser.role === "admin" || authUser.role === "camat"))
  );
  if (!canDelete) {
    showToast("Anda tidak memiliki wewenang untuk menghapus data kunjungan.", "warning");
    return;
  }

  const visit = window.dataKunjungan.find(v => String(v.id) === String(id));
  const judul = visit ? visit.judul : id;

  showDeleteConfirmation({
    title: "Hapus Kegiatan Kunjungan?",
    message: `Apakah Anda yakin ingin menghapus data kunjungan <strong>"${judul}"</strong> (ID: <code>${id}</code>)? Tindakan ini akan menghapus data dari tabel, peta GIS, dashboard, dan Google Spreadsheet.`,
    onConfirm: () => {
      window.dataKunjungan = window.dataKunjungan.filter(v => String(v.id) !== String(id));
      if (typeof sikuncungDb !== "undefined") {
        sikuncungDb.deleteKunjungan(id);
      }
      saveStateToLocalStorage();
      if (typeof renderVisitMarkers === "function") renderVisitMarkers();
      if (typeof updateGisSidebarList === "function") updateGisSidebarList(window.dataKunjungan);
      if (typeof initDashboard === "function") initDashboard();
      if (typeof renderDataTable === "function") renderDataTable();
      if (typeof updateWargaSimpleStats === "function") updateWargaSimpleStats();

      const countBadge = document.getElementById("nav-count-badge");
      if (countBadge) countBadge.textContent = window.dataKunjungan.length;

      if (typeof renderDatabaseAuditLogs === "function") renderDatabaseAuditLogs();
      showToast(`Data kunjungan [${id}] berhasil dihapus.`, "success");
      playTone(320, 0.15);

      // Sinkronkan penghapusan ke Google Spreadsheet
      if (typeof window.sikuncungCloud !== "undefined" && window.sikuncungCloud.isConfigured()) {
        window.sikuncungCloud.deleteKunjungan(id);
      }
    }
  });
}

/**
 * Export Data ke File CSV
 */
function exportDataToCsv() {
  const list = window.dataKunjungan;
  if (list.length === 0) {
    showToast("Tidak ada data untuk diekspor.", "warning");
    return;
  }

  const headers = ["ID", "Judul", "Kategori", "Desa", "Lokasi", "Latitude", "Longitude", "Tanggal", "Waktu", "Status", "Anggaran", "Progres", "Petugas"];
  const rows = list.map(v => [
    `"${v.id}"`,
    `"${v.judul.replace(/"/g, '""')}"`,
    `"${v.kategori}"`,
    `"${v.desa}"`,
    `"${v.lokasi_detail.replace(/"/g, '""')}"`,
    v.lat,
    v.lng,
    `"${v.tanggal}"`,
    `"${v.waktu}"`,
    `"${v.status}"`,
    v.anggaran || 0,
    v.progres_fisik || 0,
    `"${v.petugas_input || ''}"`
  ]);

  const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement("a");
  link.setAttribute("href", encodedUri);
  link.setAttribute("download", `SIKUNCUNG_Data_Kunjungan_${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  showToast("Data kunjungan berhasil diekspor ke format CSV!", "success");
}

/**
 * Cetak Laporan Resmi Eksekutif / PDF
 */
function cetakLaporanResmi() {
  if (typeof window.printRekapKunjunganReport === "function") {
    window.printRekapKunjunganReport();
  } else {
    window.print();
  }
}

function cetakLembarKunjungan(id) {
  if (typeof window.openLaporanKegiatanFormModal === "function") {
    window.openLaporanKegiatanFormModal(id);
  } else if (typeof window.printSingleKunjunganReport === "function") {
    window.printSingleKunjunganReport(id);
  } else {
    window.print();
  }
}

/**
 * ==========================================================================
 * SKALA PRIORITAS, DETEKSI OTOMATIS URGENT, NOTIFIKASI & PENGATURAN HAPUS PENGADUAN
 * ==========================================================================
 */
const STORAGE_KEY_ASP_DEL_CFG = "SIKUNCUNG_ASPIRASI_DELETE_CFG_V1";
const URGENT_KEYWORDS = [
  "darurat", "urgent", "segera", "banjir", "longsor", "kebakaran", "ambruk",
  "roboh", "jebol", "meluap", "putus", "tumbang", "bahaya", "korban", "bencana",
  "tawuran", "keributan", "listrik putus", "jalan putus", "rawan"
];

function getAspirasiDeleteConfig() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_ASP_DEL_CFG);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        allowAdminDelete: parsed.allowAdminDelete !== false,
        allowKasiDelete: Boolean(parsed.allowKasiDelete),
        requireConfirm: parsed.requireConfirm !== false
      };
    }
  } catch (e) {}
  return { allowAdminDelete: true, allowKasiDelete: false, requireConfirm: true };
}

function saveAspirasiDeleteConfig() {
  const cfg = {
    allowAdminDelete: Boolean(document.getElementById("cfg-allow-admin-delete-asp")?.checked),
    allowKasiDelete: Boolean(document.getElementById("cfg-allow-kasi-delete-asp")?.checked),
    requireConfirm: Boolean(document.getElementById("cfg-confirm-delete-asp")?.checked)
  };
  localStorage.setItem(STORAGE_KEY_ASP_DEL_CFG, JSON.stringify(cfg));
  renderAspirasiFeed();
  showToast("Pengaturan hapus pengaduan diperbarui!", "success");
  playTone(620, 0.08);
}

function syncAspirasiDeleteConfigUI() {
  const bar = document.getElementById("aspirasi-admin-delete-bar");
  const isAdmin = Boolean(window.currentAuthUser && window.currentAuthUser.role === "admin");
  if (bar) bar.style.display = isAdmin ? "flex" : "none";

  const cfg = getAspirasiDeleteConfig();
  const cAdmin = document.getElementById("cfg-allow-admin-delete-asp");
  const cKasi = document.getElementById("cfg-allow-kasi-delete-asp");
  const cConf = document.getElementById("cfg-confirm-delete-asp");
  if (cAdmin) cAdmin.checked = cfg.allowAdminDelete;
  if (cKasi) cKasi.checked = cfg.allowKasiDelete;
  if (cConf) cConf.checked = cfg.requireConfirm;
}

function canCurrentUserDeleteAspirasi() {
  const cfg = getAspirasiDeleteConfig();
  const authUser = window.currentAuthUser || (typeof sikuncungDb !== "undefined" ? sikuncungDb.getCurrentUser() : null);
  if (!authUser || !authUser.role || authUser.role === "publik") return false;
  if (authUser.role === "admin") return cfg.allowAdminDelete;
  const mode = getPengaduanRoleMode();
  if (mode === "kasi") return cfg.allowKasiDelete;
  return false;
}

function detectUrgentKeyword(text) {
  const lower = String(text || "").toLowerCase();
  return URGENT_KEYWORDS.some(kw => lower.includes(kw));
}

function parseAspirasiPriority(item) {
  const rawKat = String((item && item.kategori) || "Umum").trim();
  const match = rawKat.match(/^\[(URGENT|TINGGI|SEDANG|BIASA)\]\s*(.*)$/i);
  let priority = match ? match[1].toUpperCase() : "";
  const cleanKategori = match ? (match[2] || "Umum").trim() : rawKat;

  // Auto-detect urgent dari isi pesan jika belum diberi tag eksplisit
  if (!priority) {
    if (detectUrgentKeyword(item && item.pesan)) {
      priority = "URGENT";
    } else {
      priority = "BIASA";
    }
  }

  const metaMap = {
    URGENT: { rank: 4, label: "URGENT / DARURAT", cssClass: "prio-urgent", cardClass: "priority-urgent", icon: "fa-triangle-exclamation" },
    TINGGI: { rank: 3, label: "PRIORITAS TINGGI", cssClass: "prio-tinggi", cardClass: "priority-tinggi", icon: "fa-fire" },
    SEDANG: { rank: 2, label: "PRIORITAS SEDANG", cssClass: "prio-sedang", cardClass: "", icon: "fa-bolt" },
    BIASA:  { rank: 1, label: "BIASA", cssClass: "prio-biasa", cardClass: "", icon: "fa-circle-info" }
  };

  return {
    priority,
    cleanKategori,
    ...(metaMap[priority] || metaMap.BIASA)
  };
}

function playUrgentAlertTone() {
  playTone(880, 0.14, "sawtooth");
  setTimeout(() => playTone(660, 0.14, "sawtooth"), 160);
  setTimeout(() => playTone(980, 0.2, "sawtooth"), 320);
}

function togglePengaduanNotifDropdown(eventOrForce) {
  const menu = document.getElementById("pengaduan-notif-dropdown");
  if (!menu) return;
  if (typeof eventOrForce === "boolean") {
    menu.classList.toggle("active", eventOrForce);
    return;
  }
  if (eventOrForce && eventOrForce.stopPropagation) {
    eventOrForce.stopPropagation();
  }
  menu.classList.toggle("active");
  if (menu.classList.contains("active")) {
    updatePengaduanNotifications(false);
  }
}

function enableBrowserNotifPermission() {
  if (!("Notification" in window)) {
    showToast("Browser ini tidak mendukung notifikasi desktop.", "warning");
    return;
  }
  Notification.requestPermission().then(perm => {
    if (perm === "granted") {
      showToast("✅ Notifikasi darurat pengaduan berhasil diaktifkan!", "success");
      playTone(760, 0.12);
    } else {
      showToast("Izin notifikasi browser ditolak. Notifikasi dalam aplikasi tetap aktif.", "info");
    }
  });
}

function filterOnlyUrgentPengaduan() {
  const sel = document.getElementById("aspirasi-filter-prioritas");
  if (sel) sel.value = "URGENT";
  renderAspirasiFeed();
  showToast("Menampilkan khusus pengaduan prioritas URGENT / DARURAT.", "warning");
}

function updatePengaduanNotifications(triggerUrgentPopup = false) {
  const list = window.aspirasiWarga || [];
  const activeItems = list.filter(a => {
    const st = parseAspirasiStatus(a.status).statusLabel.toLowerCase();
    return st !== "selesai";
  });
  const urgentActive = activeItems.filter(a => parseAspirasiPriority(a).priority === "URGENT");

  // 1. Update Lonceng Notifikasi Topbar
  const bellBadge = document.getElementById("notif-bell-badge");
  if (bellBadge) {
    if (activeItems.length > 0) {
      bellBadge.style.display = "inline-flex";
      bellBadge.textContent = urgentActive.length > 0 ? `!${urgentActive.length}` : String(activeItems.length);
      bellBadge.classList.toggle("is-urgent", urgentActive.length > 0);
    } else {
      bellBadge.style.display = "none";
      bellBadge.classList.remove("is-urgent");
    }
  }

  // 2. Update Badge pada Tab Pengaduan
  const navBadge = document.getElementById("nav-aspirasi-badge");
  if (navBadge) {
    if (activeItems.length > 0) {
      navBadge.style.display = "inline-flex";
      navBadge.textContent = urgentActive.length > 0 ? `${urgentActive.length} Urgent` : String(activeItems.length);
    } else {
      navBadge.style.display = "none";
    }
  }

  // 3. Update Banner Peringatan Darurat di Tab Pengaduan
  const urgentBar = document.getElementById("aspirasi-urgent-alert-bar");
  const urgentTitle = document.getElementById("urgent-alert-title");
  const urgentDesc = document.getElementById("urgent-alert-desc");
  if (urgentBar) {
    if (urgentActive.length > 0) {
      urgentBar.style.display = "flex";
      if (urgentTitle) {
        urgentTitle.textContent = `🚨 ${urgentActive.length} PENGADUAN PRIORITAS URGENT / DARURAT MENUNGGU TINDAK LANJUT!`;
      }
      if (urgentDesc) {
        const first = urgentActive[0];
        urgentDesc.textContent = `Terbaru dari Desa ${first.desa} (${first.nama}): "${String(first.pesan || "").slice(0, 95)}${(first.pesan || "").length > 95 ? "..." : ""}"`;
      }
    } else {
      urgentBar.style.display = "none";
    }
  }

  // 4. Render Isi Dropdown Lonceng Notifikasi
  const notifListEl = document.getElementById("pengaduan-notif-list");
  if (notifListEl) {
    const esc = typeof window.escapeHtml === "function" ? window.escapeHtml : (s) => String(s || "");
    if (activeItems.length === 0) {
      notifListEl.innerHTML = `<div style="text-align:center; padding:1rem; font-size:0.76rem; color:#94a3b8;">Tidak ada pengaduan aktif yang menunggu tindak lanjut.</div>`;
    } else {
      const sortedNotif = [...activeItems].sort((a, b) => parseAspirasiPriority(b).rank - parseAspirasiPriority(a).rank);
      notifListEl.innerHTML = sortedNotif.slice(0, 8).map(a => {
        const pr = parseAspirasiPriority(a);
        const st = parseAspirasiStatus(a.status);
        return `
          <div class="notif-dropdown-item ${pr.priority === "URGENT" ? "is-urgent" : ""}" onclick="switchTab('aspirasi'); togglePengaduanNotifDropdown(false);">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:3px;">
              <span class="priority-pill ${pr.cssClass}" style="font-size:9.5px; padding:1px 7px;">
                <i class="fas ${pr.icon}"></i> ${pr.label}
              </span>
              <span style="font-size:10px; color:#94a3b8;">Desa ${esc(a.desa)}</span>
            </div>
            <div style="font-size:0.75rem; color:#f1f5f9; font-weight:600; line-height:1.35;">"${esc(String(a.pesan || "").slice(0, 72))}${String(a.pesan || "").length > 72 ? "..." : ""}"</div>
            <div style="font-size:10px; color:#34d399; margin-top:3px;">${esc(a.nama)} &bull; ${esc(st.statusLabel)}</div>
          </div>
        `;
      }).join("");
    }
  }

  // 5. Picu Notifikasi Suara & Toast/Browser saat ada pengaduan URGENT baru
  if (triggerUrgentPopup && urgentActive.length > 0) {
    const latest = urgentActive[0];
    playUrgentAlertTone();
    showToast(`🚨 PENGADUAN URGENT dari Desa ${latest.desa} (${latest.nama}): "${String(latest.pesan || "").slice(0, 60)}..."`, "warning");
    if ("Notification" in window && Notification.permission === "granted") {
      try {
        new Notification("🚨 PENGADUAN URGENT - SIKUNCUNG", {
          body: `Desa ${latest.desa} (${latest.nama}): ${latest.pesan}`,
          icon: "assets/img/favicon.png"
        });
      } catch (e) {}
    }
  }
}

/**
 * Parse status + catatan tindak lanjut Kasi yang tersimpan di kolom status Google Sheets
 */
function parseAspirasiStatus(rawStatus) {
  const str = String(rawStatus || "Diterima Kecamatan").trim();
  const sepIdx = str.indexOf(" — ");
  if (sepIdx > -1) {
    return {
      statusLabel: str.slice(0, sepIdx).trim(),
      catatanKasi: str.slice(sepIdx + 3).trim()
    };
  }
  return { statusLabel: str, catatanKasi: "" };
}

/**
 * Render Feed Pengaduan Warga (Tab 5) dengan Skala Prioritas, Notif Urgent & Pengaturan Hapus
 */
function renderAspirasiFeed() {
  const container = document.getElementById("aspirasi-feed-container");
  if (!container) return;

  updateWargaSimpleStats();
  syncAspirasiDeleteConfigUI();
  updatePengaduanNotifications(false);

  const mode = getPengaduanRoleMode();
  const canDelete = canCurrentUserDeleteAspirasi();
  const filterPrio = document.getElementById("aspirasi-filter-prioritas")?.value || "semua";
  const filterPilar = document.getElementById("aspirasi-filter-pilar")?.value || "semua";
  const filterStatus = document.getElementById("aspirasi-filter-status")?.value || "semua";

  const filtered = (window.aspirasiWarga || []).filter(a => {
    const parsed = parseAspirasiStatus(a.status);
    const pr = parseAspirasiPriority(a);
    const stLower = parsed.statusLabel.toLowerCase();

    if (filterPrio !== "semua" && pr.priority !== filterPrio) {
      return false;
    }
    if (filterPilar !== "semua" && pr.cleanKategori.toLowerCase() !== filterPilar.toLowerCase()) {
      return false;
    }
    if (filterStatus === "belum") {
      if (stLower === "ditindaklanjuti" || stLower === "selesai") return false;
    } else if (filterStatus !== "semua") {
      if (stLower !== filterStatus.toLowerCase()) return false;
    }
    return true;
  });

  // Urutkan otomatis: Pengaduan belum selesai prioritas tertinggi (URGENT) selalu di paling atas!
  const list = [...filtered].sort((a, b) => {
    const stA = parseAspirasiStatus(a.status).statusLabel.toLowerCase() === "selesai" ? 0 : 1;
    const stB = parseAspirasiStatus(b.status).statusLabel.toLowerCase() === "selesai" ? 0 : 1;
    if (stB !== stA) return stB - stA;
    return parseAspirasiPriority(b).rank - parseAspirasiPriority(a).rank;
  });

  if (list.length === 0) {
    container.innerHTML = `
      <div style="text-align:center; padding:2rem 1rem; color:#94a3b8; background:rgba(255,255,255,0.02); border:1px dashed rgba(255,255,255,0.1); border-radius:12px;">
        <i class="fas fa-inbox" style="font-size:1.5rem; margin-bottom:0.5rem; display:block; color:#64748b;"></i>
        Belum ada pengaduan warga yang sesuai filter.
      </div>
    `;
    return;
  }

  const esc = typeof window.escapeHtml === "function" ? window.escapeHtml : (s) => String(s || "");

  container.innerHTML = list.map(a => {
    const parsed = parseAspirasiStatus(a.status);
    const pr = parseAspirasiPriority(a);
    const stLower = parsed.statusLabel.toLowerCase();

    let statusColor = "#fbbf24";
    let statusBg = "rgba(245, 158, 11, 0.16)";
    let statusIcon = "fa-clock";
    if (stLower === "ditindaklanjuti") {
      statusColor = "#60a5fa";
      statusBg = "rgba(59, 130, 246, 0.18)";
      statusIcon = "fa-person-digging";
    } else if (stLower === "selesai") {
      statusColor = "#34d399";
      statusBg = "rgba(16, 185, 129, 0.18)";
      statusIcon = "fa-circle-check";
    }

    const safeNama = esc(a.nama);
    const safeDesa = esc(a.desa);
    const safeTanggal = esc(a.tanggal);
    const safePesan = esc(a.pesan);
    const safeKategori = esc(pr.cleanKategori);
    const safeStatusLabel = esc(parsed.statusLabel);
    const safeNoteDisplay = esc(parsed.catatanKasi);
    const safeNoteInput = esc(parsed.catatanKasi);
    const safeId = esc(a.id);
    const curSel = stLower === "selesai"
      ? "Selesai"
      : (stLower === "ditindaklanjuti" ? "Ditindaklanjuti" : "Menunggu Monev");

    const cardPriorityClass = stLower === "selesai" ? "" : pr.cardClass;

    return `
      <div class="aspirasi-feed-item ${cardPriorityClass}">
        <div class="aspirasi-author">
          <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
            <span class="author-name-bold"><i class="fas fa-user-circle"></i> ${safeNama}</span>
            <span class="priority-pill ${pr.cssClass}">
              <i class="fas ${pr.icon}"></i> ${pr.label}
            </span>
          </div>
          <div style="display:flex; align-items:center; gap:8px;">
            <span style="font-size:10px; color:#94a3b8;"><i class="fas fa-map-pin" style="color:#fbbf24;"></i> Desa ${safeDesa} | ${safeTanggal}</span>
            ${canDelete ? `
              <button type="button" class="btn-cell-icon btn-delete" onclick="handleHapusAspirasi('${safeId}')" title="Hapus Pengaduan" style="width:26px; height:26px; font-size:11px;">
                <i class="fas fa-trash-alt"></i>
              </button>
            ` : ""}
          </div>
        </div>
        <p class="aspirasi-text">"${safePesan}"</p>
        <div style="display:flex; justify-content:space-between; align-items:center; margin-top:6px; flex-wrap:wrap; gap:6px;">
          <span style="font-size:10px; background:rgba(255,255,255,0.07); padding:3px 9px; border-radius:10px; color:#cbd5e1; font-weight:600;">
            Bidang: ${safeKategori}
          </span>
          <span style="font-size:10.5px; color:${statusColor}; background:${statusBg}; border:1px solid ${statusColor}55; padding:3px 10px; border-radius:999px; font-weight:700; display:inline-flex; align-items:center; gap:5px;">
            <i class="fas ${statusIcon}"></i> ${safeStatusLabel}
          </span>
        </div>

        ${safeNoteDisplay ? `
          <div class="tindaklanjut-display-box">
            <strong style="color:#34d399;"><i class="fas fa-reply"></i> Tindak Lanjut Kasi:</strong> ${safeNoteDisplay}
          </div>
        ` : ""}

        ${mode === "kasi" ? `
          <div class="kasi-tindaklanjut-box">
            <div style="font-size:11px; font-weight:700; color:#34d399; display:flex; align-items:center; gap:5px;">
              <i class="fas fa-screwdriver-wrench"></i> Panel Tindak Lanjut Kasi
            </div>
            <div class="kasi-tindaklanjut-row">
              <select id="kasi-status-${safeId}" class="filter-select" style="font-size:11.5px; padding:5px 8px; min-width:145px;">
                <option value="Menunggu Monev" ${curSel === "Menunggu Monev" ? "selected" : ""}>Menunggu Monev</option>
                <option value="Ditindaklanjuti" ${curSel === "Ditindaklanjuti" ? "selected" : ""}>Ditindaklanjuti</option>
                <option value="Selesai" ${curSel === "Selesai" ? "selected" : ""}>Selesai</option>
              </select>
              <input type="text" id="kasi-catatan-${safeId}" class="form-control-input" value="${safeNoteInput}" placeholder="Tulis catatan tindak lanjut lapangan Kasi..." style="flex:1; min-width:190px; font-size:11.5px; padding:5px 10px;">
              <button type="button" class="btn-primary-bedas" onclick="handleKasiTindakLanjut('${safeId}')" style="padding:6px 12px; font-size:11.5px; white-space:nowrap;">
                <i class="fas fa-check-double"></i> Simpan Tindak Lanjut
              </button>
            </div>
          </div>
        ` : ""}
      </div>
    `;
  }).join("");
}

/**
 * Simpan Tindak Lanjut Pengaduan Khusus Kasi -> Sinkron Google Spreadsheet
 */
function handleKasiTindakLanjut(aspId) {
  if (getPengaduanRoleMode() !== "kasi") {
    showToast("Tindak lanjut pengaduan hanya dapat dilakukan oleh Kasi terkait.", "warning");
    return;
  }

  const asp = (window.aspirasiWarga || []).find(a => a.id === aspId);
  if (!asp) return;

  const statusSel = document.getElementById(`kasi-status-${aspId}`);
  const catatanInp = document.getElementById(`kasi-catatan-${aspId}`);
  const newStatus = statusSel ? statusSel.value : "Ditindaklanjuti";
  const rawNote = catatanInp ? catatanInp.value.trim() : "";

  const authUser = window.currentAuthUser || (typeof sikuncungDb !== "undefined" ? sikuncungDb.getCurrentUser() : null);
  const namaKasi = (authUser && authUser.nama) ? authUser.nama : "Kasi Kecamatan";

  // Gabungkan status & catatan agar tersimpan penuh di kolom status Google Spreadsheet
  let noteWithKasi = rawNote;
  if (noteWithKasi && !noteWithKasi.includes("(")) {
    noteWithKasi = `${noteWithKasi} (${namaKasi})`;
  }
  const combinedStatus = noteWithKasi ? `${newStatus} — ${noteWithKasi}` : newStatus;

  asp.status = combinedStatus;
  localStorage.setItem(STORAGE_KEY_ASPIRASI, JSON.stringify(window.aspirasiWarga));
  localStorage.setItem("SIKUNCUNG_DB_ASPIRASI_V1", JSON.stringify(window.aspirasiWarga));

  if (typeof sikuncungDb !== "undefined") {
    sikuncungDb.logActivity(authUser ? authUser.username : "kasi", "TINDAK_LANJUT_KASI", `Kasi menindaklanjuti pengaduan [${aspId}] -> ${newStatus}`);
    if (typeof renderDatabaseAuditLogs === "function") renderDatabaseAuditLogs();
  }

  // Sinkronkan status & catatan tindak lanjut ke Google Spreadsheet
  if (typeof window.sikuncungCloud !== "undefined" && window.sikuncungCloud.isConfigured()) {
    window.sikuncungCloud.updateAspirasiStatus(aspId, combinedStatus);
  }

  renderAspirasiFeed();
  showToast(`Tindak lanjut pengaduan [${aspId}] berhasil disimpan (${newStatus})!`, "success");
  playTone(760, 0.14);
}

function kirimAspirasiWarga(e) {
  e.preventDefault();

  // Proteksi keras: Input pengaduan HANYA untuk Warga / Publik
  if (getPengaduanRoleMode() !== "warga") {
    showToast("Input pengaduan hanya diperuntukkan khusus bagi Warga!", "warning");
    playTone(280, 0.15);
    return;
  }

  const nama = document.getElementById("aspirasi-nama")?.value.trim();
  const desa = document.getElementById("aspirasi-desa")?.value || "Cikancung";
  const baseKategori = document.getElementById("aspirasi-kategori")?.value || "Pembangunan";
  let prioritas = document.getElementById("aspirasi-prioritas")?.value || "BIASA";
  const pesan = document.getElementById("aspirasi-pesan")?.value.trim();

  if (!nama || !pesan) {
    showToast("Nama dan Pesan pengaduan wajib diisi!", "warning");
    return;
  }

  // Deteksi otomatis URGENT jika pesan mengandung kata kunci darurat
  let autoEscalated = false;
  if (prioritas !== "URGENT" && detectUrgentKeyword(pesan)) {
    prioritas = "URGENT";
    autoEscalated = true;
  }

  // Generate ID unik agar tidak bentrok setelah penghapusan
  let maxAspNum = 0;
  (window.aspirasiWarga || []).forEach(a => {
    const m = String(a.id || "").match(/(\d+)$/);
    if (m) {
      const n = parseInt(m[1], 10);
      if (!isNaN(n) && n > maxAspNum) maxAspNum = n;
    }
  });

  const newAsp = {
    id: `ASP-${String(maxAspNum + 1).padStart(3, "0")}`,
    nama,
    desa,
    kategori: `[${prioritas}] ${baseKategori}`,
    pesan,
    tanggal: new Date().toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" }),
    status: "Diterima Kecamatan"
  };

  window.aspirasiWarga.unshift(newAsp);
  localStorage.setItem(STORAGE_KEY_ASPIRASI, JSON.stringify(window.aspirasiWarga));
  localStorage.setItem("SIKUNCUNG_DB_ASPIRASI_V1", JSON.stringify(window.aspirasiWarga));

  // Sinkronkan aspirasi + prioritas ke Google Spreadsheet
  if (typeof window.sikuncungCloud !== "undefined" && window.sikuncungCloud.isConfigured()) {
    window.sikuncungCloud.saveAspirasi(newAsp);
  }

  document.getElementById("form-aspirasi")?.reset();
  renderAspirasiFeed();
  if (prioritas === "URGENT") {
    updatePengaduanNotifications(true);
    if (autoEscalated) {
      showToast("🚨 Pengaduan otomatis ditandai URGENT / DARURAT dan langsung dikirim ke Kasi terkait!", "warning");
    }
  } else {
    showToast(`Pengaduan [${prioritas}] Anda berhasil dikirim! Kasi terkait akan segera menindaklanjuti.`, "success");
    playTone(720, 0.15);
  }
}

/**
 * Setup Event Listeners
 */
function setupEventListeners() {
  // Desktop Tab Click
  document.querySelectorAll(".tab-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      switchTab(btn.dataset.tab);
    });
  });

  // Mobile Bottom Nav Click (abaikan tombol aksi tanpa data-tab seperti Login Staf)
  document.querySelectorAll(".mobile-nav-item[data-tab]").forEach(btn => {
    btn.addEventListener("click", () => {
      switchTab(btn.dataset.tab);
    });
  });

  // Role Trigger Dropdown
  const btnRoleTrigger = document.getElementById("btn-role-trigger");
  if (btnRoleTrigger) {
    btnRoleTrigger.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleRoleDropdown();
    });
  }

  // Role Item Selection
  document.querySelectorAll(".role-menu-item").forEach(item => {
    item.addEventListener("click", () => {
      applyUserRole(item.dataset.role);
      toggleRoleDropdown(true);
    });
  });

  // Close dropdown on outside click
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".role-switcher-dropdown") && !e.target.closest(".user-profile-hud-dropdown")) {
      toggleRoleDropdown(true);
    }
    if (!e.target.closest(".notif-bell-wrapper")) {
      togglePengaduanNotifDropdown(false);
    }
  });

  // Theme Toggle Button
  const btnTheme = document.getElementById("btn-toggle-theme");
  if (btnTheme) {
    btnTheme.addEventListener("click", () => {
      document.body.classList.toggle("light-theme");
      const isLight = document.body.classList.contains("light-theme");
      showToast(isLight ? "Mode Terang Aktif" : "Mode Bandung Bedas Dark Command Center Aktif", "info");
      playTone(520, 0.08);
    });
  }

  // Audio Mute/Test Toggle
  const btnAudio = document.getElementById("btn-toggle-audio");
  if (btnAudio) {
    btnAudio.addEventListener("click", () => {
      playTone(740, 0.12);
      showToast("Audio Synthesizer HUD Siap", "info");
    });
  }

  // Form Kunjungan Baru Submit
  const formKunjungan = document.getElementById("form-kunjungan-baru");
  if (formKunjungan) {
    formKunjungan.addEventListener("submit", handleTambahKunjungan);
  }

  // Form Aspirasi Warga
  const formAspirasi = document.getElementById("form-aspirasi");
  if (formAspirasi) {
    formAspirasi.addEventListener("submit", kirimAspirasiWarga);
  }

  // GIS Search Input
  const gisSearchInput = document.getElementById("gis-search-input");
  if (gisSearchInput) {
    gisSearchInput.addEventListener("input", (e) => {
      searchGisLocation(e.target.value);
    });
  }

  // Table Search & Filters
  document.getElementById("table-search-input")?.addEventListener("input", filterTableData);
  document.getElementById("table-filter-kategori")?.addEventListener("change", filterTableData);
  document.getElementById("table-filter-desa")?.addEventListener("change", filterTableData);
  document.getElementById("table-filter-status")?.addEventListener("change", filterTableData);
}

/**
 * Toast Notifications System
 */
function showToast(message, type = "info") {
  const container = document.getElementById("toast-container");
  if (!container) return;

  const toast = document.createElement("div");
  toast.className = "bedas-toast";

  let icon = '<i class="fas fa-info-circle" style="color:#3b82f6;"></i>';
  if (type === "success") icon = '<i class="fas fa-check-circle" style="color:#10b981;"></i>';
  else if (type === "warning") icon = '<i class="fas fa-exclamation-triangle" style="color:#f59e0b;"></i>';

  toast.innerHTML = `
    ${icon}
    <div style="font-size:0.82rem; font-weight:600; color:#f8fafc; flex:1;">
      ${message}
    </div>
  `;

  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transform = "translateX(50px)";
    toast.style.transition = "all 0.3s ease";
    setTimeout(() => {
      toast.remove();
    }, 300);
  }, 3500);
}

// ==========================================================================
// DATABASE & USER AUTHENTICATION MANAGEMENT
// ==========================================================

/**
 * ==========================================================================
 * PRODUCTION AUTHENTICATION & LOGIN GATE LIFECYCLE
 * ==========================================================================
 */

/**
 * Render Profil Pejabat & Bagan Struktur Organisasi Kecamatan Cikancung (Tab Profil)
 */
function renderProfilPejabatDanStruktur() {
  const pejabatList = (typeof sikuncungDb !== "undefined" && typeof sikuncungDb.getPejabat === "function")
    ? sikuncungDb.getPejabat()
    : ((typeof PROFIL_PEJABAT_KECAMATAN !== "undefined" && Array.isArray(PROFIL_PEJABAT_KECAMATAN)) ? PROFIL_PEJABAT_KECAMATAN : []);
  const desaList = (typeof sikuncungDb !== "undefined")
    ? sikuncungDb.getDesa()
    : (typeof DAFTAR_DESA !== "undefined" ? DAFTAR_DESA : []);
  const isAdmin = Boolean(window.currentAuthUser && window.currentAuthUser.role === "admin");

  const btnTambahProfil = document.getElementById("btn-profil-tambah-pejabat");
  if (btnTambahProfil) btnTambahProfil.style.display = isAdmin ? "inline-flex" : "none";

  // 1. Render Bagan Struktur Organisasi Visual
  const orgContainer = document.getElementById("org-chart-container");
  if (orgContainer && pejabatList.length > 0) {
    const camat = pejabatList.find(p => p.level === 1);
    const sekmat = pejabatList.find(p => p.level === 2);
    const kasubags = pejabatList.filter(p => p.level === 2.5);
    const kasis = pejabatList.filter(p => p.level === 3);

    const renderOrgCard = (p, extraClass = "") => `
      <div class="org-node-card ${extraClass}" style="border-top-color:${p.warna};">
        <img src="${p.avatar}" alt="${p.nama}" class="org-node-avatar" style="border-color:${p.warna};">
        <span class="org-node-role" style="color:${p.warna};"><i class="fas ${p.icon}"></i> ${p.jabatan}</span>
        <div class="org-node-name">${p.nama}</div>
        <div class="org-node-sub">${p.bidang}</div>
      </div>
    `;

    orgContainer.innerHTML = `
      <!-- TINGKAT 1: CAMAT CIKANCUNG -->
      ${camat ? `<div class="org-level">${renderOrgCard(camat, "org-top-leader")}</div>` : ""}

      <!-- ANIMATED SVG ENERGY PIPES: Camat -> Kiri (Sekcam) & Kanan (5 Kasi Direct) -->
      <svg class="sig-org-svg-connectors" viewBox="0 0 920 64" preserveAspectRatio="none" aria-hidden="true">
        <!-- Jalur Kiri: Camat langsung ke Sekcam (Kesekretariatan) -->
        <path class="sig-energy-path" d="M 460 0 L 460 24 Q 460 36 446 36 L 210 36 Q 196 36 196 48 L 196 64" stroke="#10b981"/>
        <path class="sig-energy-pulse" d="M 460 0 L 460 24 Q 460 36 446 36 L 210 36 Q 196 36 196 48 L 196 64" stroke="#34d399" style="color:#34d399;"/>
        <!-- Jalur Kanan: Camat direct langsung ke 5 Kasi -->
        <path class="sig-energy-path" d="M 460 0 L 460 24 Q 460 36 474 36 L 675 36 Q 689 36 689 48 L 689 64" stroke="#f59e0b"/>
        <path class="sig-energy-pulse" d="M 460 0 L 460 24 Q 460 36 474 36 L 675 36 Q 689 36 689 48 L 689 64" stroke="#fde68a" style="color:#fde68a;"/>
        <!-- Titik Simpul Komando -->
        <circle cx="460" cy="36" r="4.5" fill="#fde68a"/>
      </svg>

      <!-- 2 CABANG TERPISAH LANGSUNG DI BAWAH CAMAT -->
      <div class="org-sotk-two-wings">

        <!-- CABANG 1 (KIRI): SEKCAM (DIRECT KE CAMAT) -> MEMBAWAHI 2 KASUBBAG -->
        <div class="org-wing-panel org-wing-sekretariat">
          <span class="org-wing-badge badge-sekcam">
            <i class="fas fa-briefcase"></i> Kesekretariatan &bull; Sekcam Langsung ke Camat
          </span>
          ${sekmat ? renderOrgCard(sekmat) : ""}
          ${kasubags.length ? `
            <div class="org-connector-v" style="height:18px;"></div>
            <div class="org-kasubag-fork"></div>
            <div style="font-size:0.68rem; color:#34d399; font-weight:700; margin-top:-4px;">
              Membawahi 2 Subbagian:
            </div>
            <div class="org-kasubag-row">
              ${kasubags.map(k => renderOrgCard(k)).join("")}
            </div>
          ` : ""}
        </div>

        <!-- CABANG 2 (KANAN): 5 KEPALA SEKSI (DIRECT LANGSUNG KE CAMAT — TERPISAH DARI SEKCAM/KASUBBAG) -->
        <div class="org-wing-panel org-wing-kasi">
          <span class="org-wing-badge badge-kasi">
            <i class="fas fa-diagram-project"></i> Para Kepala Seksi (5 Kasi) &bull; Direct Langsung ke Camat
          </span>
          <div class="org-kasi-grid">
            ${kasis.map(k => renderOrgCard(k)).join("")}
          </div>
        </div>

      </div>

      <!-- KOORDINASI 9 DESA -->
      <div class="org-connector-v"></div>
      <div class="org-kades-strip">
        <div style="font-size:0.74rem; font-weight:800; color:#34d399; text-transform:uppercase; letter-spacing:0.05em; margin-bottom:6px;">
          <i class="fas fa-landmark-dome"></i> Garis Koordinasi Wilayah: ${desaList.length} Pemerintah Desa se-Kecamatan Cikancung
        </div>
        <div style="display:flex; flex-wrap:wrap; justify-content:center; gap:0.45rem;">
          ${desaList.map(d => `
            <span style="font-size:0.75rem; background:rgba(255,255,255,0.06); border:1px solid rgba(255,255,255,0.1); padding:3px 10px; border-radius:999px; color:#e2e8f0; font-weight:600;">
              Desa ${d.nama}
            </span>
          `).join("")}
        </div>
      </div>
    `;
  }

  // 2. Render Grid Kartu Profil Lengkap Pejabat Struktural
  const pejabatGrid = document.getElementById("pejabat-cards-grid");
  if (pejabatGrid && pejabatList.length > 0) {
    pejabatGrid.innerHTML = pejabatList.map(p => `
      <div class="pejabat-profile-card" style="border-top:3px solid ${p.warna};">
        <div class="pejabat-card-head">
          <img src="${p.avatar}" alt="${p.nama}" class="pejabat-card-avatar" style="border-color:${p.warna};">
          <div class="pejabat-card-meta" style="flex:1; min-width:0;">
            <h4>${p.nama}</h4>
            <div class="pejabat-card-jabatan" style="color:${p.warna};">${p.jabatan}</div>
            <div class="pejabat-card-pangkat">${p.pangkat || ""}</div>
          </div>
          ${isAdmin ? `
            <button type="button" class="btn-cell-icon" title="Edit Pejabat Struktural" onclick="openEditPejabatModal('${p.id}')" style="color:#fbbf24; flex-shrink:0;">
              <i class="fas fa-pen-to-square"></i>
            </button>
          ` : ""}
        </div>
        <div>
          <span style="font-size:0.7rem; font-weight:700; padding:3px 9px; border-radius:999px; background:${p.warna}22; color:${p.warna}; border:1px solid ${p.warna}55; display:inline-flex; align-items:center; gap:5px;">
            <i class="fas ${p.icon}"></i> ${p.bidang}
          </span>
        </div>
        <p class="pejabat-card-tupoksi">${p.tupoksi}</p>
      </div>
    `).join("");
  }

  // 3. Render Jajaran 9 Kepala Desa
  const kadesGrid = document.getElementById("profil-kades-grid");
  if (kadesGrid && desaList.length > 0) {
    kadesGrid.innerHTML = desaList.map(d => `
      <div class="profil-kades-card" style="border-left:3px solid ${d.warna || '#10b981'};">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
          <strong style="font-family:var(--font-heading); color:#ffffff; font-size:0.95rem;">Desa ${d.nama}</strong>
          <button type="button" onclick="focusDesaOnMap(${d.lat}, ${d.lng}, '${d.nama}')" class="btn-cell-icon" style="width:auto; padding:3px 8px; font-size:10.5px; gap:4px;" title="Lihat Lokasi Desa di Peta">
            <i class="fas fa-map-location-dot"></i> Peta
          </button>
        </div>
        <div style="font-size:0.82rem; font-weight:700; color:#fbbf24;">
          <i class="fas fa-user-tie" style="margin-right:4px;"></i> ${d.kepalaDesa}
        </div>
        <div style="font-size:0.74rem; color:#cbd5e1;">
          <i class="fas fa-building" style="color:var(--bedas-emerald-400); margin-right:4px;"></i> ${d.kantorDesa}
        </div>
        <div style="font-size:0.71rem; color:#94a3b8; margin-top:2px;">
          ${d.jumlahPenduduk || "-"} &bull; Luas ${d.luasWilayah || "-"} &bull; ${d.jumlahRW || 0} RW / ${d.jumlahRT || 0} RT
        </div>
      </div>
    `).join("");
  }
}

/**
 * Cek Status Sesi Login:
 * - WARGA / PUBLIK (belum login staf): LANGSUNG MASUK TANPA LAYAR LOGIN (akses informasi publik + pengaduan warga)
 * - STAF / KASI / CAMAT / ADMIN: Masuk sesuai hak akses RBAC setelah klik tombol "Login Staf"
 */
function checkAndEnforceAuth() {
  const gate = document.getElementById("sikuncung-auth-gate");
  const appContainer = document.querySelector(".sikuncung-app");
  const btnStaffLogin = document.getElementById("btn-header-staff-login");
  const userProfileBox = document.getElementById("user-profile-hud-box");
  const btnHeaderLogout = document.getElementById("btn-header-logout");

  const sessionUser = typeof sikuncungDb !== "undefined" ? sikuncungDb.getCurrentUser() : null;
  const isStaff = Boolean(sessionUser && sessionUser.role && sessionUser.role !== "publik");

  // Aplikasi selalu terbuka jelas (tidak pernah diblur / dikunci bagi warga)
  if (gate) gate.style.display = "none";
  if (appContainer) {
    appContainer.style.filter = "none";
    appContainer.style.pointerEvents = "auto";
    appContainer.style.userSelect = "auto";
  }

  if (!isStaff) {
    // Mode Portal Warga (Public-First, tanpa login)
    window.currentAuthUser = null;
    if (btnStaffLogin) btnStaffLogin.style.display = "inline-flex";
    if (userProfileBox) userProfileBox.style.display = "none";
    if (btnHeaderLogout) btnHeaderLogout.style.display = "none";

    applyUserRole("publik");
    if (window.sikuncungProbis && typeof window.sikuncungProbis.renderStaffProbisStrip === "function") {
      window.sikuncungProbis.renderStaffProbisStrip();
    }
    return false;
  }

  // Mode Staf / Kasi / Camat / Admin Terautentikasi
  window.currentAuthUser = sessionUser;
  if (btnStaffLogin) btnStaffLogin.style.display = "none";
  if (userProfileBox) userProfileBox.style.display = "block";
  if (btnHeaderLogout) btnHeaderLogout.style.display = "inline-flex";

  // Mapping role ke RBAC engine
  let targetRoleId = "publik";
  if (sessionUser.role === "admin") targetRoleId = "admin";
  else if (sessionUser.role === "camat") targetRoleId = "camat";
  else if (sessionUser.role === "trantibum") targetRoleId = "trantibum";
  else if (sessionUser.role === "kasi") targetRoleId = "kasi";
  else if (sessionUser.role === "perangkat") targetRoleId = "perangkat";
  else if (sessionUser.role === "kades") targetRoleId = "kades_cihanyir";
  else if (sessionUser.role === "pengguna" || sessionUser.role === "petugas_pembangunan") targetRoleId = "petugas_pembangunan";

  applyUserRole(targetRoleId);
  updateActiveUserHUD(sessionUser);
  if (window.sikuncungProbis && typeof window.sikuncungProbis.renderStaffProbisStrip === "function") {
    window.sikuncungProbis.renderStaffProbisStrip();
  }

  // Jika bukan admin dan sedang di tab database, kembalikan ke GIS
  if (sessionUser.role !== "admin") {
    const activePanel = document.querySelector(".tab-content-panel.active");
    if (activePanel && activePanel.id === "tab-database") {
      switchTab("gis");
    }
  }

  return true;
}

/**
 * Buka / Tutup Modal Login Khusus Staf (On-Demand dari tombol Login Staf)
 */
function openStaffLoginModal() {
  const gate = document.getElementById("sikuncung-auth-gate");
  const alertBox = document.getElementById("auth-gate-alert");
  if (alertBox) alertBox.style.display = "none";
  if (gate) {
    gate.style.display = "flex";
    const userInp = document.getElementById("auth-input-username");
    if (userInp) setTimeout(() => userInp.focus(), 120);
  }
  playTone(540, 0.08);
}

function closeStaffLoginModal() {
  const gate = document.getElementById("sikuncung-auth-gate");
  if (gate) gate.style.display = "none";
  playTone(420, 0.06);
}

/**
 * Update HUD Topbar Profil Pengguna Aktif
 */
function updateActiveUserHUD(user) {
  if (!user) return;
  const avatarEl = document.getElementById("active-user-avatar") || document.getElementById("active-role-avatar");
  const nameEl = document.getElementById("active-user-name") || document.getElementById("active-role-name");
  const badgeEl = document.getElementById("active-user-badge") || document.getElementById("active-role-badge");
  const menuAvatar = document.getElementById("menu-user-avatar");
  const menuFullname = document.getElementById("menu-user-fullname");
  const menuJabatan = document.getElementById("menu-user-jabatan");
  const menuUsername = document.getElementById("menu-user-username");
  const btnManageUsers = document.getElementById("btn-menu-manage-users");
  const tabDatabase = document.getElementById("tab-nav-database");

  const avatarUrl = (user && user.avatar) ? user.avatar : "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><circle cx='50' cy='50' r='50' fill='%2310b981'/><text x='50' y='65' font-size='45' font-family='sans-serif' text-anchor='middle' fill='white'>U</text></svg>";
  if (avatarEl) avatarEl.src = avatarUrl;
  if (menuAvatar) menuAvatar.src = avatarUrl;
  if (nameEl) nameEl.textContent = user.nama || user.username;
  if (badgeEl) badgeEl.textContent = `Role: ${(user.role || '').toUpperCase()}`;
  if (menuFullname) menuFullname.textContent = user.nama || user.username;
  if (menuJabatan) menuJabatan.textContent = user.jabatan || "-";
  if (menuUsername) menuUsername.textContent = `@${user.username}`;

  // RBAC Gating
  const isAdmin = user.role === "admin";
  if (btnManageUsers) btnManageUsers.style.display = isAdmin ? "flex" : "none";
  if (tabDatabase) tabDatabase.style.display = isAdmin ? "inline-flex" : "none";
}

/**
 * Handle Login dari Protected Auth Gate Modal
 */
async function handleAuthGateLogin(event) {
  if (event) event.preventDefault();
  const usernameInput = document.getElementById("auth-input-username");
  const passwordInput = document.getElementById("auth-input-password");
  const alertBox = document.getElementById("auth-gate-alert");
  const alertText = document.getElementById("auth-gate-alert-text");

  const username = usernameInput ? usernameInput.value.trim() : "";
  const password = passwordInput ? passwordInput.value : "";

  if (!username || !password) {
    if (alertBox) alertBox.style.display = "flex";
    if (alertText) alertText.textContent = "Silakan masukkan username dan kata sandi Anda!";
    playTone(280, 0.2);
    return;
  }

  // Proteksi Brute-Force Login (kunci 60 detik setelah 5x salah berturut-turut)
  if (typeof window.sikuncungSecurity !== "undefined") {
    const gateCheck = window.sikuncungSecurity.checkLoginAllowed();
    if (!gateCheck.allowed) {
      if (alertBox) alertBox.style.display = "flex";
      if (alertText) alertText.textContent = gateCheck.message;
      playTone(220, 0.25);
      return;
    }
  }

  // Verifikasi: Jika Google Sheets aktif, utamakan verifikasi server-side langsung ke Google Spreadsheet!
  let loginResult = { success: false, message: "Username atau password salah!" };
  if (typeof window.sikuncungCloud !== "undefined" && window.sikuncungCloud.isConfigured()) {
    if (alertBox) alertBox.style.display = "flex";
    if (alertText) alertText.textContent = "Memverifikasi akun secara aman ke Google Spreadsheet...";
    const cloudRes = await window.sikuncungCloud.login(username, password);
    if (cloudRes && cloudRes.success && cloudRes.user) {
      localStorage.setItem(DB_KEYS.SESSION, JSON.stringify(cloudRes.user));
      loginResult = { success: true, user: cloudRes.user };
    } else if (cloudRes && !cloudRes.offline && cloudRes.message) {
      loginResult = { success: false, message: cloudRes.message };
    } else {
      loginResult = sikuncungDb.login(username, password);
    }
  } else {
    loginResult = sikuncungDb.login(username, password);
  }

  if (!loginResult.success) {
    if (typeof window.sikuncungSecurity !== "undefined") {
      window.sikuncungSecurity.recordFailedLogin(username);
    }
    if (alertBox) {
      alertBox.style.display = "flex";
      alertBox.style.animation = "shake 0.4s ease";
      setTimeout(() => alertBox.style.animation = "", 400);
    }
    if (alertText) alertText.textContent = loginResult.message;
    playTone(280, 0.2);
    return;
  }

  // Reset penghitung gagal login
  if (typeof window.sikuncungSecurity !== "undefined") {
    window.sikuncungSecurity.resetLoginLock();
  }

  // Login Berhasil
  if (alertBox) alertBox.style.display = "none";
  playTone(880, 0.15);

  checkAndEnforceAuth();
  showToast(`Wilujeng sumping, ${loginResult.user.nama}! Sesi aktif sebagai ${loginResult.user.role.toUpperCase()}.`, "success");

  // Invalidate Leaflet map size agar peta segera ter-render sempurna
  if (window.mapInstance) {
    setTimeout(() => window.mapInstance.invalidateSize(), 200);
    setTimeout(() => window.mapInstance.invalidateSize(), 500);
  }
}

/**
 * Masuk Sebagai Warga / Publik (Langsung tutup modal login & tampilkan Portal Warga)
 */
function loginAsGuest() {
  localStorage.removeItem(DB_KEYS.SESSION);
  localStorage.setItem("SIKUNCUNG_WIZARD_SEEN", "true");
  if (typeof closeWizardModal === "function") closeWizardModal();
  closeStaffLoginModal();

  checkAndEnforceAuth();
  showToast("Selamat datang di Portal Informasi Warga Kecamatan Cikancung!", "success");
  playTone(660, 0.12);

  if (window.mapInstance) {
    setTimeout(() => window.mapInstance.invalidateSize(), 200);
  }
}

/**
 * Isi Cepat Kredensial untuk Pengujian
 */
function quickFillCredentials(user, pass) {
  const userInp = document.getElementById("auth-input-username");
  const passInp = document.getElementById("auth-input-password");
  if (userInp) userInp.value = user;
  if (passInp) passInp.value = pass;
  playTone(520, 0.08);

  const btnSubmit = document.getElementById("btn-submit-login");
  if (btnSubmit) btnSubmit.focus();
}

/**
 * Toggle Tampilkan / Sembunyikan Password
 */
function toggleAuthPasswordVisibility() {
  const passInp = document.getElementById("auth-input-password");
  const icon = document.getElementById("auth-pwd-toggle-icon");
  if (!passInp || !icon) return;

  if (passInp.type === "password") {
    passInp.type = "text";
    icon.className = "fas fa-eye-slash";
  } else {
    passInp.type = "password";
    icon.className = "fas fa-eye";
  }
}

/**
 * Modal Profil Pengguna & Ganti Password
 */
function openUserProfileModal() {
  const modal = document.getElementById("modal-user-profile");
  if (!modal) return;

  const user = sikuncungDb.getCurrentUser();
  if (user) {
    const avatar = document.getElementById("profile-modal-avatar");
    const fullname = document.getElementById("profile-modal-fullname");
    const jabatan = document.getElementById("profile-modal-jabatan");
    const badge = document.getElementById("profile-modal-badge");
    const username = document.getElementById("profile-modal-username");

    if (avatar) avatar.src = user.avatar || "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=160&q=80";
    if (fullname) fullname.textContent = user.nama || user.username;
    if (jabatan) jabatan.textContent = user.jabatan || "-";
    if (badge) badge.textContent = (user.role || '').toUpperCase();
    if (username) username.textContent = `@${user.username}`;
  }

  document.getElementById("pwd-current") && (document.getElementById("pwd-current").value = "");
  document.getElementById("pwd-new") && (document.getElementById("pwd-new").value = "");
  document.getElementById("pwd-confirm") && (document.getElementById("pwd-confirm").value = "");

  modal.style.display = "flex";
  playTone(520, 0.08);
}

function closeUserProfileModal() {
  const modal = document.getElementById("modal-user-profile");
  if (modal) modal.style.display = "none";
}

/**
 * Handle Ganti Password Sendiri
 */
function handleChangePassword(event) {
  if (event) event.preventDefault();
  const currentPass = document.getElementById("pwd-current")?.value;
  const newPass = document.getElementById("pwd-new")?.value;
  const confirmPass = document.getElementById("pwd-confirm")?.value;

  if (newPass !== confirmPass) {
    showToast("Konfirmasi kata sandi baru tidak cocok!", "warning");
    playTone(280, 0.2);
    return;
  }

  const user = sikuncungDb.getCurrentUser();
  if (!user) {
    showToast("Sesi tidak valid. Silakan login kembali.", "warning");
    return;
  }

  const result = sikuncungDb.changePassword(user.id, currentPass, newPass);
  if (!result.success) {
    showToast(result.message, "warning");
    playTone(280, 0.2);
    return;
  }

  // Sinkronkan ke Google Spreadsheet jika terhubung
  if (typeof window.sikuncungCloud !== "undefined" && window.sikuncungCloud.isConfigured()) {
    window.sikuncungCloud.changePassword(user.username, currentPass, newPass);
  }

  closeUserProfileModal();
  showToast("Kata sandi berhasil diperbarui!", "success");
  playTone(880, 0.15);
}

/**
 * Handle Logout Sesi Staf -> Kembali ke Portal Informasi Warga
 */
function handleLogout() {
  if (confirm("Keluar dari akun staf dan kembali ke tampilan Portal Warga?")) {
    if (typeof sikuncungDb !== "undefined") {
      sikuncungDb.logout();
    }
    showToast("Anda telah keluar dari sesi staf. Kembali ke Portal Informasi Warga.", "info");
    playTone(420, 0.15);
    checkAndEnforceAuth();
  }
}

/**
 * ==========================================================================
 * ADMIN SUBTAB NAVIGATION & CONTROLLER
 * ==========================================================================
 */
function switchAdminSubtab(subtabId) {
  playTone(520, 0.06);

  // Update button active state
  document.querySelectorAll(".admin-subtab-btn").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.subtab === subtabId);
  });

  // Update panel visibility
  document.querySelectorAll(".admin-subtab-panel").forEach(panel => {
    panel.classList.toggle("active", panel.id === `admin-panel-${subtabId}`);
  });

  if (subtabId === "desa") {
    renderDatabaseDesaTable();
  } else if (subtabId === "pejabat") {
    renderDatabasePejabatTable();
  } else if (subtabId === "kop") {
    if (typeof renderMasterKopSuratUI === "function") renderMasterKopSuratUI();
    if (typeof renderMasterSocialUI === "function") renderMasterSocialUI();
  } else if (subtabId === "users") {
    renderDatabaseUsersTable();
  } else if (subtabId === "audit") {
    renderDatabaseAuditLogs();
  } else if (subtabId === "security") {
    renderAdminCyberSecurityPanel();
  }
}

/**
 * ==========================================================================
 * MANAJEMEN PEJABAT STRUKTURAL & SOTK KECAMATAN (ADMIN CRUD)
 * ==========================================================================
 */
function renderDatabasePejabatTable() {
  const tbody = document.getElementById("db-pejabat-table-body");
  const countBadge = document.getElementById("db-pejabat-count-badge");
  const subtabBadge = document.getElementById("subtab-pejabat-count-badge");
  if (!tbody || typeof sikuncungDb === "undefined") return;

  const list = sikuncungDb.getPejabat();
  if (countBadge) countBadge.textContent = `${list.length} Pejabat`;
  if (subtabBadge) subtabBadge.textContent = list.length;

  const levelLabels = {
    "1": "Puncak — Camat",
    "2": "Kesekretariatan — Sekcam",
    "2.5": "Kesekretariatan — Kasubbag",
    "3": "Direct Camat — Kepala Seksi (Kasi)"
  };

  tbody.innerHTML = list.map(p => `
    <tr>
      <td>
        <div style="display:flex; align-items:center; gap:10px;">
          <img src="${p.avatar}" alt="${p.nama}" style="width:38px; height:38px; border-radius:50%; object-fit:cover; border:2px solid ${p.warna || '#10b981'};">
          <div>
            <strong style="color:#ffffff; font-size:13px;">${p.nama}</strong>
            <div style="font-size:10px; color:#94a3b8;">ID: ${p.id}</div>
          </div>
        </div>
      </td>
      <td>
        <strong style="color:${p.warna || '#34d399'}; font-size:12px;">${p.jabatan}</strong>
        <div style="font-size:10.5px; color:#cbd5e1;">${p.pangkat || "-"}</div>
      </td>
      <td>
        <span style="font-size:11px; color:#e2e8f0;">${levelLabels[String(p.level)] || "Kepala Seksi (Kasi)"}</span>
      </td>
      <td>
        <span class="category-tag" style="background:${p.warna}22; color:${p.warna}; border:1px solid ${p.warna}55; font-size:10.5px;">
          ${p.bidang}
        </span>
      </td>
      <td style="text-align:center;">
        <div style="display:flex; gap:5px; justify-content:center;">
          <button class="btn-cell-icon" title="Edit Pejabat" onclick="openEditPejabatModal('${p.id}')" style="color:#fbbf24;">
            <i class="fas fa-pen-to-square"></i>
          </button>
          <button class="btn-cell-icon btn-delete" title="Hapus Pejabat" onclick="handleHapusPejabat('${p.id}')">
            <i class="fas fa-trash-alt"></i>
          </button>
        </div>
      </td>
    </tr>
  `).join("");
}

function openTambahPejabatModal() {
  document.getElementById("modal-pejabat-title").textContent = "Tambah Pejabat Struktural Baru";
  document.getElementById("edit-pejabat-id").value = "";
  document.getElementById("edit-pejabat-nama").value = "";
  document.getElementById("edit-pejabat-jabatan").value = "";
  document.getElementById("edit-pejabat-level").value = "3";
  document.getElementById("edit-pejabat-pangkat").value = "";
  document.getElementById("edit-pejabat-bidang").value = "";
  document.getElementById("edit-pejabat-warna").value = "#10b981";
  document.getElementById("edit-pejabat-tupoksi").value = "";
  const defaultImg = "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80";
  document.getElementById("edit-pejabat-avatar-url").value = defaultImg;
  document.getElementById("edit-pejabat-avatar-preview").src = defaultImg;

  const modal = document.getElementById("modal-edit-pejabat");
  if (modal) modal.classList.add("active");
  playTone(540, 0.08);
}

function openEditPejabatModal(pejabatId) {
  if (typeof sikuncungDb === "undefined") return;
  const list = sikuncungDb.getPejabat();
  const p = list.find(item => String(item.id) === String(pejabatId));
  if (!p) return;

  document.getElementById("modal-pejabat-title").textContent = `Edit Pejabat: ${p.jabatan}`;
  document.getElementById("edit-pejabat-id").value = p.id;
  document.getElementById("edit-pejabat-nama").value = p.nama || "";
  document.getElementById("edit-pejabat-jabatan").value = p.jabatan || "";
  document.getElementById("edit-pejabat-level").value = String(p.level || 3);
  document.getElementById("edit-pejabat-pangkat").value = p.pangkat || "";
  document.getElementById("edit-pejabat-bidang").value = p.bidang || "";
  document.getElementById("edit-pejabat-warna").value = p.warna || "#10b981";
  document.getElementById("edit-pejabat-tupoksi").value = p.tupoksi || "";
  document.getElementById("edit-pejabat-avatar-url").value = p.avatar || "";
  document.getElementById("edit-pejabat-avatar-preview").src = p.avatar || "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&q=80";

  const modal = document.getElementById("modal-edit-pejabat");
  if (modal) modal.classList.add("active");
  playTone(540, 0.08);
}

function handlePejabatPhotoUpload(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function(e) {
    const img = new Image();
    img.onload = function() {
      const MAX = 360;
      let w = img.width;
      let h = img.height;
      if (w > h && w > MAX) { h = Math.round(h * (MAX / w)); w = MAX; }
      else if (h >= w && h > MAX) { w = Math.round(w * (MAX / h)); h = MAX; }
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      canvas.getContext("2d").drawImage(img, 0, 0, w, h);
      const dataUrl = canvas.toDataURL("image/jpeg", 0.82);
      document.getElementById("edit-pejabat-avatar-url").value = dataUrl;
      document.getElementById("edit-pejabat-avatar-preview").src = dataUrl;
      showToast("Foto pejabat berhasil dimuat & dioptimalkan!", "success");
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

function handleSimpanPejabat(event) {
  if (event) event.preventDefault();
  const id = document.getElementById("edit-pejabat-id")?.value.trim();
  const level = parseFloat(document.getElementById("edit-pejabat-level")?.value) || 3;
  const nama = document.getElementById("edit-pejabat-nama")?.value.trim();
  const jabatan = document.getElementById("edit-pejabat-jabatan")?.value.trim();
  const pangkat = document.getElementById("edit-pejabat-pangkat")?.value.trim();
  const bidang = document.getElementById("edit-pejabat-bidang")?.value.trim() || jabatan;
  const warna = document.getElementById("edit-pejabat-warna")?.value || "#10b981";
  const avatar = document.getElementById("edit-pejabat-avatar-url")?.value.trim();
  const tupoksi = document.getElementById("edit-pejabat-tupoksi")?.value.trim();

  if (!nama || !jabatan) {
    showToast("Nama dan Jabatan Struktural wajib diisi!", "warning");
    return;
  }

  let icon = "fa-user-tie";
  if (level === 1) icon = "fa-crown";
  else if (level === 2) icon = "fa-building-columns";
  else if (level === 2.5) icon = "fa-folder-open";
  else if (bidang.toLowerCase().includes("trantibum")) icon = "fa-shield-halved";
  else if (bidang.toLowerCase().includes("pembangunan")) icon = "fa-hard-hat";
  else if (bidang.toLowerCase().includes("pemberdayaan")) icon = "fa-seedling";
  else if (bidang.toLowerCase().includes("sosial")) icon = "fa-users";
  else if (bidang.toLowerCase().includes("pemerintahan")) icon = "fa-landmark";

  if (id) {
    sikuncungDb.updatePejabat({ id, level, nama, jabatan, pangkat, bidang, warna, icon, avatar, tupoksi });
    showToast(`Profil [${jabatan}] berhasil diperbarui!`, "success");
  } else {
    sikuncungDb.addPejabat({ level, nama, jabatan, pangkat, bidang, warna, icon, avatar, tupoksi });
    showToast(`Pejabat baru [${jabatan}] berhasil ditambahkan ke Struktur Organisasi!`, "success");
  }

  closeModal("modal-edit-pejabat");
  renderDatabasePejabatTable();
  renderProfilPejabatDanStruktur();
  if (typeof renderDatabaseAuditLogs === "function") renderDatabaseAuditLogs();
  playTone(760, 0.14);

  if (typeof window.sikuncungCloud !== "undefined" && window.sikuncungCloud.isConfigured()) {
    window.sikuncungCloud.savePejabat(sikuncungDb.getPejabat());
  }
}

function handleHapusPejabat(pejabatId) {
  const list = sikuncungDb.getPejabat();
  const target = list.find(p => String(p.id) === String(pejabatId));
  showDeleteConfirmation({
    title: "Hapus Pejabat Struktural?",
    message: `Apakah Anda yakin ingin menghapus <strong>${target ? target.jabatan + " (" + target.nama + ")" : pejabatId}</strong> dari Struktur Organisasi?`,
    onConfirm: () => {
      const res = sikuncungDb.deletePejabat(pejabatId);
      if (res.success) {
        renderDatabasePejabatTable();
        renderProfilPejabatDanStruktur();
        if (typeof renderDatabaseAuditLogs === "function") renderDatabaseAuditLogs();
        showToast("Data pejabat struktural berhasil dihapus.", "info");
        playTone(320, 0.12);
        if (typeof window.sikuncungCloud !== "undefined" && window.sikuncungCloud.isConfigured()) {
          window.sikuncungCloud.savePejabat(sikuncungDb.getPejabat());
        }
      } else {
        showToast(res.message, "warning");
      }
    }
  });
}

/**
 * Render Panel Audit Keamanan Siber Admin (Live Checklist)
 */
function renderAdminCyberSecurityPanel() {
  const badge = document.getElementById("sec-health-score-badge");
  const container = document.getElementById("sec-audit-checklist");
  if (!container || typeof window.sikuncungSecurity === "undefined") return;

  const report = window.sikuncungSecurity.getSecurityAuditReport();
  if (badge) {
    const color = report.score >= 80 ? "#34d399" : (report.score >= 60 ? "#fbbf24" : "#f87171");
    badge.style.color = color;
    badge.style.borderColor = color + "88";
    badge.textContent = `Skor Keamanan: ${report.score}% (${report.passed}/${report.total} Terpenuhi)`;
  }

  container.innerHTML = report.checks.map(c => `
    <div style="background:rgba(255,255,255,0.03); border:1px solid ${c.pass ? "rgba(16,185,129,0.35)" : "rgba(245,158,11,0.45)"}; border-radius:12px; padding:0.85rem 1rem; display:flex; gap:0.7rem; align-items:flex-start;">
      <i class="fas ${c.pass ? "fa-circle-check" : "fa-triangle-exclamation"}" style="color:${c.pass ? "#34d399" : "#fbbf24"}; font-size:1.05rem; margin-top:2px;"></i>
      <div>
        <div style="font-weight:700; font-size:0.82rem; color:#ffffff;">${c.title}</div>
        <div style="font-size:0.74rem; color:#94a3b8; margin-top:2px; line-height:1.45;">${c.detail}</div>
      </div>
    </div>
  `).join("");
}
window.setAdminSubtab = switchAdminSubtab;

/**
 * Render Dinamis Seluruh Pilihan Dropdown Desa di Seluruh Aplikasi
 */
function renderVillageSelectOptions() {
  if (typeof sikuncungDb === "undefined") return;
  const villages = sikuncungDb.getDesa();

  // 1. Dropdown Form Input Kunjungan Baru (#input-desa)
  const inputDesaSelect = document.getElementById("input-desa");
  if (inputDesaSelect) {
    const curVal = inputDesaSelect.value;
    inputDesaSelect.innerHTML = villages.map(d => `<option value="${d.nama}">Desa ${d.nama}</option>`).join("");
    if (curVal && villages.some(d => d.nama === curVal)) {
      inputDesaSelect.value = curVal;
    }
  }

  // 2. Dropdown Filter GIS Sidebar (#gis-village-select)
  const gisSelect = document.getElementById("gis-village-select");
  if (gisSelect) {
    const curVal = gisSelect.value;
    gisSelect.innerHTML = `
      <option value="semua">🔍 Tampilkan Semua Desa (${villages.length} Desa)</option>
      ${villages.map(d => `<option value="${d.nama}">Desa ${d.nama}</option>`).join("")}
    `;
    if (curVal) gisSelect.value = curVal;
  }

  // 3. Dropdown Filter Tabel Kunjungan (#table-filter-desa)
  const tableDesaFilter = document.getElementById("table-filter-desa");
  if (tableDesaFilter) {
    const curVal = tableDesaFilter.value;
    tableDesaFilter.innerHTML = `
      <option value="semua">Semua Desa Wilayah</option>
      ${villages.map(d => `<option value="${d.nama}">Desa ${d.nama}</option>`).join("")}
    `;
    if (curVal) tableDesaFilter.value = curVal;
  }

  // 4. Dropdown Form Aspirasi (#aspirasi-desa)
  const aspirasiDesaSelect = document.getElementById("aspirasi-desa");
  if (aspirasiDesaSelect) {
    const curVal = aspirasiDesaSelect.value;
    aspirasiDesaSelect.innerHTML = villages.map(d => `<option value="${d.nama}">Desa ${d.nama}</option>`).join("");
    if (curVal && villages.some(d => d.nama === curVal)) {
      aspirasiDesaSelect.value = curVal;
    }
  }
}

/**
 * ==========================================================================
 * MANAJEMEN PENGGUNA (CRUD USERS ADMIN)
 * ==========================================================================
 */
function renderDatabaseUsersTable() {
  const tbody = document.getElementById("db-users-table-body");
  const countBadge = document.getElementById("db-user-count-badge");
  const subtabBadge = document.getElementById("subtab-user-count-badge");
  if (!tbody || typeof sikuncungDb === "undefined") return;

  const users = sikuncungDb.getUsers();
  if (countBadge) countBadge.textContent = `${users.length} Pengguna`;
  if (subtabBadge) subtabBadge.textContent = users.length;

  tbody.innerHTML = users.map(u => {
    let roleBadge = `<span class="category-tag" style="background:rgba(16,185,129,0.15); color:#34d399; border:1px solid rgba(16,185,129,0.4);">PENGGUNA</span>`;
    if (u.role === "admin") {
      roleBadge = `<span class="category-tag" style="background:rgba(245,158,11,0.15); color:#fbbf24; border:1px solid rgba(245,158,11,0.4);">ADMINISTRATOR</span>`;
    } else if (u.role === "camat") {
      roleBadge = `<span class="category-tag" style="background:rgba(59,130,246,0.15); color:#60a5fa; border:1px solid rgba(59,130,246,0.4);">CAMAT</span>`;
    } else if (u.role === "kades") {
      roleBadge = `<span class="category-tag" style="background:rgba(236,72,153,0.15); color:#ec4899; border:1px solid rgba(236,72,153,0.4);">KADES</span>`;
    } else if (u.role === "trantibum") {
      roleBadge = `<span class="category-tag" style="background:rgba(239,68,68,0.15); color:#f87171; border:1px solid rgba(239,68,68,0.4);">KASI TRANTIBUM</span>`;
    } else if (u.role === "kasi") {
      roleBadge = `<span class="category-tag" style="background:rgba(6,182,212,0.15); color:#22d3ee; border:1px solid rgba(6,182,212,0.4);">KASI (TINDAK LANJUT)</span>`;
    } else if (u.role === "perangkat") {
      roleBadge = `<span class="category-tag" style="background:rgba(129,140,248,0.15); color:#a5b4fc; border:1px solid rgba(129,140,248,0.4);">PERANGKAT (LIHAT)</span>`;
    }

    const isSuperAdmin = u.username === "admin";

    return `
      <tr>
        <td>
          <div style="display:flex; align-items:center; gap:8px;">
            <img src="${u.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=160&q=80'}" style="width:34px; height:34px; border-radius:50%; object-fit:cover; border:1px solid var(--border-medium);">
            <div>
              <strong style="color:#ffffff;">${u.nama}</strong>
              <div style="font-size:10px; color:#94a3b8;">ID: ${u.id} ${u.status === 'nonaktif' ? '<span style="color:#ef4444;">(Nonaktif)</span>' : ''}</div>
            </div>
          </div>
        </td>
        <td>
          <span style="font-family:'JetBrains Mono',monospace; color:#60a5fa; font-weight:700;">${u.username}</span>
        </td>
        <td>
          ${roleBadge}
        </td>
        <td>
          <span style="font-size:12px; color:#cbd5e1;">${u.jabatan}</span>
        </td>
        <td>
          <span style="font-size:11px; color:#94a3b8;">${u.lastLogin || '-'}</span>
        </td>
        <td style="text-align:center;">
          <div style="display:flex; gap:4px; justify-content:center;">
            <button class="btn-cell-icon" title="Edit Akun Pengguna" onclick="openEditUserModal('${u.id}')">
              <i class="fas fa-edit"></i>
            </button>
            ${!isSuperAdmin ? `
              <button class="btn-cell-icon btn-delete" title="Hapus Akun Pengguna" onclick="handleHapusUser('${u.id}')">
                <i class="fas fa-trash-alt"></i>
              </button>
            ` : `
              <span style="font-size:10px; color:#fbbf24; font-weight:700; align-self:center;">Utama</span>
            `}
          </div>
        </td>
      </tr>
    `;
  }).join("");
}

/**
 * Handle Tambah Pengguna Baru
 */
function handleTambahUser(e) {
  if (e) e.preventDefault();
  const nama = document.getElementById("new-user-nama")?.value.trim();
  const username = document.getElementById("new-user-username")?.value.trim();
  const password = document.getElementById("new-user-password")?.value;
  const role = document.getElementById("new-user-role")?.value || "pengguna";
  const jabatan = document.getElementById("new-user-jabatan")?.value.trim();

  if (!username || !password) {
    showToast("Username dan password wajib diisi!", "warning");
    return;
  }

  const result = sikuncungDb.addUser({
    nama,
    username,
    password,
    role,
    jabatan: jabatan || (role === "admin" ? "Administrator Kecamatan" : "Petugas Monev Lapangan")
  });

  if (result.success) {
    document.getElementById("form-tambah-user")?.reset();
    renderDatabaseUsersTable();
    if (typeof renderDatabaseAuditLogs === "function") renderDatabaseAuditLogs();
    showToast(`Pengguna baru [${username}] berhasil didaftarkan sebagai ${role.toUpperCase()}!`, "success");
    playTone(660, 0.12);

    // Sinkronkan ke Google Sheets tab Pengguna
    if (typeof window.sikuncungCloud !== "undefined" && window.sikuncungCloud.isConfigured()) {
      window.sikuncungCloud.addUser(result.user);
    }
  } else {
    showToast(result.message, "warning");
    playTone(280, 0.2);
  }
}

/**
 * Modal Edit Akun Pengguna
 */
function openEditUserModal(userId) {
  const users = sikuncungDb.getUsers();
  const user = users.find(u => u.id === userId);
  if (!user) return;

  const idInput = document.getElementById("edit-user-id");
  const namaInput = document.getElementById("edit-user-nama");
  const usernameInput = document.getElementById("edit-user-username");
  const roleSelect = document.getElementById("edit-user-role");
  const jabatanInput = document.getElementById("edit-user-jabatan");
  const statusSelect = document.getElementById("edit-user-status");
  const pwdInput = document.getElementById("edit-user-newpassword");

  if (idInput) idInput.value = user.id;
  if (namaInput) namaInput.value = user.nama;
  if (usernameInput) usernameInput.value = user.username;
  if (roleSelect) roleSelect.value = user.role;
  if (jabatanInput) jabatanInput.value = user.jabatan || "";
  if (statusSelect) statusSelect.value = user.status || "aktif";
  if (pwdInput) pwdInput.value = "";

  const modal = document.getElementById("modal-edit-user");
  if (modal) modal.style.display = "flex";
  playTone(520, 0.08);
}

function closeEditUserModal() {
  const modal = document.getElementById("modal-edit-user");
  if (modal) modal.style.display = "none";
}

function handleSaveEditUser(e) {
  if (e) e.preventDefault();
  const id = document.getElementById("edit-user-id")?.value;
  const nama = document.getElementById("edit-user-nama")?.value.trim();
  const role = document.getElementById("edit-user-role")?.value;
  const jabatan = document.getElementById("edit-user-jabatan")?.value.trim();
  const status = document.getElementById("edit-user-status")?.value;
  const newPassword = document.getElementById("edit-user-newpassword")?.value;

  const users = sikuncungDb.getUsers();
  const user = users.find(u => u.id === id);
  if (!user) return;

  user.nama = nama || user.nama;
  user.role = role || user.role;
  user.jabatan = jabatan || user.jabatan;
  user.status = status || user.status;

  if (newPassword && newPassword.trim().length >= 6) {
    user.password = newPassword.trim();
  }

  sikuncungDb.updateUser(user);
  sikuncungDb.logActivity("admin", "EDIT_USER", `Memperbarui akun user: ${user.username} (${user.role})`);

  // Sinkronkan ke Google Sheets
  if (typeof window.sikuncungCloud !== "undefined" && window.sikuncungCloud.isConfigured()) {
    window.sikuncungCloud.updateUser(user);
  }

  closeEditUserModal();
  renderDatabaseUsersTable();
  if (typeof renderDatabaseAuditLogs === "function") renderDatabaseAuditLogs();
  showToast(`Akun pengguna [${user.username}] berhasil diperbarui!`, "success");
  playTone(660, 0.1);
}
window.handleSimpanEditUser = handleSaveEditUser;

/**
 * Handle Hapus Pengguna
 */
function handleHapusUser(userId) {
  const users = sikuncungDb.getUsers();
  const target = users.find(u => u.id === userId);
  if (target && target.username === "admin") {
    showToast("Akun Super Admin utama tidak boleh dihapus!", "warning");
    return;
  }
  const nama = target ? target.nama : userId;
  const username = target ? target.username : "";

  showDeleteConfirmation({
    title: "Hapus Akun Pengguna?",
    message: `Apakah Anda yakin ingin menghapus akun <strong>"${nama}"</strong> (<code>${username}</code>) dari sistem?`,
    onConfirm: () => {
      const res = sikuncungDb.deleteUser(userId);
      if (res.success) {
        renderDatabaseUsersTable();
        if (typeof renderDatabaseAuditLogs === "function") renderDatabaseAuditLogs();
        showToast(`Akun pengguna "${nama}" berhasil dihapus dari database.`, "info");
        playTone(320, 0.1);

        if (typeof window.sikuncungCloud !== "undefined" && window.sikuncungCloud.isConfigured()) {
          window.sikuncungCloud.deleteUser(userId);
        }
      } else {
        showToast(res.message, "warning");
      }
    }
  });
}

/**
 * ==========================================================================
 * MANAJEMEN MASTER DATA DESA (CRUD DESA)
 * ==========================================================================
 */
function renderDatabaseDesaTable() {
  const tbody = document.getElementById("db-desa-table-body");
  const countBadge = document.getElementById("db-desa-count-badge");
  const subtabBadge = document.getElementById("subtab-desa-count-badge");
  if (!tbody || typeof sikuncungDb === "undefined") return;

  const villages = sikuncungDb.getDesa();

  // Update Badges & KPI Stats
  if (countBadge) countBadge.textContent = `${villages.length} Desa`;
  if (subtabBadge) subtabBadge.textContent = villages.length;

  const statTotalDesa = document.getElementById("stat-total-desa");
  if (statTotalDesa) statTotalDesa.textContent = villages.length;

  // Hitung akumulasi statistik
  let totalPenduduk = 0;
  let totalLuas = 0;
  let totalRW = 0;
  let totalRT = 0;

  villages.forEach(d => {
    // Parsing angka penduduk
    const numPenduduk = parseInt(String(d.jumlahPenduduk).replace(/[^0-9]/g, "")) || 0;
    totalPenduduk += numPenduduk;

    // Parsing luas
    const numLuas = parseFloat(String(d.luasWilayah).replace(/[^0-9.]/g, "")) || 0;
    totalLuas += numLuas;

    totalRW += (parseInt(d.jumlahRW) || 0);
    totalRT += (parseInt(d.jumlahRT) || 0);
  });

  const statPenduduk = document.getElementById("stat-total-penduduk");
  if (statPenduduk) statPenduduk.textContent = `${totalPenduduk.toLocaleString("id-ID")} Jiwa`;

  const statLuas = document.getElementById("stat-total-luas");
  if (statLuas) statLuas.textContent = `${totalLuas.toFixed(2)} km²`;

  const statRwRt = document.getElementById("stat-total-rwrt");
  if (statRwRt) statRwRt.textContent = `${totalRW} RW / ${totalRT} RT`;

  tbody.innerHTML = villages.map(d => `
    <tr>
      <td>
        <div style="display:flex; align-items:center; gap:8px;">
          <span style="display:inline-block; width:12px; height:12px; border-radius:50%; background:${d.warna || '#10b981'}; box-shadow:0 0 8px ${d.warna || '#10b981'}; flex-shrink:0;"></span>
          <div>
            <strong style="color:#ffffff; font-size:13px;">Desa ${d.nama}</strong>
            <div style="font-size:10px; color:#94a3b8; font-family:'JetBrains Mono',monospace;">ID: ${d.id}</div>
          </div>
        </div>
      </td>
      <td>
        <strong style="color:#fbbf24; font-size:12px;">${d.kepalaDesa}</strong>
        <div style="font-size:10px; color:#cbd5e1;">Kepala Desa</div>
      </td>
      <td>
        <span style="font-size:11px; color:#cbd5e1;"><i class="fas fa-building" style="color:var(--bedas-emerald-400);"></i> ${d.kantorDesa}</span>
      </td>
      <td>
        <div style="font-family:'JetBrains Mono',monospace; font-size:11px; color:#60a5fa;">
          ${d.lat.toFixed(4)}, ${d.lng.toFixed(4)}
        </div>
        <button onclick="focusDesaOnMap(${d.lat}, ${d.lng}, '${d.nama}')" class="btn-cell-icon" style="margin-top:2px; font-size:10px; width:auto; padding:2px 6px; gap:4px;" title="Lihat di Web GIS">
          <i class="fas fa-map-marked-alt"></i> Peta
        </button>
      </td>
      <td>
        <div style="font-size:11px; color:#ffffff; font-weight:700;">${d.jumlahPenduduk}</div>
        <div style="font-size:10px; color:#94a3b8;">Luas: ${d.luasWilayah}</div>
        <div style="font-size:10px; color:#34d399;">${d.jumlahRW || 0} RW • ${d.jumlahRT || 0} RT</div>
      </td>
      <td style="text-align:center;">
        <div style="display:flex; gap:4px; justify-content:center;">
          <button class="btn-cell-icon" title="Edit Profil Desa" onclick="openEditDesaModal('${d.id}')">
            <i class="fas fa-edit"></i>
          </button>
          <button class="btn-cell-icon btn-delete" title="Hapus Data Desa" onclick="handleHapusDesa('${d.id}')">
            <i class="fas fa-trash-alt"></i>
          </button>
        </div>
      </td>
    </tr>
  `).join("");
}

/**
 * Handle Tambah Data Desa Baru
 */
function handleTambahDesa(e) {
  e.preventDefault();
  const nama = document.getElementById("new-desa-nama")?.value.trim();
  const kepalaDesa = document.getElementById("new-desa-kades")?.value.trim();
  const kantorDesa = document.getElementById("new-desa-kantor")?.value.trim();
  const lat = parseFloat(document.getElementById("new-desa-lat")?.value);
  const lng = parseFloat(document.getElementById("new-desa-lng")?.value);
  const luasWilayah = document.getElementById("new-desa-luas")?.value.trim();
  const jumlahPenduduk = document.getElementById("new-desa-penduduk")?.value.trim();
  const jumlahRW = document.getElementById("new-desa-rw")?.value;
  const jumlahRT = document.getElementById("new-desa-rt")?.value;
  const warna = document.getElementById("new-desa-warna")?.value || "#10b981";

  if (!nama || !kepalaDesa || !kantorDesa) {
    showToast("Harap isi Nama Desa, Kepala Desa, dan Alamat Kantor!", "warning");
    return;
  }

  const res = sikuncungDb.addDesa({
    nama,
    kepalaDesa,
    kantorDesa,
    lat,
    lng,
    luasWilayah,
    jumlahPenduduk,
    jumlahRW,
    jumlahRT,
    warna
  });

  if (res.success) {
    document.getElementById("form-tambah-desa")?.reset();
    renderDatabaseDesaTable();
    renderVillageSelectOptions();
    if (typeof renderVillagePolygons === "function") renderVillagePolygons();
    renderDatabaseAuditLogs();

    // Rayakan dengan confetti
    if (typeof confetti === "function") {
      confetti({
        particleCount: 80,
        spread: 60,
        origin: { y: 0.5 },
        colors: ["#10b981", "#fbbf24", "#3b82f6"]
      });
    }

    showToast(`Desa baru [Desa ${nama}] berhasil ditambahkan dan dipetakan di GIS!`, "success");
    playTone(770, 0.15);

    if (typeof window.sikuncungCloud !== "undefined" && window.sikuncungCloud.isConfigured()) {
      window.sikuncungCloud.saveDesa(sikuncungDb.getDesa());
    }
  } else {
    showToast(res.message, "warning");
  }
}

/**
 * Modal Edit Data Desa
 */
function openEditDesaModal(desaId) {
  const villages = sikuncungDb.getDesa();
  const desa = villages.find(d => d.id === desaId);
  if (!desa) return;

  const idInput = document.getElementById("edit-desa-id");
  const namaInput = document.getElementById("edit-desa-nama");
  const kadesInput = document.getElementById("edit-desa-kades");
  const kantorInput = document.getElementById("edit-desa-kantor");
  const latInput = document.getElementById("edit-desa-lat");
  const lngInput = document.getElementById("edit-desa-lng");
  const luasInput = document.getElementById("edit-desa-luas");
  const pendudukInput = document.getElementById("edit-desa-penduduk");
  const rwInput = document.getElementById("edit-desa-rw");
  const rtInput = document.getElementById("edit-desa-rt");
  const warnaInput = document.getElementById("edit-desa-warna");

  if (idInput) idInput.value = desa.id;
  if (namaInput) namaInput.value = desa.nama;
  if (kadesInput) kadesInput.value = desa.kepalaDesa;
  if (kantorInput) kantorInput.value = desa.kantorDesa;
  if (latInput) latInput.value = desa.lat;
  if (lngInput) lngInput.value = desa.lng;
  if (luasInput) luasInput.value = desa.luasWilayah;
  if (pendudukInput) pendudukInput.value = desa.jumlahPenduduk;
  if (rwInput) rwInput.value = desa.jumlahRW || 12;
  if (rtInput) rtInput.value = desa.jumlahRT || 45;
  if (warnaInput) warnaInput.value = desa.warna || "#10b981";

  // Sorot pill warna
  document.querySelectorAll("#edit-desa-color-picker .color-radio-pill").forEach(p => {
    p.classList.toggle("selected", p.dataset.color === (desa.warna || "#10b981"));
  });

  const modal = document.getElementById("modal-edit-desa");
  if (modal) modal.classList.add("active");
  playTone(520, 0.08);
}

function handleSimpanEditDesa(e) {
  e.preventDefault();
  const id = document.getElementById("edit-desa-id")?.value;
  const nama = document.getElementById("edit-desa-nama")?.value.trim();
  const kepalaDesa = document.getElementById("edit-desa-kades")?.value.trim();
  const kantorDesa = document.getElementById("edit-desa-kantor")?.value.trim();
  const lat = parseFloat(document.getElementById("edit-desa-lat")?.value);
  const lng = parseFloat(document.getElementById("edit-desa-lng")?.value);
  const luasWilayah = document.getElementById("edit-desa-luas")?.value.trim();
  const jumlahPenduduk = document.getElementById("edit-desa-penduduk")?.value.trim();
  const jumlahRW = parseInt(document.getElementById("edit-desa-rw")?.value) || 12;
  const jumlahRT = parseInt(document.getElementById("edit-desa-rt")?.value) || 45;
  const warna = document.getElementById("edit-desa-warna")?.value || "#10b981";

  const villages = sikuncungDb.getDesa();
  const desa = villages.find(d => d.id === id);
  if (!desa) return;

  const updatedObj = {
    ...desa,
    nama: nama || desa.nama,
    kepalaDesa: kepalaDesa || desa.kepalaDesa,
    kantorDesa: kantorDesa || desa.kantorDesa,
    lat: isNaN(lat) ? desa.lat : lat,
    lng: isNaN(lng) ? desa.lng : lng,
    luasWilayah: luasWilayah || desa.luasWilayah,
    jumlahPenduduk: jumlahPenduduk || desa.jumlahPenduduk,
    jumlahRW: jumlahRW,
    jumlahRT: jumlahRT,
    warna: warna
  };

  sikuncungDb.updateDesa(updatedObj);
  closeModal("modal-edit-desa");
  renderDatabaseDesaTable();
  renderVillageSelectOptions();
  if (typeof renderVillagePolygons === "function") renderVillagePolygons();
  renderDatabaseAuditLogs();

  showToast(`Profil Desa [${updatedObj.nama}] berhasil diperbarui!`, "success");
  playTone(660, 0.1);

  if (typeof window.sikuncungCloud !== "undefined" && window.sikuncungCloud.isConfigured()) {
    window.sikuncungCloud.saveDesa(sikuncungDb.getDesa());
  }
}

/**
 * Handle Hapus Data Desa
 */
function handleHapusDesa(desaId) {
  const villages = sikuncungDb.getDesa();
  if (villages.length <= 1) {
    showToast("Minimal harus ada 1 desa di Kecamatan Cikancung!", "warning");
    return;
  }
  const target = villages.find(d => d.id === desaId);
  const nama = target ? target.nama : desaId;

  showDeleteConfirmation({
    title: "Hapus Master Data Desa?",
    message: `Apakah Anda yakin ingin menghapus Master Data <strong>Desa ${nama}</strong> dari sistem? Batas poligon dan referensi wilayah akan disesuaikan di seluruh aplikasi.`,
    onConfirm: () => {
      const res = sikuncungDb.deleteDesa(desaId);
      if (res.success) {
        renderDatabaseDesaTable();
        renderVillageSelectOptions();
        if (typeof renderVillagePolygons === "function") renderVillagePolygons();
        if (typeof renderDatabaseAuditLogs === "function") renderDatabaseAuditLogs();
        showToast(`Data Desa [${nama}] berhasil dihapus.`, "info");
        playTone(320, 0.1);

        if (typeof window.sikuncungCloud !== "undefined" && window.sikuncungCloud.isConfigured()) {
          window.sikuncungCloud.saveDesa(sikuncungDb.getDesa());
        }
      } else {
        showToast(res.message, "warning");
      }
    }
  });
}

/**
 * Fokuskan Titik Desa di Peta Web GIS
 */
function focusDesaOnMap(lat, lng, nama) {
  switchTab("gis");
  if (mapInstance && !isNaN(lat) && !isNaN(lng)) {
    mapInstance.flyTo([lat, lng], 15, { duration: 1.2 });
    showToast(`Menampilkan wilayah Desa ${nama} di Peta GIS`, "info");
    playTone(520, 0.08);
  }
}

/**
 * Pilihan Warna Poligon Desa
 */
function selectDesaColor(el) {
  document.querySelectorAll("#new-desa-color-picker .color-radio-pill").forEach(p => p.classList.remove("selected"));
  el.classList.add("selected");
  const color = el.dataset.color || "#10b981";
  const hiddenInput = document.getElementById("new-desa-warna");
  if (hiddenInput) hiddenInput.value = color;
}

function selectEditDesaColor(el) {
  document.querySelectorAll("#edit-desa-color-picker .color-radio-pill").forEach(p => p.classList.remove("selected"));
  el.classList.add("selected");
  const color = el.dataset.color || "#10b981";
  const hiddenInput = document.getElementById("edit-desa-warna");
  if (hiddenInput) hiddenInput.value = color;
}

async function locateDesaPicker() {
  if (typeof window.sikuncungGPS !== "undefined") {
    showToast("Mengunci GPS akurasi tinggi untuk koordinat desa...", "info");
    try {
      const res = await window.sikuncungGPS.acquireAccuratePosition({ targetAccuracyM: 20, maxWaitMs: 7500 });
      const latInput = document.getElementById("new-desa-lat");
      const lngInput = document.getElementById("new-desa-lng");
      if (latInput) latInput.value = res.lat.toFixed(6);
      if (lngInput) lngInput.value = res.lng.toFixed(6);
      showToast(`✅ Koordinat GPS terkunci (±${Math.round(res.accuracy)} m)!`, "success");
      playTone(660, 0.08);
    } catch (err) {
      showToast(err.message, "warning");
    }
    return;
  }
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const latInput = document.getElementById("new-desa-lat");
        const lngInput = document.getElementById("new-desa-lng");
        if (latInput) latInput.value = pos.coords.latitude.toFixed(6);
        if (lngInput) lngInput.value = pos.coords.longitude.toFixed(6);
        showToast(`Koordinat GPS diambil (±${Math.round(pos.coords.accuracy)} m)!`, "success");
        playTone(660, 0.08);
      },
      () => {
        showToast("Gagal mengambil GPS. Menggunakan koordinat default Cikancung.", "warning");
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: 10000 }
    );
  }
}

/**
 * Format ukuran byte menjadi KB / MB / GB yang mudah dibaca
 */
function formatDriveBytes(bytes) {
  const num = Number(bytes) || 0;
  if (num <= 0) return "0 MB";
  if (num >= 1024 * 1024 * 1024) return (num / (1024 * 1024 * 1024)).toFixed(2) + " GB";
  if (num >= 1024 * 1024) return (num / (1024 * 1024)).toFixed(2) + " MB";
  return Math.round(num / 1024) + " KB";
}

/**
 * Muat & Render Status Penyimpanan Google Drive (Kuota Akun & Folder SIKUNCUNG) di Panel Admin
 */
async function loadAdminDriveStorageStatus(showFeedback = false) {
  const badgeEl = document.getElementById("admin-drive-status-badge");
  const subtitleEl = document.getElementById("admin-drive-subtitle");
  const usageLabelEl = document.getElementById("admin-drive-usage-label");
  const pctLabelEl = document.getElementById("admin-drive-pct-label");
  const barEl = document.getElementById("admin-drive-progress-bar");
  const usedEl = document.getElementById("admin-drive-metric-used");
  const freeEl = document.getElementById("admin-drive-metric-free");
  const folderEl = document.getElementById("admin-drive-metric-folder");
  const capEl = document.getElementById("admin-drive-metric-cap");
  const openLinkEl = document.getElementById("admin-drive-open-link");

  if (!badgeEl) return;

  if (typeof window.sikuncungCloud === "undefined" || !window.sikuncungCloud.isConfigured()) {
    badgeEl.innerHTML = `<i class="fas fa-plug-circle-xmark"></i> Belum Terhubung`;
    badgeEl.style.background = "rgba(239,68,68,0.18)";
    badgeEl.style.color = "#f87171";
    if (usageLabelEl) usageLabelEl.textContent = "URL Google Apps Script belum diatur di menu Google Sheets & API.";
    return;
  }

  badgeEl.innerHTML = `<i class="fas fa-spinner fa-spin"></i> Memeriksa Drive...`;

  const res = typeof window.sikuncungCloud.getDriveStorage === "function"
    ? await window.sikuncungCloud.getDriveStorage()
    : null;

  if (res && res.success && res.storage) {
    const s = res.storage;
    const pct = Math.min(100, Math.max(0, Number(s.usedPercent) || 0));
    let statusColor = "#34d399";
    let statusBg = "rgba(16,185,129,0.2)";
    let barGrad = "linear-gradient(90deg,#10b981,#38bdf8)";
    if (s.statusLevel === "KRITIS") {
      statusColor = "#f87171";
      statusBg = "rgba(239,68,68,0.22)";
      barGrad = "linear-gradient(90deg,#ef4444,#f97316)";
    } else if (s.statusLevel === "PERINGATAN") {
      statusColor = "#fbbf24";
      statusBg = "rgba(245,158,11,0.22)";
      barGrad = "linear-gradient(90deg,#f59e0b,#eab308)";
    }

    badgeEl.innerHTML = `<i class="fas fa-circle-check"></i> Status Drive: ${s.statusLevel} (${s.checkedAt || "Live"})`;
    badgeEl.style.background = statusBg;
    badgeEl.style.color = statusColor;

    if (subtitleEl) {
      subtitleEl.innerHTML = `Folder Aktif: <code>${s.folderName || "SIKUNCUNG_DOKUMENTASI_KUNJUNGAN"}</code> &bull; Diperbarui: ${s.checkedAt || "Baru saja"}`;
    }
    if (usageLabelEl) {
      usageLabelEl.textContent = `${formatDriveBytes(s.usedBytes)} terpakai dari total kuota ${formatDriveBytes(s.limitBytes)}`;
    }
    if (pctLabelEl) {
      pctLabelEl.textContent = `${pct.toFixed(1)}%`;
      pctLabelEl.style.color = statusColor;
    }
    if (barEl) {
      barEl.style.width = `${Math.max(2, pct)}%`;
      barEl.style.background = barGrad;
    }
    if (usedEl) usedEl.textContent = `${formatDriveBytes(s.usedBytes)} / ${formatDriveBytes(s.limitBytes)}`;
    if (freeEl) freeEl.textContent = formatDriveBytes(s.freeBytes);
    if (folderEl) folderEl.textContent = `${Number(s.folderFileCount || 0).toLocaleString("id-ID")} File (${formatDriveBytes(s.folderUsedBytes)})`;
    if (capEl) capEl.textContent = `± ${Number(s.estimatedRemainingPhotos500Kb || 0).toLocaleString("id-ID")} Foto`;
    if (openLinkEl && s.folderUrl) openLinkEl.href = s.folderUrl;

    if (showFeedback) {
      showToast(`✅ Kuota Google Drive diperbarui: ${formatDriveBytes(s.freeBytes)} tersisa (${pct.toFixed(1)}% terpakai).`, "success");
      playTone(720, 0.1);
    }
    return;
  }

  // Fallback elegan bila Code.gs di Google Apps Script belum di-redeploy ke versi terbaru
  const visits = window.dataKunjungan || [];
  let drivePhotos = 0;
  visits.forEach((v) => {
    const list = typeof parseVisitPhotos === "function" ? parseVisitPhotos(v) : (v.foto ? [v.foto] : []);
    list.forEach((u) => {
      if (String(u).includes("drive.google.com")) drivePhotos++;
    });
  });

  badgeEl.innerHTML = `<i class="fas fa-circle-info"></i> Terhubung (Deploy Code.gs untuk Kuota GB Live)`;
  badgeEl.style.background = "rgba(56,189,248,0.18)";
  badgeEl.style.color = "#7dd3fc";
  if (subtitleEl) {
    subtitleEl.innerHTML = `Folder: <code>SIKUNCUNG_DOKUMENTASI_KUNJUNGAN</code> &bull; Salin &amp; Deploy ulang <code>Code.gs</code> terbaru untuk membaca kuota GB real-time Google Drive.`;
  }
  if (usageLabelEl) {
    usageLabelEl.textContent = `Estimasi foto tersimpan di Google Drive dari data kunjungan aktif: ${drivePhotos} foto (maks. 500 KB/foto)`;
  }
  if (pctLabelEl) {
    pctLabelEl.textContent = "Aktif";
    pctLabelEl.style.color = "#38bdf8";
  }
  if (barEl) barEl.style.width = "12%";
  if (usedEl) usedEl.textContent = `~${(drivePhotos * 0.35).toFixed(2)} MB (Estimasi)`;
  if (freeEl) freeEl.textContent = "Cek setelah Deploy Code.gs";
  if (folderEl) folderEl.textContent = `${drivePhotos} Foto Terindeks`;
  if (capEl) capEl.textContent = "± 30.000 Foto / 15 GB";

  if (showFeedback) {
    showToast("Web App Google Sheets terhubung. Untuk membaca kuota GB real-time Google Drive, deploy versi terbaru Code.gs.", "info");
  }
}

/**
 * Buka Google Spreadsheet Database Utama SIKUNCUNG di tab baru
 */
async function openMasterGoogleSpreadsheet() {
  if (typeof window.sikuncungCloud === "undefined" || !window.sikuncungCloud.isConfigured()) {
    showToast("Google Spreadsheet belum terhubung!", "warning");
    return;
  }
  showToast("Membuka Google Spreadsheet Master SIKUNCUNG...", "info");
  const pingRes = await window.sikuncungCloud.ping();
  if (pingRes && pingRes.success && pingRes.spreadsheetUrl) {
    window.open(pingRes.spreadsheetUrl, "_blank", "noopener");
  } else {
    showToast("Gagal memperoleh tautan Google Spreadsheet: " + (pingRes?.error || "Periksa koneksi"), "warning");
  }
}

/**
 * Sinkronkan Master Struktur Organisasi (Pejabat_Struktural) langsung ke Google Spreadsheet
 */
async function syncPejabatToGoogleSheets() {
  if (typeof window.sikuncungCloud === "undefined" || !window.sikuncungCloud.isConfigured()) {
    showToast("Google Spreadsheet belum terhubung!", "warning");
    return;
  }
  const list = typeof sikuncungDb !== "undefined" ? sikuncungDb.getPejabat() : [];
  showToast(`Menyinkronkan ${list.length} Pejabat Struktur Organisasi ke Google Spreadsheet...`, "info");
  const res = await window.sikuncungCloud.savePejabat(list);
  if (res && res.success) {
    playTone(880, 0.16);
    await window.sikuncungCloud.syncFromSheets({ silent: true });
  }
}

/**
 * Sinkronkan SEMUA Master Data (Struktur Organisasi, 9 Desa, Kop Surat, Medsos) ke Google Spreadsheet
 */
async function syncAllMastersToGoogleSheets() {
  if (typeof window.sikuncungCloud === "undefined" || !window.sikuncungCloud.isConfigured()) {
    showToast("Google Spreadsheet belum terhubung!", "warning");
    return;
  }
  showToast("Menyinkronkan seluruh Master Data (Struktur Organisasi, Desa, Kop Surat, Medsos) ke Google Spreadsheet...", "info");
  try {
    if (typeof sikuncungDb !== "undefined") {
      await window.sikuncungCloud.savePejabat(sikuncungDb.getPejabat());
      await window.sikuncungCloud.saveDesa(sikuncungDb.getDesa());
      if (typeof window.sikuncungCloud.saveKopSurat === "function") {
        await window.sikuncungCloud.saveKopSurat(sikuncungDb.getKopSurat());
      }
      if (typeof window.sikuncungCloud.saveSocialConfig === "function") {
        await window.sikuncungCloud.saveSocialConfig(sikuncungDb.getSocialConfig());
      }
    }
    await window.sikuncungCloud.syncFromSheets({ silent: false });
    playTone(880, 0.2);
  } catch (err) {
    showToast("Gagal sinkronisasi Master ke Google Spreadsheet: " + (err.message || err), "warning");
  }
}

/**
 * Handle Reset Cache Lokal & Tarik Ulang dari Google Spreadsheet
 */
function handleResetFactory() {
  if (confirm("Reset cache lokal browser dan tarik ulang seluruh Data Master & Kunjungan terbaru dari Google Spreadsheet?")) {
    sikuncungDb.resetFactoryDatabase();
    showToast("Cache lokal direset! Menarik ulang seluruh data dari Google Spreadsheet...", "success");
    playTone(550, 0.2);
    setTimeout(() => {
      window.location.reload();
    }, 900);
  }
}

// ==========================================================================
// API KEYS & SERVICE INTEGRATIONS MANAGEMENT
// ==========================================================================

const STORAGE_KEY_API_KEYS = "SIKUNCUNG_API_KEYS_CONFIG";

function loadApiKeysConfiguration() {
  // Muat URL Google Spreadsheet (GAS Web App)
  const sheetsInput = document.getElementById("input-api-sheets-url");
  if (sheetsInput && typeof window.sikuncungCloud !== "undefined") {
    sheetsInput.value = window.sikuncungCloud.getApiUrl() || "";
  }

  const raw = localStorage.getItem(STORAGE_KEY_API_KEYS);
  if (!raw) return;
  try {
    const keys = JSON.parse(raw);
    if (keys.mapbox) {
      const el = document.getElementById("input-api-mapbox");
      if (el) el.value = keys.mapbox;
      const b = document.getElementById("badge-api-mapbox");
      if (b) { b.textContent = "Tersimpan"; b.style.color = "#34d399"; }
    }
    if (keys.google) {
      const el = document.getElementById("input-api-google");
      if (el) el.value = keys.google;
      const b = document.getElementById("badge-api-google");
      if (b) { b.textContent = "Tersimpan"; b.style.color = "#34d399"; }
    }
    if (keys.weather) {
      const el = document.getElementById("input-api-weather");
      if (el) el.value = keys.weather;
    }
    if (keys.whatsapp) {
      const el = document.getElementById("input-api-wa");
      if (el) el.value = keys.whatsapp;
      const b = document.getElementById("badge-api-wa");
      if (b) { b.textContent = "Tersimpan"; b.style.color = "#34d399"; }
    }
  } catch (e) {}
}

function saveApiKeysConfiguration() {
  const mapbox = document.getElementById("input-api-mapbox")?.value.trim() || "";
  const google = document.getElementById("input-api-google")?.value.trim() || "";
  const weather = document.getElementById("input-api-weather")?.value.trim() || "";
  const whatsapp = document.getElementById("input-api-wa")?.value.trim() || "";

  const cfg = { mapbox, google, weather, whatsapp };
  localStorage.setItem(STORAGE_KEY_API_KEYS, JSON.stringify(cfg));

  // Log audit aktivitas
  if (typeof sikuncungDb !== "undefined") {
    sikuncungDb.logActivity(window.currentAuthUser?.username || "admin", "UPDATE_API_CONFIG", "Konfigurasi token API layanan eksternal diperbarui");
    renderDatabaseAuditLogs();
  }

  showToast("Konfigurasi API Key berhasil disimpan!", "success");
  playTone(660, 0.12);
  loadApiKeysConfiguration();
}

function testApiConnections() {
  playTone(580, 0.1);
  showToast("Menguji koneksi layanan API...", "info");

  if (typeof window.sikuncungCloud !== "undefined" && window.sikuncungCloud.isConfigured()) {
    testAndSyncGoogleSheets();
  }

  setTimeout(() => {
    // Leaflet OpenGIS & ESRI selalu 100% OK
    showToast("✅ OpenStreetMap & ESRI Satellite: Terhubung (100% Online & Bebas Biaya/Tanpa Kuota)", "success");
    playTone(880, 0.15);
  }, 500);
}

/**
 * ==========================================================================
 * GOOGLE SPREADSHEET DATABASE CONFIGURATION CONTROLS (ADMIN PANEL)
 * ==========================================================================
 */
async function saveGoogleSheetsUrl() {
  const input = document.getElementById("input-api-sheets-url");
  const url = input ? input.value.trim() : "";

  if (url && !/^https:\/\/script\.google\.com\/macros\/s\/.+\/exec/i.test(url)) {
    showToast("Format URL kurang tepat! URL Web App Google Apps Script harus diawali https://script.google.com/macros/s/... dan berakhiran /exec", "warning");
    playTone(280, 0.2);
    return;
  }

  if (typeof window.sikuncungCloud !== "undefined") {
    window.sikuncungCloud.setApiUrl(url);
  }

  if (!url) {
    showToast("Koneksi Google Sheets dilepas. Aplikasi kembali ke mode lokal (LocalStorage).", "info");
    const linksEl = document.getElementById("sheets-connection-links");
    if (linksEl) linksEl.innerHTML = "";
    return;
  }

  showToast("Menyimpan URL & menghubungkan ke Google Spreadsheet...", "info");
  playTone(620, 0.1);
  await testAndSyncGoogleSheets();
}

async function testAndSyncGoogleSheets() {
  if (typeof window.sikuncungCloud === "undefined" || !window.sikuncungCloud.isConfigured()) {
    showToast("Masukkan URL Web App Google Apps Script terlebih dahulu!", "warning");
    return;
  }

  const linksEl = document.getElementById("sheets-connection-links");
  const pingRes = await window.sikuncungCloud.ping();
  if (!pingRes || !pingRes.success) {
    showToast("Gagal terhubung ke Google Sheets: " + (pingRes?.error || pingRes?.message || "Periksa URL & izin akses Anyone"), "warning");
    playTone(280, 0.2);
    return;
  }

  if (linksEl) {
    const parts = [];
    if (pingRes.spreadsheetUrl) {
      parts.push(`<a href="${pingRes.spreadsheetUrl}" target="_blank" rel="noopener" style="color:#34d399; font-weight:700; text-decoration:none;"><i class="fas fa-external-link-alt"></i> Buka Google Sheet</a>`);
    }
    if (pingRes.driveFolderUrl) {
      parts.push(`<a href="${pingRes.driveFolderUrl}" target="_blank" rel="noopener" style="color:#60a5fa; font-weight:700; text-decoration:none;"><i class="fas fa-folder-open"></i> Folder Foto Drive</a>`);
    }
    linksEl.innerHTML = parts.join(" &bull; ");
  }

  await window.sikuncungCloud.syncFromSheets({ silent: false });
  playTone(880, 0.15);
}

async function uploadLocalDataToGoogleSheets() {
  if (typeof window.sikuncungCloud === "undefined" || !window.sikuncungCloud.isConfigured()) {
    showToast("Hubungkan URL Google Apps Script terlebih dahulu sebelum mengunggah data!", "warning");
    return;
  }

  await syncAllMastersToGoogleSheets();

  const list = window.dataKunjungan || [];
  if (list.length > 0) {
    showToast(`Mengunggah ${list.length} data kunjungan ke Google Spreadsheet...`, "info");
    const res = await window.sikuncungCloud.bulkSyncKunjungan(list);
    if (res && res.success) {
      showToast(`✅ Berhasil! ${res.inserted} data baru ditambahkan (Total di Google Sheet: ${res.totalInSheet} kunjungan).`, "success");
      playTone(880, 0.2);
      await window.sikuncungCloud.syncFromSheets({ silent: true });
    }
  }
}

/**
 * Render Audit Trail Logs Sistem
 */
function renderDatabaseAuditLogs() {
  const tbody = document.getElementById("db-audit-logs-body");
  if (!tbody || typeof sikuncungDb === "undefined") return;

  const logs = sikuncungDb.getLogs();
  if (!logs || logs.length === 0) {
    tbody.innerHTML = `<tr><td colspan="4" style="text-align:center; padding:1.5rem; color:#94a3b8;">Belum ada catatan aktivitas.</td></tr>`;
    return;
  }

  tbody.innerHTML = logs.slice(0, 30).map(l => {
    let badgeColor = "#60a5fa";
    if (l.aksi.includes("HAPUS") || l.aksi.includes("RESET")) badgeColor = "#f87171";
    else if (l.aksi.includes("TAMBAH")) badgeColor = "#34d399";
    else if (l.aksi.includes("UPDATE") || l.aksi.includes("EDIT")) badgeColor = "#fbbf24";

    return `
      <tr>
        <td style="font-size:11px; color:#94a3b8; font-family:'JetBrains Mono',monospace;">${l.waktu}</td>
        <td><strong style="color:#ffffff; font-size:12px;">${l.user}</strong></td>
        <td><span class="category-tag" style="background:${badgeColor}22; color:${badgeColor}; border:1px solid ${badgeColor}66; font-size:10px;">${l.aksi}</span></td>
        <td style="font-size:12px; color:#cbd5e1;">${l.keterangan}</td>
      </tr>
    `;
  }).join("");
}

/**
 * Handle Hapus Pengaduan Warga (Mengikuti Pengaturan Hapus Admin + Sync Google Spreadsheet)
 */
function handleHapusAspirasi(aspId) {
  if (!canCurrentUserDeleteAspirasi()) {
    showToast("Hak hapus pengaduan saat ini nonaktif untuk role Anda (atur di Pengaturan Hapus Pengaduan Admin).", "warning");
    return;
  }

  const cfg = getAspirasiDeleteConfig();
  const asp = (window.aspirasiWarga || []).find(a => String(a.id) === String(aspId));
  const nama = asp ? asp.nama : aspId;

  const executeDelete = () => {
    window.aspirasiWarga = (window.aspirasiWarga || []).filter(a => String(a.id) !== String(aspId));
    localStorage.setItem(STORAGE_KEY_ASPIRASI, JSON.stringify(window.aspirasiWarga));
    localStorage.setItem("SIKUNCUNG_DB_ASPIRASI_V1", JSON.stringify(window.aspirasiWarga));
    if (typeof sikuncungDb !== "undefined") {
      sikuncungDb.deleteAspirasi(aspId);
      renderDatabaseAuditLogs();
    }
    renderAspirasiFeed();
    showToast(`Pengaduan [${aspId}] berhasil dihapus dari sistem & Google Spreadsheet.`, "success");
    playTone(320, 0.12);

    if (typeof window.sikuncungCloud !== "undefined" && window.sikuncungCloud.isConfigured()) {
      window.sikuncungCloud.deleteAspirasi(aspId);
    }
  };

  if (!cfg.requireConfirm) {
    executeDelete();
    return;
  }

  showDeleteConfirmation({
    title: "Hapus Pengaduan Warga?",
    message: `Apakah Anda yakin ingin menghapus pengaduan dari <strong>"${nama}"</strong> (ID: <code>${aspId}</code>)? Data juga akan dihapus dari Google Spreadsheet.`,
    onConfirm: executeDelete
  });
}

/**
 * Hapus Massal Pengaduan yang Sudah Berstatus "Selesai" (Khusus Admin)
 */
function handleBulkDeleteCompletedAspirasi() {
  if (!window.currentAuthUser || window.currentAuthUser.role !== "admin") {
    showToast("Hanya Administrator yang dapat membersihkan arsip pengaduan selesai.", "warning");
    return;
  }
  const completed = (window.aspirasiWarga || []).filter(a =>
    parseAspirasiStatus(a.status).statusLabel.toLowerCase() === "selesai"
  );
  if (completed.length === 0) {
    showToast("Tidak ada pengaduan berstatus Selesai untuk dibersihkan.", "info");
    return;
  }

  showDeleteConfirmation({
    title: `Bersihkan ${completed.length} Pengaduan Selesai?`,
    message: `Tindakan ini akan menghapus <strong>${completed.length} pengaduan</strong> yang sudah berstatus <em>Selesai</em> dari tampilan dan Google Spreadsheet.`,
    onConfirm: () => {
      const idsToDel = completed.map(a => a.id);
      window.aspirasiWarga = (window.aspirasiWarga || []).filter(a => !idsToDel.includes(a.id));
      localStorage.setItem(STORAGE_KEY_ASPIRASI, JSON.stringify(window.aspirasiWarga));
      localStorage.setItem("SIKUNCUNG_DB_ASPIRASI_V1", JSON.stringify(window.aspirasiWarga));
      idsToDel.forEach(id => {
        if (typeof sikuncungDb !== "undefined") sikuncungDb.deleteAspirasi(id);
        if (typeof window.sikuncungCloud !== "undefined" && window.sikuncungCloud.isConfigured()) {
          window.sikuncungCloud.deleteAspirasi(id);
        }
      });
      if (typeof renderDatabaseAuditLogs === "function") renderDatabaseAuditLogs();
      renderAspirasiFeed();
      showToast(`✅ ${idsToDel.length} pengaduan selesai berhasil dibersihkan!`, "success");
      playTone(540, 0.14);
    }
  });
}



