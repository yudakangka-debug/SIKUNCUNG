/**
 * ============================================================================
 * SIKUNCUNG - Google Spreadsheet & Google Drive Cloud Sync Engine
 * Mendukung akses dari GitHub Pages (CORS-safe HTTP API) dan Google Apps Script
 * ============================================================================
 */

(function () {
  const STORAGE_KEY_GAS_URL = "SIKUNCUNG_GAS_API_URL_V1";

  function isGasNative() {
    return (
      typeof google !== "undefined" &&
      typeof google.script !== "undefined" &&
      typeof google.script.run !== "undefined"
    );
  }

  function getConfigDefaultUrl() {
    if (
      typeof window.SIKUNCUNG_CONFIG !== "undefined" &&
      window.SIKUNCUNG_CONFIG &&
      typeof window.SIKUNCUNG_CONFIG.GOOGLE_SCRIPT_URL === "string"
    ) {
      return window.SIKUNCUNG_CONFIG.GOOGLE_SCRIPT_URL.trim();
    }
    return "";
  }

  function getApiUrl() {
    const saved = (localStorage.getItem(STORAGE_KEY_GAS_URL) || "").trim();
    if (saved) return saved;
    return getConfigDefaultUrl();
  }

  function setApiUrl(url) {
    const clean = (url || "").trim();
    if (!clean) {
      localStorage.removeItem(STORAGE_KEY_GAS_URL);
    } else {
      localStorage.setItem(STORAGE_KEY_GAS_URL, clean);
    }
    updateCloudStatusPill(isConfigured() ? "idle" : "offline");
  }

  function isConfigured() {
    if (isGasNative()) return true;
    const url = getApiUrl();
    return /^https?:\/\/.+/i.test(url);
  }

  /**
   * Panggil Backend Google Apps Script (otomatis pilih GAS Native atau HTTP Fetch CORS-safe)
   */
  async function callApi(action, payload = {}, method = "POST") {
    if (isGasNative()) {
      return new Promise((resolve, reject) => {
        const runner = google.script.run
          .withSuccessHandler((res) => resolve(res))
          .withFailureHandler((err) => reject(err));

        if (action === "ping") runner.apiPing();
        else if (action === "getInitialData") runner.apiGetInitialData();
        else if (action === "saveKunjungan") runner.apiSaveKunjungan(payload.data);
        else if (action === "updateKunjungan") runner.apiUpdateKunjungan(payload.id, payload.data);
        else if (action === "deleteKunjungan") runner.apiDeleteKunjungan(payload.id);
        else if (action === "bulkSyncKunjungan") runner.apiBulkSyncKunjungan(payload.data);
        else if (action === "saveDesa") runner.apiSaveDesa(payload.data);
        else if (action === "savePejabat") runner.apiSavePejabat(payload.data);
        else if (action === "saveKopSurat") runner.apiSaveKopSurat(payload.data);
        else if (action === "saveSocialConfig") runner.apiSaveSocialConfig(payload.data);
        else if (action === "getDriveStorage") runner.apiGetDriveStorageStatus();
        else if (action === "restoreFullBackup") runner.apiRestoreFullBackup(payload.data);
        else if (action === "createDriveSnapshot") runner.apiCreateDriveSnapshot();
        else if (action === "saveAspirasi") runner.apiSaveAspirasi(payload.data);
        else if (action === "updateAspirasiStatus") runner.apiUpdateAspirasiStatus(payload.id, payload.status);
        else if (action === "deleteAspirasi") runner.apiDeleteAspirasi(payload.id);
        else if (action === "login") runner.apiLoginUser(payload.username, payload.password);
        else if (action === "addUser") runner.apiAddUser(payload.data);
        else if (action === "updateUser") runner.apiUpdateUser(payload.data);
        else if (action === "deleteUser") runner.apiDeleteUser(payload.id);
        else if (action === "changePassword") runner.apiChangePassword(payload.username, payload.oldPassword, payload.newPassword);
        else reject(new Error("Aksi GAS tidak dikenal: " + action));
      });
    }

    const url = getApiUrl();
    if (!url) {
      return { success: false, offline: true, message: "URL Google Apps Script belum dikonfigurasi." };
    }

    if (method === "GET") {
      const sep = url.includes("?") ? "&" : "?";
      const target = `${url}${sep}action=${encodeURIComponent(action)}&_t=${Date.now()}`;
      const resp = await fetch(target, {
        method: "GET",
        redirect: "follow"
      });
      const text = await resp.text();
      try {
        return JSON.parse(text);
      } catch (e) {
        throw new Error("Respon server bukan JSON valid. Pastikan Web App di-deploy dengan akses 'Anyone (Siapa saja)'.");
      }
    }

    // POST CORS-safe: gunakan text/plain agar browser tidak mengirim preflight OPTIONS ke Google Apps Script
    const resp = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "text/plain;charset=utf-8"
      },
      body: JSON.stringify({ action, ...payload }),
      redirect: "follow"
    });
    const text = await resp.text();
    try {
      return JSON.parse(text);
    } catch (e) {
      throw new Error("Respon POST bukan JSON valid. Pastikan Web App di-deploy dengan akses 'Anyone (Siapa saja)'.");
    }
  }

  /**
   * Indikator Status Cloud Google Sheets di Top HUD Header
   */
  function updateCloudStatusPill(state, customLabel) {
    let pill = document.getElementById("cloud-sync-pill");
    let textEl = document.getElementById("cloud-sync-text");
    let iconEl = document.getElementById("cloud-sync-icon");

    if (!pill) {
      const centerHud = document.querySelector(".header-center-hud");
      if (centerHud) {
        pill = document.createElement("button");
        pill.type = "button";
        pill.id = "cloud-sync-pill";
        pill.className = "live-indicator";
        pill.style.cursor = "pointer";
        pill.style.border = "1px solid rgba(16, 185, 129, 0.35)";
        pill.style.transition = "all 0.2s ease";
        pill.title = "Klik untuk sinkronisasi ulang dari Google Spreadsheet";
        pill.innerHTML =
          '<i id="cloud-sync-icon" class="fas fa-table"></i> <span id="cloud-sync-text">Google Sheets</span>';
        pill.addEventListener("click", function () {
          if (!isConfigured()) {
            if (typeof showToast === "function") {
              showToast(
                "Database Google Sheets belum dihubungkan. Buka menu Database & Pengguna -> Konfigurasi API (atau isi js/config.js).",
                "warning"
              );
            }
            if (
              window.currentAuthUser &&
              window.currentAuthUser.role === "admin" &&
              typeof switchTab === "function"
            ) {
              switchTab("database");
              if (typeof switchAdminSubtab === "function") switchAdminSubtab("api");
            }
            return;
          }
          syncFromSheets({ silent: false });
        });
        centerHud.appendChild(pill);
        textEl = document.getElementById("cloud-sync-text");
        iconEl = document.getElementById("cloud-sync-icon");
      }
    }

    if (!pill || !textEl) return;

    if (state === "connected") {
      pill.style.background = "rgba(16, 185, 129, 0.16)";
      pill.style.borderColor = "rgba(16, 185, 129, 0.55)";
      pill.style.color = "#34d399";
      if (iconEl) iconEl.className = "fas fa-cloud-check";
      textEl.textContent = customLabel || "SHEETS ONLINE";
    } else if (state === "syncing") {
      pill.style.background = "rgba(59, 130, 246, 0.16)";
      pill.style.borderColor = "rgba(59, 130, 246, 0.55)";
      pill.style.color = "#60a5fa";
      if (iconEl) iconEl.className = "fas fa-arrows-rotate fa-spin";
      textEl.textContent = customLabel || "SINKRONISASI...";
    } else if (state === "error") {
      pill.style.background = "rgba(239, 68, 68, 0.16)";
      pill.style.borderColor = "rgba(239, 68, 68, 0.55)";
      pill.style.color = "#f87171";
      if (iconEl) iconEl.className = "fas fa-triangle-exclamation";
      textEl.textContent = customLabel || "SHEETS ERROR";
    } else {
      pill.style.background = "rgba(245, 158, 11, 0.14)";
      pill.style.borderColor = "rgba(245, 158, 11, 0.45)";
      pill.style.color = "#fbbf24";
      if (iconEl) iconEl.className = "fas fa-hard-drive";
      textEl.textContent = customLabel || "MODE LOKAL";
    }

    // Update badge di Panel Admin API jika ada
    const adminBadge = document.getElementById("badge-api-sheets");
    if (adminBadge) {
      if (state === "connected") {
        adminBadge.textContent = "Terhubung (Online)";
        adminBadge.style.background = "rgba(16,185,129,0.2)";
        adminBadge.style.color = "#34d399";
      } else if (state === "syncing") {
        adminBadge.textContent = "Menyinkronkan...";
        adminBadge.style.background = "rgba(59,130,246,0.2)";
        adminBadge.style.color = "#60a5fa";
      } else if (state === "error") {
        adminBadge.textContent = "Koneksi Gagal";
        adminBadge.style.background = "rgba(239,68,68,0.2)";
        adminBadge.style.color = "#f87171";
      } else {
        adminBadge.textContent = "Belum Terhubung (Lokal)";
        adminBadge.style.background = "rgba(245,158,11,0.18)";
        adminBadge.style.color = "#fbbf24";
      }
    }
  }

  /**
   * Sinkronisasi Penuh: Tarik Data dari Google Sheets -> Update LocalStorage & UI
   */
  async function syncFromSheets(options = { silent: true }) {
    if (!isConfigured()) {
      updateCloudStatusPill("offline", "MODE LOKAL");
      return { success: false, offline: true };
    }

    updateCloudStatusPill("syncing", "SINKRONISASI...");
    try {
      // Gunakan POST text/plain agar kompatibel penuh dengan semua versi Code.gs tanpa CORS preflight
      const res = await callApi("getInitialData", {}, "POST");
      if (!res || !res.success) {
        throw new Error((res && (res.error || res.message)) || "Gagal mengambil data Google Sheets");
      }

      // 1. Kunjungan — 100% Single Source of Truth dari Google Spreadsheet (termasuk jika 0 baris / kosong)
      const rawVisits = Array.isArray(res.kunjungan) ? res.kunjungan : [];
      const savedSocialMap =
        typeof sikuncungDb !== "undefined" && typeof sikuncungDb.getAllVisitSocialLinks === "function"
          ? sikuncungDb.getAllVisitSocialLinks()
          : {};
      window.dataKunjungan = rawVisits.map(v => {
        const parsedList = typeof parseVisitPhotos === "function" ? parseVisitPhotos(v.foto) : (v.foto ? [v.foto] : []);
        const sl = savedSocialMap[String(v.id)] || {};
        return {
          ...v,
          fotos: parsedList,
          link_fb: v.link_fb || sl.fb || "",
          link_ig: v.link_ig || sl.ig || ""
        };
      });
      if (typeof sikuncungDb !== "undefined") {
        sikuncungDb.saveKunjungan(window.dataKunjungan);
      } else {
        localStorage.setItem("SIKUNCUNG_DATA_V1", JSON.stringify(window.dataKunjungan));
        localStorage.setItem("SIKUNCUNG_DB_KUNJUNGAN_V1", JSON.stringify(window.dataKunjungan));
      }

      // 2. Master Desa
      if (Array.isArray(res.desa) && res.desa.length > 0) {
        if (typeof sikuncungDb !== "undefined") {
          sikuncungDb.saveDesa(res.desa);
        } else {
          localStorage.setItem("SIKUNCUNG_DB_DESA_V1", JSON.stringify(res.desa));
          if (typeof DAFTAR_DESA !== "undefined") {
            DAFTAR_DESA.length = 0;
            DAFTAR_DESA.push(...res.desa);
          }
        }
      }

      // 2b. Master Struktur Organisasi / Pejabat Struktural (dari Google Sheets)
      if (Array.isArray(res.pejabat) && res.pejabat.length > 0) {
        if (typeof sikuncungDb !== "undefined" && typeof sikuncungDb.savePejabat === "function") {
          sikuncungDb.savePejabat(res.pejabat);
        } else {
          localStorage.setItem("SIKUNCUNG_DB_PEJABAT_V1", JSON.stringify(res.pejabat));
        }
      }

      // 2c. Master Kop Surat & Logo (dari Google Sheets)
      if (res.kopSurat && typeof res.kopSurat === "object" && Object.keys(res.kopSurat).length > 0) {
        if (typeof sikuncungDb !== "undefined" && typeof sikuncungDb.saveKopSurat === "function") {
          sikuncungDb.saveKopSurat(res.kopSurat);
        }
      }

      // 2d. Master Media Sosial & WAG (dari Google Sheets)
      if (res.socialConfig && typeof res.socialConfig === "object" && Object.keys(res.socialConfig).length > 0) {
        if (typeof sikuncungDb !== "undefined" && typeof sikuncungDb.saveSocialConfig === "function") {
          sikuncungDb.saveSocialConfig(res.socialConfig);
        }
      }

      // 3. Aspirasi (sinkron penuh termasuk jika dikosongkan dari Google Sheets)
      if (Array.isArray(res.aspirasi)) {
        window.aspirasiWarga = res.aspirasi;
        localStorage.setItem("SIKUNCUNG_DB_ASPIRASI_V1", JSON.stringify(res.aspirasi));
        localStorage.setItem("SIKUNCUNG_ASPIRASI_V1", JSON.stringify(res.aspirasi));
      }

      // 4. Pengguna (hapus field password sebelum disimpan di cache LocalStorage demi keamanan siber)
      if (Array.isArray(res.users) && res.users.length > 0) {
        const sanitizedUsers = res.users.map(u => {
          const copy = { ...u };
          delete copy.password;
          return copy;
        });
        localStorage.setItem("SIKUNCUNG_DB_USERS_V1", JSON.stringify(sanitizedUsers));
      }

      // 5. Audit Logs
      if (Array.isArray(res.logs) && res.logs.length > 0) {
        localStorage.setItem("SIKUNCUNG_DB_LOGS_V1", JSON.stringify(res.logs));
      }

      // Refresh seluruh komponen UI
      const countBadge = document.getElementById("nav-count-badge");
      if (countBadge && Array.isArray(window.dataKunjungan)) {
        countBadge.textContent = window.dataKunjungan.length;
      }
      if (typeof renderVillagePolygons === "function") renderVillagePolygons();
      if (typeof renderVisitMarkers === "function") renderVisitMarkers();
      if (typeof updateGisSidebarList === "function") updateGisSidebarList(window.dataKunjungan || []);
      if (typeof initDashboard === "function") initDashboard();
      if (typeof renderDataTable === "function") renderDataTable();
      if (typeof renderAspirasiFeed === "function") renderAspirasiFeed();
      if (typeof renderDatabaseUsersTable === "function") renderDatabaseUsersTable();
      if (typeof renderDatabaseDesaTable === "function") renderDatabaseDesaTable();
      if (typeof renderDatabasePejabatTable === "function") renderDatabasePejabatTable();
      if (typeof renderVillageSelectOptions === "function") renderVillageSelectOptions();
      if (typeof renderDatabaseAuditLogs === "function") renderDatabaseAuditLogs();
      if (typeof renderProfilPejabatDanStruktur === "function") renderProfilPejabatDanStruktur();
      if (typeof renderMasterKopSuratUI === "function") renderMasterKopSuratUI();
      if (typeof renderMasterSocialUI === "function") renderMasterSocialUI();
      if (typeof updatePengaduanNotifications === "function") {
        const isStaff = Boolean(window.currentAuthUser && window.currentAuthUser.role !== "publik");
        updatePengaduanNotifications(isStaff);
      }

      updateCloudStatusPill("connected", "SHEETS ONLINE");

      if (!options.silent && typeof showToast === "function") {
        showToast(
          `✅ Sinkronisasi Google Spreadsheet berhasil (${window.dataKunjungan.length} kunjungan, ${res.desa.length} desa, ${res.users.length} akun).`,
          "success"
        );
      }

      return { success: true, data: res };
    } catch (err) {
      console.warn("[SIKUNCUNG Cloud] Gagal sinkronisasi Google Sheets:", err);
      updateCloudStatusPill("error", "SHEETS OFFLINE");
      if (!options.silent && typeof showToast === "function") {
        showToast("Gagal terhubung ke Google Sheets: " + (err.message || err), "warning");
      }
      return { success: false, error: err.message || String(err) };
    }
  }

  async function syncVisitWithMultiPhotos(visitData, isUpdate = false) {
    const photos =
      typeof parseVisitPhotos === "function"
        ? parseVisitPhotos(visitData)
        : visitData.foto
          ? [visitData.foto]
          : [];

    // Jika hanya 0 atau 1 foto, langsung kirim sekali jalan (kompatibel penuh GAS)
    if (photos.length <= 1) {
      const payload = { ...visitData, foto: photos[0] || "" };
      delete payload.fotos;
      const action = isUpdate ? "updateKunjungan" : "saveKunjungan";
      const body = isUpdate ? { id: visitData.id, data: payload } : { data: payload };
      const res = await callApi(action, body, "POST");
      if (res && res.success) {
        const finalUrl = res.photoUrl || payload.foto;
        if (finalUrl) {
          visitData.foto = finalUrl;
          visitData.fotos = [finalUrl];
        }
      }
      return res;
    }

    // Jika multi-foto (2..6 foto): unggah setiap foto Base64 ke Google Drive satu per satu
    // agar langsung bekerja dengan Web App Google Apps Script yang sudah aktif tanpa perlu redeploy!
    const resolvedUrls = [];
    let lastRes = null;

    for (let i = 0; i < photos.length; i++) {
      const p = photos[i];
      if (typeof p === "string" && p.startsWith("data:image")) {
        updateCloudStatusPill("syncing", `UPLOAD FOTO ${i + 1}/${photos.length}...`);
        const singlePayload = { ...visitData, foto: p };
        delete singlePayload.fotos;
        const upRes = await callApi("saveKunjungan", { data: singlePayload }, "POST");
        lastRes = upRes;
        if (upRes && upRes.success && upRes.photoUrl && !upRes.photoUrl.startsWith("data:image")) {
          resolvedUrls.push(upRes.photoUrl);
        } else if (upRes && upRes.success) {
          resolvedUrls.push(p);
        } else {
          throw new Error((upRes && (upRes.error || upRes.message)) || `Gagal mengunggah foto ke-${i + 1}`);
        }
      } else {
        resolvedUrls.push(p);
      }
    }

    // Simpan array ringkas URL Google Drive ke kolom `foto` Google Spreadsheet
    const serialized =
      typeof serializePhotosForStorage === "function"
        ? serializePhotosForStorage(resolvedUrls)
        : JSON.stringify(resolvedUrls);

    const finalPayload = { ...visitData, foto: serialized };
    delete finalPayload.fotos;
    const finalRes = await callApi("updateKunjungan", { id: visitData.id, data: finalPayload }, "POST");
    if (finalRes && finalRes.success) {
      visitData.foto = serialized;
      visitData.fotos = resolvedUrls;
    }
    return finalRes || lastRes;
  }

  async function saveKunjungan(visitData) {
    if (!isConfigured()) return { success: false, offline: true };
    updateCloudStatusPill("syncing", "MENYIMPAN...");
    try {
      const res = await syncVisitWithMultiPhotos(visitData, false);
      if (res && res.success) {
        if (typeof saveStateToLocalStorage === "function") saveStateToLocalStorage();
        if (typeof renderVisitMarkers === "function") renderVisitMarkers();
        if (typeof renderDataTable === "function") renderDataTable();
        updateCloudStatusPill("connected", "SHEETS ONLINE");
        const count = Array.isArray(visitData.fotos) ? visitData.fotos.length : 1;
        if (typeof showToast === "function") {
          showToast(
            count > 1
              ? `✅ Data & ${count} foto dokumentasi tersimpan di Google Sheets & Drive!`
              : "✅ Data & dokumentasi tersimpan di Google Sheets & Drive!",
            "success"
          );
        }
      } else {
        throw new Error((res && (res.error || res.message)) || "Gagal menyimpan ke Google Sheets");
      }
      return res;
    } catch (err) {
      console.warn("[SIKUNCUNG Cloud] saveKunjungan error:", err);
      updateCloudStatusPill("error", "GAGAL SIMPAN");
      if (typeof showToast === "function") {
        showToast("Data tersimpan lokal, namun gagal sinkron ke Google Sheets: " + err.message, "warning");
      }
      return { success: false, error: err.message };
    }
  }

  async function updateKunjungan(id, visitData) {
    if (!isConfigured()) return { success: false, offline: true };
    updateCloudStatusPill("syncing", "MEMPERBARUI...");
    try {
      visitData.id = id;
      const res = await syncVisitWithMultiPhotos(visitData, true);
      if (res && res.success) {
        if (typeof saveStateToLocalStorage === "function") saveStateToLocalStorage();
        if (typeof renderVisitMarkers === "function") renderVisitMarkers();
        if (typeof renderDataTable === "function") renderDataTable();
        updateCloudStatusPill("connected", "SHEETS ONLINE");
        if (typeof showToast === "function") {
          showToast("✅ Perubahan data & foto kunjungan tersimpan di Google Spreadsheet!", "success");
        }
      } else {
        throw new Error((res && (res.error || res.message)) || "Gagal update Google Sheets");
      }
      return res;
    } catch (err) {
      console.warn("[SIKUNCUNG Cloud] updateKunjungan error:", err);
      updateCloudStatusPill("error", "GAGAL UPDATE");
      if (typeof showToast === "function") {
        showToast("Gagal memperbarui data di Google Spreadsheet: " + err.message, "warning");
      }
      return { success: false, error: err.message };
    }
  }

  async function deleteKunjungan(id) {
    if (!isConfigured()) return { success: false, offline: true };
    updateCloudStatusPill("syncing", "MENGHAPUS...");
    try {
      const res = await callApi("deleteKunjungan", { id }, "POST");
      if (res && res.success) {
        updateCloudStatusPill("connected", "SHEETS ONLINE");
        if (typeof showToast === "function") {
          showToast(`✅ Data kunjungan [${id}] terhapus permanen dari Google Spreadsheet!`, "success");
        }
      } else {
        throw new Error((res && (res.error || res.message)) || "Gagal hapus di Google Sheets");
      }
      return res;
    } catch (err) {
      console.warn("[SIKUNCUNG Cloud] deleteKunjungan error:", err);
      updateCloudStatusPill("error", "GAGAL HAPUS");
      if (typeof showToast === "function") {
        showToast("Gagal menghapus dari Google Spreadsheet: " + err.message, "warning");
      }
      return { success: false, error: err.message };
    }
  }

  async function bulkSyncKunjungan(list) {
    if (!isConfigured()) return { success: false, offline: true };
    updateCloudStatusPill("syncing", "MENGUNGGAH DATA...");
    try {
      const res = await callApi("bulkSyncKunjungan", { data: list }, "POST");
      if (res && res.success) {
        updateCloudStatusPill("connected", "SHEETS ONLINE");
        return res;
      }
      // Fallback untuk Code.gs versi sebelumnya: simpan satu per satu via saveKunjungan
      let inserted = 0;
      for (let i = 0; i < list.length; i++) {
        const r = await callApi("saveKunjungan", { data: list[i] }, "POST");
        if (r && r.success) inserted++;
      }
      updateCloudStatusPill("connected", "SHEETS ONLINE");
      return { success: true, inserted, totalInSheet: inserted };
    } catch (err) {
      console.warn("[SIKUNCUNG Cloud] bulkSyncKunjungan error:", err);
      updateCloudStatusPill("error");
      return { success: false, error: err.message };
    }
  }

  async function saveDesa(desaList) {
    if (!isConfigured()) return { success: false, offline: true };
    updateCloudStatusPill("syncing", "SIMPAN DESA...");
    try {
      const res = await callApi("saveDesa", { data: desaList }, "POST");
      updateCloudStatusPill(res && res.success ? "connected" : "error");
      return res;
    } catch (err) {
      console.warn("[SIKUNCUNG Cloud] saveDesa error:", err);
      updateCloudStatusPill("error");
      return { success: false, error: err.message };
    }
  }

  async function savePejabat(pejabatList) {
    if (!isConfigured()) return { success: false, offline: true };
    updateCloudStatusPill("syncing", "SIMPAN SOTK...");
    try {
      const res = await callApi("savePejabat", { data: pejabatList }, "POST");
      if (res && res.success) {
        updateCloudStatusPill("connected", "SHEETS ONLINE");
        if (typeof showToast === "function") {
          showToast("✅ Master Struktur Organisasi (Pejabat_Struktural) tersimpan di Google Spreadsheet!", "success");
        }
      } else {
        updateCloudStatusPill("connected", "SHEETS ONLINE");
        if (typeof showToast === "function") {
          showToast("Perbarui Code.gs di Apps Script agar sheet Pejabat_Struktural tersinkron penuh.", "warning");
        }
      }
      return res;
    } catch (err) {
      console.warn("[SIKUNCUNG Cloud] savePejabat error:", err);
      updateCloudStatusPill("connected", "SHEETS ONLINE");
      return { success: false, error: err.message };
    }
  }

  async function saveKopSurat(kopData) {
    if (!isConfigured()) return { success: false, offline: true };
    updateCloudStatusPill("syncing", "SIMPAN KOP SURAT...");
    try {
      const res = await callApi("saveKopSurat", { data: kopData }, "POST");
      updateCloudStatusPill("connected", "SHEETS ONLINE");
      if (res && res.success) {
        if (res.logoKiri && typeof sikuncungDb !== "undefined") {
          sikuncungDb.saveKopSurat({ ...kopData, logoKiri: res.logoKiri, logoKanan: res.logoKanan || kopData.logoKanan });
        }
        if (typeof showToast === "function") {
          showToast("✅ Master Kop Surat & Logo tersimpan di Google Spreadsheet (Master_Kop_Surat)!", "success");
        }
      }
      return res;
    } catch (err) {
      console.warn("[SIKUNCUNG Cloud] saveKopSurat error:", err);
      updateCloudStatusPill("connected", "SHEETS ONLINE");
      return { success: false, error: err.message };
    }
  }

  async function saveSocialConfig(socialData) {
    if (!isConfigured()) return { success: false, offline: true };
    updateCloudStatusPill("syncing", "SIMPAN MEDSOS...");
    try {
      const res = await callApi("saveSocialConfig", { data: socialData }, "POST");
      updateCloudStatusPill("connected", "SHEETS ONLINE");
      if (res && res.success && typeof showToast === "function") {
        showToast("✅ Master Media Sosial (Master_Medsos) tersimpan di Google Spreadsheet!", "success");
      }
      return res;
    } catch (err) {
      console.warn("[SIKUNCUNG Cloud] saveSocialConfig error:", err);
      updateCloudStatusPill("connected", "SHEETS ONLINE");
      return { success: false, error: err.message };
    }
  }

  async function saveAspirasi(aspirasiData) {
    if (!isConfigured()) return { success: false, offline: true };
    updateCloudStatusPill("syncing", "KIRIM ASPIRASI...");
    try {
      const res = await callApi("saveAspirasi", { data: aspirasiData }, "POST");
      updateCloudStatusPill(res && res.success ? "connected" : "error");
      return res;
    } catch (err) {
      console.warn("[SIKUNCUNG Cloud] saveAspirasi error:", err);
      updateCloudStatusPill("error");
      return { success: false, error: err.message };
    }
  }

  async function updateAspirasiStatus(id, status) {
    if (!isConfigured()) return { success: false, offline: true };
    updateCloudStatusPill("syncing", "SIMPAN TINDAK LANJUT...");
    try {
      const res = await callApi("updateAspirasiStatus", { id, status }, "POST");
      updateCloudStatusPill(res && res.success ? "connected" : "error");
      return res;
    } catch (err) {
      console.warn("[SIKUNCUNG Cloud] updateAspirasiStatus error:", err);
      updateCloudStatusPill("error");
      return { success: false, error: err.message };
    }
  }

  async function deleteAspirasi(id) {
    if (!isConfigured()) return { success: false, offline: true };
    try {
      return await callApi("deleteAspirasi", { id }, "POST");
    } catch (err) {
      console.warn("[SIKUNCUNG Cloud] deleteAspirasi error:", err);
      return { success: false, error: err.message };
    }
  }

  async function login(username, password) {
    if (!isConfigured()) return { success: false, offline: true };
    try {
      return await callApi("login", { username, password }, "POST");
    } catch (err) {
      console.warn("[SIKUNCUNG Cloud] login error:", err);
      return { success: false, error: err.message };
    }
  }

  async function addUser(userData) {
    if (!isConfigured()) return { success: false, offline: true };
    try {
      return await callApi("addUser", { data: userData }, "POST");
    } catch (err) {
      console.warn("[SIKUNCUNG Cloud] addUser error:", err);
      return { success: false, error: err.message };
    }
  }

  async function updateUser(userData) {
    if (!isConfigured()) return { success: false, offline: true };
    try {
      return await callApi("updateUser", { data: userData }, "POST");
    } catch (err) {
      console.warn("[SIKUNCUNG Cloud] updateUser error:", err);
      return { success: false, error: err.message };
    }
  }

  async function deleteUser(id) {
    if (!isConfigured()) return { success: false, offline: true };
    try {
      return await callApi("deleteUser", { id }, "POST");
    } catch (err) {
      console.warn("[SIKUNCUNG Cloud] deleteUser error:", err);
      return { success: false, error: err.message };
    }
  }

  async function changePassword(username, oldPassword, newPassword) {
    if (!isConfigured()) return { success: false, offline: true };
    try {
      return await callApi("changePassword", { username, oldPassword, newPassword }, "POST");
    } catch (err) {
      console.warn("[SIKUNCUNG Cloud] changePassword error:", err);
      return { success: false, error: err.message };
    }
  }

  async function ping() {
    if (!isConfigured()) {
      return { success: false, offline: true, message: "URL Google Apps Script belum diisi." };
    }
    updateCloudStatusPill("syncing", "MENGUJI...");
    try {
      let res = await callApi("ping", {}, "POST");
      if (!res || !res.success) {
        // Fallback ke getInitialData untuk kompatibilitas penuh dengan deployment GAS yang sudah aktif
        const initRes = await callApi("getInitialData", {}, "POST");
        if (initRes && initRes.success) {
          res = {
            success: true,
            status: "online",
            counts: {
              kunjungan: Array.isArray(initRes.kunjungan) ? initRes.kunjungan.length : 0,
              desa: Array.isArray(initRes.desa) ? initRes.desa.length : 0,
              aspirasi: Array.isArray(initRes.aspirasi) ? initRes.aspirasi.length : 0,
              users: Array.isArray(initRes.users) ? initRes.users.length : 0,
              logs: Array.isArray(initRes.logs) ? initRes.logs.length : 0
            }
          };
        }
      }
      updateCloudStatusPill(res && res.success ? "connected" : "error");
      return res;
    } catch (err) {
      updateCloudStatusPill("error", "KONEKSI GAGAL");
      return { success: false, error: err.message };
    }
  }

  async function getDriveStorage() {
    if (!isConfigured()) return { success: false, offline: true };
    try {
      return await callApi("getDriveStorage", {}, "POST");
    } catch (err) {
      console.warn("[SIKUNCUNG Cloud] getDriveStorage error:", err);
      return { success: false, error: err.message };
    }
  }

  async function restoreFullBackup(payload) {
    if (!isConfigured()) return { success: false, offline: true };
    updateCloudStatusPill("syncing", "POWER RESTORE...");
    try {
      const res = await callApi("restoreFullBackup", { data: payload }, "POST");
      updateCloudStatusPill(res && res.success ? "connected" : "error");
      return res;
    } catch (err) {
      console.warn("[SIKUNCUNG Cloud] restoreFullBackup error:", err);
      updateCloudStatusPill("error");
      return { success: false, error: err.message };
    }
  }

  async function createDriveSnapshot() {
    if (!isConfigured()) return { success: false, offline: true };
    try {
      return await callApi("createDriveSnapshot", {}, "POST");
    } catch (err) {
      console.warn("[SIKUNCUNG Cloud] createDriveSnapshot error:", err);
      return { success: false, error: err.message };
    }
  }

  window.sikuncungCloud = {
    isGasNative,
    getConfigDefaultUrl,
    getApiUrl,
    setApiUrl,
    isConfigured,
    updateCloudStatusPill,
    ping,
    getDriveStorage,
    restoreFullBackup,
    createDriveSnapshot,
    syncFromSheets,
    saveKunjungan,
    updateKunjungan,
    deleteKunjungan,
    bulkSyncKunjungan,
    saveDesa,
    savePejabat,
    saveKopSurat,
    saveSocialConfig,
    saveAspirasi,
    updateAspirasiStatus,
    deleteAspirasi,
    login,
    addUser,
    updateUser,
    deleteUser,
    changePassword
  };

  // Auto-init saat DOM siap
  function autoBootCloud() {
    if (window._sikuncungCloudBooted) return;
    window._sikuncungCloudBooted = true;

    const autoSync =
      typeof window.SIKUNCUNG_CONFIG === "undefined" ||
      window.SIKUNCUNG_CONFIG.AUTO_SYNC_ON_LOAD !== false;

    if (isConfigured() && autoSync) {
      setTimeout(() => {
        syncFromSheets({ silent: true });
      }, 350);
    } else {
      setTimeout(() => {
        updateCloudStatusPill("offline", "MODE LOKAL");
      }, 200);
    }
  }

  if (document.readyState === "complete" || document.readyState === "interactive") {
    autoBootCloud();
  } else {
    document.addEventListener("DOMContentLoaded", autoBootCloud);
  }
})();
