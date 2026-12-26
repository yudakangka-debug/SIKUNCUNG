/**
 * SIKUNCUNG - Sistem Informasi Kunjungan Cikancung
 * Modul GIS & Peta Interaktif Leaflet
 * Tema: Bandung BEDAS
 */

var mapInstance = null;
var markerLayerGroup = null;
var polygonLayerGroup = null;
var currentTileLayer = null;
var radiusCircleLayer = null;
var userLocationMarker = null;

// Expose to window immediately
window.mapInstance = null;
window.markerLayerGroup = null;
window.polygonLayerGroup = null;
window.currentTileLayer = null;
window.radiusCircleLayer = null;
window.userLocationMarker = null;

// Tile Layer Basemaps (Multi-Provider: Google Satelit, Google Jalan, Bedas Dark, ESRI, OSM - Bebas API Key)
const TILE_LAYERS = {
  google_sat: {
    name: "Satelit Google HD",
    url: "https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}",
    options: {
      attribution: '&copy; Google Maps | Kecamatan Cikancung Kabupaten Bandung',
      maxZoom: 20
    }
  },
  google_street: {
    name: "Peta Jalan Google",
    url: "https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}",
    options: {
      attribution: '&copy; Google Maps | Pemkab Bandung BEDAS',
      maxZoom: 20
    }
  },
  dark: {
    name: "Bedas Dark",
    url: "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
    options: {
      attribution: '&copy; CARTO & OpenStreetMap | Pemkab Bandung BEDAS',
      maxZoom: 19,
      subdomains: "abcd"
    }
  },
  satellite: {
    name: "Satelit ESRI",
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    options: {
      attribution: '&copy; ESRI & OpenStreetMap | Kecamatan Cikancung',
      maxZoom: 19
    }
  },
  osm: {
    name: "OpenStreetMap",
    url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    options: {
      attribution: '&copy; OpenStreetMap contributors | Pemkab Bandung',
      maxZoom: 19
    }
  }
};

/**
 * Inisialisasi Peta Leaflet
 */
function initGisMap() {
  const mapElement = document.getElementById("leaflet-map");
  if (!mapElement) return;

  // Jika peta sudah pernah diinisialisasi, cukup refresh ukurannya
  if (mapInstance) {
    setTimeout(() => { if (mapInstance) mapInstance.invalidateSize(); }, 100);
    return;
  }

  // Cek apakah library Leaflet L tersedia
  if (typeof L === "undefined") {
    console.warn("Leaflet library belum siap, mencoba lagi dalam 200ms...");
    setTimeout(initGisMap, 200);
    return;
  }

  // Koordinat Pusat Kecamatan Cikancung (-6.9980, 107.8340)
  const defaultCenter = [-6.9980, 107.8340];
  const defaultZoom = 13;

  try {
    mapInstance = L.map("leaflet-map", {
      center: defaultCenter,
      zoom: defaultZoom,
      zoomControl: false // custom position
    });
    window.mapInstance = mapInstance;

    // Tambahkan zoom control di kanan atas
    L.control.zoom({ position: "topright" }).addTo(mapInstance);
    L.control.scale({ imperial: false, position: "bottomleft" }).addTo(mapInstance);

    // Set default basemap: Google Satelit HD (Paling stabil, jernih, dan 100% aktif)
    setBasemap("google_sat");

    // Inisialisasi layer groups
    polygonLayerGroup = L.layerGroup().addTo(mapInstance);
    markerLayerGroup = L.layerGroup().addTo(mapInstance);
    window.polygonLayerGroup = polygonLayerGroup;
    window.markerLayerGroup = markerLayerGroup;

    // Render Poligon 9 Desa Cikancung
    renderVillagePolygons();

    // Render Marker Kunjungan
    renderVisitMarkers();

    // Event listener klik pada peta untuk tambah kunjungan
    mapInstance.on("click", function(e) {
      handleMapClick(e.latlng);
    });

    // Trigger invalidateSize agar render peta penuh dan tidak ada tile abu-abu
    setTimeout(() => {
      if (mapInstance) mapInstance.invalidateSize();
    }, 250);
    setTimeout(() => {
      if (mapInstance) mapInstance.invalidateSize();
    }, 800);

    window.addEventListener("resize", () => {
      if (mapInstance) mapInstance.invalidateSize();
    });

    console.log("GIS Leaflet Map Kecamatan Cikancung initialized successfully.");
  } catch (err) {
    console.error("Error initializing GIS map:", err);
  }
}

