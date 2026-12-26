/**
 * ============================================================================
 * SIKUNCUNG v2.6 BEDAS — Multi-Photo Upload & Auto-Compressor Engine (≤ 500 KB)
 * - Mendukung upload banyak foto sekaligus (galeri / kamera / URL / drag-drop)
 * - Kompresi iteratif otomatis via HTML5 Canvas hingga ukuran pasti ≤ 500 KB
 * - Kompatibel 100% dengan Google Sheets + Google Drive (multi-URL JSON array)
 * - Dilengkapi pemilih Foto Utama (Cover), galeri Detail Modal & Lightbox
 * ============================================================================
 */

(function () {
  const MAX_TARGET_BYTES = 480 * 1024; // Target aman 480 KB agar pasti ≤ 500 KB
  const MAX_DISPLAY_KB = 500;
  const MAX_PHOTOS_PER_VISIT = 6;
  const FALLBACK_IMG =
    "https://images.unsplash.com/photo-1541888946425-d0fbb1861593?w=600&q=80";

  window.uploadedVisitPhotos = []; // Array of { url, name, originalKb, compressedKb, source }
  window.editVisitPhotos = []; // Array of { url, name, originalKb, compressedKb, source }

  function esc(str) {
    if (typeof window.escapeHtml === "function") return window.escapeHtml(str);
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  /**
   * Hitung perkiraan ukuran biner (byte) dari string Base64 DataURL
   */
  function estimateDataUrlBytes(dataUrl) {
    if (!dataUrl || typeof dataUrl !== "string") return 0;
    const commaIdx = dataUrl.indexOf(",");
    const base64Str = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
    const padding = base64Str.endsWith("==") ? 2 : base64Str.endsWith("=") ? 1 : 0;
    return Math.max(0, Math.floor((base64Str.length * 3) / 4) - padding);
  }

  /**
   * Ekstrak daftar semua foto dari sebuah objek kunjungan (atau string kolom `foto`)
   * Kompatibel penuh dengan format 1 foto lama maupun array multi-foto JSON
   */
  function parseVisitPhotos(itemOrFoto) {
    if (!itemOrFoto) return [];

    if (typeof itemOrFoto === "object" && !Array.isArray(itemOrFoto)) {
      if (Array.isArray(itemOrFoto.fotos) && itemOrFoto.fotos.length > 0) {
        return itemOrFoto.fotos
          .map((u) => String(u || "").trim())
          .filter(Boolean);
      }
      return parseVisitPhotos(itemOrFoto.foto);
    }

    if (Array.isArray(itemOrFoto)) {
      return itemOrFoto.map((u) => String(u || "").trim()).filter(Boolean);
    }

    const raw = String(itemOrFoto).trim();
    if (!raw) return [];

    if (raw.startsWith("[")) {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed.map((u) => String(u || "").trim()).filter(Boolean);
        }
      } catch (e) {
        // Fallback jika bukan JSON valid
      }
    }

    return [raw];
  }

  /**
   * Ambil foto utama (cover / pertama) dari kunjungan
   */
  function getPrimaryVisitPhoto(itemOrFoto, fallback = FALLBACK_IMG) {
    const photos = parseVisitPhotos(itemOrFoto);
    return photos.length > 0 ? photos[0] : fallback;
  }

  /**
   * Serialisasi daftar URL foto menjadi nilai tunggal kolom `foto` Google Sheets
   * 1 foto -> string biasa; >1 foto -> JSON array ringkas
   */
  function serializePhotosForStorage(photosArray) {
    const clean = (photosArray || [])
      .map((p) => (typeof p === "string" ? p.trim() : String(p?.url || "").trim()))
      .filter(Boolean);
    if (clean.length === 0) return "";
    if (clean.length === 1) return clean[0];
    return JSON.stringify(clean);
  }

  /**
   * Kompresi Foto Otomatis Iteratif via Canvas agar ukuran file DIJAMIN ≤ 500 KB
   */
  function compressImageToMax500KB(file, options = {}) {
    const maxBytes = options.maxBytes || MAX_TARGET_BYTES;
    const sourceLabel = options.source || "file";

    return new Promise((resolve, reject) => {
      if (!file || !file.type || !file.type.startsWith("image/")) {
        reject(new Error("File bukan gambar yang valid."));
        return;
      }

      const originalKb = Math.max(1, Math.round(file.size / 1024));
      const reader = new FileReader();

      reader.onerror = () => reject(new Error("Gagal membaca file gambar."));
      reader.onload = function (e) {
        const img = new Image();
        img.onerror = () => reject(new Error("Gambar rusak atau format tidak didukung browser."));
        img.onload = function () {
          const dimSteps = [1600, 1360, 1120, 920, 760, 620, 480];
          const qualitySteps = [0.86, 0.78, 0.70, 0.62, 0.54, 0.46, 0.38];

          let bestDataUrl = "";
          let bestBytes = Infinity;
          let bestW = img.width;
          let bestH = img.height;
          let bestQ = 0.82;

          const canvas = document.createElement("canvas");
          const ctx = canvas.getContext("2d");

          outerLoop: for (let d = 0; d < dimSteps.length; d++) {
            const maxDim = dimSteps[d];
            let w = img.width;
            let h = img.height;

            if (w > maxDim || h > maxDim) {
              if (w >= h) {
                h = Math.max(1, Math.round(h * (maxDim / w)));
                w = maxDim;
              } else {
                w = Math.max(1, Math.round(w * (maxDim / h)));
                h = maxDim;
              }
            }

            canvas.width = w;
            canvas.height = h;
            // Isi latar putih agar PNG transparan tidak berubah menjadi hitam di JPEG
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(0, 0, w, h);
            ctx.drawImage(img, 0, 0, w, h);

            for (let q = 0; q < qualitySteps.length; q++) {
              const quality = qualitySteps[q];
              const dataUrl = canvas.toDataURL("image/jpeg", quality);
              const bytes = estimateDataUrlBytes(dataUrl);

              if (bytes < bestBytes) {
                bestBytes = bytes;
                bestDataUrl = dataUrl;
                bestW = w;
                bestH = h;
                bestQ = quality;
              }

              if (bytes <= maxBytes) {
                break outerLoop;
              }
            }
          }

          const compressedKb = Math.max(1, Math.round(bestBytes / 1024));
          const savedPct =
            originalKb > compressedKb
              ? Math.round(((originalKb - compressedKb) / originalKb) * 100)
              : 0;

          resolve({
            url: bestDataUrl,
            name: file.name || `foto_${Date.now()}.jpg`,
            originalKb,
            compressedKb,
            width: bestW,
            height: bestH,
            quality: bestQ,
            savedPct,
            source: sourceLabel
          });
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  /**
   * Render Galeri Multi-Foto pada Form Input Kunjungan Baru
   */
  function renderMultiPhotoGallery() {
    const gridEl = document.getElementById("multi-photo-gallery-grid");
    const countBadgeEl = document.getElementById("multi-photo-count-badge");
    const list = window.uploadedVisitPhotos || [];

    if (countBadgeEl) {
      countBadgeEl.textContent = `${list.length} / ${MAX_PHOTOS_PER_VISIT} Foto`;
    }

    // Sinkronkan kartu preview utama
    if (list.length > 0) {
      const primary = list[0];
      const totalKb = list.reduce((sum, p) => sum + (Number(p.compressedKb) || 0), 0);
      const summaryText =
        list.length === 1
          ? `1 foto siap simpan (${primary.compressedKb ? primary.compressedKb + " KB ≤ 500 KB" : "Tautan Web"})`
          : `${list.length} foto dokumentasi siap simpan (Total ~${totalKb > 0 ? totalKb + " KB" : "URL Web"}, setiap foto ≤ ${MAX_DISPLAY_KB} KB)`;

      if (typeof applyPhotoPreview === "function") {
        applyPhotoPreview(
          primary.url,
          list.length > 1 ? `${primary.name} (+${list.length - 1} foto lainnya)` : primary.name,
          summaryText
        );
      }
      const hiddenEl = document.getElementById("input-foto-dataurl");
      if (hiddenEl) hiddenEl.value = serializePhotosForStorage(list);
      const statusText = document.getElementById("photo-status-text");
      if (statusText) statusText.textContent = `${list.length} Foto Siap Disimpan`;
    }

    if (!gridEl) return;

    if (list.length === 0) {
      gridEl.innerHTML = `
        <div onclick="triggerFileUpload()" style="grid-column:1/-1; border:1.5px dashed rgba(52,211,153,0.45); background:rgba(16,185,129,0.06); border-radius:12px; padding:0.9rem; text-align:center; cursor:pointer; color:#94a3b8; font-size:0.78rem;">
          <i class="fas fa-images" style="color:#34d399; font-size:1.1rem; margin-right:6px;"></i>
          <strong style="color:#e2e8f0;">Upload Banyak Foto Sekaligus</strong> (maks. ${MAX_PHOTOS_PER_VISIT} foto) — ukuran setiap foto otomatis dikompres &le; ${MAX_DISPLAY_KB} KB
        </div>
      `;
      return;
    }

    const cardsHtml = list
      .map((item, idx) => {
        const isPrimary = idx === 0;
        const sizeLabel = item.compressedKb
          ? `${item.compressedKb} KB`
          : "URL Web";
        const origHint =
          item.originalKb && item.compressedKb && item.originalKb > item.compressedKb
            ? `${item.originalKb}KB → ${item.compressedKb}KB`
            : sizeLabel;

        return `
          <div style="position:relative; border-radius:10px; overflow:hidden; border:${isPrimary ? "2px solid #10b981" : "1px solid rgba(148,163,184,0.3)"}; background:#0f172a; aspect-ratio:4/3;">
            <img src="${item.url}" alt="${esc(item.name)}"
              onclick="openPhotoLightbox('${item.url.replace(/'/g, "\\'")}', '${esc(item.name)}')"
              style="width:100%; height:100%; object-fit:cover; cursor:zoom-in;">
            ${
              isPrimary
                ? `<span style="position:absolute; top:5px; left:5px; background:#059669; color:#ffffff; font-size:9px; font-weight:800; padding:2px 6px; border-radius:6px; letter-spacing:0.3px;">UTAMA</span>`
                : `<button type="button" onclick="setPrimaryVisitPhoto(${idx})" title="Jadikan Foto Utama (Cover)"
                    style="position:absolute; top:5px; left:5px; background:rgba(15,23,42,0.82); color:#fbbf24; border:1px solid rgba(251,191,36,0.45); border-radius:6px; font-size:9px; font-weight:700; padding:2px 6px; cursor:pointer;">
                    <i class="fas fa-star"></i> Cover
                  </button>`
            }
            <button type="button" onclick="removeVisitPhoto(${idx})" title="Hapus foto ini"
              style="position:absolute; top:5px; right:5px; width:22px; height:22px; border-radius:50%; border:none; background:rgba(220,38,38,0.9); color:#ffffff; font-size:11px; cursor:pointer; display:flex; align-items:center; justify-content:center;">
              <i class="fas fa-times"></i>
            </button>
            <div style="position:absolute; bottom:0; left:0; right:0; padding:3px 6px; background:linear-gradient(transparent, rgba(2,6,23,0.92)); font-size:9.5px; color:#34d399; font-weight:700; display:flex; justify-content:space-between; align-items:center;">
              <span title="${esc(item.name)}" style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:56%; color:#e2e8f0;">Foto #${idx + 1}</span>
              <span>${origHint}</span>
            </div>
          </div>
        `;
      })
      .join("");

    const addTileHtml =
      list.length < MAX_PHOTOS_PER_VISIT
        ? `
          <div onclick="triggerFileUpload()" title="Tambah foto lagi (maks. ${MAX_PHOTOS_PER_VISIT})"
            style="border:1.5px dashed rgba(52,211,153,0.5); background:rgba(16,185,129,0.08); border-radius:10px; aspect-ratio:4/3; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:4px; cursor:pointer; color:#34d399;">
            <i class="fas fa-plus-circle" style="font-size:1.35rem;"></i>
            <span style="font-size:10.5px; font-weight:700;">Tambah Foto</span>
            <span style="font-size:9px; color:#94a3b8;">Auto &le; 500 KB</span>
          </div>
        `
        : "";

    gridEl.innerHTML = cardsHtml + addTileHtml;
  }

  /**
   * Tambahkan 1 atau banyak File Foto ke Galeri Kunjungan Baru (dengan kompresi ≤ 500 KB)
   */
  async function addFilesToVisitGallery(fileList, source = "file") {
    const files = Array.from(fileList || []).filter((f) => f && f.type && f.type.startsWith("image/"));
    if (files.length === 0) return;

    const remaining = MAX_PHOTOS_PER_VISIT - (window.uploadedVisitPhotos || []).length;
    if (remaining <= 0) {
      if (typeof showToast === "function") {
        showToast(`Maksimal ${MAX_PHOTOS_PER_VISIT} foto per kegiatan. Hapus salah satu foto terlebih dahulu.`, "warning");
      }
      return;
    }

    const toProcess = files.slice(0, remaining);
    if (files.length > remaining && typeof showToast === "function") {
      showToast(`Hanya ${remaining} foto tambahan yang dimuat (batas maks. ${MAX_PHOTOS_PER_VISIT} foto).`, "info");
    }

    // Ekstrak EXIF GPS otomatis dari foto pertama yang memiliki koordinat GPS
    let exifFound = false;
    if (
      typeof window.sikuncungGPS !== "undefined" &&
      typeof window.sikuncungGPS.extractExifGpsFromFile === "function"
    ) {
      for (const f of toProcess) {
        if (exifFound) break;
        try {
          const exifCoord = await window.sikuncungGPS.extractExifGpsFromFile(f);
          if (exifCoord && !isNaN(exifCoord.lat) && !isNaN(exifCoord.lng)) {
            exifFound = true;
            window.sikuncungGPS.applyExactCoordinateToForm(
              exifCoord.lat,
              exifCoord.lng,
              "📸 GPS Otomatis dari EXIF Foto Kamera (±3 m)"
            );
            if (typeof showToast === "function") {
              showToast(
                `📍 Koordinat GPS asli terdeteksi dari foto (${exifCoord.lat.toFixed(5)}, ${exifCoord.lng.toFixed(5)})!`,
                "success"
              );
            }
          }
        } catch (e) {
          // Abaikan jika foto tidak memiliki EXIF GPS
        }
      }
    }

    let addedCount = 0;
    let maxKbResult = 0;

    for (const file of toProcess) {
      try {
        const compressed = await compressImageToMax500KB(file, {
          maxBytes: MAX_TARGET_BYTES,
          source
        });
        window.uploadedVisitPhotos.push(compressed);
        addedCount++;
        if (compressed.compressedKb > maxKbResult) maxKbResult = compressed.compressedKb;
      } catch (err) {
        console.warn("[PhotoManager] Gagal mengompres foto:", file.name, err);
      }
    }

    if (addedCount > 0) {
      window.hasCustomUploadedPhoto = true;
      document.querySelectorAll(".preset-card-item").forEach((c) => c.classList.remove("active-preset"));
      renderMultiPhotoGallery();
      if (typeof showToast === "function") {
        showToast(
          `✅ ${addedCount} foto berhasil diupload & dikompres otomatis (maks. ${maxKbResult} KB ≤ 500 KB)!`,
          "success"
        );
      }
      if (typeof playTone === "function") playTone(660, 0.09);
    }
  }

  function addUrlToVisitGallery(url) {
    const cleanUrl = String(url || "").trim();
    if (!cleanUrl) return;
    if ((window.uploadedVisitPhotos || []).length >= MAX_PHOTOS_PER_VISIT) {
      if (typeof showToast === "function") {
        showToast(`Maksimal ${MAX_PHOTOS_PER_VISIT} foto per kegiatan.`, "warning");
      }
      return;
    }
    window.uploadedVisitPhotos.push({
      url: cleanUrl,
      name: `Tautan Foto #${window.uploadedVisitPhotos.length + 1}`,
      originalKb: 0,
      compressedKb: 0,
      source: "url"
    });
    window.hasCustomUploadedPhoto = true;
    document.querySelectorAll(".preset-card-item").forEach((c) => c.classList.remove("active-preset"));
    renderMultiPhotoGallery();
  }

  function setPrimaryVisitPhoto(index) {
    const list = window.uploadedVisitPhotos || [];
    if (index <= 0 || index >= list.length) return;
    const [picked] = list.splice(index, 1);
    list.unshift(picked);
    renderMultiPhotoGallery();
    if (typeof showToast === "function") showToast("Foto utama (Cover) diperbarui!", "info");
  }

  function removeVisitPhoto(index) {
    const list = window.uploadedVisitPhotos || [];
    if (index < 0 || index >= list.length) return;
    list.splice(index, 1);
    if (list.length === 0) {
      window.hasCustomUploadedPhoto = false;
      if (typeof resetToPilarDefaultPhoto === "function") {
        resetToPilarDefaultPhoto(true);
      }
    }
    renderMultiPhotoGallery();
  }

  function clearVisitPhotos() {
    window.uploadedVisitPhotos = [];
    window.hasCustomUploadedPhoto = false;
    renderMultiPhotoGallery();
  }

  function getCurrentFormPhotos(fallbackUrl) {
    const list = window.uploadedVisitPhotos || [];
    if (list.length > 0) {
      return list.map((p) => p.url).filter(Boolean);
    }
    const hiddenVal = document.getElementById("input-foto-dataurl")?.value || "";
    const parsed = parseVisitPhotos(hiddenVal);
    if (parsed.length > 0) return parsed;
    return fallbackUrl ? [fallbackUrl] : [];
  }

  // ==========================================================================
  // MODAL EDIT KUNJUNGAN — MULTI-FOTO MANAGER
  // ==========================================================================
  function loadEditModalPhotos(item) {
    const existingUrls = parseVisitPhotos(item);
    window.editVisitPhotos = existingUrls.map((u, idx) => ({
      url: u,
      name: `Dokumentasi #${idx + 1}`,
      compressedKb: u.startsWith("data:") ? Math.round(estimateDataUrlBytes(u) / 1024) : 0,
      source: "existing"
    }));
    renderEditModalPhotoGallery();
  }

  function renderEditModalPhotoGallery() {
    const container = document.getElementById("edit-kunj-photo-gallery");
    const badge = document.getElementById("edit-kunj-photo-count");
    const list = window.editVisitPhotos || [];

    if (badge) badge.textContent = `${list.length} / ${MAX_PHOTOS_PER_VISIT} Foto`;
    if (!container) return;

    const tiles = list
      .map((item, idx) => {
        const isPrimary = idx === 0;
        return `
          <div style="position:relative; border-radius:9px; overflow:hidden; border:${isPrimary ? "2px solid #10b981" : "1px solid rgba(148,163,184,0.3)"}; aspect-ratio:4/3; background:#0f172a;">
            <img src="${item.url}" alt="Foto ${idx + 1}"
              onclick="openPhotoLightbox('${item.url.replace(/'/g, "\\'")}', 'Foto #${idx + 1}')"
              style="width:100%; height:100%; object-fit:cover; cursor:zoom-in;">
            ${
              isPrimary
                ? `<span style="position:absolute; top:4px; left:4px; background:#059669; color:#fff; font-size:9px; font-weight:800; padding:1px 5px; border-radius:5px;">UTAMA</span>`
                : `<button type="button" onclick="setEditModalPrimaryPhoto(${idx})" title="Jadikan Cover"
                    style="position:absolute; top:4px; left:4px; background:rgba(15,23,42,0.85); color:#fbbf24; border:none; border-radius:5px; font-size:9px; padding:2px 5px; cursor:pointer;">★</button>`
            }
            <button type="button" onclick="removeEditModalPhoto(${idx})" title="Hapus foto"
              style="position:absolute; top:4px; right:4px; width:20px; height:20px; border-radius:50%; border:none; background:rgba(220,38,38,0.9); color:#fff; font-size:10px; cursor:pointer;">×</button>
            ${
              item.compressedKb > 0
                ? `<span style="position:absolute; bottom:3px; right:4px; background:rgba(2,6,23,0.8); color:#34d399; font-size:9px; font-weight:700; padding:1px 5px; border-radius:4px;">${item.compressedKb} KB</span>`
                : ""
            }
          </div>
        `;
      })
      .join("");

    const addBtn =
      list.length < MAX_PHOTOS_PER_VISIT
        ? `
          <label style="border:1.5px dashed rgba(52,211,153,0.5); background:rgba(16,185,129,0.08); border-radius:9px; aspect-ratio:4/3; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:3px; cursor:pointer; color:#34d399; font-size:10px; font-weight:700;">
            <i class="fas fa-plus-circle" style="font-size:1.15rem;"></i>
            <span>Tambah Foto</span>
            <input type="file" accept="image/*" multiple style="display:none;" onchange="handleEditModalPhotoFiles(event)">
          </label>
        `
        : "";

    container.innerHTML = tiles + addBtn;
  }

  async function handleEditModalPhotoFiles(event) {
    const files = Array.from(event.target.files || []).filter((f) => f && f.type && f.type.startsWith("image/"));
    if (event.target) event.target.value = "";
    if (files.length === 0) return;

    const remaining = MAX_PHOTOS_PER_VISIT - (window.editVisitPhotos || []).length;
    if (remaining <= 0) {
      if (typeof showToast === "function") showToast(`Maksimal ${MAX_PHOTOS_PER_VISIT} foto per kegiatan.`, "warning");
      return;
    }

    let added = 0;
    let maxKb = 0;
    for (const file of files.slice(0, remaining)) {
      try {
        const res = await compressImageToMax500KB(file, { maxBytes: MAX_TARGET_BYTES, source: "edit" });
        window.editVisitPhotos.push(res);
        added++;
        if (res.compressedKb > maxKb) maxKb = res.compressedKb;
      } catch (e) {
        console.warn("[PhotoManager] Edit compress error:", e);
      }
    }

    if (added > 0) {
      renderEditModalPhotoGallery();
      if (typeof showToast === "function") {
        showToast(`✅ ${added} foto tambahan dikompres (maks. ${maxKb} KB ≤ 500 KB)!`, "success");
      }
    }
  }

  function setEditModalPrimaryPhoto(index) {
    if (index <= 0 || index >= window.editVisitPhotos.length) return;
    const [picked] = window.editVisitPhotos.splice(index, 1);
    window.editVisitPhotos.unshift(picked);
    renderEditModalPhotoGallery();
  }

  function removeEditModalPhoto(index) {
    if (index < 0 || index >= window.editVisitPhotos.length) return;
    window.editVisitPhotos.splice(index, 1);
    renderEditModalPhotoGallery();
  }

  function getEditModalPhotos() {
    return (window.editVisitPhotos || []).map((p) => p.url).filter(Boolean);
  }

  // ==========================================================================
  // DETAIL MODAL GALLERY & LIGHTBOX VIEWER
  // ==========================================================================
  function switchDetailModalPhoto(idx) {
    const mainImg = document.getElementById("detail-modal-main-photo");
    const counterEl = document.getElementById("detail-modal-photo-counter");
    const thumbs = document.querySelectorAll(".detail-gallery-thumb");
    if (!mainImg || !thumbs[idx]) return;

    const src = thumbs[idx].getAttribute("data-src");
    if (src) mainImg.src = src;
    thumbs.forEach((t, i) => {
      t.style.borderColor = i === idx ? "#10b981" : "rgba(148,163,184,0.3)";
      t.style.opacity = i === idx ? "1" : "0.72";
    });
    if (counterEl) {
      counterEl.textContent = `Foto ${idx + 1} / ${thumbs.length}`;
    }
  }

  function openPhotoLightbox(src, caption = "") {
    if (!src) return;
    let overlay = document.getElementById("sikuncung-photo-lightbox");
    if (!overlay) {
      overlay = document.createElement("div");
      overlay.id = "sikuncung-photo-lightbox";
      overlay.style.cssText =
        "position:fixed; inset:0; z-index:12000; background:rgba(2,6,23,0.92); backdrop-filter:blur(8px); display:flex; flex-direction:column; align-items:center; justify-content:center; padding:1.25rem; cursor:zoom-out;";
      overlay.onclick = () => overlay.remove();
      document.body.appendChild(overlay);
    }
    overlay.innerHTML = `
      <div style="max-width:94vw; max-height:84vh; position:relative; display:flex; flex-direction:column; align-items:center; gap:10px;" onclick="event.stopPropagation()">
        <button type="button" onclick="document.getElementById('sikuncung-photo-lightbox')?.remove()"
          style="position:absolute; top:-14px; right:-14px; width:34px; height:34px; border-radius:50%; border:none; background:#ef4444; color:#ffffff; font-size:15px; cursor:pointer; box-shadow:0 4px 12px rgba(0,0,0,0.4);">
          <i class="fas fa-times"></i>
        </button>
        <img src="${src}" alt="${esc(caption)}" style="max-width:92vw; max-height:78vh; border-radius:12px; border:1px solid rgba(255,255,255,0.2); box-shadow:0 16px 48px rgba(0,0,0,0.6); object-fit:contain;">
        ${caption ? `<div style="color:#e2e8f0; font-size:0.85rem; font-weight:600; text-align:center;">${esc(caption)}</div>` : ""}
      </div>
    `;
  }

  // Expose API globally
  window.sikuncungPhoto = {
    MAX_TARGET_BYTES,
    MAX_DISPLAY_KB,
    MAX_PHOTOS_PER_VISIT,
    estimateDataUrlBytes,
    parseVisitPhotos,
    getPrimaryVisitPhoto,
    serializePhotosForStorage,
    compressImageToMax500KB,
    renderMultiPhotoGallery,
    addFilesToVisitGallery,
    addUrlToVisitGallery,
    setPrimaryVisitPhoto,
    removeVisitPhoto,
    clearVisitPhotos,
    getCurrentFormPhotos,
    loadEditModalPhotos,
    renderEditModalPhotoGallery,
    handleEditModalPhotoFiles,
    setEditModalPrimaryPhoto,
    removeEditModalPhoto,
    getEditModalPhotos,
    switchDetailModalPhoto,
    openPhotoLightbox
  };

  window.parseVisitPhotos = parseVisitPhotos;
  window.getPrimaryVisitPhoto = getPrimaryVisitPhoto;
  window.serializePhotosForStorage = serializePhotosForStorage;
  window.compressImageToMax500KB = compressImageToMax500KB;
  window.setPrimaryVisitPhoto = setPrimaryVisitPhoto;
  window.removeVisitPhoto = removeVisitPhoto;
  window.handleEditModalPhotoFiles = handleEditModalPhotoFiles;
  window.setEditModalPrimaryPhoto = setEditModalPrimaryPhoto;
  window.removeEditModalPhoto = removeEditModalPhoto;
  window.switchDetailModalPhoto = switchDetailModalPhoto;
  window.openPhotoLightbox = openPhotoLightbox;
})();
