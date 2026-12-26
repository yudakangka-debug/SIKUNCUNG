/**
 * ============================================================================
 * SIKUNCUNG v2.6 BEDAS — Traffic & Visitor Analytics Engine
 * - Menghitung Total Kunjungan, Pengunjung Hari Ini, Pengunjung Unik & Online
 * - Deteksi Perangkat (HP Mobile / Laptop-PC / Tablet) & Menu Terpopuler
 * - Grafik Tren Trafik 7 Hari Terakhir (Chart.js) + Log Akses Terbaru
 * - Hybrid Sync: Otomatis sinkron Global ke Google Sheets (Traffic_Pengunjung)
 *   bila Code.gs mendukung, dengan fallback lokal mulus tanpa error
 * - Opsional: Dukungan Google Analytics 4 (GA4 Measurement ID)
 * ============================================================================
 */

(function () {
  const STORAGE_KEY_TRAFFIC = "SIKUNCUNG_TRAFFIC_STATS_V1";
  const STORAGE_KEY_VISITOR_ID = "SIKUNCUNG_VISITOR_UID_V1";
  const STORAGE_KEY_GA4_ID = "SIKUNCUNG_GA4_ID_V1";
  const SESSION_KEY_TRACKED = "SIKUNCUNG_SESSION_TRACKED_V1";

  let trafficChartInstance = null;
  let cloudSyncMode = "local"; // 'cloud' | 'local'
  let cloudTrafficSnapshot = null;

  const TAB_LABELS = {
    gis: "Peta Web GIS",
    dashboard: "Dashboard Monitoring",
    data: "Data Kunjungan",
    input: "Input Kunjungan",
    aspirasi: "Pengaduan Warga",
    profil: "Profil Pejabat & SOTK",
    database: "Admin & Data Master"
  };

  function getWibDateKey(dateObj = new Date()) {
    try {
      const fmt = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Jakarta",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
      });
      return fmt.format(dateObj); // YYYY-MM-DD
    } catch (e) {
      return dateObj.toISOString().slice(0, 10);
    }
  }

  function getWibTimeLabel(dateObj = new Date()) {
    try {
      return (
        new Intl.DateTimeFormat("id-ID", {
          timeZone: "Asia/Jakarta",
          day: "2-digit",
          month: "short",
          hour: "2-digit",
          minute: "2-digit",
          hour12: false
        }).format(dateObj) + " WIB"
      );
    } catch (e) {
      return dateObj.toLocaleTimeString("id-ID") + " WIB";
    }
  }

  function detectDeviceType() {
    const ua = navigator.userAgent || "";
    const w = window.innerWidth || 1024;
    if (/ipad|tablet|playbook|silk/i.test(ua) || (w >= 640 && w <= 1024 && "ontouchstart" in window)) {
      return "tablet";
    }
    if (/mobi|android|iphone|ipod|blackberry|opera mini|iemobile/i.test(ua) || w < 640) {
      return "mobile";
    }
    return "desktop";
  }

  function getOrCreateVisitorId() {
    let uid = localStorage.getItem(STORAGE_KEY_VISITOR_ID);
    if (!uid) {
      uid = "VIS-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
      localStorage.setItem(STORAGE_KEY_VISITOR_ID, uid);
    }
    return uid;
  }

  function getOrCreateSessionId() {
    let sid = sessionStorage.getItem(SESSION_KEY_TRACKED);
    const isNewSession = !sid;
    if (!sid) {
      sid = "SES-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 7);
      sessionStorage.setItem(SESSION_KEY_TRACKED, sid);
    }
    return { sid, isNewSession };
  }

  function loadLocalStats() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_TRAFFIC);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          totalVisits: Number(parsed.totalVisits) || 0,
          uniqueVisitors: Number(parsed.uniqueVisitors) || 0,
          knownVisitorIds: Array.isArray(parsed.knownVisitorIds) ? parsed.knownVisitorIds : [],
          daily: parsed.daily && typeof parsed.daily === "object" ? parsed.daily : {},
          devices: {
            mobile: Number(parsed.devices?.mobile) || 0,
            desktop: Number(parsed.devices?.desktop) || 0,
            tablet: Number(parsed.devices?.tablet) || 0
          },
          tabs: {
            gis: Number(parsed.tabs?.gis) || 0,
            dashboard: Number(parsed.tabs?.dashboard) || 0,
            data: Number(parsed.tabs?.data) || 0,
            input: Number(parsed.tabs?.input) || 0,
            aspirasi: Number(parsed.tabs?.aspirasi) || 0,
            profil: Number(parsed.tabs?.profil) || 0,
            database: Number(parsed.tabs?.database) || 0
          },
          recentLogs: Array.isArray(parsed.recentLogs) ? parsed.recentLogs : []
        };
      }
    } catch (e) {
      // ignore
    }
    return {
      totalVisits: 0,
      uniqueVisitors: 0,
      knownVisitorIds: [],
      daily: {},
      devices: { mobile: 0, desktop: 0, tablet: 0 },
      tabs: { gis: 0, dashboard: 0, data: 0, input: 0, aspirasi: 0, profil: 0, database: 0 },
      recentLogs: []
    };
  }

  function saveLocalStats(stats) {
    try {
      // Batasi riwayat harian & log agar ringan
      if (stats.recentLogs.length > 25) stats.recentLogs = stats.recentLogs.slice(0, 25);
      if (stats.knownVisitorIds.length > 200) stats.knownVisitorIds = stats.knownVisitorIds.slice(-200);
      localStorage.setItem(STORAGE_KEY_TRAFFIC, JSON.stringify(stats));
    } catch (e) {
      // ignore
    }
  }

  function getActiveVisitorRoleLabel() {
    const u = window.currentAuthUser;
    if (u && u.role && u.role !== "publik") {
      return u.role === "admin" ? "Admin" : "Staf Kecamatan";
    }
    return "Warga Publik";
  }

  function getLast7DateKeys() {
    const keys = [];
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 86400000);
      keys.push(getWibDateKey(d));
    }
    return keys;
  }

  function formatShortIndoDate(dateKey) {
    const months = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
    const parts = String(dateKey || "").split("-");
    if (parts.length !== 3) return dateKey;
    const mIdx = Math.max(0, Math.min(11, parseInt(parts[1], 10) - 1));
    return `${parseInt(parts[2], 10)} ${months[mIdx]}`;
  }

  /**
   * Catat kunjungan awal saat portal dibuka + sinkron ke Google Sheets (jika tersedia)
   */
  async function recordPageVisit() {
    const uid = getOrCreateVisitorId();
    const { sid, isNewSession } = getOrCreateSessionId();
    const todayKey = getWibDateKey();
    const device = detectDeviceType();
    const roleLabel = getActiveVisitorRoleLabel();
    const referrer = document.referrer ? new URL(document.referrer).hostname : "Akses Langsung";

    const stats = loadLocalStats();
    stats.totalVisits += 1;
    stats.daily[todayKey] = (Number(stats.daily[todayKey]) || 0) + 1;
    stats.devices[device] = (Number(stats.devices[device]) || 0) + 1;
    stats.tabs.gis = (Number(stats.tabs.gis) || 0) + 1;

    if (!stats.knownVisitorIds.includes(uid)) {
      stats.knownVisitorIds.push(uid);
      stats.uniqueVisitors = Math.max(stats.uniqueVisitors + 1, stats.knownVisitorIds.length);
    } else if (isNewSession && stats.uniqueVisitors === 0) {
      stats.uniqueVisitors = 1;
    }

    stats.recentLogs.unshift({
      waktu: getWibTimeLabel(),
      tipe: roleLabel,
      device: device === "mobile" ? "HP Mobile" : device === "tablet" ? "Tablet" : "Laptop/PC",
      menu: "Peta Web GIS / Portal",
      sumber: referrer
    });

    saveLocalStats(stats);
    renderTrafficAnalyticsUI();

    // Sinkronkan ke Google Spreadsheet (Sheet Traffic_Pengunjung) jika Apps Script mendukung
    syncTrafficWithCloud({
      visitorId: uid,
      sessionId: sid,
      dateKey: todayKey,
      device,
      roleType: roleLabel,
      menu: "gis",
      referrer,
      isNewSession
    });

    // Muat Google Analytics 4 jika Admin sudah mengisi Measurement ID
    initOptionalGa4();
  }

  async function syncTrafficWithCloud(payload) {
    if (typeof window.sikuncungCloud === "undefined" || !window.sikuncungCloud.isConfigured()) {
      cloudSyncMode = "local";
      renderTrafficAnalyticsUI();
      return;
    }

    try {
      const url = window.sikuncungCloud.getActiveUrl();
      if (!url) return;
      const resp = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ action: "trackTraffic", data: payload }),
        redirect: "follow"
      });
      const res = await resp.json();
      if (res && res.success && res.stats) {
        cloudSyncMode = "cloud";
        cloudTrafficSnapshot = res.stats;
        renderTrafficAnalyticsUI();
      } else {
        cloudSyncMode = "local";
        renderTrafficAnalyticsUI();
      }
    } catch (err) {
      cloudSyncMode = "local";
      renderTrafficAnalyticsUI();
    }
  }

  /**
   * Catat perpindahan tab/menu untuk statistik menu terpopuler
   */
  function trackTabView(tabId) {
    if (!tabId) return;
    const stats = loadLocalStats();
    stats.tabs[tabId] = (Number(stats.tabs[tabId]) || 0) + 1;

    const device = detectDeviceType();
    const label = TAB_LABELS[tabId] || tabId;
    stats.recentLogs.unshift({
      waktu: getWibTimeLabel(),
      tipe: getActiveVisitorRoleLabel(),
      device: device === "mobile" ? "HP Mobile" : device === "tablet" ? "Tablet" : "Laptop/PC",
      menu: label,
      sumber: "Navigasi Portal"
    });
    saveLocalStats(stats);

    if (tabId === "dashboard") {
      setTimeout(() => renderTrafficAnalyticsUI(), 180);
    } else {
      updatePublicCounterWidgets();
    }
  }

  function getMergedStats() {
    const local = loadLocalStats();
    const todayKey = getWibDateKey();

    if (cloudSyncMode === "cloud" && cloudTrafficSnapshot) {
      return {
        mode: "cloud",
        totalVisits: Math.max(Number(cloudTrafficSnapshot.totalVisits) || 0, local.totalVisits),
        todayVisits: Math.max(Number(cloudTrafficSnapshot.todayVisits) || 0, Number(local.daily[todayKey]) || 0),
        uniqueVisitors: Math.max(Number(cloudTrafficSnapshot.uniqueVisitors) || 0, local.uniqueVisitors),
        onlineNow: Math.max(1, Number(cloudTrafficSnapshot.onlineNow) || 1),
        daily: cloudTrafficSnapshot.daily || local.daily,
        devices: cloudTrafficSnapshot.devices || local.devices,
        tabs: cloudTrafficSnapshot.tabs || local.tabs,
        recentLogs: Array.isArray(cloudTrafficSnapshot.recentLogs) && cloudTrafficSnapshot.recentLogs.length > 0
          ? cloudTrafficSnapshot.recentLogs
          : local.recentLogs
      };
    }

    return {
      mode: "local",
      totalVisits: local.totalVisits,
      todayVisits: Number(local.daily[todayKey]) || 0,
      uniqueVisitors: Math.max(1, local.uniqueVisitors),
      onlineNow: 1,
      daily: local.daily,
      devices: local.devices,
      tabs: local.tabs,
      recentLogs: local.recentLogs
    };
  }

  function updatePublicCounterWidgets() {
    const data = getMergedStats();
    const wargaTotalEl = document.getElementById("warga-stat-pengunjung");
    const wargaTodayEl = document.getElementById("warga-stat-pengunjung-today");
    if (wargaTotalEl) wargaTotalEl.textContent = data.totalVisits.toLocaleString("id-ID");
    if (wargaTodayEl) wargaTodayEl.textContent = `Hari ini: ${data.todayVisits} • Online: ${data.onlineNow}`;
  }

  /**
   * Render seluruh komponen Statistik Trafik & Pengunjung di Portal Warga & Dashboard
   */
  function renderTrafficAnalyticsUI() {
    const data = getMergedStats();
    updatePublicCounterWidgets();

    const setTxt = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    };

    setTxt("traffic-kpi-total", data.totalVisits.toLocaleString("id-ID"));
    setTxt("traffic-kpi-today", data.todayVisits.toLocaleString("id-ID"));
    setTxt("traffic-kpi-unique", data.uniqueVisitors.toLocaleString("id-ID"));
    setTxt("traffic-kpi-online", `${data.onlineNow} Aktif`);

    const totalDev = (data.devices.mobile || 0) + (data.devices.desktop || 0) + (data.devices.tablet || 0);
    const mobPct = totalDev > 0 ? Math.round(((data.devices.mobile || 0) / totalDev) * 100) : 0;
    const deskPct = totalDev > 0 ? Math.round(((data.devices.desktop || 0) / totalDev) * 100) : 100;
    setTxt("traffic-kpi-device", `${mobPct}% HP / ${deskPct}% PC`);

    const badgeEl = document.getElementById("traffic-sync-badge");
    if (badgeEl) {
      if (data.mode === "cloud") {
        badgeEl.innerHTML = `<i class="fas fa-cloud-check"></i> Cloud Global Aktif (Google Sheets)`;
        badgeEl.style.background = "rgba(16,185,129,0.2)";
        badgeEl.style.color = "#34d399";
      } else {
        badgeEl.innerHTML = `<i class="fas fa-chart-line"></i> Trafik Aktif (Perangkat Ini — Update Code.gs untuk Global)`;
        badgeEl.style.background = "rgba(56,189,248,0.18)";
        badgeEl.style.color = "#7dd3fc";
      }
    }

    // Render Menu Terpopuler
    const popEl = document.getElementById("traffic-popular-tabs");
    if (popEl) {
      const entries = Object.entries(TAB_LABELS)
        .map(([key, label]) => ({ key, label, count: Number(data.tabs[key]) || 0 }))
        .sort((a, b) => b.count - a.count);
      const maxVal = Math.max(1, entries[0]?.count || 1);

      popEl.innerHTML = entries
        .map((item) => {
          const pct = Math.round((item.count / maxVal) * 100);
          return `
            <div style="margin-bottom:0.55rem;">
              <div style="display:flex; justify-content:space-between; font-size:0.76rem; margin-bottom:3px;">
                <span style="color:#e2e8f0; font-weight:600;">${item.label}</span>
                <span style="color:#34d399; font-weight:700;">${item.count.toLocaleString("id-ID")} klik</span>
              </div>
              <div style="width:100%; height:6px; background:rgba(255,255,255,0.08); border-radius:999px; overflow:hidden;">
                <div style="width:${pct}%; height:100%; background:linear-gradient(90deg,#10b981,#38bdf8); border-radius:999px;"></div>
              </div>
            </div>
          `;
        })
        .join("");
    }

    // Render Log Pengunjung Terbaru
    const logBody = document.getElementById("traffic-recent-logs-body");
    if (logBody) {
      const logs = (data.recentLogs || []).slice(0, 8);
      if (logs.length === 0) {
        logBody.innerHTML = `<tr><td colspan="4" style="text-align:center; padding:12px; color:#94a3b8;">Belum ada aktivitas tercatat.</td></tr>`;
      } else {
        logBody.innerHTML = logs
          .map(
            (l) => `
          <tr>
            <td style="font-size:11px; color:#94a3b8; white-space:nowrap;">${String(l.waktu || "-")}</td>
            <td style="font-size:11px; font-weight:700; color:${l.tipe === "Warga Publik" ? "#34d399" : "#fbbf24"};">${String(l.tipe || "Warga")}</td>
            <td style="font-size:11px; color:#cbd5e1;">${String(l.device || "PC")}</td>
            <td style="font-size:11px; color:#e2e8f0;">${String(l.menu || "Portal")}</td>
          </tr>
        `
          )
          .join("");
      }
    }

    // Populate input GA4 jika ada
    const gaInput = document.getElementById("input-traffic-ga4-id");
    if (gaInput && !gaInput.value) {
      gaInput.value = localStorage.getItem(STORAGE_KEY_GA4_ID) || "";
    }

    // Render Grafik Tren 7 Hari Terakhir (Chart.js)
    renderTraffic7DayChart(data.daily || {});
  }

  function renderTraffic7DayChart(dailyMap) {
    const canvas = document.getElementById("chart-traffic-7days");
    if (!canvas || typeof Chart === "undefined") return;

    const keys = getLast7DateKeys();
    const labels = keys.map(formatShortIndoDate);
    const values = keys.map((k) => Number(dailyMap[k]) || 0);

    if (trafficChartInstance) {
      trafficChartInstance.destroy();
      trafficChartInstance = null;
    }

    const ctx = canvas.getContext("2d");
    const grad = ctx.createLinearGradient(0, 0, 0, 220);
    grad.addColorStop(0, "rgba(16, 185, 129, 0.45)");
    grad.addColorStop(1, "rgba(16, 185, 129, 0.02)");

    trafficChartInstance = new Chart(ctx, {
      type: "line",
      data: {
        labels,
        datasets: [
          {
            label: "Kunjungan Harian",
            data: values,
            borderColor: "#34d399",
            backgroundColor: grad,
            borderWidth: 2.5,
            pointBackgroundColor: "#fbbf24",
            pointBorderColor: "#064e3b",
            pointRadius: 4,
            fill: true,
            tension: 0.35
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false }
        },
        scales: {
          x: {
            ticks: { color: "#94a3b8", font: { size: 11 } },
            grid: { color: "rgba(148,163,184,0.1)" }
          },
          y: {
            beginAtZero: true,
            ticks: { color: "#94a3b8", precision: 0, font: { size: 11 } },
            grid: { color: "rgba(148,163,184,0.1)" }
          }
        }
      }
    });
  }

  function saveGa4MeasurementId() {
    const inp = document.getElementById("input-traffic-ga4-id");
    const val = (inp ? inp.value : "").trim().toUpperCase();
    if (val && !/^G-[A-Z0-9]{6,14}$/.test(val)) {
      if (typeof showToast === "function") {
        showToast("Format Google Analytics ID harus diawali G- (contoh: G-ABC1234567).", "warning");
      }
      return;
    }
    if (val) {
      localStorage.setItem(STORAGE_KEY_GA4_ID, val);
      initOptionalGa4();
      if (typeof showToast === "function") showToast(`✅ Google Analytics 4 (${val}) aktif!`, "success");
    } else {
      localStorage.removeItem(STORAGE_KEY_GA4_ID);
      if (typeof showToast === "function") showToast("Google Analytics 4 dinonaktifkan.", "info");
    }
  }

  function initOptionalGa4() {
    const gaId = localStorage.getItem(STORAGE_KEY_GA4_ID);
    if (!gaId || document.getElementById("sikuncung-ga4-script")) return;
    const s = document.createElement("script");
    s.id = "sikuncung-ga4-script";
    s.async = true;
    s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`;
    document.head.appendChild(s);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date());
    window.gtag("config", gaId);
  }

  function resetLocalTrafficStats() {
    localStorage.removeItem(STORAGE_KEY_TRAFFIC);
    sessionStorage.removeItem(SESSION_KEY_TRACKED);
    cloudTrafficSnapshot = null;
    recordPageVisit();
    if (typeof showToast === "function") showToast("Statistik trafik lokal berhasil direset.", "info");
  }

  window.sikuncungTraffic = {
    recordPageVisit,
    trackTabView,
    renderTrafficAnalyticsUI,
    saveGa4MeasurementId,
    resetLocalTrafficStats
  };

  window.saveGa4MeasurementId = saveGa4MeasurementId;
  window.resetLocalTrafficStats = resetLocalTrafficStats;
})();