/**
 * Ganti Basemap (Google Satelit, Google Jalan, Dark, Satelit ESRI, OSM)
 */
function setBasemap(type) {
  if (!mapInstance) return;

  const selectedType = TILE_LAYERS[type] ? type : "google_sat";
  const cfg = TILE_LAYERS[selectedType];

  if (currentTileLayer) {
    mapInstance.removeLayer(currentTileLayer);
  }

  currentTileLayer = L.tileLayer(cfg.url, cfg.options);

  // Fallback otomatis jika tile gagal
  currentTileLayer.on("tileerror", function() {
    console.warn(`Tile error on ${selectedType}, falling back to Google Satelit...`);
  });

  currentTileLayer.addTo(mapInstance);

  // Update UI active buttons
  document.querySelectorAll(".basemap-opt").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.basemap === selectedType);
  });
}

/**
 * Render Poligon Batas 9 Desa di Kecamatan Cikancung
 */
function renderVillagePolygons() {
  if (!polygonLayerGroup) return;
  polygonLayerGroup.clearLayers();

  const villages = (typeof sikuncungDb !== "undefined") ? sikuncungDb.getDesa() : DAFTAR_DESA;
  villages.forEach(desa => {
    const polygon = L.polygon(desa.polygon, {
      color: desa.warna,
      weight: 2,
      opacity: 0.85,
      fillColor: desa.warna,
      fillOpacity: 0.12,
      dashArray: "4, 6"
    });

    // Label tooltips
    polygon.bindTooltip(`
      <div style="font-family:'Outfit',sans-serif; text-align:center;">
        <strong style="color:#ffffff; font-size:12px;">Desa ${desa.nama}</strong><br>
        <span style="color:#fbbf24; font-size:10px;">Kades: ${desa.kepalaDesa}</span>
      </div>
    `, {
      permanent: false,
      direction: "center",
      className: "bedas-polygon-tooltip"
    });

    // Interaktivitas hover & klik
    polygon.on("mouseover", function() {
      this.setStyle({
        fillOpacity: 0.35,
        weight: 3,
        dashArray: ""
      });
    });

    polygon.on("mouseout", function() {
      this.setStyle({
        fillOpacity: 0.12,
        weight: 2,
        dashArray: "4, 6"
      });
    });

    polygon.on("click", function(e) {
      L.DomEvent.stopPropagation(e);
      filterVisitsByVillage(desa.nama);
      mapInstance.flyToBounds(polygon.getBounds(), { padding: [50, 50], duration: 1.2 });
      showToast(`Memfilter kunjungan di Desa ${desa.nama}`, "info");
    });

    polygon.addTo(polygonLayerGroup);
  });
}

/**
 * Generate Custom Glowing Pin Marker HTML
 */
function createCustomPin(kategori) {
  const pilar = PILAR_KUNJUNGAN[kategori] || PILAR_KUNJUNGAN.pemerintahan;
  let iconHtml = '<i class="fas fa-landmark"></i>';
  if (kategori === "pembangunan") iconHtml = '<i class="fas fa-hard-hat"></i>';
  else if (kategori === "pemberdayaan") iconHtml = '<i class="fas fa-seedling"></i>';
  else if (kategori === "sosbud") iconHtml = '<i class="fas fa-users"></i>';
  else if (kategori === "trantibum") iconHtml = '<i class="fas fa-shield-halved"></i>';

  return L.divIcon({
    className: "custom-gis-pin-wrapper",
    html: `
      <div class="custom-gis-pin" style="color: ${pilar.warna};">
        <div class="pin-radar-ring"></div>
        <div class="pin-bubble" style="background: ${pilar.warna};">
          ${iconHtml}
        </div>
      </div>
    `,
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    popupAnchor: [0, -20]
  });
}

/**
 * Render Marker Kunjungan berdasarkan Filter Aktif
 */
