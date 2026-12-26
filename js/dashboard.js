/**
 * SIKUNCUNG - Sistem Informasi Kunjungan Cikancung
 * Modul Analytics & Executive Dashboard
 * Chart.js Visualizations & KPI Calculators
 */

let chartTrendInstance = null;
let chartDesaInstance = null;
let chartPilarInstance = null;
let chartStatusInstance = null;

/**
 * Inisialisasi Seluruh Komponen Dashboard
 */
function initDashboard() {
  updateKpiMetrics();
  renderPilarBreakdowns();
  renderDashboardCharts();
  renderVillageLeaderboard();
}

/**
 * Hitung dan Perbarui Nilai KPI Card
 */
function updateKpiMetrics() {
  const visits = window.dataKunjungan || SEED_KUNJUNGAN;

  // 1. Total Kunjungan
  const total = visits.length;
  const elTotal = document.getElementById("kpi-total-kunjungan");
  if (elTotal) elTotal.textContent = total;

  // 2. Kunjungan Selesai & Persentase Selesai
  const selesaiCount = visits.filter(v => v.status === "selesai").length;
  const persentaseSelesai = total > 0 ? Math.round((selesaiCount / total) * 100) : 0;
  const elPersen = document.getElementById("kpi-persen-selesai");
  if (elPersen) elPersen.textContent = `${persentaseSelesai}%`;

  // 3. Total Anggaran Pembangunan Terpantau
  const totalAnggaran = visits.reduce((acc, curr) => acc + (curr.anggaran || 0), 0);
  const elAnggaran = document.getElementById("kpi-total-anggaran");
  if (elAnggaran) {
    if (totalAnggaran >= 1000000000) {
      elAnggaran.textContent = `Rp ${(totalAnggaran / 1000000000).toFixed(2)} M`;
    } else {
      elAnggaran.textContent = `Rp ${(totalAnggaran / 1000000).toFixed(0)} Jt`;
    }
  }

  // 4. Kunjungan Bulan Ini (dinamis sesuai bulan berjalan)
  const nowYM = new Date().toISOString().slice(0, 7);
  const bulanIniCount = visits.filter(v => v.tanggal && String(v.tanggal).startsWith(nowYM)).length;
  const elBulanIni = document.getElementById("kpi-bulan-ini");
  if (elBulanIni) elBulanIni.textContent = bulanIniCount;

  // Highlight di Banner Camat
  const elHeroStat = document.getElementById("hero-kunjungan-count");
  if (elHeroStat) elHeroStat.textContent = total;
}

/**
 * Render Kartu 5 Pilar Bedas beserta Progress Bar
 */
function renderPilarBreakdowns() {
  const visits = window.dataKunjungan || SEED_KUNJUNGAN;
  const total = visits.length || 1;

  const counts = {
    pemerintahan: visits.filter(v => v.kategori === "pemerintahan").length,
    pembangunan: visits.filter(v => v.kategori === "pembangunan").length,
    pemberdayaan: visits.filter(v => v.kategori === "pemberdayaan").length,
    sosbud: visits.filter(v => v.kategori === "sosbud").length,
    trantibum: visits.filter(v => v.kategori === "trantibum").length
  };

  // Update card counts & progress bars
  Object.keys(counts).forEach(key => {
    const count = counts[key];
    const pct = Math.round((count / total) * 100);

    const elCount = document.getElementById(`count-pilar-${key}`);
    const elBar = document.getElementById(`bar-pilar-${key}`);

    if (elCount) elCount.textContent = `${count} Giat`;
    if (elBar) elBar.style.width = `${pct}%`;
  });
}

/**
 * Render Visualisasi Chart.js
 */
function renderDashboardCharts() {
  const visits = window.dataKunjungan || SEED_KUNJUNGAN;

  // Set default Chart.js font & dark mode colors
  Chart.defaults.color = "#94a3b8";
  Chart.defaults.font.family = "'Plus Jakarta Sans', sans-serif";

  // 1. Chart Tren Kunjungan (Area Gradient Line)
  renderTrendChart(visits);

  // 2. Chart Distribusi 4 Pilar (Doughnut)
  renderPilarChart(visits);

  // 3. Chart Sebaran per Desa (Bar Chart)
  renderDesaChart(visits);

  // 4. Chart Status Kunjungan (Doughnut / Pie)
  renderStatusChart(visits);
}

