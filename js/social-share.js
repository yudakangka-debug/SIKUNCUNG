/**
 * ============================================================================
 * SIKUNCUNG v2.6 BEDAS — Social Media & WAG Broadcast Hub
 * 1. Kirim Laporan Kegiatan 1-Klik ke WAG (WhatsApp Group)
 * 2. Bagikan ke Facebook (Share Link + Auto-Copy Caption Resmi)
 * 3. Posting ke Instagram (Generator Poster PNG 1080x1080 + Caption & Tagar)
 * 4. Native Mobile Share (Kirim Poster Foto + Teks langsung dari HP ke WAG/IG/FB)
 * 5. Tautan Bukti Publikasi FB & IG per Kegiatan + Deep-Link (?kunjungan=ID)
 * ============================================================================
 */

(function () {
  let activeShareVisitId = null;
  let activeShareMode = "wag"; // 'wag' | 'social'

  function esc(str) {
    if (typeof window.escapeHtml === "function") return window.escapeHtml(str);
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function getSocialCfg() {
    if (typeof sikuncungDb !== "undefined" && typeof sikuncungDb.getSocialConfig === "function") {
      return sikuncungDb.getSocialConfig();
    }
    return {
      facebookUrl: "https://www.facebook.com/",
      instagramHandle: "@kecamatan_cikancung",
      instagramUrl: "https://www.instagram.com/",
      wagName: "WAG Kecamatan Cikancung BEDAS",
      wagInviteUrl: "",
      hashtags: "#KecamatanCikancung #BandungBEDAS #KabupatenBandung #SIKUNCUNG"
    };
  }

  function getKopCfg() {
    if (typeof sikuncungDb !== "undefined" && typeof sikuncungDb.getKopSurat === "function") {
      return sikuncungDb.getKopSurat();
    }
    return {
      logoKiri: "assets/img/sikuncung-emblem.png",
      instansiInduk: "PEMERINTAH KABUPATEN BANDUNG",
      namaOpd: "KECAMATAN CIKANCUNG"
    };
  }

  function getVisitById(visitId) {
    const list = window.dataKunjungan || [];
    return list.find((v) => String(v.id) === String(visitId)) || null;
  }

  function getVisitLinks(item) {
    if (!item) return { fb: "", ig: "" };
    const stored =
      typeof sikuncungDb !== "undefined" && typeof sikuncungDb.getVisitSocialLinks === "function"
        ? sikuncungDb.getVisitSocialLinks(item.id)
        : { fb: "", ig: "" };
    return {
      fb: String(item.link_fb || stored.fb || "").trim(),
      ig: String(item.link_ig || stored.ig || "").trim()
    };
  }

  function buildDeepLinkUrl(visitId) {
    try {
      const base = new URL(window.location.href);
      base.search = "";
      base.hash = "";
      base.searchParams.set("kunjungan", String(visitId));
      return base.toString();
    } catch (e) {
      return `https://yudakangka-debug.github.io/SIKUNCUNG/?kunjungan=${encodeURIComponent(visitId)}`;
    }
  }

  function getPilarInfo(kategori) {
    if (typeof PILAR_KUNJUNGAN !== "undefined" && PILAR_KUNJUNGAN[kategori]) {
      return PILAR_KUNJUNGAN[kategori];
    }
    return { nama: kategori || "Pemerintahan", warna: "#10b981" };
  }

  /**
   * Susun format teks laporan kegiatan siap kirim ke WAG (WhatsApp Group)
   */
  function buildWagMessage(item) {
    const kop = getKopCfg();
    const cfg = getSocialCfg();
    const pilar = getPilarInfo(item.kategori);
    const links = getVisitLinks(item);
    const deepLink = buildDeepLinkUrl(item.id);
    const mapsLink = `https://maps.google.com/?q=${Number(item.lat || -6.9922).toFixed(6)},${Number(item.lng || 107.8275).toFixed(6)}`;
    const statusMap = {
      selesai: "SELESAI",
      proses: "DALAM PROSES",
      terjadwal: "TERJADWAL",
      evaluasi: "PERLU EVALUASI"
    };
    const statusText = statusMap[item.status] || String(item.status || "SELESAI").toUpperCase();

    const lines = [
      `🏛️ *LAPORAN KEGIATAN ${String(kop.namaOpd || "KECAMATAN CIKANCUNG").toUpperCase()}*`,
      `_${kop.instansiInduk || "PEMERINTAH KABUPATEN BANDUNG"}_`,
      `━━━━━━━━━━━━━━━━━━`,
      `📌 *Kegiatan:* ${item.judul}`,
      `🏷️ *Bidang / Pilar:* ${pilar.nama}`,
      `📍 *Lokasi:* Desa ${item.desa} — ${item.lokasi_detail}`,
      `📅 *Waktu:* ${item.tanggal || "-"} (${item.waktu || "-"})`,
      `👥 *Tim Pelaksana:* ${item.rombongan || item.petugas_input || "Tim Kecamatan Cikancung"}`,
      `📊 *Status / Progres:* ${statusText} (${Number(item.progres_fisik || 0)}%)`
    ];

    if (Number(item.anggaran) > 0) {
      lines.push(`💰 *Anggaran:* Rp ${Number(item.anggaran).toLocaleString("id-ID")}`);
    }

    lines.push(
      ``,
      `📝 *Hasil Monitoring:*`,
      `${item.deskripsi || "Kegiatan berjalan dengan tertib dan lancar."}`
    );

    if (item.tindak_lanjut) {
      lines.push(``, `✅ *Tindak Lanjut:*`, `${item.tindak_lanjut}`);
    }

    lines.push(``, `🗺️ *Titik GPS:* ${mapsLink}`);
    lines.push(`🌐 *Detail & Foto SIKUNCUNG:* ${deepLink}`);

    if (links.fb) lines.push(`📘 *Facebook:* ${links.fb}`);
    if (links.ig) lines.push(`📸 *Instagram:* ${links.ig}`);

    if (cfg.hashtags) {
      lines.push(``, cfg.hashtags);
    }

    return lines.join("\n");
  }

  /**
   * Susun caption berita resmi siap tempel ke Facebook & Instagram
   */
  function buildSocialCaption(item) {
    const kop = getKopCfg();
    const cfg = getSocialCfg();
    const pilar = getPilarInfo(item.kategori);
    const deepLink = buildDeepLinkUrl(item.id);

    const lines = [
      `✨ ${String(item.judul || "").toUpperCase()} ✨`,
      ``,
      `Tim ${kop.namaOpd || "Kecamatan Cikancung"} melaksanakan kegiatan monitoring & pelayanan bidang ${pilar.nama} di Desa ${item.desa} (${item.lokasi_detail}) pada ${item.tanggal || "-"} pukul ${item.waktu || "-"}.`,
      ``,
      `📋 Ringkasan Kegiatan:`,
      `${item.deskripsi || "Kegiatan berlangsung dengan aman, tertib, dan lancar bersama unsur pemerintah desa serta masyarakat."}`,
      ``
    ];

    if (item.tindak_lanjut) {
      lines.push(`🤝 Tindak Lanjut: ${item.tindak_lanjut}`, ``);
    }

    lines.push(
      `📊 Progres Pelaksanaan: ${Number(item.progres_fisik || 0)}%`,
      `🌐 Info Lengkap & Peta Kegiatan: ${deepLink}`,
      `📲 Ikuti kami: ${cfg.instagramHandle || "@kecamatan_cikancung"}`,
      ``,
      cfg.hashtags || "#KecamatanCikancung #BandungBEDAS #KabupatenBandung #SIKUNCUNG"
    );

    return lines.join("\n");
  }

  async function copyTextToClipboard(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (e) {
      // Fallback textarea
    }
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      return true;
    } catch (e) {
      return false;
    }
  }

  /**
   * Load Image aman dengan dukungan CORS untuk Canvas Poster Generator
   */
  function loadImageSafe(src, allowCors = true) {
    return new Promise((resolve) => {
      if (!src) {
        resolve(null);
        return;
      }
      const img = new Image();
      if (allowCors && /^https?:/i.test(src)) {
        img.crossOrigin = "anonymous";
      }
      img.onload = () => resolve(img);
      img.onerror = () => {
        if (allowCors && /^https?:/i.test(src)) {
          // Retry tanpa CORS hanya untuk preview visual (jika download tainted, tetap aman)
          const img2 = new Image();
          img2.onload = () => resolve(img2);
          img2.onerror = () => resolve(null);
          img2.src = src;
        } else {
          resolve(null);
        }
      };
      img.src = src;
    });
  }

  function wrapCanvasText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 3) {
    const words = String(text || "").split(/\s+/);
    let line = "";
    let lineCount = 0;

    for (let i = 0; i < words.length; i++) {
      const testLine = line ? line + " " + words[i] : words[i];
      if (ctx.measureText(testLine).width > maxWidth && line) {
        lineCount++;
        if (lineCount >= maxLines) {
          ctx.fillText(line + "…", x, y);
          return y + lineHeight;
        }
        ctx.fillText(line, x, y);
        line = words[i];
        y += lineHeight;
      } else {
        line = testLine;
      }
    }
    if (line) {
      ctx.fillText(line, x, y);
      y += lineHeight;
    }
    return y;
  }

  /**
   * Render Poster Kegiatan Resmi 1080x1080 (Siap Posting Instagram Feed & Facebook)
   */
  async function renderSocialPosterCanvas(canvas, item) {
    if (!canvas || !item) return;
    const W = 1080;
    const H = 1080;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");

    const kop = getKopCfg();
    const cfg = getSocialCfg();
    const pilar = getPilarInfo(item.kategori);
    const primaryPhotoUrl =
      typeof getPrimaryVisitPhoto === "function"
        ? getPrimaryVisitPhoto(item, "")
        : item.foto || "";

    // 1. Background emerald-slate premium gradient
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, "#022c22");
    bgGrad.addColorStop(0.55, "#064e3b");
    bgGrad.addColorStop(1, "#0f172a");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Subtle decorative gold glow
    const glow = ctx.createRadialGradient(W * 0.85, H * 0.12, 20, W * 0.85, H * 0.12, 420);
    glow.addColorStop(0, "rgba(251, 191, 36, 0.22)");
    glow.addColorStop(1, "rgba(251, 191, 36, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // 2. Top Official Header Bar
    ctx.fillStyle = "rgba(2, 6, 23, 0.55)";
    ctx.fillRect(0, 0, W, 146);
    ctx.fillStyle = "#f59e0b";
    ctx.fillRect(0, 142, W, 4);

    // Logo Instansi
    const logoImg = await loadImageSafe(kop.logoKiri || "assets/img/sikuncung-emblem.png", true);
    if (logoImg) {
      ctx.drawImage(logoImg, 44, 24, 96, 96);
    }

    ctx.fillStyle = "#fde68a";
    ctx.font = "700 22px 'Segoe UI', Arial, sans-serif";
    ctx.fillText(String(kop.instansiInduk || "PEMERINTAH KABUPATEN BANDUNG").toUpperCase(), 162, 62);

    ctx.fillStyle = "#ffffff";
    ctx.font = "900 38px 'Segoe UI', Arial, sans-serif";
    ctx.fillText(String(kop.namaOpd || "KECAMATAN CIKANCUNG").toUpperCase(), 162, 108);

    // Pilar Badge kanan atas
    const badgeLabel = String(pilar.nama || "KEGIATAN").toUpperCase();
    ctx.font = "800 20px 'Segoe UI', Arial, sans-serif";
    const badgeW = Math.min(280, ctx.measureText(badgeLabel).width + 44);
    ctx.fillStyle = pilar.warna || "#10b981";
    ctx.beginPath();
    ctx.roundRect(W - badgeW - 44, 48, badgeW, 48, 24);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.fillText(badgeLabel, W - badgeW / 2 - 44, 79);
    ctx.textAlign = "left";

    // 3. Main Photo Frame
    const photoX = 48;
    const photoY = 176;
    const photoW = W - 96;
    const photoH = 510;

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(photoX, photoY, photoW, photoH, 24);
    ctx.clip();

    const mainImg = await loadImageSafe(primaryPhotoUrl, true);
    if (mainImg) {
      // Cover-fit crop
      const imgRatio = mainImg.width / mainImg.height;
      const boxRatio = photoW / photoH;
      let sx = 0, sy = 0, sw = mainImg.width, sh = mainImg.height;
      if (imgRatio > boxRatio) {
        sw = mainImg.height * boxRatio;
        sx = (mainImg.width - sw) / 2;
      } else {
        sh = mainImg.width / boxRatio;
        sy = (mainImg.height - sh) / 2;
      }
      ctx.drawImage(mainImg, sx, sy, sw, sh, photoX, photoY, photoW, photoH);
    } else {
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(photoX, photoY, photoW, photoH);
      ctx.fillStyle = "#94a3b8";
      ctx.font = "700 28px 'Segoe UI', Arial, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("DOKUMENTASI KEGIATAN KECAMATAN CIKANCUNG", W / 2, photoY + photoH / 2);
      ctx.textAlign = "left";
    }

    // Bottom photo gradient overlay
    const pGrad = ctx.createLinearGradient(0, photoY + photoH - 170, 0, photoY + photoH);
    pGrad.addColorStop(0, "rgba(2, 6, 23, 0)");
    pGrad.addColorStop(1, "rgba(2, 6, 23, 0.88)");
    ctx.fillStyle = pGrad;
    ctx.fillRect(photoX, photoY + photoH - 170, photoW, 170);

    // Location & Date pills on photo
    ctx.fillStyle = "rgba(16, 185, 129, 0.92)";
    ctx.beginPath();
    ctx.roundRect(photoX + 24, photoY + photoH - 68, 300, 44, 22);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 21px 'Segoe UI', Arial, sans-serif";
    ctx.fillText(`📍 DESA ${String(item.desa || "CIKANCUNG").toUpperCase()}`, photoX + 42, photoY + photoH - 39);

    ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
    ctx.beginPath();
    ctx.roundRect(photoX + photoW - 280, photoY + photoH - 68, 256, 44, 22);
    ctx.fill();
    ctx.fillStyle = "#fde68a";
    ctx.font = "700 20px 'Segoe UI', Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`📅 ${item.tanggal || "-"}`, photoX + photoW - 152, photoY + photoH - 39);
    ctx.textAlign = "left";

    ctx.restore();

    // Frame border
    ctx.strokeStyle = "rgba(52, 211, 153, 0.55)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(photoX, photoY, photoW, photoH, 24);
    ctx.stroke();

    // 4. Title & Summary Card
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 38px 'Segoe UI', Arial, sans-serif";
    const afterTitleY = wrapCanvasText(ctx, item.judul || "Kegiatan Monitoring Kecamatan Cikancung", 54, 742, W - 108, 46, 2);

    ctx.fillStyle = "#cbd5e1";
    ctx.font = "500 24px 'Segoe UI', Arial, sans-serif";
    wrapCanvasText(
      ctx,
      item.deskripsi || `Pelaksanaan kegiatan ${pilar.nama} di Desa ${item.desa}, Kecamatan Cikancung.`,
      54,
      afterTitleY + 14,
      W - 108,
      34,
      3
    );

    // 5. Footer Strip (Instagram Handle, Progres, Hashtags)
    ctx.fillStyle = "rgba(2, 6, 23, 0.65)";
    ctx.fillRect(0, H - 104, W, 104);
    ctx.fillStyle = "#10b981";
    ctx.fillRect(0, H - 104, W, 3);

    ctx.fillStyle = "#34d399";
    ctx.font = "800 22px 'Segoe UI', Arial, sans-serif";
    ctx.fillText(`📸 ${cfg.instagramHandle || "@kecamatan_cikancung"}   •   🌐 SIKUNCUNG BEDAS`, 54, H - 62);

    ctx.fillStyle = "#fde68a";
    ctx.font = "700 19px 'Segoe UI', Arial, sans-serif";
    ctx.fillText(cfg.hashtags || "#KecamatanCikancung #BandungBEDAS #SIKUNCUNG", 54, H - 28);
  }

  /**
   * Buka Modal Hub Bagikan ke WAG, Facebook & Instagram
   */
  function openSocialShareModal(visitId) {
    const item = getVisitById(visitId);
    if (!item) {
      if (typeof showToast === "function") showToast("Data kegiatan tidak ditemukan.", "warning");
      return;
    }

    activeShareVisitId = item.id;
    activeShareMode = "wag";
    const links = getVisitLinks(item);
    const cfg = getSocialCfg();

    let modal = document.getElementById("sikuncung-social-share-modal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "sikuncung-social-share-modal";
      modal.className = "modal-overlay";
      modal.style.zIndex = "10500";
      document.body.appendChild(modal);
    }

    modal.innerHTML = `
      <div class="modal-dialog-bedas" style="max-width:920px; width:95%; max-height:92vh; overflow-y:auto;">
        <div class="modal-header-bedas">
          <div style="display:flex; align-items:center; gap:0.65rem;">
            <span style="width:36px; height:36px; border-radius:10px; background:linear-gradient(135deg,#25d366,#10b981); display:inline-flex; align-items:center; justify-content:center; color:#fff; font-size:1.05rem;">
              <i class="fas fa-share-nodes"></i>
            </span>
            <div>
              <h3 style="margin:0; font-size:1.05rem; color:#ffffff;">Bagikan Kegiatan ke WAG, Facebook &amp; Instagram</h3>
              <div style="font-size:0.75rem; color:#94a3b8;">${esc(item.id)} &bull; Desa ${esc(item.desa)}</div>
            </div>
          </div>
          <button type="button" class="btn-modal-close" onclick="closeSocialShareModal()">
            <i class="fas fa-times"></i>
          </button>
        </div>

        <div class="modal-body-bedas" style="padding:1.15rem; display:grid; grid-template-columns:repeat(auto-fit, minmax(300px, 1fr)); gap:1.15rem;">
          <!-- KIRI: Poster 1080x1080 Siap Posting IG/FB -->
          <div style="display:flex; flex-direction:column; gap:0.75rem;">
            <div style="font-size:0.78rem; font-weight:700; color:#34d399; display:flex; justify-content:space-between; align-items:center;">
              <span><i class="fas fa-image"></i> Poster Resmi IG / FB (1080×1080 PNG)</span>
              <span style="font-size:0.7rem; color:#94a3b8;">Otomatis berlogo Kecamatan</span>
            </div>
            <div style="border-radius:12px; overflow:hidden; border:1px solid rgba(52,211,153,0.35); background:#020617;">
              <canvas id="social-poster-canvas" style="width:100%; height:auto; display:block;"></canvas>
            </div>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:0.55rem;">
              <button type="button" class="btn-table-action" onclick="downloadSocialPosterPng('${esc(item.id)}')"
                style="justify-content:center; border-color:rgba(244,114,182,0.5); color:#f9a8d4;">
                <i class="fas fa-download"></i> Unduh Poster PNG
              </button>
              <button type="button" class="btn-table-action" onclick="nativeShareWithPoster('${esc(item.id)}')"
                style="justify-content:center; border-color:rgba(56,189,248,0.5); color:#7dd3fc;">
                <i class="fas fa-mobile-screen-button"></i> Share Poster (HP)
              </button>
            </div>
          </div>

          <!-- KANAN: Broadcast WAG, Facebook, Instagram & Tautan Publikasi -->
          <div style="display:flex; flex-direction:column; gap:0.85rem;">
            <!-- Toggle Format Teks -->
            <div style="display:flex; gap:0.5rem;">
              <button type="button" id="btn-share-mode-wag" class="btn-table-action" onclick="switchShareTextMode('wag')"
                style="flex:1; justify-content:center; background:rgba(37,211,102,0.18); border-color:#25d366; color:#4ade80;">
                <i class="fab fa-whatsapp"></i> Format WAG
              </button>
              <button type="button" id="btn-share-mode-social" class="btn-table-action" onclick="switchShareTextMode('social')"
                style="flex:1; justify-content:center;">
                <i class="fab fa-instagram"></i> Caption FB &amp; IG
              </button>
            </div>

            <!-- Editable Text Preview -->
            <div>
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
                <label style="font-size:0.75rem; font-weight:700; color:#cbd5e1;">Teks Siap Kirim (Bisa diedit sebelum kirim):</label>
                <button type="button" onclick="copyActiveShareText()" style="background:none; border:none; color:#38bdf8; font-size:0.75rem; font-weight:700; cursor:pointer;">
                  <i class="fas fa-copy"></i> Salin Teks
                </button>
              </div>
              <textarea id="social-share-textarea" rows="8" class="form-control-textarea"
                style="font-size:0.78rem; line-height:1.45; font-family:inherit;"></textarea>
            </div>

            <!-- 3 Tombol Utama: WAG, Facebook, Instagram -->
            <div style="display:flex; flex-direction:column; gap:0.55rem;">
              <button type="button" onclick="sendToWhatsAppGroup('${esc(item.id)}')"
                style="width:100%; padding:0.72rem 1rem; border:none; border-radius:10px; background:linear-gradient(135deg,#16a34a,#25d366); color:#ffffff; font-weight:800; font-size:0.86rem; cursor:pointer; display:flex; align-items:center; justify-content:center; gap:8px; box-shadow:0 6px 18px rgba(37,211,102,0.3);">
                <i class="fab fa-whatsapp" style="font-size:1.15rem;"></i>
                <span>Kirim ke WAG (${esc(cfg.wagName || "Pilih Grup WhatsApp")})</span>
              </button>

              <div style="display:grid; grid-template-columns:1fr 1fr; gap:0.55rem;">
                <button type="button" onclick="shareToFacebookNow('${esc(item.id)}')"
                  style="padding:0.68rem 0.85rem; border:none; border-radius:10px; background:linear-gradient(135deg,#1d4ed8,#1877f2); color:#ffffff; font-weight:800; font-size:0.82rem; cursor:pointer; display:flex; align-items:center; justify-content:center; gap:7px;">
                  <i class="fab fa-facebook"></i>
                  <span>Bagikan Facebook</span>
                </button>
                <button type="button" onclick="shareToInstagramNow('${esc(item.id)}')"
                  style="padding:0.68rem 0.85rem; border:none; border-radius:10px; background:linear-gradient(135deg,#c026d3,#e1306c,#f77737); color:#ffffff; font-weight:800; font-size:0.82rem; cursor:pointer; display:flex; align-items:center; justify-content:center; gap:7px;">
                  <i class="fab fa-instagram"></i>
                  <span>Posting Instagram</span>
                </button>
              </div>

              ${cfg.wagInviteUrl ? `
                <a href="${esc(cfg.wagInviteUrl)}" target="_blank" rel="noopener"
                  style="text-align:center; font-size:0.74rem; color:#4ade80; text-decoration:underline;">
                  <i class="fas fa-arrow-up-right-from-square"></i> Buka Langsung Tautan ${esc(cfg.wagName)}
                </a>
              ` : ""}
            </div>

            <!-- Simpan Link Bukti Postingan Facebook & Instagram -->
            <div style="background:rgba(15,23,42,0.55); border:1px solid rgba(148,163,184,0.22); border-radius:10px; padding:0.75rem;">
              <div style="font-size:0.75rem; font-weight:700; color:#fbbf24; margin-bottom:0.5rem;">
                <i class="fas fa-link"></i> Tautkan Link Postingan Facebook &amp; Instagram Kegiatan Ini
              </div>
              <div style="display:flex; flex-direction:column; gap:0.45rem;">
                <input type="url" id="inline-share-link-fb" class="form-control-input" value="${esc(links.fb)}"
                  placeholder="https://www.facebook.com/... (Link postingan FB kegiatan)" style="font-size:0.76rem; padding:0.48rem 0.7rem;">
                <input type="url" id="inline-share-link-ig" class="form-control-input" value="${esc(links.ig)}"
                  placeholder="https://www.instagram.com/p/... (Link postingan/reel IG kegiatan)" style="font-size:0.76rem; padding:0.48rem 0.7rem;">
                <button type="button" class="btn-table-action" onclick="saveInlineSocialLinks('${esc(item.id)}')"
                  style="justify-content:center; font-size:0.76rem; color:#34d399; border-color:rgba(52,211,153,0.45);">
                  <i class="fas fa-save"></i> Simpan Tautan FB &amp; IG Kegiatan
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    modal.classList.add("active");
    switchShareTextMode("wag");

    const canvas = document.getElementById("social-poster-canvas");
    if (canvas) {
      renderSocialPosterCanvas(canvas, item);
    }
    if (typeof playTone === "function") playTone(600, 0.08);
  }

  function closeSocialShareModal() {
    const modal = document.getElementById("sikuncung-social-share-modal");
    if (modal) modal.classList.remove("active");
  }

  function switchShareTextMode(mode) {
    activeShareMode = mode === "social" ? "social" : "wag";
    const item = getVisitById(activeShareVisitId);
    const ta = document.getElementById("social-share-textarea");
    if (ta && item) {
      ta.value = activeShareMode === "wag" ? buildWagMessage(item) : buildSocialCaption(item);
    }
    const btnWag = document.getElementById("btn-share-mode-wag");
    const btnSoc = document.getElementById("btn-share-mode-social");
    if (btnWag) {
      btnWag.style.background = activeShareMode === "wag" ? "rgba(37,211,102,0.18)" : "";
      btnWag.style.borderColor = activeShareMode === "wag" ? "#25d366" : "";
      btnWag.style.color = activeShareMode === "wag" ? "#4ade80" : "";
    }
    if (btnSoc) {
      btnSoc.style.background = activeShareMode === "social" ? "rgba(225,48,108,0.18)" : "";
      btnSoc.style.borderColor = activeShareMode === "social" ? "#e1306c" : "";
      btnSoc.style.color = activeShareMode === "social" ? "#f9a8d4" : "";
    }
  }

  async function copyActiveShareText() {
    const ta = document.getElementById("social-share-textarea");
    const text = ta ? ta.value : "";
    if (!text) return;
    const ok = await copyTextToClipboard(text);
    if (typeof showToast === "function") {
      showToast(ok ? "✅ Teks berhasil disalin! Tinggal tempel (Paste) di WAG / FB / IG." : "Gagal menyalin teks.", ok ? "success" : "warning");
    }
  }

  /**
   * 1-Klik Kirim ke WAG (WhatsApp Group)
   */
  async function sendToWhatsAppGroup(visitId) {
    const item = getVisitById(visitId);
    if (!item) return;
    const ta = document.getElementById("social-share-textarea");
    const text = (ta && activeShareMode === "wag" && ta.value.trim()) ? ta.value.trim() : buildWagMessage(item);

    await copyTextToClipboard(text);
    const waUrl = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(waUrl, "_blank", "noopener");

    if (typeof showToast === "function") {
      showToast("✅ WhatsApp dibuka! Pilih WAG tujuan Anda lalu tekan Kirim.", "success");
    }
  }

  /**
   * 1-Klik Bagikan ke Facebook (Auto-Copy Caption + Buka Facebook Sharer)
   */
  async function shareToFacebookNow(visitId) {
    const item = getVisitById(visitId);
    if (!item) return;
    const caption = buildSocialCaption(item);
    await copyTextToClipboard(caption);

    const deepLink = buildDeepLinkUrl(item.id);
    const fbShareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(deepLink)}&quote=${encodeURIComponent(caption)}`;
    window.open(fbShareUrl, "_blank", "width=680,height=620,noopener");

    if (typeof showToast === "function") {
      showToast("📘 Facebook dibuka & Caption resmi sudah disalin otomatis (tinggal Paste bila diperlukan)!", "success");
    }
  }

  /**
   * 1-Klik Posting ke Instagram (Unduh Poster 1080x1080 + Salin Caption + Buka Instagram)
   */
  async function shareToInstagramNow(visitId) {
    const item = getVisitById(visitId);
    if (!item) return;
    const caption = buildSocialCaption(item);
    await copyTextToClipboard(caption);

    await downloadSocialPosterPng(visitId, true);

    const cfg = getSocialCfg();
    const igUrl = cfg.instagramUrl && cfg.instagramUrl.startsWith("http")
      ? cfg.instagramUrl
      : "https://www.instagram.com/";
    window.open(igUrl, "_blank", "noopener");

    if (typeof showToast === "function") {
      showToast("📸 Poster IG (1080×1080) diunduh & Caption + Tagar sudah disalin! Tinggal unggah di Instagram.", "success");
    }
  }

  /**
   * Unduh Poster PNG 1080x1080
   */
  async function downloadSocialPosterPng(visitId, silent = false) {
    const item = getVisitById(visitId);
    if (!item) return;

    let canvas = document.getElementById("social-poster-canvas");
    if (!canvas) {
      canvas = document.createElement("canvas");
      await renderSocialPosterCanvas(canvas, item);
    }

    try {
      const dataUrl = canvas.toDataURL("image/png");
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = `POSTER_SIKUNCUNG_${item.id}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      if (!silent && typeof showToast === "function") {
        showToast("✅ Poster PNG (1080×1080) berhasil diunduh! Siap posting ke Instagram & Facebook.", "success");
      }
    } catch (err) {
      console.warn("[SocialShare] Canvas export tainted, retrying fallback:", err);
      if (!silent && typeof showToast === "function") {
        showToast("Foto eksternal memblokir unduh canvas; gunakan foto unggahan lokal/Drive agar poster bisa diunduh PNG.", "warning");
      }
    }
  }

  /**
   * Native Share di HP (Android / iOS) — Kirim Poster PNG + Teks langsung ke WAG, IG, atau FB
   */
  async function nativeShareWithPoster(visitId) {
    const item = getVisitById(visitId);
    if (!item) return;
    const text = buildWagMessage(item);

    if (!navigator.share) {
      await sendToWhatsAppGroup(visitId);
      return;
    }

    try {
      const canvas = document.getElementById("social-poster-canvas");
      if (canvas && navigator.canShare) {
        const blob = await new Promise((res) => {
          try {
            canvas.toBlob((b) => res(b), "image/png");
          } catch (e) {
            res(null);
          }
        });
        if (blob) {
          const file = new File([blob], `SIKUNCUNG_${item.id}.png`, { type: "image/png" });
          if (navigator.canShare({ files: [file] })) {
            await navigator.share({
              title: item.judul,
              text,
              files: [file]
            });
            return;
          }
        }
      }
      await navigator.share({
        title: item.judul,
        text,
        url: buildDeepLinkUrl(item.id)
      });
    } catch (err) {
      if (err && err.name !== "AbortError") {
        await sendToWhatsAppGroup(visitId);
      }
    }
  }

  /**
   * Simpan Link Postingan Facebook & Instagram dari dalam Modal Share
   */
  function saveInlineSocialLinks(visitId) {
    const item = getVisitById(visitId);
    if (!item) return;
    const fb = document.getElementById("inline-share-link-fb")?.value.trim() || "";
    const ig = document.getElementById("inline-share-link-ig")?.value.trim() || "";

    item.link_fb = fb;
    item.link_ig = ig;
    if (typeof sikuncungDb !== "undefined" && typeof sikuncungDb.saveVisitSocialLinks === "function") {
      sikuncungDb.saveVisitSocialLinks(visitId, { fb, ig });
    }
    if (typeof saveStateToLocalStorage === "function") saveStateToLocalStorage();
    if (typeof window.sikuncungCloud !== "undefined" && window.sikuncungCloud.isConfigured()) {
      window.sikuncungCloud.updateKunjungan(visitId, item);
    }

    switchShareTextMode(activeShareMode);
    if (typeof showToast === "function") {
      showToast("✅ Tautan Facebook & Instagram kegiatan berhasil disimpan!", "success");
    }
  }

  // ==========================================================================
  // MASTER PENGATURAN MEDIA SOSIAL & WAG (PANEL ADMIN)
  // ==========================================================================
  function renderMasterSocialUI() {
    const cfg = getSocialCfg();
    const setVal = (id, v) => {
      const el = document.getElementById(id);
      if (el) el.value = v || "";
    };
    setVal("social-fb-url", cfg.facebookUrl);
    setVal("social-ig-handle", cfg.instagramHandle);
    setVal("social-ig-url", cfg.instagramUrl);
    setVal("social-wag-name", cfg.wagName);
    setVal("social-wag-url", cfg.wagInviteUrl);
    setVal("social-hashtags", cfg.hashtags);
  }

  function handleSaveMasterSocial(event) {
    if (event) event.preventDefault();
    const data = {
      facebookUrl: document.getElementById("social-fb-url")?.value.trim() || "https://www.facebook.com/",
      instagramHandle: document.getElementById("social-ig-handle")?.value.trim() || "@kecamatan_cikancung",
      instagramUrl: document.getElementById("social-ig-url")?.value.trim() || "https://www.instagram.com/",
      wagName: document.getElementById("social-wag-name")?.value.trim() || "WAG Kecamatan Cikancung BEDAS",
      wagInviteUrl: document.getElementById("social-wag-url")?.value.trim() || "",
      hashtags: document.getElementById("social-hashtags")?.value.trim() || "#KecamatanCikancung #BandungBEDAS #SIKUNCUNG"
    };

    if (typeof sikuncungDb !== "undefined" && typeof sikuncungDb.saveSocialConfig === "function") {
      const res = sikuncungDb.saveSocialConfig(data);
      if (res.success) {
        if (typeof renderDatabaseAuditLogs === "function") renderDatabaseAuditLogs();
        if (typeof showToast === "function") showToast("✅ Pengaturan Media Sosial (Facebook, Instagram & WAG) disimpan!", "success");
        if (typeof playTone === "function") playTone(760, 0.12);
        if (typeof window.sikuncungCloud !== "undefined" && window.sikuncungCloud.isConfigured() && typeof window.sikuncungCloud.saveSocialConfig === "function") {
          window.sikuncungCloud.saveSocialConfig(data);
        }
      }
    }
  }

  /**
   * Deep-Link Handler: jika link ?kunjungan=ID diklik dari WAG/Facebook, langsung buka detail kegiatannya
   */
  function checkSocialDeepLinkOnLoad() {
    try {
      const params = new URLSearchParams(window.location.search);
      const targetId = params.get("kunjungan");
      if (!targetId) return;
      const tryOpen = (attempt = 0) => {
        const found = getVisitById(targetId);
        if (found && typeof openDetailModal === "function") {
          openDetailModal(found.id);
        } else if (attempt < 8) {
          setTimeout(() => tryOpen(attempt + 1), 650);
        }
      };
      setTimeout(() => tryOpen(0), 700);
    } catch (e) {
      // ignore
    }
  }

  // Expose API globally
  window.sikuncungSocial = {
    openSocialShareModal,
    closeSocialShareModal,
    switchShareTextMode,
    copyActiveShareText,
    sendToWhatsAppGroup,
    shareToFacebookNow,
    shareToInstagramNow,
    downloadSocialPosterPng,
    nativeShareWithPoster,
    saveInlineSocialLinks,
    renderMasterSocialUI,
    handleSaveMasterSocial,
    getVisitLinks,
    checkSocialDeepLinkOnLoad
  };

  window.openSocialShareModal = openSocialShareModal;
  window.closeSocialShareModal = closeSocialShareModal;
  window.switchShareTextMode = switchShareTextMode;
  window.copyActiveShareText = copyActiveShareText;
  window.sendToWhatsAppGroup = sendToWhatsAppGroup;
  window.shareToFacebookNow = shareToFacebookNow;
  window.shareToInstagramNow = shareToInstagramNow;
  window.downloadSocialPosterPng = downloadSocialPosterPng;
  window.nativeShareWithPoster = nativeShareWithPoster;
  window.saveInlineSocialLinks = saveInlineSocialLinks;
  window.renderMasterSocialUI = renderMasterSocialUI;
  window.handleSaveMasterSocial = handleSaveMasterSocial;
})();