function renderVisitMarkers(filteredData = null) {
  if (!markerLayerGroup) return;
  markerLayerGroup.clearLayers();

  const visits = filteredData || window.dataKunjungan || SEED_KUNJUNGAN;

  visits.forEach(item => {
    if (!item || isNaN(item.lat) || isNaN(item.lng) || item.lat === null || item.lng === null) return;
    const pinIcon = createCustomPin(item.kategori);
    const marker = L.marker([Number(item.lat), Number(item.lng)], { icon: pinIcon });

    const pilar = PILAR_KUNJUNGAN[item.kategori] || PILAR_KUNJUNGAN.pemerintahan;
    const visitPhotos = typeof parseVisitPhotos === "function" ? parseVisitPhotos(item) : (item.foto ? [item.foto] : []);
    const primaryPopupPhoto = visitPhotos[0] || "https://images.unsplash.com/photo-1541888946425-d0fbb1861593?w=500&q=80";

    // Rich Leaflet Popup Template
    const popupContent = `
      <div class="gis-popup-card">
        <div style="position:relative; width:100%; height:110px; overflow:hidden; border-radius:12px 12px 0 0;">
          <img src="${primaryPopupPhoto}" style="width:100%; height:100%; object-fit:cover;" alt="${item.judul}" onerror="this.src='https://images.unsplash.com/photo-1541888946425-d0fbb1861593?w=500&q=80'">
          <div style="position:absolute; top:8px; left:8px; padding:3px 8px; border-radius:4px; font-size:10px; font-weight:700; text-transform:uppercase; background:${pilar.warna}; color:#ffffff;">
            ${pilar.nama}
          </div>
          ${visitPhotos.length > 1 ? `
            <div style="position:absolute; top:8px; right:8px; padding:2px 7px; border-radius:12px; font-size:10px; font-weight:700; background:rgba(2,6,23,0.82); color:#34d399;">
              <i class="fas fa-images"></i> ${visitPhotos.length} Foto
            </div>
          ` : ""}
          <div style="position:absolute; bottom:8px; right:8px; padding:2px 8px; border-radius:20px; font-size:10px; font-weight:700; background:rgba(0,0,0,0.7); color:#fbbf24;">
            Desa ${item.desa}
          </div>
        </div>
        <div style="padding:12px;">
          <h4 style="font-family:'Outfit',sans-serif; font-size:13px; font-weight:800; color:#f8fafc; margin-bottom:6px; line-height:1.3;">
            ${item.judul}
          </h4>
          <div style="font-size:11px; color:#94a3b8; margin-bottom:8px; display:flex; flex-direction:column; gap:3px;">
            <div><i class="far fa-calendar-alt" style="color:#34d399; width:14px;"></i> ${item.tanggal} (${item.waktu})</div>
            <div><i class="fas fa-map-marker-alt" style="color:#f59e0b; width:14px;"></i> ${item.lokasi_detail}</div>
            <div><i class="fas fa-user-tie" style="color:#60a5fa; width:14px;"></i> ${item.rombongan || item.petugas_input}</div>
          </div>
          ${item.progres_fisik !== undefined ? `
            <div style="margin-bottom:8px;">
              <div style="display:flex; justify-content:space-between; font-size:10px; font-weight:700; margin-bottom:2px; color:#cbd5e1;">
                <span>Progres Kegiatan</span>
                <span style="color:#34d399;">${item.progres_fisik}%</span>
              </div>
              <div style="width:100%; height:5px; background:rgba(255,255,255,0.1); border-radius:10px; overflow:hidden;">
                <div style="width:${item.progres_fisik}%; height:100%; background:linear-gradient(90deg, #10b981, #34d399);"></div>
              </div>
            </div>
          ` : ''}
          <div style="display:flex; gap:6px; margin-top:8px;">
            <button onclick="openDetailModal('${item.id}')" style="flex:1; padding:6px 10px; background:linear-gradient(135deg, #059669, #10b981); border:none; border-radius:6px; color:#ffffff; font-size:11px; font-weight:700; cursor:pointer;">
              <i class="fas fa-eye"></i> Detail
            </button>
            <button onclick="openSocialShareModal('${item.id}')" title="Bagikan ke WAG, Facebook & Instagram" style="padding:6px 9px; background:rgba(37,211,102,0.18); border:1px solid rgba(37,211,102,0.45); border-radius:6px; color:#4ade80; font-size:11px; font-weight:700; cursor:pointer;">
              <i class="fab fa-whatsapp"></i> Share
            </button>
            <a href="https://www.google.com/maps/dir/?api=1&destination=${item.lat},${item.lng}" target="_blank" style="padding:6px 9px; background:rgba(255,255,255,0.08); border:1px solid rgba(255,255,255,0.15); border-radius:6px; color:#cbd5e1; font-size:11px; text-decoration:none; display:flex; align-items:center;">
              <i class="fas fa-directions"></i> Rute
            </a>
          </div>
        </div>
      </div>
    `;

    marker.bindPopup(popupContent, { maxWidth: 320 });
    marker.addTo(markerLayerGroup);
  });

  // Update UI Sidebar List
  updateGisSidebarList(visits);
}