/**
 * 1. Chart Tren Kunjungan
 */
function renderTrendChart(visits) {
  const ctx = document.getElementById("chart-trend");
  if (!ctx) return;

  if (chartTrendInstance) {
    chartTrendInstance.destroy();
  }

  // Kelompokkan data riil 6 bulan terakhir berdasarkan tanggal kunjungan dari Google Spreadsheet
  const monthNames = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
  const now = new Date();
  const buckets = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    buckets.push({ ym, label: `${monthNames[d.getMonth()]} ${d.getFullYear()}` });
  }
  const labels = buckets.map(b => b.label);
  const countByCat = (cat) => buckets.map(b =>
    visits.filter(v => v.kategori === cat && v.tanggal && String(v.tanggal).startsWith(b.ym)).length
  );
  const dataPemerintahan = countByCat("pemerintahan");
  const dataPembangunan = countByCat("pembangunan");
  const dataPemberdayaan = countByCat("pemberdayaan");
  const dataSosbud = countByCat("sosbud");
  const dataTrantibum = countByCat("trantibum");

  chartTrendInstance = new Chart(ctx, {
    type: "line",
    data: {
      labels: labels,
      datasets: [
        {
          label: "Pemerintahan",
          data: dataPemerintahan,
          borderColor: "#3b82f6",
          backgroundColor: "rgba(59, 130, 246, 0.1)",
          tension: 0.4,
          fill: true,
          pointRadius: 4,
          pointBackgroundColor: "#3b82f6"
        },
        {
          label: "Pembangunan",
          data: dataPembangunan,
          borderColor: "#f59e0b",
          backgroundColor: "rgba(245, 158, 11, 0.1)",
          tension: 0.4,
          fill: true,
          pointRadius: 4,
          pointBackgroundColor: "#f59e0b"
        },
        {
          label: "Pemberdayaan",
          data: dataPemberdayaan,
          borderColor: "#10b981",
          backgroundColor: "rgba(16, 185, 129, 0.15)",
          tension: 0.4,
          fill: true,
          pointRadius: 4,
          pointBackgroundColor: "#10b981"
        },
        {
          label: "Sosial Budaya",
          data: dataSosbud,
          borderColor: "#ec4899",
          backgroundColor: "rgba(236, 72, 153, 0.1)",
          tension: 0.4,
          fill: true,
          pointRadius: 4,
          pointBackgroundColor: "#ec4899"
        },
        {
          label: "Trantibum",
          data: dataTrantibum,
          borderColor: "#ef4444",
          backgroundColor: "rgba(239, 68, 68, 0.1)",
          tension: 0.4,
          fill: true,
          pointRadius: 4,
          pointBackgroundColor: "#ef4444"
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: "top",
          labels: {
            boxWidth: 12,
            usePointStyle: true,
            font: { size: 11, weight: 'bold' }
          }
        },
        tooltip: {
          backgroundColor: "rgba(12, 21, 36, 0.95)",
          titleFont: { weight: "bold" },
          borderColor: "rgba(16, 185, 129, 0.3)",
          borderWidth: 1,
          padding: 10
        }
      },
      scales: {
        x: {
          grid: { color: "rgba(255, 255, 255, 0.05)" }
        },
        y: {
          beginAtZero: true,
          grid: { color: "rgba(255, 255, 255, 0.05)" }
        }
      }
    }
  });
}

/**
 * 2. Chart Distribusi 5 Pilar (Doughnut)
 */
function renderPilarChart(visits) {
  const ctx = document.getElementById("chart-pilar");
  if (!ctx) return;

  if (chartPilarInstance) {
    chartPilarInstance.destroy();
  }

  const counts = [
    visits.filter(v => v.kategori === "pemerintahan").length,
    visits.filter(v => v.kategori === "pembangunan").length,
    visits.filter(v => v.kategori === "pemberdayaan").length,
    visits.filter(v => v.kategori === "sosbud").length,
    visits.filter(v => v.kategori === "trantibum").length
  ];

  chartPilarInstance = new Chart(ctx, {
    type: "doughnut",
    data: {
      labels: ["Pemerintahan", "Pembangunan", "Pemberdayaan", "Sosial Budaya", "Trantibum"],
      datasets: [
        {
          data: counts,
          backgroundColor: ["#3b82f6", "#f59e0b", "#10b981", "#ec4899", "#ef4444"],
          borderColor: "#0c1524",
          borderWidth: 3,
          hoverOffset: 6
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: "bottom",
          labels: {
            boxWidth: 10,
            usePointStyle: true,
            font: { size: 11 }
          }
        }
      },
      cutout: "68%"
    }
  });
}

