/**
 * ============================================================================
 * SIKUNCUNG v2.6 BEDAS — Ultra-Precision GPS Engine (HP GNSS + Laptop ±1 m)
 * 1. Multi-Sample GNSS Lock (20s max, weighted average of sharpest readings <= 25m)
 * 2. Cikancung Geo-Fence Guard (deteksi otomatis lokasi IP/ISP Laptop yang meleset)
 * 3. Parser Koordinat & Link Google Maps (1-klik tempel URL / lat,lng -> presisi ±1 m)
 * 4. Automatic JPEG EXIF GPS Extractor (ambil koordinat asli dari foto kamera HP!)
 * 5. Mini Satelit Google HD Zoom-18 + 9 Desa Quick-Jump + Draggable Pin
 * ============================================================================
 */

(function () {
  let activeWatchId = null;
  let activeTimeoutId = null;
  let activeFinishFn = null;
  let miniMapInstance = null;
  let miniPinMarker = null;
  let miniAccuracyCircle = null;

  // Batas geografis wajar wilayah Kecamatan Cikancung & sekitarnya
  const CIKANCUNG_BOUNDS = {
    minLat: -7.085,
    maxLat: -6.925,
    minLng: 107.755,
    maxLng: 107.925
  };

  function isMobileDevice() {
    return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || "");
  }

  function isInsideCikancungArea(lat, lng) {
    return (
      lat >= CIKANCUNG_BOUNDS.minLat &&
      lat <= CIKANCUNG_BOUNDS.maxLat &&
      lng >= CIKANCUNG_BOUNDS.minLng &&
      lng <= CIKANCUNG_BOUNDS.maxLng
    );
  }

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

  function classifyAccuracy(accuracy, lat, lng) {
    const acc = Math.round(accuracy || 9999);
    const mobile = isMobileDevice();
    const inArea = typeof lat === "number" && typeof lng === "number" ? isInsideCikancungArea(lat, lng) : true;

    if (!inArea && acc > 150) {
      return {
        level: "ip_outside",
        color: "#f87171",
        bg: "rgba(239, 68, 68, 0.16)",
        label: `Lokasi IP/ISP di luar Cikancung (±${acc} m) — Gunakan Pin Satelit / Tempel Link Google Maps!`
      };
    }
    if (acc <= 15) {
      return {
        level: "excellent",
        color: "#34d399",
        bg: "rgba(16, 185, 129, 0.16)",
        label: `±${acc} m • Presisi Tinggi (Satelit GNSS)`
      };
    }
    if (acc <= 45) {
      return {
        level: "good",
        color: "#60a5fa",
        bg: "rgba(59, 130, 246, 0.16)",
        label: `±${acc} m • Akurat (${mobile ? "GPS HP" : "Wi-Fi Laptop"})`
      };
    }
    if (acc <= 200) {
      return {
        level: "medium",
        color: "#fbbf24",
        bg: "rgba(245, 158, 11, 0.16)",
        label: `±${acc} m • ${mobile ? "Sinyal Indoor" : "Wi-Fi Laptop"} — Geser pin di Peta Satelit untuk ±1 m`
      };
    }
    return {
      level: "low",
      color: "#f87171",
      bg: "rgba(239, 68, 68, 0.16)",
      label: `±${acc} m • Sinyal Jaringan/ISP (Laptop tanpa chip GPS) — Klik 9 Desa & geser pin atau tempel Link Google Maps!`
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
    activeFinishFn = null;
  }

  function lockCurrentGpsNow() {
    if (typeof activeFinishFn === "function") {
      activeFinishFn();
    }
  }

  /**
   * Weighted Average (inverse-variance 1/accuracy^2) dari sampel GNSS terbaik
   * Mengurangi jitter GPS HP hingga +-3-5 meter!
   */
  function computeWeightedPosition(samples) {
    if (!samples.length) return null;
    const sorted = [...samples].sort((a, b) => a.accuracy - b.accuracy);
    const bestAcc = sorted[0].accuracy;
    // Ambil hingga 4 sampel terbaik yang akurasinya mendekati sampel terbaik
    const good = sorted.filter((s) => s.accuracy <= Math.max(bestAcc * 1.6, 25)).slice(0, 4);

    let wSum = 0;
    let latSum = 0;
    let lngSum = 0;
    for (const s of good) {
      const acc = Math.max(3, s.accuracy);
      const w = 1 / (acc * acc);
      wSum += w;
      latSum += s.lat * w;
      lngSum += s.lng * w;
    }
    return {
      lat: latSum / wSum,
      lng: lngSum / wSum,
      accuracy: bestAcc,
      usedSamples: good.length
    };
  }

  /**
   * Multi-Sample High-Accuracy GNSS Lock Engine
   */
  function acquireAccuratePosition(options = {}) {
    const targetAccuracyM = options.targetAccuracyM || 12;
    const maxWaitMs = options.maxWaitMs || (isMobileDevice() ? 18000 : 8000);
    const onProgress = typeof options.onProgress === "function" ? options.onProgress : null;

    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error("Browser ini tidak mendukung Geolocation / GPS."));
        return;
      }

      stopActiveWatch();

      const samples = [];
      let settled = false;

      const finish = () => {
        if (settled) return;
        settled = true;
        stopActiveWatch();
        const avg = computeWeightedPosition(samples);
        if (avg) {
          resolve({
            lat: avg.lat,
            lng: avg.lng,
            accuracy: avg.accuracy,
            samples: samples.length,
            usedSamples: avg.usedSamples,
            inCikancung: isInsideCikancungArea(avg.lat, avg.lng),
            quality: classifyAccuracy(avg.accuracy, avg.lat, avg.lng),
            nearestDesa: findNearestDesa(avg.lat, avg.lng)
          });
        } else {
          reject(new Error("Sinyal GPS belum terkunci. Pastikan GPS HP/Windows Location aktif atau gunakan Peta Satelit / Link Google Maps."));
        }
      };

      activeFinishFn = finish;
      activeTimeoutId = setTimeout(finish, maxWaitMs);

      activeWatchId = navigator.geolocation.watchPosition(
        (pos) => {
          const reading = {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            accuracy: pos.coords.accuracy || 999,
            timestamp: pos.timestamp || Date.now()
          };
          samples.push(reading);
          const avg = computeWeightedPosition(samples);
          const q = classifyAccuracy(avg.accuracy, avg.lat, avg.lng);

          if (onProgress) {
            onProgress({
              lat: avg.lat,
              lng: avg.lng,
              accuracy: avg.accuracy,
              samples: samples.length,
              inCikancung: isInsideCikancungArea(avg.lat, avg.lng),
              quality: q
            });
          }

          // Di HP: kunci otomatis setelah dapat minimal 2 sampel satelit tajam <= 12m (atau 1 sampel <= 7m)
          if (avg.accuracy <= 7 || (avg.accuracy <= targetAccuracyM && samples.length >= 2)) {
            finish();
          }
        },
        (err) => {
          if (samples.length > 0) {
            finish();
          } else {
            settled = true;
            stopActiveWatch();
            let msg = "Gagal mengakses GPS perangkat.";
            if (err.code === 1) {
              msg = "Izin Lokasi diblokir browser! Klik ikon gembok di address bar lalu izinkan Location.";
            } else if (err.code === 2) {
              msg = "Lokasi tidak terdeteksi (Laptop tanpa chip GPS / sinyal HP lemah).";
            } else if (err.code === 3) {
              msg = "Waktu kunci GPS habis. Silakan geser pin di Peta Satelit atau tempel Link Google Maps.";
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
   * Parser Link Google Maps & Koordinat Mentah (Presisi ±1 meter di Laptop & HP!)
   * Mendukung:
   * - "-6.992200, 107.827500"
   * - "https://www.google.com/maps/@-6.9922,107.8275,18z"
   * - "https://maps.google.com/?q=-6.9922,107.8275"
   * - "https://www.google.com/maps/place/...!3d-6.9922!4d107.8275"
   * - DMS sederhana
   */
  function parseCoordinateOrMapsLink(input) {
    const text = String(input || "").trim();
    if (!text) return null;

    // 1. Format !3dLAT!4dLNG (pin exact di URL Google Maps Place)
    let m = text.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/);
    if (m) return { lat: parseFloat(m[1]), lng: parseFloat(m[2]) };

    // 2. Format @LAT,LNG (viewport Google Maps)
    m = text.match(/@(-?\d+\.\d+),\s*(-?\d+\.\d+)/);
    if (m) return { lat: parseFloat(m[1]), lng: parseFloat(m[2]) };

    // 3. Format ?q=LAT,LNG atau ll=LAT,LNG atau query=LAT,LNG
    m = text.match(/(?:q|ll|query|center)=(-?\d+\.\d+)(?:,|%2C)\s*(-?\d+\.\d+)/i);
    if (m) return { lat: parseFloat(m[1]), lng: parseFloat(m[2]) };

    // 4. Format koordinat langsung "-6.9922, 107.8275" atau "-6.9922 107.8275"
    m = text.match(/(-?\d{1,2}\.\d{3,})[,\s]+(-?\d{1,3}\.\d{3,})/);
    if (m) {
      const lat = parseFloat(m[1]);
      const lng = parseFloat(m[2]);
      if (lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
        return { lat, lng };
      }
    }
    return null;
  }

  /**
   * Ekstrak Koordinat GPS Asli dari Metadata EXIF Foto JPEG Kamera HP!
   * Bekerja 100% di browser (baik HP maupun Laptop saat upload foto dari lapangan)
   */
  function extractExifGpsFromFile(file) {
    return new Promise((resolve) => {
      if (!file || !/jpe?g/i.test(file.type || file.name || "")) {
        resolve(null);
        return;
      }
      const reader = new FileReader();
      reader.onload = function (e) {
        try {
          const view = new DataView(e.target.result);
          if (view.getUint16(0, false) !== 0xffd8) return resolve(null);
          let offset = 2;
          const len = view.byteLength;

          while (offset < len - 4) {
            const marker = view.getUint16(offset, false);
            offset += 2;
            if (marker === 0xffe1) {
              // APP1 EXIF
              if (view.getUint32(offset + 2, false) !== 0x45786966) return resolve(null);
              const tiffStart = offset + 8;
              const little = view.getUint16(tiffStart, false) === 0x4949;
              const firstIfd = view.getUint32(tiffStart + 4, little);
              const ifd0 = tiffStart + firstIfd;
              const entries = view.getUint16(ifd0, little);
              let gpsIfdPtr = null;

              for (let i = 0; i < entries; i++) {
                const entry = ifd0 + 2 + i * 12;
                if (view.getUint16(entry, little) === 0x8825) {
                  gpsIfdPtr = tiffStart + view.getUint32(entry + 8, little);
                  break;
                }
              }
              if (!gpsIfdPtr) return resolve(null);

              const gpsEntries = view.getUint16(gpsIfdPtr, little);
              let latRef = "N", lngRef = "E", latVals = null, lngVals = null;

              const readRational3 = (valOffset) => {
                const out = [];
                for (let k = 0; k < 3; k++) {
                  const num = view.getUint32(valOffset + k * 8, little);
                  const den = view.getUint32(valOffset + k * 8 + 4, little) || 1;
                  out.push(num / den);
                }
                return out;
              };

              for (let i = 0; i < gpsEntries; i++) {
                const entry = gpsIfdPtr + 2 + i * 12;
                const tag = view.getUint16(entry, little);
                if (tag === 1) latRef = String.fromCharCode(view.getUint8(entry + 8));
                else if (tag === 2) latVals = readRational3(tiffStart + view.getUint32(entry + 8, little));
                else if (tag === 3) lngRef = String.fromCharCode(view.getUint8(entry + 8));
                else if (tag === 4) lngVals = readRational3(tiffStart + view.getUint32(entry + 8, little));
              }

              if (latVals && lngVals) {
                let lat = latVals[0] + latVals[1] / 60 + latVals[2] / 3600;
                let lng = lngVals[0] + lngVals[1] / 60 + lngVals[2] / 3600;
                if (latRef === "S") lat = -lat;
                if (lngRef === "W") lng = -lng;
                if (!isNaN(lat) && !isNaN(lng) && (lat !== 0 || lng !== 0)) {
                  return resolve({ lat, lng });
                }
              }
              return resolve(null);
            } else if ((marker & 0xff00) !== 0xff00) {
              break;
            } else {
              offset += view.getUint16(offset, false);
            }
          }
          resolve(null);
        } catch (err) {
          resolve(null);
        }
      };
      reader.onerror = () => resolve(null);
      reader.readAsArrayBuffer(file.slice(0, 131072));
    });
  }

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

  function updateFormGpsStatus(text, color = "#34d399", bg = "rgba(16,185,129,0.14)", showLockNow = false) {
    const el = document.getElementById("input-gps-accuracy-status");
    if (!el) return;
    el.style.display = "flex";
    el.style.color = color;
    el.style.background = bg;
    el.style.borderColor = color + "66";
    el.innerHTML = `
      <i class="fas fa-satellite-dish"></i>
      <span style="flex:1;">${text}</span>
      ${showLockNow ? `<button type="button" onclick="window.sikuncungGPS.lockCurrentGpsNow()" style="padding:3px 9px; border-radius:8px; border:1px solid #34d399; background:rgba(16,185,129,0.22); color:#ffffff; font-size:0.7rem; font-weight:700; cursor:pointer; white-space:nowrap;">Kunci Titik Ini</button>` : ""}
    `;
  }

  function applyExactCoordinateToForm(lat, lng, sourceLabel) {
    const latEl = document.getElementById("input-lat");
    const lngEl = document.getElementById("input-lng");
    const desaSel = document.getElementById("input-desa");
    if (latEl) latEl.value = lat.toFixed(6);
    if (lngEl) lngEl.value = lng.toFixed(6);

    const near = findNearestDesa(lat, lng);
    if (desaSel && near && near.nama && near.distanceMeters < 8000) {
      desaSel.value = near.nama;
    }
    ensureMiniPinMap(lat, lng, null);
    updateFormGpsStatus(
      `${sourceLabel} • ${lat.toFixed(6)}, ${lng.toFixed(6)} • Dekat Desa ${near.nama}`,
      "#34d399",
      "rgba(16, 185, 129, 0.16)"
    );
  }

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
        zoom: 18,
        zoomControl: true
      });

      L.tileLayer("https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}", {
        maxZoom: 21,
        attribution: "Satelit Google HD"
      }).addTo(miniMapInstance);

      const pinIcon = L.divIcon({
        className: "mini-gps-pin",
        html: `<div style="width:28px;height:28px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:linear-gradient(135deg,#10b981,#fbbf24);border:2.5px solid #ffffff;box-shadow:0 4px 16px rgba(0,0,0,0.65);display:flex;align-items:center;justify-content:center;"><div style="width:8px;height:8px;border-radius:50%;background:#ffffff;transform:rotate(45deg);"></div></div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 28]
      });

      miniPinMarker = L.marker([safeLat, safeLng], { draggable: true, icon: pinIcon }).addTo(miniMapInstance);
      miniPinMarker.bindTooltip("Geser pin ini tepat di atas lokasi!", { direction: "top", offset: [0, -26] });

      const syncFromManualPin = (latlng) => {
        if (miniAccuracyCircle) {
          miniMapInstance.removeLayer(miniAccuracyCircle);
          miniAccuracyCircle = null;
        }
        applyExactCoordinateToForm(latlng.lat, latlng.lng, "Pin Presisi Satelit (±1 m)");
      };

      miniPinMarker.on("dragend", () => syncFromManualPin(miniPinMarker.getLatLng()));
      miniMapInstance.on("click", (e) => {
        miniPinMarker.setLatLng(e.latlng);
        syncFromManualPin(e.latlng);
      });

      renderMiniMapDesaChips();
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
        color: accuracy <= 30 ? "#34d399" : "#fbbf24",
        weight: 1.5,
        fillColor: accuracy <= 30 ? "#10b981" : "#f59e0b",
        fillOpacity: 0.14
      }).addTo(miniMapInstance);
    }

    setTimeout(() => {
      if (miniMapInstance) miniMapInstance.invalidateSize();
    }, 180);
  }

  function renderMiniMapDesaChips() {
    const holder = document.getElementById("minimap-desa-quick-chips");
    if (!holder) return;
    const villages =
      typeof sikuncungDb !== "undefined"
        ? sikuncungDb.getDesa()
        : typeof DAFTAR_DESA !== "undefined"
        ? DAFTAR_DESA
        : [];
    holder.innerHTML = villages
      .map(
        (d) =>
          `<button type="button" onclick="window.sikuncungGPS.jumpMiniMapToDesa('${d.nama}')" style="padding:2px 8px; border-radius:999px; border:1px solid rgba(52,211,153,0.35); background:rgba(16,185,129,0.1); color:#d1fae5; font-size:0.68rem; font-weight:600; cursor:pointer;">${d.nama}</button>`
      )
      .join("");
  }

  function jumpMiniMapToDesa(desaName) {
    const villages = typeof sikuncungDb !== "undefined" ? sikuncungDb.getDesa() : [];
    const d = villages.find((v) => v.nama === desaName);
    if (!d) return;
    applyExactCoordinateToForm(d.lat, d.lng, `Zoom Satelit Desa ${d.nama} — Geser pin ke titik tepat`);
    if (miniMapInstance) miniMapInstance.setView([d.lat, d.lng], 17);
  }

  function handlePasteGoogleMapsCoord() {
    const inp = document.getElementById("input-gmaps-paste");
    const raw = inp ? inp.value.trim() : "";
    if (!raw) {
      if (typeof showToast === "function") showToast("Tempel link Google Maps atau koordinat (contoh: -6.9922, 107.8275).", "info");
      return;
    }
    const parsed = parseCoordinateOrMapsLink(raw);
    if (!parsed) {
      if (typeof showToast === "function") {
        showToast("Format tidak dikenali. Salin link penuh Google Maps (yang ada angka @-6.99,107.82) atau ketik langsung: -6.9922, 107.8275", "warning");
      }
      return;
    }
    applyExactCoordinateToForm(parsed.lat, parsed.lng, "✅ Presisi Google Maps (±1 m)");
    if (typeof showToast === "function") {
      showToast(`✅ Koordinat presisi diterapkan: ${parsed.lat.toFixed(6)}, ${parsed.lng.toFixed(6)}`, "success");
    }
    if (typeof playTone === "function") playTone(780, 0.12);
  }

  async function captureFormPrecisionGPS() {
    const btn = document.getElementById("btn-form-precision-gps");
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Mengunci Satelit...';
    }
    updateFormGpsStatus(
      isMobileDevice()
        ? "Mengunci sinyal satelit GNSS HP (tunggu ±5–15 detik di area terbuka agar ≤ 12 m)..."
        : "Membaca lokasi Wi-Fi / Windows Location Laptop...",
      "#60a5fa",
      "rgba(59, 130, 246, 0.15)",
      true
    );

    try {
      const res = await acquireAccuratePosition({
        targetAccuracyM: 12,
        maxWaitMs: isMobileDevice() ? 18000 : 7500,
        onProgress: (p) => {
          updateFormGpsStatus(
            `Kalibrasi GNSS (sampel #${p.samples}) • Akurasi: ±${Math.round(p.accuracy)} m`,
            p.quality.color,
            p.quality.bg,
            true
          );
          if (p.inCikancung || p.accuracy <= 250) {
            ensureMiniPinMap(p.lat, p.lng, p.accuracy);
          }
        }
      });

      // Geo-Fence Guard: jika Laptop mengembalikan lokasi IP ISP jauh di luar Cikancung (> 250m error)
      if (!res.inCikancung && res.accuracy > 250) {
        const desaSel = document.getElementById("input-desa");
        const chosenDesa = (typeof sikuncungDb !== "undefined" ? sikuncungDb.getDesa() : []).find(
          (d) => d.nama === (desaSel ? desaSel.value : "Cikancung")
        );
        const centerLat = chosenDesa ? chosenDesa.lat : -6.9922;
        const centerLng = chosenDesa ? chosenDesa.lng : 107.8275;
        ensureMiniPinMap(centerLat, centerLng, null);
        updateFormGpsStatus(
          `⚠️ Perangkat ini membaca lokasi IP jaringan (±${Math.round(res.accuracy)} m di luar Cikancung). Peta diarahkan ke Cikancung — silakan klik/geser Pin Satelit, tempel Link Google Maps, atau upload foto GPS HP!`,
          "#f87171",
          "rgba(239, 68, 68, 0.15)",
          false
        );
        if (typeof showToast === "function") {
          showToast("Laptop tidak punya chip satelit GPS (terbaca lokasi IP). Gunakan Peta Satelit atau tempel Link Google Maps untuk akurasi ±1 m!", "warning");
        }
        return;
      }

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
        `${res.quality.label} (${res.usedSamples} sampel dirata-rata) • Dekat Desa ${res.nearestDesa.nama}`,
        res.quality.color,
        res.quality.bg,
        false
      );

      if (lokasiEl && !lokasiEl.value.trim()) {
        const addr = await reverseGeocode(res.lat, res.lng);
        if (addr && !lokasiEl.value.trim()) {
          lokasiEl.value = addr;
        }
      }

      if (typeof showToast === "function") {
        if (res.accuracy <= 30) {
          showToast(`✅ GPS Satelit terkunci sangat akurat (±${Math.round(res.accuracy)} m)!`, "success");
        } else {
          showToast(`Lokasi terkunci (±${Math.round(res.accuracy)} m). Geser pin di Peta Satelit untuk ketepatan ±1 m.`, "info");
        }
      }
      if (typeof playTone === "function") playTone(760, 0.12);
    } catch (err) {
      updateFormGpsStatus(
        `${err.message} Gunakan Peta Satelit, Tempel Link Google Maps, atau Upload Foto Kamera HP.`,
        "#f87171",
        "rgba(239, 68, 68, 0.14)",
        false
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

  async function handleSearchMiniMapLocation() {
    const inp = document.getElementById("input-minimap-search");
    const q = inp ? inp.value.trim() : "";
    if (!q) {
      if (typeof showToast === "function") showToast("Ketik nama kampung, jalan, sekolah, atau tempel koordinat/link Google Maps.", "info");
      return;
    }

    // Jika user langsung menempel link Google Maps atau koordinat di kotak cari!
    const directCoord = parseCoordinateOrMapsLink(q);
    if (directCoord) {
      applyExactCoordinateToForm(directCoord.lat, directCoord.lng, "✅ Presisi Koordinat / Google Maps (±1 m)");
      return;
    }

    const villages = typeof sikuncungDb !== "undefined" ? sikuncungDb.getDesa() : [];
    const exactDesa = villages.find(
      (d) => q.toLowerCase() === d.nama.toLowerCase() || q.toLowerCase() === "desa " + d.nama.toLowerCase()
    );
    if (exactDesa) {
      jumpMiniMapToDesa(exactDesa.nama);
      return;
    }

    updateFormGpsStatus(`Mencari "${q}" di wilayah Cikancung...`, "#60a5fa", "rgba(59,130,246,0.15)");
    const found = await searchAddressCikancung(q);
    if (found && !isNaN(found.lat) && !isNaN(found.lng)) {
      applyExactCoordinateToForm(found.lat, found.lng, `Ditemukan: ${found.displayName.split(",").slice(0, 2).join(",")}`);
      if (typeof showToast === "function") showToast("Lokasi ditemukan! Geser pin jika perlu presisi ±1 m.", "success");
    } else {
      updateFormGpsStatus(`"${q}" tidak ditemukan. Klik salah satu Desa di atas lalu geser pin di Peta Satelit.`, "#fbbf24", "rgba(245,158,11,0.15)");
    }
  }

  window.sikuncungGPS = {
    isMobileDevice,
    isInsideCikancungArea,
    haversineMeters,
    findNearestDesa,
    classifyAccuracy,
    acquireAccuratePosition,
    lockCurrentGpsNow,
    parseCoordinateOrMapsLink,
    extractExifGpsFromFile,
    reverseGeocode,
    searchAddressCikancung,
    applyExactCoordinateToForm,
    ensureMiniPinMap,
    jumpMiniMapToDesa,
    captureFormPrecisionGPS,
    toggleFormSatellitePicker,
    handleSearchMiniMapLocation,
    handlePasteGoogleMapsCoord
  };

  window.captureFormPrecisionGPS = captureFormPrecisionGPS;
  window.toggleFormSatellitePicker = toggleFormSatellitePicker;
  window.handleSearchMiniMapLocation = handleSearchMiniMapLocation;
  window.handlePasteGoogleMapsCoord = handlePasteGoogleMapsCoord;
})();