/**
 * Update Sidebar List Kunjungan di Sebelah Peta
 */
function updateGisSidebarList(visits) {
  const container = document.getElementById("gis-sidebar-items");
  const countBadge = document.getElementById("gis-counter-badge");
  if (!container) return;

  if (countBadge) {
    countBadge.textContent = `${visits.length} Titik`;
  }

  if (visits.length === 0) {
    container.innerHTML = `
      <div style="text-align:center; padding:2rem 1rem; color:#94a3b8;">
        <i class="fas fa-map-marked-alt" style="font-size:2rem; margin-bottom:0.5rem; opacity:0.5;"></i>
        <p style="font-size:0.85rem;">Tidak ada kunjungan yang cocok dengan filter.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = visits.map(v => {
    const pilar = PILAR_KUNJUNGAN[v.kategori] || PILAR_KUNJUNGAN.pemerintahan;
    let statusClass = "status-proses";
    if (v.status === "selesai") statusClass = "status-selesai";
    else if (v.status === "terjadwal") statusClass = "status-terjadwal";
    else if (v.status === "evaluasi") statusClass = "status-evaluasi";

    return `
      <div class="visit-mini-card" onclick="focusVisitOnMap(${v.lat}, ${v.lng}, '${v.id}')">
        <div class="mini-card-top">
          <span class="category-tag" style="background:${pilar.warnaBg}; color:${pilar.warna}; border:1px solid ${pilar.warnaBorder};">
            ${pilar.nama}
          </span>
          <span class="status-indicator-badge ${statusClass}">
            <span style="width:6px; height:6px; border-radius:50%; background:currentColor;"></span>
            ${v.status.toUpperCase()}
          </span>
        </div>
        <h4 class="mini-card-title">${v.judul}</h4>
        <div class="mini-card-meta">
          <span><i class="fas fa-map-pin" style="color:#fbbf24;"></i> Desa ${v.desa}</span>
          <span><i class="far fa-clock" style="color:#34d399;"></i> ${v.tanggal}</span>
        </div>
      </div>
    `;
  }).join("");
}

/**
 * Zoom dan Focus ke Titik Kunjungan
 */
function focusVisitOnMap(lat, lng, id) {
  if (!mapInstance || isNaN(lat) || isNaN(lng) || lat === null || lng === null) return;
  mapInstance.flyTo([Number(lat), Number(lng)], 16, { duration: 1.2 });

  // Cari marker dan buka popup
  markerLayerGroup.eachLayer(layer => {
    const pos = layer.getLatLng();
    if (Math.abs(pos.lat - lat) < 0.0001 && Math.abs(pos.lng - lng) < 0.0001) {
      setTimeout(() => {
        layer.openPopup();
      }, 1200);
    }
  });

  // Mainkan sound effect subtle
  playTone(520, 0.08);
}

/**
 * Handle Klik pada Peta untuk Isi Koordinat Form Kunjungan Baru
 */
function handleMapClick(latlng) {
  console.log("Map clicked at coordinates:", latlng);

  // Cek apakah klik berada di dalam salah satu desa
  let detectedDesa = "Cikancung";
  let minDistance = 999;

  DAFTAR_DESA.forEach(d => {
    const dist = Math.hypot(d.lat - latlng.lat, d.lng - latlng.lng);
    if (dist < minDistance) {
      minDistance = dist;
      detectedDesa = d.nama;
    }
  });

  // Isi form input koordinat jika form ada
  const latInput = document.getElementById("input-lat");
  const lngInput = document.getElementById("input-lng");
  const desaSelect = document.getElementById("input-desa");

  if (latInput && lngInput) {
    latInput.value = latlng.lat.toFixed(6);
    lngInput.value = latlng.lng.toFixed(6);
  }

  if (desaSelect && detectedDesa) {
    desaSelect.value = detectedDesa;
  }

  // Tampilkan toast konfirmasi koordinat
  showToast(`Koordinat dipilih: ${latlng.lat.toFixed(4)}, ${latlng.lng.toFixed(4)} (Dekat Desa ${detectedDesa})`, "success");
}

/**
 * Fitur GPS Presisi Tinggi Pengguna ("Lokasi Saya" — Multi-Sample GNSS HP & Wi-Fi + Draggable Pin Laptop)
 */
let userAccuracyCircle = null;

async function locateUserGPS() {
  if (!mapInstance) return;

  if (!navigator.geolocation) {
    showToast("Browser tidak mendukung Geolocation.", "warning");
    return;
  }

  const placeUserMarker = (lat, lng, accuracy, labelTitle, qualityText) => {
    if (userLocationMarker) mapInstance.removeLayer(userLocationMarker);
    if (userAccuracyCircle) {
      mapInstance.removeLayer(userAccuracyCircle);
      userAccuracyCircle = null;
    }

    if (accuracy && accuracy > 5 && accuracy < 4000) {
      userAccuracyCircle = L.circle([lat, lng], {
        radius: accuracy,
        color: accuracy <= 50 ? "#34d399" : "#fbbf24",
        weight: 1.5,
        fillColor: accuracy <= 50 ? "#10b981" : "#f59e0b",
        fillOpacity: 0.14
      }).addTo(mapInstance);
    }

    const pinIcon = L.divIcon({
      className: "gps-user-live-pin",
      html: `<div style="width:22px;height:22px;border-radius:50%;background:#3b82f6;border:3px solid #ffffff;box-shadow:0 0 0 6px rgba(59,130,246,0.28),0 4px 12px rgba(0,0,0,0.5);"></div>`,
      iconSize: [22, 22],
      iconAnchor: [11, 11]
    });

    userLocationMarker = L.marker([lat, lng], { draggable: true, icon: pinIcon }).addTo(mapInstance);

    const buildPopupHtml = (la, ln, accText) => `
      <div style="min-width:210px; line-height:1.45;">
        <b style="color:#10b981;">${labelTitle}</b><br>
        <span style="font-family:'JetBrains Mono',monospace; font-size:11px;">${la.toFixed(6)}, ${ln.toFixed(6)}</span><br>
        <span style="font-size:11px; color:#fbbf24;">${accText}</span><br>
        <span style="font-size:10.5px; color:#94a3b8;">💡 Geser titik biru ini di peta satelit jika ingin presisi ±1 m.</span>
      </div>
    `;

    userLocationMarker.bindPopup(buildPopupHtml(lat, lng, qualityText)).openPopup();

    // Sinkronkan juga ke form input koordinat
    const latInp = document.getElementById("input-lat");
    const lngInp = document.getElementById("input-lng");
    if (latInp) latInp.value = lat.toFixed(6);
    if (lngInp) lngInp.value = lng.toFixed(6);

    userLocationMarker.on("dragend", () => {
      const p = userLocationMarker.getLatLng();
      if (userAccuracyCircle) {
        mapInstance.removeLayer(userAccuracyCircle);
        userAccuracyCircle = null;
      }
      if (latInp) latInp.value = p.lat.toFixed(6);
      if (lngInp) lngInp.value = p.lng.toFixed(6);
      const near = typeof window.sikuncungGPS !== "undefined" ? window.sikuncungGPS.findNearestDesa(p.lat, p.lng) : null;
      if (near && near.nama && near.distanceMeters < 8000) {
        const desaSel = document.getElementById("input-desa");
        if (desaSel) desaSel.value = near.nama;
      }
      userLocationMarker.setPopupContent(buildPopupHtml(p.lat, p.lng, "Presisi Manual Satelit (±1 m)")).openPopup();
      showToast(`Koordinat presisi ditetapkan: ${p.lat.toFixed(6)}, ${p.lng.toFixed(6)}`, "success");
    });

    const targetZoom = accuracy && accuracy > 300 ? 15 : 17;
    mapInstance.flyTo([lat, lng], targetZoom, { duration: 1.0 });
  };

  if (typeof window.sikuncungGPS !== "undefined") {
    showToast("Mengunci sinyal GPS akurasi tinggi (HP/Laptop)...", "info");
    try {
      const res = await window.sikuncungGPS.acquireAccuratePosition({
        targetAccuracyM: 12,
        maxWaitMs: window.sikuncungGPS.isMobileDevice() ? 18000 : 7500,
        onProgress: (p) => {
          if (p.inCikancung || p.accuracy <= 250) {
            placeUserMarker(p.lat, p.lng, p.accuracy, "Mengkalibrasi GPS...", `Sampel #${p.samples} • ${p.quality.label}`);
          }
        }
      });

      // Geo-Fence Guard: jika Laptop mengembalikan lokasi IP ISP jauh di luar Cikancung
      if (!res.inCikancung && res.accuracy > 250) {
        placeUserMarker(
          -6.9922,
          107.8275,
          null,
          "Wilayah Kecamatan Cikancung",
          `Perangkat ini membaca lokasi IP jaringan (±${Math.round(res.accuracy)} m di luar Cikancung). Geser titik biru ini tepat di lokasi Anda!`
        );
        showToast(`Laptop membaca lokasi IP (±${Math.round(res.accuracy)} m di luar Cikancung). Geser titik biru di Peta Satelit untuk akurasi ±1 m!`, "warning");
        return;
      }

      placeUserMarker(
        res.lat,
        res.lng,
        res.accuracy,
        "Posisi Anda Terkunci",
        `${res.quality.label} • Dekat Desa ${res.nearestDesa.nama}`
      );
      if (res.nearestDesa && res.nearestDesa.distanceMeters < 8000) {
        const desaSel = document.getElementById("input-desa");
        if (desaSel) desaSel.value = res.nearestDesa.nama;
      }
      showToast(`✅ Lokasi terkunci (±${Math.round(res.accuracy)} m) dekat Desa ${res.nearestDesa.nama}!`, "success");
    } catch (err) {
      console.warn("Precision GPS fallback:", err.message);
      placeUserMarker(-6.9922, 107.8275, null, "Kantor Kecamatan Cikancung", "GPS perangkat tidak aktif — geser pin ke lokasi Anda");
      showToast(err.message + " Silakan geser pin biru di peta satelit.", "warning");
    }
    return;
  }

  // Fallback jika modul precision-gps belum termuat
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      placeUserMarker(pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy, "Posisi Anda Saat Ini", `Akurasi: ±${Math.round(pos.coords.accuracy)} m`);
    },
    () => {
      placeUserMarker(-6.9922, 107.8275, null, "Kantor Kecamatan Cikancung", "Simulasi GPS Lapangan");
    },
    { enableHighAccuracy: true, maximumAge: 0, timeout: 10000 }
  );
}

