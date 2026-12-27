/**
 * ============================================================================
 * SIKUNCUNG v2.6 BEDAS — POWER BACKUP & FULL RESTORE ENGINE (.XLSX MULTI-SHEET)
 * - Mengunduh 1 file Workbook Excel (.xlsx) lengkap berisi SELURUH 9 sheet
 *   persis struktur Google Spreadsheet (tanpa file JSON!):
 *   1. Kunjungan  2. Master_Desa  3. Pejabat_Struktural  4. Master_Kop_Surat
 *   5. Master_Medsos  6. Aspirasi  7. Pengguna  8. Audit_Logs  9. Metadata_Sistem
 * - Power Restore Keseluruhan: membaca file .xlsx hasil backup, menampilkan
 *   pratinjau jumlah data tiap tabel, lalu memulihkan SELURUH data ke aplikasi
 *   DAN langsung menyinkronkannya kembali ke Google Spreadsheet!
 * - Mendukung juga Snapshot Salinan Google Spreadsheet langsung di Google Drive.
 * ============================================================================
 */

(function () {
  let pendingRestorePayload = null;

  function esc(str) {
    if (typeof window.escapeHtml === "function") return window.escapeHtml(str);
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function ensureAdminAccess() {
    if (!window.currentAuthUser || window.currentAuthUser.role !== "admin") {
      if (typeof showToast === "function") {
        showToast("Hanya Administrator yang dapat menjalankan Power Backup / Restore!", "warning");
      }
      return false;
    }
    return true;
  }

  function objectToKeyValueRows(obj) {
    return Object.entries(obj || {}).map(([kunci, nilai]) => ({
      kunci,
      nilai: typeof nilai === "object" ? JSON.stringify(nilai) : String(nilai ?? "")
    }));
  }

  function keyValueRowsToObject(rows) {
    const out = {};
    (rows || []).forEach((r) => {
      const k = String(r.kunci || r.key || "").trim();
      if (!k) return;
      const v = r.nilai ?? r.value ?? "";
      if (k === "tampilkanLogoKanan") {
        out[k] = String(v).toLowerCase() === "true";
      } else {
        out[k] = String(v);
      }
    });
    return out;
  }

  /**
   * 1. DOWNLOAD POWER BACKUP KESELURUHAN (.XLSX MULTI-SHEET)
   */
  async function downloadPowerBackupXlsx() {
    if (!ensureAdminAccess()) return;
    if (typeof XLSX === "undefined") {
      if (typeof showToast === "function") {
        showToast("Pustaka Excel (SheetJS) sedang dimuat atau koneksi offline. Coba muat ulang halaman.", "warning");
      }
      return;
    }

    if (typeof showToast === "function") {
      showToast("⚡ Menarik data terbaru dari Google Spreadsheet & menyusun Power Backup (.xlsx)...", "info");
    }

    // Tarik data paling mutakhir dari Google Spreadsheet terlebih dahulu
    if (typeof window.sikuncungCloud !== "undefined" && window.sikuncungCloud.isConfigured()) {
      try {
        await window.sikuncungCloud.syncFromSheets({ silent: true });
      } catch (e) {
        console.warn("[PowerBackup] Pre-sync warning:", e);
      }
    }

    const kunjungan = (window.dataKunjungan || []).map((k) => ({
      id: k.id || "",
      judul: k.judul || "",
      kategori: k.kategori || "pemerintahan",
      desa: k.desa || "",
      lokasi_detail: k.lokasi_detail || "",
      lat: Number(k.lat) || -6.9922,
      lng: Number(k.lng) || 107.8275,
      tanggal: k.tanggal || "",
      waktu: k.waktu || "",
      rombongan: k.rombongan || "",
      petugas_input: k.petugas_input || "",
      anggaran: Number(k.anggaran) || 0,
      progres_fisik: Number(k.progres_fisik) || 0,
      status: k.status || "selesai",
      deskripsi: k.deskripsi || "",
      tindak_lanjut: k.tindak_lanjut || "",
      foto: typeof serializePhotosForStorage === "function"
        ? serializePhotosForStorage(typeof parseVisitPhotos === "function" ? parseVisitPhotos(k) : [k.foto])
        : (k.foto || ""),
      rating_kepuasan: Number(k.rating_kepuasan) || 5,
      disposisi: k.disposisi || "",
      link_fb: k.link_fb || "",
      link_ig: k.link_ig || ""
    }));

    const desa = (typeof sikuncungDb !== "undefined" ? sikuncungDb.getDesa() : []).map((d) => ({
      id: d.id || "",
      nama: d.nama || "",
      kepalaDesa: d.kepalaDesa || "",
      kantorDesa: d.kantorDesa || "",
      lat: Number(d.lat) || -6.9922,
      lng: Number(d.lng) || 107.8275,
      luasWilayah: d.luasWilayah || "",
      jumlahPenduduk: d.jumlahPenduduk || "",
      jumlahRW: Number(d.jumlahRW) || 0,
      jumlahRT: Number(d.jumlahRT) || 0,
      warna: d.warna || "#10b981",
      polygon: JSON.stringify(d.polygon || [])
    }));

    const pejabat = (typeof sikuncungDb !== "undefined" ? sikuncungDb.getPejabat() : []).map((p) => ({
      id: p.id || "",
      level: Number(p.level) || 3,
      atasan_langsung:
        p.atasan_langsung ||
        (Number(p.level) === 1
          ? "Bupati Bandung"
          : Number(p.level) === 2.5
            ? "Sekretaris Kecamatan (Sekcam)"
            : "Camat Cikancung"),
      jabatan: p.jabatan || "",
      nama: p.nama || "",
      pangkat: p.pangkat || "",
      bidang: p.bidang || "",
      warna: p.warna || "#10b981",
      icon: p.icon || "fa-user-tie",
      avatar: p.avatar || "",
      tupoksi: p.tupoksi || ""
    }));

    const kopSuratObj = typeof sikuncungDb !== "undefined" ? sikuncungDb.getKopSurat() : {};
    const kopRows = objectToKeyValueRows(kopSuratObj);

    const medsosObj = typeof sikuncungDb !== "undefined" ? sikuncungDb.getSocialConfig() : {};
    const medsosRows = objectToKeyValueRows(medsosObj);

    const aspirasi = (window.aspirasiWarga || []).map((a) => ({
      id: a.id || "",
      nama: a.nama || "",
      desa: a.desa || "",
      kategori: a.kategori || "Pemerintahan",
      pesan: a.pesan || "",
      tanggal: a.tanggal || "",
      status: a.status || "Baru"
    }));

    const users = (typeof sikuncungDb !== "undefined" ? sikuncungDb.getUsers() : []).map((u) => ({
      id: u.id || "",
      username: u.username || "",
      nama: u.nama || "",
      role: u.role || "pengguna",
      jabatan: u.jabatan || "",
      avatar: u.avatar || "",
      status: u.status || "aktif",
      lastLogin: u.lastLogin || "-"
    }));

    const logs = (typeof sikuncungDb !== "undefined" ? sikuncungDb.getLogs() : []).slice(0, 100).map((l) => ({
      waktu: l.waktu || "",
      user: l.user || "",
      aksi: l.aksi || "",
      keterangan: l.keterangan || ""
    }));

    const aiDraftsRaw = localStorage.getItem("SIKUNCUNG_AI_REPORT_DRAFTS_V1") || "{}";
    const aspDelCfgRaw = localStorage.getItem("SIKUNCUNG_ASPIRASI_DELETE_CFG_V1") || "{}";
    const metaRows = [
      { kunci: "app", nilai: "SIKUNCUNG_POWER_BACKUP" },
      { kunci: "versi", nilai: "2.6 BEDAS" },
      { kunci: "dibuat_pada", nilai: new Date().toISOString() },
      { kunci: "dibuat_oleh", nilai: window.currentAuthUser?.username || "admin" },
      { kunci: "jumlah_kunjungan", nilai: String(kunjungan.length) },
      { kunci: "jumlah_desa", nilai: String(desa.length) },
      { kunci: "jumlah_pejabat", nilai: String(pejabat.length) },
      { kunci: "jumlah_aspirasi", nilai: String(aspirasi.length) },
      { kunci: "jumlah_pengguna", nilai: String(users.length) },
      { kunci: "ai_report_drafts", nilai: aiDraftsRaw },
      { kunci: "aspirasi_delete_cfg", nilai: aspDelCfgRaw }
    ];

    const wb = XLSX.utils.book_new();
    const appendSheet = (name, rows, fallbackHeaders) => {
      const ws =
        rows.length > 0
          ? XLSX.utils.json_to_sheet(rows)
          : XLSX.utils.aoa_to_sheet([fallbackHeaders]);
      XLSX.utils.book_append_sheet(wb, ws, name);
    };

    appendSheet("Kunjungan", kunjungan, [
      "id", "judul", "kategori", "desa", "lokasi_detail", "lat", "lng", "tanggal", "waktu",
      "rombongan", "petugas_input", "anggaran", "progres_fisik", "status", "deskripsi",
      "tindak_lanjut", "foto", "rating_kepuasan", "disposisi", "link_fb", "link_ig"
    ]);
    appendSheet("Master_Desa", desa, [
      "id", "nama", "kepalaDesa", "kantorDesa", "lat", "lng", "luasWilayah",
      "jumlahPenduduk", "jumlahRW", "jumlahRT", "warna", "polygon"
    ]);
    appendSheet("Pejabat_Struktural", pejabat, [
      "id", "level", "atasan_langsung", "jabatan", "nama", "pangkat", "bidang",
      "warna", "icon", "avatar", "tupoksi"
    ]);
    appendSheet("Master_Kop_Surat", kopRows, ["kunci", "nilai"]);
    appendSheet("Master_Medsos", medsosRows, ["kunci", "nilai"]);
    appendSheet("Aspirasi", aspirasi, ["id", "nama", "desa", "kategori", "pesan", "tanggal", "status"]);
    appendSheet("Pengguna", users, ["id", "username", "nama", "role", "jabatan", "avatar", "status", "lastLogin"]);
    appendSheet("Audit_Logs", logs, ["waktu", "user", "aksi", "keterangan"]);
    appendSheet("Metadata_Sistem", metaRows, ["kunci", "nilai"]);

    const stamp = new Date().toISOString().slice(0, 10);
    const filename = `SIKUNCUNG_POWER_BACKUP_${stamp}.xlsx`;
    XLSX.writeFile(wb, filename);

    if (typeof sikuncungDb !== "undefined") {
      sikuncungDb.logActivity(
        window.currentAuthUser?.username || "admin",
        "POWER_BACKUP",
        `Mengunduh Power Backup Excel lengkap (${filename}): ${kunjungan.length} kunjungan, ${pejabat.length} SOTK, ${desa.length} desa, ${aspirasi.length} aduan.`
      );
      if (typeof renderDatabaseAuditLogs === "function") renderDatabaseAuditLogs();
    }

    if (typeof showToast === "function") {
      showToast(
        `⚡ Power Backup berhasil diunduh (${filename}) — berisi 9 sheet lengkap & siap di-Restore kapan saja!`,
        "success"
      );
    }
    if (typeof playTone === "function") playTone(820, 0.14);
  }

  /**
   * 2. BACA FILE POWER BACKUP (.XLSX) & TAMPILKAN MODAL KONFIRMASI FULL RESTORE
   */
  function triggerPowerRestorePicker() {
    if (!ensureAdminAccess()) return;
    let inp = document.getElementById("input-power-restore-xlsx");
    if (!inp) {
      inp = document.createElement("input");
      inp.type = "file";
      inp.id = "input-power-restore-xlsx";
      inp.accept = ".xlsx,.xls";
      inp.style.display = "none";
      inp.onchange = handlePowerRestoreFileSelected;
      document.body.appendChild(inp);
    }
    inp.value = "";
    inp.click();
  }

  function handlePowerRestoreFileSelected(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    if (typeof XLSX === "undefined") {
      if (typeof showToast === "function") showToast("Pustaka Excel (SheetJS) belum siap.", "warning");
      return;
    }

    const reader = new FileReader();
    reader.onload = function (e) {
      try {
        const data = new Uint8Array(e.target.result);
        const wb = XLSX.read(data, { type: "array" });

        const readSheet = (name) =>
          wb.Sheets[name] ? XLSX.utils.sheet_to_json(wb.Sheets[name], { defval: "" }) : [];

        const rawMeta = keyValueRowsToObject(readSheet("Metadata_Sistem"));
        const rawKunjungan = readSheet("Kunjungan").filter((r) => r.id || r.judul).map((r) => {
          const fotoStr = String(r.foto || "");
          const fotos = typeof parseVisitPhotos === "function" ? parseVisitPhotos(fotoStr) : (fotoStr ? [fotoStr] : []);
          return {
            id: String(r.id || ""),
            judul: String(r.judul || ""),
            kategori: String(r.kategori || "pemerintahan"),
            desa: String(r.desa || "Cikancung"),
            lokasi_detail: String(r.lokasi_detail || ""),
            lat: parseFloat(r.lat) || -6.9922,
            lng: parseFloat(r.lng) || 107.8275,
            tanggal: String(r.tanggal || ""),
            waktu: String(r.waktu || ""),
            rombongan: String(r.rombongan || ""),
            petugas_input: String(r.petugas_input || "Admin"),
            anggaran: Number(r.anggaran) || 0,
            progres_fisik: Number(r.progres_fisik) || 0,
            status: String(r.status || "selesai"),
            deskripsi: String(r.deskripsi || ""),
            tindak_lanjut: String(r.tindak_lanjut || ""),
            foto: fotoStr,
            fotos,
            rating_kepuasan: Number(r.rating_kepuasan) || 5,
            disposisi: String(r.disposisi || ""),
            link_fb: String(r.link_fb || ""),
            link_ig: String(r.link_ig || "")
          };
        });

        const rawDesa = readSheet("Master_Desa").filter((r) => r.id || r.nama).map((r) => {
          let poly = [];
          try {
            poly = typeof r.polygon === "string" && r.polygon.trim().startsWith("[") ? JSON.parse(r.polygon) : [];
          } catch (err) {}
          return {
            id: String(r.id || ""),
            nama: String(r.nama || ""),
            kepalaDesa: String(r.kepalaDesa || ""),
            kantorDesa: String(r.kantorDesa || ""),
            lat: parseFloat(r.lat) || -6.9922,
            lng: parseFloat(r.lng) || 107.8275,
            luasWilayah: String(r.luasWilayah || ""),
            jumlahPenduduk: String(r.jumlahPenduduk || ""),
            jumlahRW: parseInt(r.jumlahRW, 10) || 0,
            jumlahRT: parseInt(r.jumlahRT, 10) || 0,
            warna: String(r.warna || "#10b981"),
            polygon: poly
          };
        });

        const rawPejabat = readSheet("Pejabat_Struktural").filter((r) => r.id || r.jabatan || r.nama).map((r, idx) => ({
          id: String(r.id || `pejabat-${idx}`),
          level: parseFloat(r.level) || 3,
          atasan_langsung: String(r.atasan_langsung || ""),
          jabatan: String(r.jabatan || ""),
          nama: String(r.nama || ""),
          pangkat: String(r.pangkat || ""),
          bidang: String(r.bidang || ""),
          warna: String(r.warna || "#10b981"),
          icon: String(r.icon || "fa-user-tie"),
          avatar: String(r.avatar || ""),
          tupoksi: String(r.tupoksi || "")
        }));

        const rawKop = keyValueRowsToObject(readSheet("Master_Kop_Surat"));
        const rawMedsos = keyValueRowsToObject(readSheet("Master_Medsos"));

        const rawAspirasi = readSheet("Aspirasi").filter((r) => r.id || r.pesan).map((r) => ({
          id: String(r.id || ""),
          nama: String(r.nama || ""),
          desa: String(r.desa || ""),
          kategori: String(r.kategori || "Pemerintahan"),
          pesan: String(r.pesan || ""),
          tanggal: String(r.tanggal || ""),
          status: String(r.status || "Baru")
        }));

        const rawLogs = readSheet("Audit_Logs").filter((r) => r.aksi || r.keterangan).map((r) => ({
          waktu: String(r.waktu || ""),
          user: String(r.user || ""),
          aksi: String(r.aksi || ""),
          keterangan: String(r.keterangan || "")
        }));

        const hasRecognizedSheet =
          wb.Sheets["Kunjungan"] ||
          wb.Sheets["Master_Desa"] ||
          wb.Sheets["Pejabat_Struktural"] ||
          wb.Sheets["Metadata_Sistem"];

        if (!hasRecognizedSheet) {
          if (typeof showToast === "function") {
            showToast("File Excel ini bukan format Power Backup SIKUNCUNG yang valid!", "warning");
          }
          return;
        }

        pendingRestorePayload = {
          filename: file.name,
          meta: rawMeta,
          kunjungan: rawKunjungan,
          desa: rawDesa,
          pejabat: rawPejabat,
          kopSurat: rawKop,
          socialConfig: rawMedsos,
          aspirasi: rawAspirasi,
          logs: rawLogs
        };

        openPowerRestorePreviewModal(pendingRestorePayload);
      } catch (err) {
        console.error("[PowerRestore] Parse error:", err);
        if (typeof showToast === "function") {
          showToast("Gagal membaca file Power Backup Excel: " + err.message, "warning");
        }
      }
    };
    reader.readAsArrayBuffer(file);
  }

  function openPowerRestorePreviewModal(payload) {
    let modal = document.getElementById("sikuncung-power-restore-modal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "sikuncung-power-restore-modal";
      modal.className = "modal-overlay";
      modal.style.zIndex = "10700";
      document.body.appendChild(modal);
    }

    const dibuatPada = payload.meta?.dibuat_pada
      ? new Date(payload.meta.dibuat_pada).toLocaleString("id-ID")
      : "-";

    modal.innerHTML = `
      <div class="modal-dialog-bedas" style="max-width:600px; width:94%;">
        <div class="modal-header-bedas">
          <div style="display:flex; align-items:center; gap:0.65rem;">
            <span style="width:36px; height:36px; border-radius:10px; background:linear-gradient(135deg,#f59e0b,#ef4444); display:inline-flex; align-items:center; justify-content:center; color:#fff;">
              <i class="fas fa-bolt"></i>
            </span>
            <div>
              <h3 style="margin:0; font-size:1rem; color:#ffffff;">Konfirmasi Power Restore Keseluruhan</h3>
              <div style="font-size:0.74rem; color:#94a3b8;">${esc(payload.filename)} &bull; Dibuat: ${esc(dibuatPada)}</div>
            </div>
          </div>
          <button type="button" class="btn-modal-close" onclick="closePowerRestoreModal()">
            <i class="fas fa-times"></i>
          </button>
        </div>

        <div class="modal-body-bedas" style="padding:1.15rem; display:flex; flex-direction:column; gap:0.9rem;">
          <p style="font-size:0.8rem; color:#cbd5e1; margin:0; line-height:1.5;">
            File Power Backup valid! Data berikut akan dipulihkan secara <strong>menyeluruh</strong> ke aplikasi SIKUNCUNG dan langsung disinkronkan ke <strong>Google Spreadsheet</strong>:
          </p>

          <div style="display:grid; grid-template-columns:repeat(2, 1fr); gap:0.6rem;">
            <div style="background:rgba(15,23,42,0.6); border:1px solid rgba(52,211,153,0.3); border-radius:10px; padding:0.65rem;">
              <div style="font-size:0.7rem; color:#94a3b8;">Data Kunjungan</div>
              <div style="font-size:1.1rem; font-weight:800; color:#34d399;">${payload.kunjungan.length} Kegiatan</div>
            </div>
            <div style="background:rgba(15,23,42,0.6); border:1px solid rgba(251,191,36,0.3); border-radius:10px; padding:0.65rem;">
              <div style="font-size:0.7rem; color:#94a3b8;">Struktur Organisasi (SOTK)</div>
              <div style="font-size:1.1rem; font-weight:800; color:#fbbf24;">${payload.pejabat.length} Pejabat</div>
            </div>
            <div style="background:rgba(15,23,42,0.6); border:1px solid rgba(56,189,248,0.3); border-radius:10px; padding:0.65rem;">
              <div style="font-size:0.7rem; color:#94a3b8;">Master Wilayah Desa</div>
              <div style="font-size:1.1rem; font-weight:800; color:#38bdf8;">${payload.desa.length} Desa</div>
            </div>
            <div style="background:rgba(15,23,42,0.6); border:1px solid rgba(244,114,182,0.3); border-radius:10px; padding:0.65rem;">
              <div style="font-size:0.7rem; color:#94a3b8;">Pengaduan / Aspirasi Warga</div>
              <div style="font-size:1.1rem; font-weight:800; color:#f472b6;">${payload.aspirasi.length} Aduan</div>
            </div>
          </div>

          <div style="font-size:0.76rem; color:#cbd5e1; background:rgba(16,185,129,0.08); border:1px solid rgba(16,185,129,0.28); border-radius:10px; padding:0.65rem 0.85rem;">
            <i class="fas fa-check-circle" style="color:#34d399;"></i>
            Turut memulihkan: <strong>Master Kop Surat &amp; Logo</strong> (${Object.keys(payload.kopSurat).length} item),
            <strong>Master Medsos FB/IG/WAG</strong> (${Object.keys(payload.socialConfig).length} item),
            serta <strong>Draft Laporan AI &amp; Audit Logs</strong>.
          </div>

          <div style="display:flex; justify-content:flex-end; gap:0.6rem; margin-top:0.35rem;">
            <button type="button" class="btn-secondary" onclick="closePowerRestoreModal()">Batal</button>
            <button type="button" id="btn-execute-power-restore" class="btn-primary-bedas" onclick="executePowerRestoreNow()"
              style="background:linear-gradient(135deg,#059669,#10b981);">
              <i class="fas fa-bolt"></i> Jalankan Power Restore Keseluruhan
            </button>
          </div>
        </div>
      </div>
    `;

    modal.classList.add("active");
    if (typeof playTone === "function") playTone(600, 0.08);
  }

  function closePowerRestoreModal() {
    const modal = document.getElementById("sikuncung-power-restore-modal");
    if (modal) modal.classList.remove("active");
  }

  /**
   * 3. EKSEKUSI POWER RESTORE KESELURUHAN (APLIKASI + GOOGLE SPREADSHEET)
   */
  async function executePowerRestoreNow() {
    if (!pendingRestorePayload) return;
    const p = pendingRestorePayload;
    const btn = document.getElementById("btn-execute-power-restore");
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = `<i class="fas fa-spinner fa-spin"></i> Memulihkan seluruh data...`;
    }

    try {
      // 1. Pulihkan ke memori & cache aplikasi
      window.dataKunjungan = p.kunjungan || [];
      if (typeof saveStateToLocalStorage === "function") saveStateToLocalStorage();

      if (typeof sikuncungDb !== "undefined") {
        if (p.desa.length > 0) sikuncungDb.saveDesa(p.desa);
        if (p.pejabat.length > 0) sikuncungDb.savePejabat(p.pejabat);
        if (Object.keys(p.kopSurat).length > 0) sikuncungDb.saveKopSurat(p.kopSurat);
        if (Object.keys(p.socialConfig).length > 0) sikuncungDb.saveSocialConfig(p.socialConfig);

        // Pulihkan link FB/IG per kunjungan
        p.kunjungan.forEach((k) => {
          if ((k.link_fb || k.link_ig) && typeof sikuncungDb.saveVisitSocialLinks === "function") {
            sikuncungDb.saveVisitSocialLinks(k.id, { fb: k.link_fb, ig: k.link_ig });
          }
        });
      }

      if (Array.isArray(p.aspirasi)) {
        window.aspirasiWarga = p.aspirasi;
        localStorage.setItem("SIKUNCUNG_ASPIRASI_V1", JSON.stringify(p.aspirasi));
        localStorage.setItem("SIKUNCUNG_DB_ASPIRASI_V1", JSON.stringify(p.aspirasi));
      }

      if (p.meta?.ai_report_drafts && p.meta.ai_report_drafts.startsWith("{")) {
        localStorage.setItem("SIKUNCUNG_AI_REPORT_DRAFTS_V1", p.meta.ai_report_drafts);
      }
      if (p.meta?.aspirasi_delete_cfg && p.meta.aspirasi_delete_cfg.startsWith("{")) {
        localStorage.setItem("SIKUNCUNG_ASPIRASI_DELETE_CFG_V1", p.meta.aspirasi_delete_cfg);
      }

      // 2. Pulihkan langsung ke Google Spreadsheet Cloud!
      let cloudMsg = "Dipulihkan lokal.";
      if (typeof window.sikuncungCloud !== "undefined" && window.sikuncungCloud.isConfigured()) {
        if (typeof window.sikuncungCloud.restoreFullBackup === "function") {
          const cloudRes = await window.sikuncungCloud.restoreFullBackup({
            kunjungan: p.kunjungan,
            desa: p.desa,
            pejabat: p.pejabat,
            kopSurat: p.kopSurat,
            socialConfig: p.socialConfig,
            aspirasi: p.aspirasi
          });
          if (cloudRes && cloudRes.success) {
            cloudMsg = "Seluruh tabel juga berhasil dipulihkan ke Google Spreadsheet!";
          } else {
            // Fallback per-endpoint agar tetap tersinkron meski Code.gs versi sebelumnya
            if (p.desa.length > 0) await window.sikuncungCloud.saveDesa(p.desa);
            if (p.pejabat.length > 0) await window.sikuncungCloud.savePejabat(p.pejabat);
            if (p.kunjungan.length > 0) await window.sikuncungCloud.bulkSyncKunjungan(p.kunjungan);
            cloudMsg = "Data utama & master berhasil disinkronkan ke Google Spreadsheet!";
          }
        }
      }

      if (typeof sikuncungDb !== "undefined") {
        sikuncungDb.logActivity(
          window.currentAuthUser?.username || "admin",
          "POWER_RESTORE",
          `Power Restore keseluruhan dari ${p.filename} (${p.kunjungan.length} kunjungan, ${p.pejabat.length} SOTK, ${p.desa.length} desa, ${p.aspirasi.length} aduan).`
        );
      }

      // Refresh semua komponen UI
      if (typeof renderVisitMarkers === "function") renderVisitMarkers();
      if (typeof renderVillagePolygons === "function") renderVillagePolygons();
      if (typeof initDashboard === "function") initDashboard();
      if (typeof renderDataTable === "function") renderDataTable();
      if (typeof renderAspirasiFeed === "function") renderAspirasiFeed();
      if (typeof renderDatabaseDesaTable === "function") renderDatabaseDesaTable();
      if (typeof renderDatabasePejabatTable === "function") renderDatabasePejabatTable();
      if (typeof renderProfilPejabatDanStruktur === "function") renderProfilPejabatDanStruktur();
      if (typeof renderMasterKopSuratUI === "function") renderMasterKopSuratUI();
      if (typeof renderMasterSocialUI === "function") renderMasterSocialUI();
      if (typeof renderDatabaseAuditLogs === "function") renderDatabaseAuditLogs();

      closePowerRestoreModal();
      pendingRestorePayload = null;
      if (typeof showToast === "function") {
        showToast(`✅ Power Restore Keseluruhan BERHASIL! ${cloudMsg}`, "success");
      }
      if (typeof playTone === "function") playTone(880, 0.22, "triangle");
    } catch (err) {
      console.error("[PowerRestore] Execute error:", err);
      if (typeof showToast === "function") {
        showToast("Gagal menjalankan Power Restore: " + (err.message || err), "warning");
      }
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = `<i class="fas fa-bolt"></i> Jalankan Power Restore Keseluruhan`;
      }
    }
  }

  /**
   * 4. BUAT SNAPSHOT SALINAN SPREADSHEET LANGSUNG DI GOOGLE DRIVE (OPSIONAL 1 KLIK)
   */
  async function createCloudDriveSnapshot() {
    if (!ensureAdminAccess()) return;
    if (typeof window.sikuncungCloud === "undefined" || !window.sikuncungCloud.isConfigured()) {
      if (typeof showToast === "function") showToast("Google Spreadsheet belum terhubung!", "warning");
      return;
    }
    if (typeof showToast === "function") {
      showToast("☁️ Membuat salinan arsip Google Spreadsheet di Google Drive...", "info");
    }
    const res =
      typeof window.sikuncungCloud.createDriveSnapshot === "function"
        ? await window.sikuncungCloud.createDriveSnapshot()
        : null;
    if (res && res.success && res.snapshotUrl) {
      if (typeof showToast === "function") {
        showToast(`✅ Snapshot Google Drive tersimpan: ${res.snapshotName}`, "success");
      }
      window.open(res.snapshotUrl, "_blank", "noopener");
    } else if (typeof showToast === "function") {
      showToast("Untuk membuat Snapshot langsung di Drive, pastikan Code.gs terbaru sudah di-Deploy (atau gunakan Download Power Backup .xlsx).", "info");
    }
  }

  window.sikuncungPowerBackup = {
    downloadPowerBackupXlsx,
    triggerPowerRestorePicker,
    closePowerRestoreModal,
    executePowerRestoreNow,
    createCloudDriveSnapshot
  };

  window.downloadPowerBackupXlsx = downloadPowerBackupXlsx;
  window.triggerPowerRestorePicker = triggerPowerRestorePicker;
  window.closePowerRestoreModal = closePowerRestoreModal;
  window.executePowerRestoreNow = executePowerRestoreNow;
  window.createCloudDriveSnapshot = createCloudDriveSnapshot;
})();