/**
 * 3. Chart Sebaran per 9 Desa (Bar)
 */
function renderDesaChart(visits) {
  const ctx = document.getElementById("chart-desa");
  if (!ctx) return;

  if (chartDesaInstance) {
    chartDesaInstance.destroy();
  }

  const desaLabels = DAFTAR_DESA.map(d => d.nama);
  const dataCounts = DAFTAR_DESA.map(d => {
    return visits.filter(v => v.desa.toLowerCase() === d.nama.toLowerCase()).length;
  });

  chartDesaInstance = new Chart(ctx, {
    type: "bar",
    data: {
      labels: desaLabels,
      datasets: [
        {
          label: "Jumlah Kunjungan",
          data: dataCounts,
          backgroundColor: DAFTAR_DESA.map(d => d.warna || "#10b981"),
          borderRadius: 6,
          borderSkipped: false
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      indexAxis: "y", // Horizontal Bar
      plugins: {
        legend: { display: false }
      },
      scales: {
        x: {
          beginAtZero: true,
          grid: { color: "rgba(255, 255, 255, 0.05)" }
        },
        y: {
          grid: { display: false }
        }
      }
    }
  });
}

/**
 * 4. Chart Status Kunjungan (Selesai, Proses, Terjadwal, Evaluasi)
 */
function renderStatusChart(visits) {
  const ctx = document.getElementById("chart-status");
  if (!ctx) return;

  if (chartStatusInstance) {
    chartStatusInstance.destroy();
  }

  const selesai = visits.filter(v => v.status === "selesai").length;
  const proses = visits.filter(v => v.status === "proses").length;
  const terjadwal = visits.filter(v => v.status === "terjadwal").length;
  const evaluasi = visits.filter(v => v.status === "evaluasi").length;

  chartStatusInstance = new Chart(ctx, {
    type: "pie",
    data: {
      labels: ["Selesai", "Proses", "Terjadwal", "Evaluasi"],
      datasets: [
        {
          data: [selesai, proses, terjadwal, evaluasi],
          backgroundColor: ["#10b981", "#f59e0b", "#3b82f6", "#ef4444"],
          borderColor: "#0c1524",
          borderWidth: 2
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: "bottom",
          labels: {
            boxWidth: 10,
            usePointStyle: true,
            font: { size: 10 }
          }
        }
      }
    }
  });
}

/**
 * Leaderboard 9 Desa Teraktif di Cikancung
 */
function renderVillageLeaderboard() {
  const container = document.getElementById("village-leaderboard-items");
  if (!container) return;

  const visits = window.dataKunjungan || SEED_KUNJUNGAN;

  // Urutkan desa berdasarkan jumlah kunjungan
  const sortedDesa = DAFTAR_DESA.map(d => {
    const list = visits.filter(v => v.desa.toLowerCase() === d.nama.toLowerCase());
    return {
      nama: d.nama,
      kades: d.kepalaDesa,
      count: list.length,
      selesaiCount: list.filter(v => v.status === "selesai").length
    };
  }).sort((a, b) => b.count - a.count);

  container.innerHTML = sortedDesa.map((item, idx) => {
    let rankBadgeClass = "";
    if (idx === 0) rankBadgeClass = "rank-top-1";
    else if (idx === 1) rankBadgeClass = "rank-top-2";
    else if (idx === 2) rankBadgeClass = "rank-top-3";

    return `
      <div class="leaderboard-row">
        <div class="village-rank-left">
          <div class="rank-number ${rankBadgeClass}">${idx + 1}</div>
          <div>
            <div class="village-name-strong">Desa ${item.nama}</div>
            <div class="village-kades-sub">Kades: ${item.kades}</div>
          </div>
        </div>
        <div class="village-stats-right">
          <span style="color:#34d399; font-weight:700;"><i class="fas fa-check-circle"></i> ${item.selesaiCount} Beres</span>
          <span style="background:rgba(255,255,255,0.08); padding:2px 8px; border-radius:12px; font-weight:700;">${item.count} Kunjungan</span>
        </div>
      </div>
    `;
  }).join("");
}