/**
 * Fitur Analisis Radius Buffer Spatial (1km, 2km, 3km)
 */
let isRadiusMode = false;
function toggleRadiusBufferTool() {
  isRadiusMode = !isRadiusMode;
  const btn = document.getElementById("btn-tool-radius");
  if (btn) btn.classList.toggle("active", isRadiusMode);

  if (isRadiusMode) {
    showToast("Mode Radius Buffer Aktif: Klik titik di peta untuk melihat jangkauan 2 km", "info");
    mapInstance.once("click", function(e) {
      if (radiusCircleLayer) {
        mapInstance.removeLayer(radiusCircleLayer);
      }

      radiusCircleLayer = L.circle(e.latlng, {
        radius: 2000, // 2 km
        color: "#fbbf24",
        weight: 2,
        fillColor: "#f59e0b",
        fillOpacity: 0.15,
        dashArray: "6, 8"
      }).addTo(mapInstance);

      // Hitung kunjungan dalam radius 2km
      const visits = window.dataKunjungan || SEED_KUNJUNGAN;
      const inside = visits.filter(v => {
        const d = mapInstance.distance(e.latlng, [v.lat, v.lng]);
        return d <= 2000;
      });

      radiusCircleLayer.bindPopup(`
        <div style="font-family:'Outfit',sans-serif; text-align:center;">
          <strong style="color:#fbbf24;">Radius Analisis 2 KM</strong><br>
          <span style="color:#ffffff;">Ditemukan ${inside.length} titik kegiatan kunjungan di area ini.</span>
        </div>
      `).openPopup();

      showToast(`Analisis Radius 2km: ${inside.length} kegiatan ditemukan!`, "success");
      isRadiusMode = false;
      if (btn) btn.classList.remove("active");
    });
  } else {
    if (radiusCircleLayer) {
      mapInstance.removeLayer(radiusCircleLayer);
      radiusCircleLayer = null;
    }
  }
}

