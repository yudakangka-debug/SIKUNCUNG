/**
 * ============================================================================
 * SIKUNCUNG v2.6 BEDAS — Animated Staff PROBIS (Proses Bisnis) Engine
 * - Alur Proses Bisnis (PROBIS) khusus untuk setiap akun/role staf:
 *   1. Camat Cikancung (Pimpinan Eksekutif)
 *   2. Administrator Kecamatan (Master Data & Keamanan)
 *   3. Kepala Seksi / Kasi Bidang (Tindak Lanjut & Laporan AI)
 *   4. Kasi Trantibum (Siaga Ketenteraman & Ketertiban Umum)
 *   5. Petugas Monev / Surveyor Lapangan
 *   6. Perangkat Kecamatan / Pemerintah Desa
 * - Dilengkapi animasi aliran cahaya, auto-play simulasi interaktif,
 *   rincian Input -> Proses -> Output, dan tombol eksekusi langsung!
 * ============================================================================
 */

(function () {
  const PROBIS_BY_ROLE = {
    camat: {
      key: "camat",
      label: "Camat Cikancung",
      subtitle: "Pimpinan Eksekutif • Pengawasan 9 Desa, Disposisi & Persetujuan Laporan",
      accent: "#fbbf24",
      icon: "fa-crown",
      sla: "Respon Disposisi ≤ 1 Hari Kerja",
      steps: [
        {
          no: 1,
          title: "Pantau Dashboard & GIS",
          shortTitle: "Dashboard & GIS",
          icon: "fa-chart-pie",
          color: "#38bdf8",
          input: "Data kunjungan real-time & statistik pengunjung 9 Desa",
          proses: "Meninjau capaian 5 Pilar, serapan anggaran, peta sebaran lokasi, dan tren kegiatan.",
          output: "Pemetaan prioritas wilayah Kecamatan Cikancung",
          actionTab: "dashboard",
          actionLabel: "Buka Dashboard Eksekutif"
        },
        {
          no: 2,
          title: "Telaah Temuan & Foto",
          shortTitle: "Telaah Laporan",
          icon: "fa-images",
          color: "#10b981",
          input: "Laporan lapangan, koordinat GPS & galeri multi-foto (≤ 500 KB)",
          proses: "Memverifikasi kesesuaian progres fisik, kualitas pekerjaan, dan bukti dokumentasi lapangan.",
          output: "Hasil verifikasi pimpinan terhadap kegiatan seksi",
          actionTab: "data",
          actionLabel: "Buka Data Kunjungan"
        },
        {
          no: 3,
          title: "Beri Disposisi Pimpinan",
          shortTitle: "Disposisi Camat",
          icon: "fa-signature",
          color: "#fbbf24",
          input: "Catatan rekomendasi & kendala teknis dari Kasi/Surveyor",
          proses: "Menuliskan arahan atau instruksi langsung pada lembar disposisi kegiatan di SIKUNCUNG.",
          output: "Arahan resmi tersimpan di Google Spreadsheet",
          actionTab: "data",
          actionLabel: "Isi Disposisi Kegiatan"
        },
        {
          no: 4,
          title: "Monitor Aduan Urgent",
          shortTitle: "Aduan Urgent",
          icon: "fa-bell",
          color: "#ef4444",
          input: "Notifikasi pengaduan warga berprioritas URGENT / TINGGI",
          proses: "Memastikan Kasi bidang terkait segera menindaklanjuti keluhan darurat masyarakat.",
          output: "Pengawasan respons cepat pelayanan publik",
          actionTab: "aspirasi",
          actionLabel: "Lihat Pengaduan Warga"
        },
        {
          no: 5,
          title: "TTD Mengetahui & Rekap A4",
          shortTitle: "TTD Mengetahui",
          icon: "fa-file-pdf",
          color: "#a78bfa",
          input: "Draf laporan kegiatan Kasi & rekapitulasi 5 Pilar",
          proses: "Meninjau & mengesahkan cetakan Laporan Kegiatan Resmi A4 (Mengetahui Camat Cikancung).",
          output: "Dokumen resmi akuntabilitas kinerja kecamatan",
          actionFn: "cetakLaporanResmi",
          actionLabel: "Cetak Rekap Resmi A4"
        }
      ]
    },

    admin: {
      key: "admin",
      label: "Administrator",
      subtitle: "Pengendali Sistem • Master Google Sheets, Kuota Drive, Keamanan & Power Backup",
      accent: "#34d399",
      icon: "fa-shield-halved",
      sla: "Uptime & Integritas Data 100%",
      steps: [
        {
          no: 1,
          title: "Kelola Akun & RBAC Staf",
          shortTitle: "Akun & RBAC",
          icon: "fa-users-gear",
          color: "#38bdf8",
          input: "Usulan penugasan akun Camat, Kasi, Trantibum & Staf",
          proses: "Menambah, memperbarui role, atau menonaktifkan akun staf serta memantau audit keamanan.",
          output: "Akses staf terkendali sesuai prinsip Least Privilege",
          actionTab: "database",
          actionSubtab: "users",
          actionLabel: "Kelola Pengguna"
        },
        {
          no: 2,
          title: "Kelola Master Spreadsheet",
          shortTitle: "Master Sheets",
          icon: "fa-sitemap",
          color: "#fbbf24",
          input: "Perubahan pejabat SOTK, data 9 Desa, Kop Surat + Logo & Medsos",
          proses: "Memperbarui Master Struktur Organisasi, 9 Desa, Kop Surat & akun FB/IG/WAG langsung ke Google Sheets.",
          output: "Seluruh master tersinkron real-time lintas perangkat",
          actionTab: "database",
          actionSubtab: "pejabat",
          actionLabel: "Kelola Struktur & Master"
        },
        {
          no: 3,
          title: "Monitor Google Drive & Log",
          shortTitle: "Drive & Audit",
          icon: "fa-hard-drive",
          color: "#10b981",
          input: "Penggunaan kuota Google Drive & jejak aktivitas Audit Log",
          proses: "Memeriksa sisa kapasitas GB Drive, jumlah file foto, serta memeriksa riwayat perubahan data.",
          output: "Penyimpanan cloud aman & operasional teraudit",
          actionTab: "database",
          actionSubtab: "audit",
          actionLabel: "Cek Drive & Audit Log"
        },
        {
          no: 4,
          title: "Moderasi Data & Pengaduan",
          shortTitle: "Moderasi Data",
          icon: "fa-sliders",
          color: "#f472b6",
          input: "Data kunjungan duplikat atau pengaturan hapus pengaduan warga",
          proses: "Melakukan validasi/edit/hapus kunjungan maupun mengatur kebijakan penghapusan aduan.",
          output: "Database Google Spreadsheet bersih & akurat",
          actionTab: "data",
          actionLabel: "Kelola Data Kunjungan"
        },
        {
          no: 5,
          title: "Power Backup & Restore",
          shortTitle: "Power Backup",
          icon: "fa-bolt",
          color: "#a78bfa",
          input: "Seluruh 9 sheet aktif di Google Spreadsheet",
          proses: "Mengunduh arsip Power Backup (.xlsx) secara berkala atau menjalankan Power Restore keseluruhan.",
          output: "Arsip cadangan offline & kesiapan pemulihan bencana",
          actionFn: "downloadPowerBackupXlsx",
          actionLabel: "Jalankan Power Backup (.xlsx)"
        }
      ]
    },

    kasi: {
      key: "kasi",
      label: "Kepala Seksi (Kasi)",
      subtitle: "Penanggung Jawab Bidang • Tindak Lanjut Aduan, Monev Lapangan & Laporan AI",
      accent: "#38bdf8",
      icon: "fa-user-tie",
      sla: "Tindak Lanjut Aduan ≤ 2×24 Jam",
      steps: [
        {
          no: 1,
          title: "Cek Notifikasi Aduan Warga",
          shortTitle: "Cek Aduan",
          icon: "fa-bell",
          color: "#f59e0b",
          input: "Laporan warga baru dengan skala prioritas (Urgent / Tinggi / Sedang)",
          proses: "Memilah pengaduan masyarakat yang masuk sesuai kewenangan seksi bidang masing-masing.",
          output: "Daftar prioritas peninjauan lapangan seksi",
          actionTab: "aspirasi",
          actionLabel: "Buka Pengaduan Warga"
        },
        {
          no: 2,
          title: "Monev & Input GPS + Foto",
          shortTitle: "Input Lapangan",
          icon: "fa-location-crosshairs",
          color: "#10b981",
          input: "Kunjungan lapangan di 9 Desa Cikancung",
          proses: "Merekam titik GPS presisi, anggaran, progres fisik, serta unggah multi-foto (otomatis ≤ 500 KB).",
          output: "Data kunjungan terpetakan di GIS & tersimpan di Sheets",
          actionTab: "input",
          actionLabel: "Input Kunjungan Baru"
        },
        {
          no: 3,
          title: "Update Tindak Lanjut Aduan",
          shortTitle: "Tindak Lanjut",
          icon: "fa-clipboard-check",
          color: "#38bdf8",
          input: "Hasil penanganan lapangan terhadap laporan warga",
          proses: "Memperbarui status pengaduan warga (Diproses → Selesai) agar langsung tampil di Portal Warga.",
          output: "Transparansi penyelesaian aduan bagi masyarakat",
          actionTab: "aspirasi",
          actionLabel: "Tindaklanjuti Aduan"
        },
        {
          no: 4,
          title: "Susun Laporan AI & Koreksi",
          shortTitle: "Laporan AI (A4)",
          icon: "fa-wand-magic-sparkles",
          color: "#a78bfa",
          input: "Data kunjungan & catatan lapangan seksi",
          proses: "Menggunakan AI penyusun laporan Tata Naskah Dinas, mengoreksi narasi, & TTD Penanggung Jawab Kasi.",
          output: "Laporan Kegiatan A4 siap ditandatangani Mengetahui Camat",
          actionTab: "data",
          actionLabel: "Susun Laporan AI"
        },
        {
          no: 5,
          title: "Publikasi ke WAG, FB & IG",
          shortTitle: "Share WAG/Medsos",
          icon: "fa-share-nodes",
          color: "#25d366",
          input: "Kegiatan terverifikasi + Poster otomatis 1080×1080",
          proses: "Mengirim ringkasan resmi ke WAG Kecamatan/Desa serta mempublikasikan ke Facebook & Instagram.",
          output: "Diseminasi informasi kinerja kecamatan ke publik",
          actionTab: "data",
          actionLabel: "Bagikan Kegiatan"
        }
      ]
    },

    trantibum: {
      key: "trantibum",
      label: "Kasi Trantibum",
      subtitle: "Seksi Ketenteraman & Ketertiban Umum • Siaga Darurat, Patroli & Linmas",
      accent: "#ef4444",
      icon: "fa-shield-virus",
      sla: "Respon Cepat Darurat ≤ 2 Jam",
      steps: [
        {
          no: 1,
          title: "Deteksi Alert Darurat",
          shortTitle: "Alert Darurat",
          icon: "fa-triangle-exclamation",
          color: "#ef4444",
          input: "Pengaduan bertanda URGENT (banjir, longsor, ketertiban, rawan)",
          proses: "Menerima notifikasi bunyi/banner darurat dan memverifikasi lokasi kejadian bersama desa.",
          output: "Mobilisasi cepat tim Trantibum & Satlinmas",
          actionTab: "aspirasi",
          actionLabel: "Cek Aduan Darurat"
        },
        {
          no: 2,
          title: "Patroli & Kunci GPS Lokasi",
          shortTitle: "Patroli & GPS",
          icon: "fa-map-location-dot",
          color: "#f59e0b",
          input: "Giat patroli wilayah, pengawasan Perda, atau penanganan kejadian",
          proses: "Menginput kegiatan Pilar Trantibum lengkap dengan titik koordinat GPS akurat di peta GIS.",
          output: "Peta kerawanan & rekam jejak patroli 9 Desa",
          actionTab: "input",
          actionLabel: "Input Giat Trantibum"
        },
        {
          no: 3,
          title: "Dokumentasi Multi-Foto",
          shortTitle: "Foto Bukti",
          icon: "fa-camera",
          color: "#10b981",
          input: "Foto situasi lapangan sebelum & sesudah penanganan",
          proses: "Mengunggah hingga 6 foto sekaligus (kompres otomatis ≤ 500 KB) tersimpan aman di Google Drive.",
          output: "Bukti visual penanganan lapangan terarsip",
          actionTab: "input",
          actionLabel: "Upload Dokumentasi"
        },
        {
          no: 4,
          title: "Tuntaskan Aduan & Laporan AI",
          shortTitle: "Laporan AI",
          icon: "fa-file-signature",
          color: "#38bdf8",
          input: "Hasil penanganan lapangan & koordinasi Forkopimcam",
          proses: "Menandai pengaduan selesai dan menyusun laporan kegiatan A4 (Penanggung Jawab Kasi Trantibum).",
          output: "Laporan resmi situasi kondusif kepada Camat",
          actionTab: "data",
          actionLabel: "Cetak Laporan Trantibum"
        },
        {
          no: 5,
          title: "Laporan Cepat ke WAG",
          shortTitle: "Lapor WAG",
          icon: "fa-whatsapp",
          color: "#25d366",
          input: "Ringkasan situasi lapangan + link GPS Google Maps",
          proses: "Mengirim laporan cepat 1-klik ke WAG Pimpinan/Kecamatan serta publikasi edukasi di FB & IG.",
          output: "Koordinasi cepat pimpinan & rasa aman warga",
          actionTab: "data",
          actionLabel: "Kirim ke WAG"
        }
      ]
    },

    petugas: {
      key: "petugas",
      label: "Petugas Monev / Staf",
      subtitle: "Surveyor & Pelaksana Lapangan • Input Kunjungan, Foto Progres & Draf Laporan",
      accent: "#10b981",
      icon: "fa-helmet-safety",
      sla: "Input Lapangan Hari H (Real-Time)",
      steps: [
        {
          no: 1,
          title: "Cek Peta & Sasaran 9 Desa",
          shortTitle: "Cek Sasaran",
          icon: "fa-map",
          color: "#38bdf8",
          input: "Jadwal kunjungan kerja & titik proyek/layanan di 9 Desa",
          proses: "Melihat lokasi sasaran di Peta Web GIS dan merencanakan rute kunjungan lapangan.",
          output: "Kesiapan jadwal & navigasi rute lapangan",
          actionTab: "gis",
          actionLabel: "Buka Peta Web GIS"
        },
        {
          no: 2,
          title: "Input Data & GPS Presisi",
          shortTitle: "Input & GPS",
          icon: "fa-crosshairs",
          color: "#10b981",
          input: "Kondisi fisik, volume, anggaran & persentase progres lapangan",
          proses: "Mengisi formulir kunjungan, mengunci koordinat GPS akurat, serta menggunakan AI bantu deskripsi.",
          output: "Data lapangan terstruktur masuk Google Spreadsheet",
          actionTab: "input",
          actionLabel: "Input Kunjungan"
        },
        {
          no: 3,
          title: "Upload Multi-Foto ≤ 500 KB",
          shortTitle: "Multi-Foto",
          icon: "fa-images",
          color: "#fbbf24",
          input: "Foto kamera HP / galeri (hingga 6 sudut dokumentasi)",
          proses: "Mengunggah beberapa foto sekaligus; sistem otomatis mengompres ≤ 500 KB & upload ke Google Drive.",
          output: "Galeri dokumentasi ringan & cepat dibuka",
          actionTab: "input",
          actionLabel: "Unggah Foto Kegiatan"
        },
        {
          no: 4,
          title: "Siapkan Draf Laporan AI",
          shortTitle: "Draf Laporan",
          icon: "fa-file-lines",
          color: "#a78bfa",
          input: "Catatan lapangan & progres terbaru",
          proses: "Menyusun & mengoreksi draf laporan kegiatan berbantuan AI untuk diperiksa Kasi Penanggung Jawab.",
          output: "Draf laporan A4 rapi siap diajukan ke Kasi & Camat",
          actionTab: "data",
          actionLabel: "Buka Form Laporan AI"
        },
        {
          no: 5,
          title: "Share Progres ke WAG & Medsos",
          shortTitle: "Share WAG",
          icon: "fa-paper-plane",
          color: "#25d366",
          input: "Poster 1080×1080 & teks siaran kegiatan",
          proses: "Mengirim laporan singkat progres ke WAG tim/kecamatan dan menyiapkan bahan posting FB/IG.",
          output: "Informasi progres lapangan tersampaikan cepat",
          actionTab: "data",
          actionLabel: "Bagikan ke WAG/FB/IG"
        }
      ]
    },

    perangkat: {
      key: "perangkat",
      label: "Perangkat Kecamatan / Desa",
      subtitle: "Monitoring & Koordinasi Wilayah • Pantau GIS, Dashboard, Aduan & Informasi Publik",
      accent: "#60a5fa",
      icon: "fa-building-user",
      sla: "Koordinasi Informasi Lintas Desa",
      steps: [
        {
          no: 1,
          title: "Pantau Peta Web GIS 9 Desa",
          shortTitle: "Pantau GIS",
          icon: "fa-earth-asia",
          color: "#10b981",
          input: "Sebaran titik kunjungan 5 Pilar di 9 Desa Cikancung",
          proses: "Memantau kegiatan pemerintahan, pembangunan, pemberdayaan, sosbud, & trantibum secara spasial.",
          output: "Gambaran menyeluruh aktivitas wilayah desa",
          actionTab: "gis",
          actionLabel: "Buka Peta GIS"
        },
        {
          no: 2,
          title: "Tinjau Dashboard & Trafik",
          shortTitle: "Dashboard",
          icon: "fa-chart-column",
          color: "#38bdf8",
          input: "Grafik capaian, ranking desa, & statistik pengunjung portal",
          proses: "Mengevaluasi tingkat partisipasi dan sebaran program di setiap desa.",
          output: "Bahan rapat koordinasi mingguan kecamatan/desa",
          actionTab: "dashboard",
          actionLabel: "Buka Dashboard"
        },
        {
          no: 3,
          title: "Pantau Aduan Warga (Lihat)",
          shortTitle: "Pantau Aduan",
          icon: "fa-eye",
          color: "#fbbf24",
          input: "Daftar pengaduan masyarakat & status tindak lanjut Kasi",
          proses: "Memantau perkembangan aduan wilayah (mode baca) untuk mendukung koordinasi di tingkat desa.",
          output: "Sinergi informasi antara perangkat desa & Kasi",
          actionTab: "aspirasi",
          actionLabel: "Lihat Daftar Aduan"
        },
        {
          no: 4,
          title: "Cek Struktur & Tupoksi SOTK",
          shortTitle: "Struktur SOTK",
          icon: "fa-sitemap",
          color: "#a78bfa",
          input: "Bagan Struktur Organisasi & Profil Pejabat Kecamatan",
          proses: "Melihat jalur koordinasi Camat, Sekcam, 2 Kasubbag, dan 5 Kasi sesuai bidang tugas.",
          output: "Ketepatan jalur koordinasi surat & layanan",
          actionTab: "profil",
          actionLabel: "Lihat Struktur Organisasi"
        },
        {
          no: 5,
          title: "Teruskan Info ke WAG Warga",
          shortTitle: "Sebar Info",
          icon: "fa-share-nodes",
          color: "#25d366",
          input: "Tautan detail kegiatan & Poster resmi SIKUNCUNG",
          proses: "Membagikan informasi kegiatan resmi kecamatan ke WAG Desa, RT/RW, serta Facebook & Instagram.",
          output: "Keterbukaan informasi publik bagi masyarakat",
          actionTab: "data",
          actionLabel: "Bagikan Info Kegiatan"
        }
      ]
    }
  };

  let activeModalRole = "admin";
  let activeModalStep = 0;
  let modalTimer = null;
  let stripStepIdx = 0;
  let stripTimer = null;
  let isPlayingModal = true;

  function esc(str) {
    if (typeof window.escapeHtml === "function") return window.escapeHtml(str);
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function mapUserRoleToProbisKey(roleStr) {
    const r = String(roleStr || "").toLowerCase();
    if (r === "camat") return "camat";
    if (r === "admin") return "admin";
    if (r === "trantibum") return "trantibum";
    if (r === "kasi") return "kasi";
    if (r === "perangkat" || r === "kades" || r === "kades_cihanyir") return "perangkat";
    if (r === "pengguna" || r === "petugas" || r === "petugas_pembangunan") return "petugas";
    return "perangkat";
  }

  function getCurrentStaffProbis() {
    const u = window.currentAuthUser;
    if (!u || !u.role || u.role === "publik") return null;
    const key = mapUserRoleToProbisKey(u.role);
    return PROBIS_BY_ROLE[key] || PROBIS_BY_ROLE.perangkat;
  }

  /**
   * Render / Update Strip PROBIS Animasi Live di Halaman Utama (Khusus Staf Login)
   */
  function renderStaffProbisStrip() {
    const stripEl = document.getElementById("staff-probis-banner");
    const probisBtnHud = document.getElementById("btn-open-probis-hud");
    const probis = getCurrentStaffProbis();

    if (!probis) {
      if (stripEl) stripEl.style.display = "none";
      if (probisBtnHud) probisBtnHud.style.display = "none";
      stopStripAnimation();
      return;
    }

    if (probisBtnHud) probisBtnHud.style.display = "inline-flex";
    if (!stripEl) return;

    stripEl.style.display = "block";
    const userName = window.currentAuthUser?.nama || probis.label;

    stripEl.innerHTML = `
      <div class="probis-strip-header">
        <div style="display:flex; align-items:center; gap:0.65rem;">
          <span style="width:34px; height:34px; border-radius:10px; background:${probis.accent}24; border:1px solid ${probis.accent}88; display:inline-flex; align-items:center; justify-content:center; color:${probis.accent}; font-size:0.95rem;">
            <i class="fas ${probis.icon}"></i>
          </span>
          <div>
            <div style="font-family:var(--font-heading); font-size:0.88rem; font-weight:800; color:#ffffff; display:flex; align-items:center; gap:7px; flex-wrap:wrap;">
              <span>PROBIS Aktif: ${esc(probis.label)}</span>
              <span style="font-size:10px; padding:2px 8px; border-radius:999px; background:rgba(16,185,129,0.2); color:#34d399; font-weight:700;">
                <i class="fas fa-circle" style="font-size:6px; vertical-align:middle;"></i> ${esc(probis.sla)}
              </span>
            </div>
            <div style="font-size:0.72rem; color:#94a3b8;">
              Halo <strong>${esc(userName)}</strong> — klik langkah di bawah untuk langsung eksekusi atau putar animasi lengkapnya.
            </div>
          </div>
        </div>
        <div style="display:flex; gap:0.45rem; flex-wrap:wrap;">
          <button type="button" class="btn-primary-bedas" onclick="openStaffProbisModal('${probis.key}')"
            style="font-size:0.74rem; padding:0.42rem 0.85rem;">
            <i class="fas fa-play"></i> Putar Animasi PROBIS
          </button>
          <button type="button" class="btn-table-action" onclick="toggleStaffProbisStripCollapse()"
            title="Sembunyikan/tampilkan strip PROBIS" style="font-size:0.72rem; padding:0.38rem 0.65rem;">
            <i class="fas fa-chevron-up" id="probis-strip-chevron"></i>
          </button>
        </div>
      </div>

      <div id="probis-mini-track-body" class="probis-mini-track">
        ${probis.steps
          .map(
            (st, idx) => `
          <div class="probis-mini-node ${idx === stripStepIdx ? "is-active" : ""}" data-step-idx="${idx}"
            onclick="openStaffProbisModal('${probis.key}', ${idx})">
            <span class="probis-mini-badge" style="background:${st.color};">
              <i class="fas ${st.icon}"></i>
            </span>
            <div style="min-width:0; flex:1;">
              <div style="font-size:9.5px; color:#94a3b8; font-weight:700; text-transform:uppercase;">Langkah ${st.no}</div>
              <div style="font-size:0.74rem; font-weight:700; color:#f8fafc; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${esc(st.shortTitle)}</div>
            </div>
          </div>
        `
          )
          .join("")}
      </div>
    `;

    startStripAnimation();
  }

  function toggleStaffProbisStripCollapse() {
    const body = document.getElementById("probis-mini-track-body");
    const chev = document.getElementById("probis-strip-chevron");
    if (!body) return;
    const isHidden = body.style.display === "none";
    body.style.display = isHidden ? "grid" : "none";
    if (chev) chev.className = isHidden ? "fas fa-chevron-up" : "fas fa-chevron-down";
  }

  function startStripAnimation() {
    stopStripAnimation();
    stripTimer = setInterval(() => {
      const nodes = document.querySelectorAll("#probis-mini-track-body .probis-mini-node");
      if (!nodes || nodes.length === 0) return;
      stripStepIdx = (stripStepIdx + 1) % nodes.length;
      nodes.forEach((n, idx) => n.classList.toggle("is-active", idx === stripStepIdx));
    }, 2400);
  }

  function stopStripAnimation() {
    if (stripTimer) {
      clearInterval(stripTimer);
      stripTimer = null;
    }
  }

  /**
   * Buka Modal Cinema PROBIS Animasi Interaktif
   */
  function openStaffProbisModal(roleKey = null, startStep = 0) {
    const u = window.currentAuthUser;
    const defaultKey = u && u.role && u.role !== "publik" ? mapUserRoleToProbisKey(u.role) : "admin";
    activeModalRole = roleKey && PROBIS_BY_ROLE[roleKey] ? roleKey : defaultKey;
    activeModalStep = Math.max(0, Math.min(4, Number(startStep) || 0));
    isPlayingModal = true;

    let modal = document.getElementById("sikuncung-probis-modal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "sikuncung-probis-modal";
      modal.className = "modal-overlay";
      modal.style.zIndex = "10800";
      document.body.appendChild(modal);
    }

    renderProbisModalContent(modal);
    modal.classList.add("active");
    startModalAutoPlay();
    if (typeof playTone === "function") playTone(620, 0.08);
  }

  function closeStaffProbisModal() {
    stopModalAutoPlay();
    const modal = document.getElementById("sikuncung-probis-modal");
    if (modal) modal.classList.remove("active");
  }

  function renderProbisModalContent(modal) {
    const probis = PROBIS_BY_ROLE[activeModalRole] || PROBIS_BY_ROLE.admin;
    const step = probis.steps[activeModalStep] || probis.steps[0];
    const progressPct = (activeModalStep / Math.max(1, probis.steps.length - 1)) * 100;

    const rolePillsHtml = Object.values(PROBIS_BY_ROLE)
      .map(
        (r) => `
        <button type="button" class="probis-role-pill ${r.key === activeModalRole ? "active" : ""}"
          onclick="switchProbisModalRole('${r.key}')">
          <i class="fas ${r.icon}"></i>
          <span>${esc(r.label)}</span>
        </button>
      `
      )
      .join("");

    const stepsHtml = probis.steps
      .map((st, idx) => {
        const cls = idx === activeModalStep ? "is-active" : idx < activeModalStep ? "is-done" : "";
        return `
          <div class="probis-step-card ${cls}" onclick="selectProbisModalStep(${idx})">
            <div class="probis-step-icon-orb" style="background:${st.color};">
              <i class="fas ${st.icon}"></i>
            </div>
            <div style="flex:1;">
              <div style="font-size:10px; font-weight:800; color:${idx === activeModalStep ? "#7dd3fc" : "#94a3b8"}; text-transform:uppercase; letter-spacing:0.5px;">
                Tahap ${st.no} ${idx < activeModalStep ? "✓" : ""}
              </div>
              <div style="font-size:0.8rem; font-weight:800; color:#ffffff; line-height:1.25; margin-top:2px;">
                ${esc(st.title)}
              </div>
            </div>
          </div>
        `;
      })
      .join("");

    modal.innerHTML = `
      <div class="modal-dialog-bedas" style="max-width:980px; width:96%; max-height:92vh; overflow-y:auto;">
        <div class="modal-header-bedas">
          <div style="display:flex; align-items:center; gap:0.7rem;">
            <span style="width:40px; height:40px; border-radius:11px; background:linear-gradient(135deg,#10b981,#0ea5e9); display:inline-flex; align-items:center; justify-content:center; color:#ffffff; font-size:1.15rem;">
              <i class="fas fa-diagram-project"></i>
            </span>
            <div>
              <h3 style="margin:0; font-size:1.05rem; color:#ffffff;">PROBIS (Proses Bisnis) Interaktif Akun Staf SIKUNCUNG</h3>
              <div style="font-size:0.74rem; color:#94a3b8;">${esc(probis.subtitle)} &bull; <strong style="color:#34d399;">${esc(probis.sla)}</strong></div>
            </div>
          </div>
          <button type="button" class="btn-modal-close" onclick="closeStaffProbisModal()">
            <i class="fas fa-times"></i>
          </button>
        </div>

        <div class="modal-body-bedas" style="padding:1.15rem; display:flex; flex-direction:column; gap:1rem;">
          <!-- Pilih Role Staf -->
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.65rem;">
            <div class="probis-role-pills">${rolePillsHtml}</div>
            <div style="display:flex; gap:0.45rem;">
              <button type="button" id="btn-probis-play-toggle" class="btn-table-action" onclick="toggleProbisModalPlay()"
                style="font-size:0.75rem; color:${isPlayingModal ? "#fbbf24" : "#34d399"}; border-color:${isPlayingModal ? "rgba(251,191,36,0.5)" : "rgba(52,211,153,0.5)"};">
                <i class="fas ${isPlayingModal ? "fa-pause" : "fa-play"}"></i>
                <span>${isPlayingModal ? "Jeda Animasi" : "Putar Otomatis"}</span>
              </button>
              <button type="button" class="btn-table-action" onclick="stepProbisModalNext()" style="font-size:0.75rem; color:#7dd3fc;">
                <span>Lanjut</span> <i class="fas fa-forward-step"></i>
              </button>
            </div>
          </div>

          <!-- Stage Alur Proses Bisnis Beranimasi -->
          <div class="probis-stage-pipeline">
            <div class="probis-pipeline-rail">
              <div class="probis-pipeline-rail-fill" style="width:${progressPct}%;"></div>
              <div class="probis-pipeline-spark"></div>
            </div>
            ${stepsHtml}
          </div>

          <!-- Kartu Spotlight Rincian Input -> Proses -> Output -->
          <div class="probis-spotlight-panel">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.75rem;">
              <div style="display:flex; align-items:center; gap:0.7rem;">
                <span style="width:42px; height:42px; border-radius:12px; background:${step.color}; display:inline-flex; align-items:center; justify-content:center; color:#ffffff; font-size:1.15rem; box-shadow:0 6px 18px ${step.color}66;">
                  <i class="fas ${step.icon}"></i>
                </span>
                <div>
                  <div style="font-size:0.72rem; font-weight:800; color:#7dd3fc; text-transform:uppercase; letter-spacing:0.6px;">
                    ${esc(probis.label)} &bull; Tahap ${step.no} dari ${probis.steps.length}
                  </div>
                  <h4 style="margin:2px 0 0 0; font-size:1.05rem; font-weight:800; color:#ffffff;">
                    ${esc(step.title)}
                  </h4>
                </div>
              </div>
              <button type="button" class="btn-primary-bedas" onclick="executeProbisStepAction()" style="font-size:0.8rem; padding:0.55rem 1.1rem;">
                <i class="fas fa-rocket"></i> ${esc(step.actionLabel || "Buka Menu Ini")}
              </button>
            </div>

            <div class="probis-ipo-grid">
              <div class="probis-ipo-box" style="border-top:2px solid #38bdf8;">
                <div style="font-size:0.7rem; font-weight:800; color:#7dd3fc; text-transform:uppercase; margin-bottom:4px;">
                  <i class="fas fa-right-to-bracket"></i> Input / Masukan
                </div>
                <div style="font-size:0.78rem; color:#e2e8f0; line-height:1.45;">${esc(step.input)}</div>
              </div>
              <div class="probis-ipo-box" style="border-top:2px solid #fbbf24;">
                <div style="font-size:0.7rem; font-weight:800; color:#fde68a; text-transform:uppercase; margin-bottom:4px;">
                  <i class="fas fa-gears"></i> Proses Kerja Staf
                </div>
                <div style="font-size:0.78rem; color:#e2e8f0; line-height:1.45;">${esc(step.proses)}</div>
              </div>
              <div class="probis-ipo-box" style="border-top:2px solid #34d399;">
                <div style="font-size:0.7rem; font-weight:800; color:#6ee7b7; text-transform:uppercase; margin-bottom:4px;">
                  <i class="fas fa-check-double"></i> Output / Keluaran
                </div>
                <div style="font-size:0.78rem; color:#e2e8f0; line-height:1.45;">${esc(step.output)}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function refreshModal() {
    const modal = document.getElementById("sikuncung-probis-modal");
    if (modal && modal.classList.contains("active")) {
      renderProbisModalContent(modal);
    }
  }

  function switchProbisModalRole(roleKey) {
    if (!PROBIS_BY_ROLE[roleKey]) return;
    activeModalRole = roleKey;
    activeModalStep = 0;
    refreshModal();
    if (isPlayingModal) startModalAutoPlay();
    if (typeof playTone === "function") playTone(560, 0.06);
  }

  function selectProbisModalStep(idx) {
    activeModalStep = idx;
    refreshModal();
    if (isPlayingModal) startModalAutoPlay();
    if (typeof playTone === "function") playTone(520 + idx * 55, 0.05);
  }

  function stepProbisModalNext() {
    const probis = PROBIS_BY_ROLE[activeModalRole] || PROBIS_BY_ROLE.admin;
    activeModalStep = (activeModalStep + 1) % probis.steps.length;
    refreshModal();
    if (typeof playTone === "function") playTone(540 + activeModalStep * 50, 0.05);
  }

  function toggleProbisModalPlay() {
    isPlayingModal = !isPlayingModal;
    if (isPlayingModal) startModalAutoPlay();
    else stopModalAutoPlay();
    refreshModal();
  }

  function startModalAutoPlay() {
    stopModalAutoPlay();
    modalTimer = setInterval(() => {
      if (!isPlayingModal) return;
      const probis = PROBIS_BY_ROLE[activeModalRole] || PROBIS_BY_ROLE.admin;
      activeModalStep = (activeModalStep + 1) % probis.steps.length;
      refreshModal();
    }, 3200);
  }

  function stopModalAutoPlay() {
    if (modalTimer) {
      clearInterval(modalTimer);
      modalTimer = null;
    }
  }

  function executeProbisStepAction() {
    const probis = PROBIS_BY_ROLE[activeModalRole] || PROBIS_BY_ROLE.admin;
    const step = probis.steps[activeModalStep];
    if (!step) return;
    closeStaffProbisModal();

    if (step.actionFn && typeof window[step.actionFn] === "function") {
      window[step.actionFn]();
      return;
    }
    if (step.actionTab && typeof switchTab === "function") {
      switchTab(step.actionTab);
      if (step.actionSubtab && typeof switchAdminSubtab === "function") {
        setTimeout(() => switchAdminSubtab(step.actionSubtab), 120);
      }
    }
  }

  window.sikuncungProbis = {
    PROBIS_BY_ROLE,
    renderStaffProbisStrip,
    openStaffProbisModal,
    closeStaffProbisModal,
    switchProbisModalRole,
    selectProbisModalStep,
    stepProbisModalNext,
    toggleProbisModalPlay,
    toggleStaffProbisStripCollapse,
    executeProbisStepAction
  };

  window.openStaffProbisModal = openStaffProbisModal;
  window.closeStaffProbisModal = closeStaffProbisModal;
  window.switchProbisModalRole = switchProbisModalRole;
  window.selectProbisModalStep = selectProbisModalStep;
  window.stepProbisModalNext = stepProbisModalNext;
  window.toggleProbisModalPlay = toggleProbisModalPlay;
  window.toggleStaffProbisStripCollapse = toggleStaffProbisStripCollapse;
  window.executeProbisStepAction = executeProbisStepAction;
})();
