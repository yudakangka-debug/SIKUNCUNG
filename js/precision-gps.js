/**
 * ============================================================================
 * SIKUNCUNG v2.6 BEDAS — Precision GPS & Hybrid Pin-Picker Engine
 * Akurat di HP (Multi-Sample GNSS High-Accuracy Lock <= 15m) &
 * Akurat di Laptop/PC (Wi-Fi Lock + Satelit Google HD Draggable Pin + Cari Alamat)
 * ============================================================================
 */

(function () {
  let activeWatchId = null;
  let activeTimeoutId = null;
  let miniMapInstance = null;
  let miniPinMarker = null;
  let miniAccuracyCircle = null;

  function isMobileDevice() {
    return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || "");
  }

  /**
   * Hitung jarak Haversine (meter) antara 2 koordinat
   */
  function haversineMeters(lat1, lng1, lat2, lng2) {
    const R = 6371000;
    const toRad = (deg) => (deg * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  /**
   * Deteksi Desa Terdekat di Kecamatan Cikancung
   */
  function findNearestDesa(lat, lng) {
    const villages =
      typeof sikuncungDb !== "undefined"
        ? sikuncungDb.getDesa()
        : typeof DAFTAR_DESA !== "undefined"
        ? DAFTAR_DESA
        : [];
    if (!villages.length) return { nama: "Cikancung", distanceMeters: 0 };

    let best = villages[0];
    let minDist = Infinity;
    for (const d of villages) {
      const dist = haversineMeters(lat, lng, d.lat, d.lng);
      if (dist < minDist) {
        minDist = dist;
        best = d;
      }
    }
    return { nama: best.nama, distanceMeters: Math.round(minDist), desa: best };
  }

  /**
   * Klasifikasi Kualitas Akurasi GPS (HP vs Laptop)
   */
  function classifyAccuracy(accuracy) {
    const acc = Math.round(accuracy || 999);
    const mobile = isMobileDevice();
    if (acc <= 20) {
      return {
        level: "excellent",
        color: "#34d399",
        bg: "rgba(16, 185, 129, 0.16)",
        label: `±${acc} m • Sangat Akurat (Satelit GPS)`
      };
    }
    if (acc <= 80) {
      return {
        level: "good",
        color: "#60a5fa",
        bg: "rgba(59, 130, 246, 0.16)",
        label: `±${acc} m • Akurat (${mobile ? "GPS/Jaringan" : "Wi-Fi Laptop"})`
      };
    }
    if (acc <= 350) {
      return {
        level: "medium",
        color: "#fbbf24",
        bg: "rgba(245, 158, 11, 0.16)",
        label: `±${acc} m • ${mobile ? "Sinyal Lemah" : "Wi-Fi Laptop"} — Geser pin di peta satelit agar tepat ±1 m`
      };
    }
    return {
      level: "low",
      color: "#f87171",
      bg: "rgba(239, 68, 68, 0.16)",
      label: `±${acc} m • Lokasi Jaringan/IP — Geser pin atau cari kampung di peta satelit!`
    };
  }

  function stopActiveWatch() {
    if (activeWatchId !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(activeWatchId);
      activeWatchId = null;
    }
    if (activeTimeoutId !== null) {
      clearTimeout(activeTimeoutId);
      activeTimeoutId = null;
    }
  }

  /**
   * Multi-Sample High-Accuracy GPS Lock
   * Mengambil beberapa sampel watchPosition(enableHighAccuracy:true, maximumAge:0)
   * dan memilih sampel dengan akurasi terbaik (berhenti lebih cepat jika <= targetAccuracyM).
   */
  function acquireAccuratePosition(options = {}) {
    const targetAccuracyM = options.targetAccuracyM || 15;
    const maxWaitMs = options.maxWaitMs || (isMobileDevice() ? 9500 : 6500);
    const onProgress = typeof options.onProgress === "function" ? options.onProgress : null;

    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error("Browser ini tidak mendukung Geolocation / GPS."));
        return;
      }

      stopActiveWatch();

      let bestPos = null;
      let sampleCount = 0;
      let settled = false;

      const finish = () => {
        if (settled) return;
        settled = true;
        stopActiveWatch();
        if (bestPos) {
          resolve({
            lat: bestPos.coords.latitude,
            lng: bestPos.coords.longitude,
            accuracy: bestPos.coords.accuracy,
            samples: sampleCount,
            quality: classifyAccuracy(bestPos.coords.accuracy),
            nearestDesa: findNearestDesa(bestPos.coords.latitude, bestPos.coords.longitude)
          });
        } else {
          reject(new Error("Tidak dapat mengunci sinyal GPS. Pastikan izin Lokasi (Location) aktif di perangkat."));
        }
      };

      activeTimeoutId = setTimeout(finish, maxWaitMs);

      activeWatchId = navigator.geolocation.watchPosition(
        (pos) => {
          sampleCount++;
          if (!bestPos || pos.coords.accuracy < bestPos.coords.accuracy) {
            bestPos = pos;
          }
          if (onProgress) {
            onProgress({
              lat: bestPos.coords.latitude,
              lng: bestPos.coords.longitude,
              accuracy: bestPos.coords.accuracy,
              samples: sampleCount,
              quality: classifyAccuracy(bestPos.coords.accuracy)
            });
          }
          // Berhenti seketika begitu sinyal satelit super akurat tercapai!
          if (bestPos.coords.accuracy <= targetAccuracyM && sampleCount >= 1) {
            finish();
          }
        },
        (err) => {
          if (bestPos) {
            finish();
          } else {
            settled = true;
            stopActiveWatch();
            let msg = "Gagal mengakses GPS.";
            if (err.code === 1) {
              msg = "Izin akses Lokasi ditolak! Aktifkan izin Lokasi di pengaturan browser / Windows Location.";
            } else if (err.code === 2) {
              msg = "Sinyal lokasi perangkat tidak tersedia. Nyalakan GPS (HP) atau Wi-Fi + Location Services (Laptop).";
            } else if (err.code === 3) {
              msg = "Waktu pencarian GPS habis. Coba lagi di area terbuka atau geser pin di Peta Satelit.";
            }
            reject(new Error(msg));
          }
        },
        {
          enableHighAccuracy: true,
          maximumAge: 0,
          timeout: maxWaitMs + 3000
        }
      );
    });
  }

  /**
   * Reverse Geocoding ringan (OSM Nominatim) untuk saran nama lokasi / kampung
   */
  async function reverseGeocode(lat, lng) {
    try {
      const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}&zoom=17&addressdetails=1`;
      const resp = await fetch(url, { headers: { Accept: "application/json" } });
      if (!resp.ok) return null;
      const data = await resp.json();
      if (!data) return null;
      const a = data.address || {};
      const parts = [a.road || a.hamlet || a.neighbourhood || a.suburb, a.village || a.town].filter(Boolean);
      return parts.length ? parts.join(", ") : (data.display_name || "").split(",").slice(0, 2).join(",");
    } catch (e) {
      return null;
    }
  }

  /**
   * Pencarian Alamat / Kampung di Kecamatan Cikancung (Sangat Membantu di Laptop!)
   */
  async function searchAddressCikancung(query) {
    const q = String(query || "").trim();
    if (!q) return null;
    const fullQuery = /cikancung|bandung/i.test(q) ? q : `${q}, Cikancung, Bandung, Jawa Barat`;
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=${encodeURIComponent(fullQuery)}`;
      const resp = await fetch(url, { headers: { Accept: "application/json" } });
      if (!resp.ok) return null;
      const arr = await resp.json();
      if (Array.isArray(arr) && arr.length > 0) {
        return {
          lat: parseFloat(arr[0].lat),
          lng: parseFloat(arr[0].lon),
          displayName: arr[0].display_name
        };
      }
      return null;
    } catch (e) {
      return null;
    }
  }

  /**
   * Update Status Badge Akurasi GPS di Form Input Kunjungan
   */
  function updateFormGpsStatus(text, color = "#34d399", bg = "rgba(16,185,129,0.14)") {
    const el = document.getElementById("input-gps-accuracy-status");
    if (!el) return;
    el.style.display = "flex";
    el.style.color = color;
    el.style.background = bg;
    el.style.borderColor = color + "66";
    el.innerHTML = `<i class="fas fa-satellite-dish"></i> <span>${text}</span>`;
  }

  /**
   * Inisialisasi / Update Mini Satelit Pin-Picker Map di Form Input Kunjungan
   */
  function ensureMiniPinMap(lat, lng, accuracy = null) {
    const container = document.getElementById("input-gps-mini-map");
    if (!container || typeof L === "undefined") return;

    const wrap = document.getElementById("input-gps-mini-map-wrapper");
    if (wrap) wrap.style.display = "block";

    const safeLat = isNaN(lat) ? -6.9922 : lat;
    const safeLng = isNaN(lng) ? 107.8275 : lng;

    if (!miniMapInstance) {
      miniMapInstance = L.map("input-gps-mini-map", {
        center: [safeLat, safeLng],
        zoom: 17,
        zoomControl: true
      });

      // Satelit Google Hybrid HD (Foto Satelit + Nama Jalan & Kampung — super mudah untuk presisi di Laptop!)
      L.tileLayer("https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}", {
        maxZoom: 21,
        attribution: "Satelit Google HD"
      }).addTo(miniMapInstance);

      const pinIcon = L.divIcon({
        className: "mini-gps-pin",
        html: `<div style="width:26px;height:26px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:linear-gradient(135deg,#10b981,#fbbf24);border:2.5px solid #ffffff;box-shadow:0 4px 16px rgba(0,0,0,0.65);display:flex;align-items:center;justify-content:center;"><div style="width:8px;height:8px;border-radius:50%;background:#ffffff;transform:rotate(45deg);"></div></div>`,
        iconSize: [26, 26],
        iconAnchor: [13, 26]
      });

      miniPinMarker = L.marker([safeLat, safeLng], { draggable: true, icon: pinIcon }).addTo(miniMapInstance);
      miniPinMarker.bindTooltip("Geser pin ini ke titik tepat lokasi!", { direction: "top", offset: [0, -24] });

      const syncFromManualPin = (latlng) => {
        const latEl = document.getElementById("input-lat");
        const lngEl = document.getElementById("input-lng");
        if (latEl) latEl.value = latlng.lat.toFixed(6);
        if (lngEl) lngEl.value = latlng.lng.toFixed(6);
        if (miniAccuracyCircle) {
          miniMapInstance.removeLayer(miniAccuracyCircle);
          miniAccuracyCircle = null;
        }
        const near = findNearestDesa(latlng.lat, latlng.lng);
        const desaSel = document.getElementById("input-desa");
        if (desaSel && near && near.nama && near.distanceMeters < 6000) {
          desaSel.value = near.nama;
        }
        updateFormGpsStatus(
          `Pin Presisi Satelit (±1 m) • ${latlng.lat.toFixed(6)}, ${latlng.lng.toFixed(6)} • Dekat Desa ${near.nama}`,
          "#34d399",
          "rgba(16, 185, 129, 0.16)"
        );
      };

      miniPinMarker.on("dragend", () => syncFromManualPin(miniPinMarker.getLatLng()));
      miniMapInstance.on("click", (e) => {
        miniPinMarker.setLatLng(e.latlng);
        syncFromManualPin(e.latlng);
      });
    } else {
      miniPinMarker.setLatLng([safeLat, safeLng]);
      const zoomLevel = accuracy && accuracy > 300 ? 15 : 18;
      miniMapInstance.setView([safeLat, safeLng], zoomLevel);
    }

    if (miniAccuracyCircle) {
      miniMapInstance.removeLayer(miniAccuracyCircle);
      miniAccuracyCircle = null;
    }
    if (accuracy && accuracy > 5 && accuracy < 3000) {
      miniAccuracyCircle = L.circle([safeLat, safeLng], {
        radius: accuracy,
        color: accuracy <= 50 ? "#34d399" : "#fbbf24",
        weight: 1.5,
        fillColor: accuracy <= 50 ? "#10b981" : "#f59e0b",
        fillOpacity: 0.14
      }).addTo(miniMapInstance);
    }

    setTimeout(() => {
      if (miniMapInstance) miniMapInstance.invalidateSize();
    }, 180);
  }

  /**
   * Tombol "Ambil GPS Akurat" di Form Input Kunjungan Baru
   */
  async function captureFormPrecisionGPS() {
    const btn = document.getElementById("btn-form-precision-gps");
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Mengunci GPS...';
    }
    updateFormGpsStatus(
      isMobileDevice()
        ? "Mengunci sinyal satelit GPS HP (High Accuracy)..."
        : "Mengunci lokasi Wi-Fi / Windows Location Laptop...",
      "#60a5fa",
      "rgba(59, 130, 246, 0.15)"
    );

    try {
      const res = await acquireAccuratePosition({
        targetAccuracyM: 15,
        maxWaitMs: isMobileDevice() ? 9500 : 6000,
        onProgress: (p) => {
          updateFormGpsStatus(
            `Mengkalibrasi sinyal (sampel #${p.samples})... akurasi saat ini ±${Math.round(p.accuracy)} m`,
            p.quality.color,
            p.quality.bg
          );
          ensureMiniPinMap(p.lat, p.lng, p.accuracy);
        }
      });

      const latEl = document.getElementById("input-lat");
      const lngEl = document.getElementById("input-lng");
      const desaSel = document.getElementById("input-desa");
      const lokasiEl = document.getElementById("input-lokasi");

      if (latEl) latEl.value = res.lat.toFixed(6);
      if (lngEl) lngEl.value = res.lng.toFixed(6);
      if (desaSel && res.nearestDesa && res.nearestDesa.distanceMeters < 8000) {
        desaSel.value = res.nearestDesa.nama;
      }

      ensureMiniPinMap(res.lat, res.lng, res.accuracy);
      updateFormGpsStatus(
        `${res.quality.label} • Dekat Desa ${res.nearestDesa.nama}`,
        res.quality.color,
        res.quality.bg
      );

      // Isi saran nama lokasi otomatis jika kolom lokasi masih kosong
      if (lokasiEl && !lokasiEl.value.trim()) {
        const addr = await reverseGeocode(res.lat, res.lng);
        if (addr && !lokasiEl.value.trim()) {
          lokasiEl.value = addr;
        }
      }

      if (typeof showToast === "function") {
        if (res.accuracy <= 80) {
          showToast(`✅ GPS terkunci akurat (±${Math.round(res.accuracy)} m) di sekitar Desa ${res.nearestDesa.nama}!`, "success");
        } else {
          showToast(`Lokasi terdeteksi (±${Math.round(res.accuracy)} m). Geser pin di Peta Satelit di bawah agar tepat ke titik lokasi!`, "info");
        }
      }
      if (typeof playTone === "function") playTone(760, 0.12);
    } catch (err) {
      updateFormGpsStatus(
        `${err.message} Gunakan Peta Satelit di bawah untuk klik/geser pin secara manual (±1 m).`,
        "#f87171",
        "rgba(239, 68, 68, 0.14)"
      );
      const curLat = parseFloat(document.getElementById("input-lat")?.value) || -6.9922;
      const curLng = parseFloat(document.getElementById("input-lng")?.value) || 107.8275;
      ensureMiniPinMap(curLat, curLng, null);
      if (typeof showToast === "function") showToast(err.message, "warning");
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = '<i class="fas fa-location-crosshairs"></i> Ambil GPS Akurat';
      }
    }
  }

  /**
   * Toggle Mini Peta Satelit di Form Input (untuk klik/geser pin manual di Laptop/HP)
   */
  function toggleFormSatellitePicker() {
    const wrap = document.getElementById("input-gps-mini-map-wrapper");
    if (!wrap) return;
    if (wrap.style.display === "block") {
      wrap.style.display = "none";
      return;
    }
    const curLat = parseFloat(document.getElementById("input-lat")?.value) || -6.9922;
    const curLng = parseFloat(document.getElementById("input-lng")?.value) || 107.8275;
    ensureMiniPinMap(curLat, curLng, null);
  }

  /**
   * Cari Kampung / Jalan / Tempat di Mini Peta Satelit (Khusus Memudahkan Laptop)
   */
  async function handleSearchMiniMapLocation() {
    const inp = document.getElementById("input-minimap-search");
    const q = inp ? inp.value.trim() : "";
    if (!q) {
      if (typeof showToast === "function") showToast("Ketik nama kampung, jalan, sekolah, atau kantor desa terlebih dahulu.", "info");
      return;
    }

    // Cek dulu kecocokan langsung nama 9 Desa Cikancung
    const villages = typeof sikuncungDb !== "undefined" ? sikuncungDb.getDesa() : [];
    const exactDesa = villages.find(d => q.toLowerCase() === d.nama.toLowerCase() || q.toLowerCase() === ("desa " + d.nama.toLowerCase()));
    if (exactDesa) {
      document.getElementById("input-lat").value = exactDesa.lat.toFixed(6);
      document.getElementById("input-lng").value = exactDesa.lng.toFixed(6);
      ensureMiniPinMap(exactDesa.lat, exactDesa.lng, null);
      updateFormGpsStatus(`Titik diarahkan ke Desa ${exactDesa.nama} — geser pin untuk lokasi persis.`, "#34d399", "rgba(16,185,129,0.15)");
      return;
    }

    updateFormGpsStatus(`Mencari "${q}" di wilayah Cikancung...`, "#60a5fa", "rgba(59,130,246,0.15)");
    const found = await searchAddressCikancung(q);
    if (found && !isNaN(found.lat) && !isNaN(found.lng)) {
      document.getElementById("input-lat").value = found.lat.toFixed(6);
      document.getElementById("input-lng").value = found.lng.toFixed(6);
      const near = findNearestDesa(found.lat, found.lng);
      const desaSel = document.getElementById("input-desa");
      if (desaSel && near && near.distanceMeters < 8000) desaSel.value = near.nama;
      ensureMiniPinMap(found.lat, found.lng, null);
      updateFormGpsStatus(`Ditemukan: ${found.displayName.split(",").slice(0, 2).join(",")} — geser pin jika perlu presisi ±1 m.`, "#34d399", "rgba(16,185,129,0.16)");
      if (typeof showToast === "function") showToast("Lokasi ditemukan di Peta Satelit!", "success");
    } else {
      updateFormGpsStatus(`"${q}" tidak ditemukan otomatis. Silakan geser pin langsung di Peta Satelit.`, "#fbbf24", "rgba(245,158,11,0.15)");
    }
  }

  window.sikuncungGPS = {
    isMobileDevice,
    haversineMeters,
    findNearestDesa,
    classifyAccuracy,
    acquireAccuratePosition,
    reverseGeocode,
    searchAddressCikancung,
    ensureMiniPinMap,
    captureFormPrecisionGPS,
    toggleFormSatellitePicker,
    handleSearchMiniMapLocation
  };

  window.captureFormPrecisionGPS = captureFormPrecisionGPS;
  window.toggleFormSatellitePicker = toggleFormSatellitePicker;
  window.handleSearchMiniMapLocation = handleSearchMiniMapLocation;
})();