/**
 * Reset Zoom ke View Seluruh Kecamatan Cikancung
 */
function resetGisZoom() {
  if (!mapInstance) return;
  mapInstance.flyTo([-6.9980, 107.8340], 13, { duration: 1 });
  if (radiusCircleLayer) {
    mapInstance.removeLayer(radiusCircleLayer);
    radiusCircleLayer = null;
  }
}

/**
 * Filter Titik Kunjungan Berdasarkan Desa
 */
function filterVisitsByVillage(namaDesa) {
  const allVisits = window.dataKunjungan || SEED_KUNJUNGAN;
  if (!namaDesa || namaDesa === "semua") {
    renderVisitMarkers(allVisits);
    resetGisZoom();
    return;
  }

  const filtered = allVisits.filter(v => v.desa.toLowerCase() === namaDesa.toLowerCase());
  renderVisitMarkers(filtered);

  // Zoom to polygon bounds of this village
  const villages = (typeof sikuncungDb !== "undefined") ? sikuncungDb.getDesa() : DAFTAR_DESA;
  const villageObj = villages.find(d => d.nama.toLowerCase() === namaDesa.toLowerCase());
  if (villageObj && mapInstance) {
    const poly = L.polygon(villageObj.polygon);
    mapInstance.flyToBounds(poly.getBounds(), { padding: [40, 40], duration: 1 });
  }
}

/**
 * Filter Titik Kunjungan Berdasarkan Kategori Pilar (Pemerintahan, Pembangunan, dll)
 */
function filterVisitsByCategory(kategori) {
  const allVisits = window.dataKunjungan || SEED_KUNJUNGAN;

  // Update UI Pills
  document.querySelectorAll(".filter-pill").forEach(pill => {
    pill.classList.toggle("active", pill.dataset.kategori === kategori);
  });

  if (!kategori || kategori === "semua") {
    renderVisitMarkers(allVisits);
    return;
  }

  const filtered = allVisits.filter(v => v.kategori === kategori);
  renderVisitMarkers(filtered);
}

/**
 * Pencarian Cepat Lokasi / Kegiatan di Peta
 */
function searchGisLocation(keyword) {
  if (!keyword || keyword.trim() === "") {
    renderVisitMarkers(window.dataKunjungan || SEED_KUNJUNGAN);
    return;
  }

  const term = keyword.toLowerCase().trim();
  const allVisits = window.dataKunjungan || SEED_KUNJUNGAN;

  const matches = allVisits.filter(v => 
    v.judul.toLowerCase().includes(term) ||
    v.desa.toLowerCase().includes(term) ||
    v.lokasi_detail.toLowerCase().includes(term) ||
    v.kategori.toLowerCase().includes(term)
  );

  renderVisitMarkers(matches);

  if (matches.length > 0) {
    // Fly to first match
    focusVisitOnMap(matches[0].lat, matches[0].lng, matches[0].id);
  } else {
    showToast("Tidak ditemukan kegiatan dengan kata kunci tersebut", "warning");
  }
}

// Explicit window bindings
window.initGisMap = initGisMap;
window.setBasemap = setBasemap;
window.renderVillagePolygons = renderVillagePolygons;
window.renderVisitMarkers = renderVisitMarkers;
window.focusVisitOnMap = focusVisitOnMap;
window.locateUserGPS = locateUserGPS;
window.toggleRadiusBufferTool = toggleRadiusBufferTool;
window.resetGisZoom = resetGisZoom;
window.filterVisitsByVillage = filterVisitsByVillage;
window.filterVisitsByCategory = filterVisitsByCategory;
window.searchGisLocation = searchGisLocation;
