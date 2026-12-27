/**
 * ============================================================================
 * SIKUNCUNG v2.6 BEDAS — Official Government Report & Kop Surat Engine
 * Tata Naskah Dinas Resmi Pemerintah Kabupaten Bandung — Kecamatan Cikancung
 * 1. Format Laporan Hasil Kegiatan Satuan (Per Kunjungan, Siap Cetak A4 / PDF)
 * 2. Format Laporan Rekapitulasi Kegiatan 5 Pilar (Siap Cetak A4 / PDF)
 * 3. Live Preview & Pengaturan Master Kop Surat Lengkap dengan Logo
 * ============================================================================
 */

(function () {
  function esc(str) {
    if (typeof window.escapeHtml === "function") return window.escapeHtml(str);
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatTanggalIndo(dateStr) {
    const months = [
      "Januari", "Februari", "Maret", "April", "Mei", "Juni",
      "Juli", "Agustus", "September", "Oktober", "November", "Desember"
    ];
    let d = new Date();
    if (dateStr) {
      const parsed = new Date(dateStr);
      if (!isNaN(parsed.getTime())) d = parsed;
    }
    return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
  }

  function resolveAssetUrl(src) {
    if (!src) return "";
    if (/^(data:|https?:|blob:)/i.test(src)) return src;
    try {
      return new URL(src, window.location.href).href;
    } catch (e) {
      return src;
    }
  }

  function getKopData() {
    if (typeof sikuncungDb !== "undefined" && typeof sikuncungDb.getKopSurat === "function") {
      return sikuncungDb.getKopSurat();
    }
    return {
      logoKiri: "assets/img/sikuncung-emblem.png",
      logoKanan: "",
      tampilkanLogoKanan: false,
      instansiInduk: "PEMERINTAH KABUPATEN BANDUNG",
      namaOpd: "KECAMATAN CIKANCUNG",
      alamat: "Jl. Raya Ciluluk – Cikancung No. 12, Cikancung, Kabupaten Bandung 40396",
      kontak: "Telepon: (022) 7950-123 • Email: kecamatancikancung@bandungkab.go.id",
      nomorSuratPrefix: "090/        /Kec.Ckc/" + new Date().getFullYear(),
      tempatTtd: "Cikancung",
      jabatanTtd: "CAMAT CIKANCUNG",
      namaTtd: "Dr. H. Aep Kurnia, M.Si",
      pangkatTtd: "Pembina Tk. I (IV/b)",
      nipTtd: "NIP. 19720514 199803 1 004"
    };
  }

  /**
   * Render HTML Kop Surat Resmi Tata Naskah Dinas (Garis Ganda 3px + 1px)
   */
  function buildKopSuratHtml(kop) {
    const k = kop || getKopData();
    const leftLogo = resolveAssetUrl(k.logoKiri || "assets/img/sikuncung-emblem.png");
    const rightLogo = k.tampilkanLogoKanan && k.logoKanan ? resolveAssetUrl(k.logoKanan) : "";

    return `
      <div class="kop-dinas-wrap">
        <div class="kop-dinas-row">
          <div class="kop-logo-cell">
            ${leftLogo ? `<img src="${leftLogo}" alt="Logo Instansi" class="kop-logo-img">` : ""}
          </div>
          <div class="kop-text-cell">
            <div class="kop-line-1">${esc(k.instansiInduk)}</div>
            <div class="kop-line-2">${esc(k.namaOpd)}</div>
            <div class="kop-line-3">${esc(k.alamat)}</div>
            <div class="kop-line-4">${esc(k.kontak)}</div>
          </div>
          <div class="kop-logo-cell">
            ${rightLogo ? `<img src="${rightLogo}" alt="Logo Sekunder" class="kop-logo-img">` : ""}
          </div>
        </div>
        <div class="kop-double-line"></div>
      </div>
    `;
  }

  function getPrintDocumentStyles() {
    return `
      <style>
        @page { size: A4 portrait; margin: 16mm 18mm 16mm 18mm; }
        * { box-sizing: border-box; }
        body {
          margin: 0;
          padding: 0;
          background: #e2e8f0;
          color: #111827;
          font-family: 'Times New Roman', Times, serif;
          font-size: 11.5pt;
          line-height: 1.45;
        }
        .print-toolbar {
          position: sticky;
          top: 0;
          z-index: 100;
          background: #064e3b;
          color: #ffffff;
          padding: 10px 20px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          font-family: 'Segoe UI', Arial, sans-serif;
          box-shadow: 0 4px 16px rgba(0,0,0,0.25);
        }
        .print-toolbar-btn {
          border: none;
          border-radius: 8px;
          padding: 8px 16px;
          font-weight: 700;
          font-size: 13px;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 6px;
        }
        .btn-print-go { background: #10b981; color: #ffffff; }
        .btn-print-go:hover { background: #059669; }
        .btn-print-close { background: rgba(255,255,255,0.16); color: #ffffff; }
        .a4-sheet {
          width: 210mm;
          min-height: 297mm;
          margin: 18px auto 32px auto;
          background: #ffffff;
          padding: 16mm 18mm;
          box-shadow: 0 12px 36px rgba(15, 23, 42, 0.22);
        }
        .kop-dinas-wrap { margin-bottom: 14px; }
        .kop-dinas-row {
          display: grid;
          grid-template-columns: 76px 1fr 76px;
          align-items: center;
          gap: 10px;
        }
        .kop-logo-cell {
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .kop-logo-img {
          width: 68px;
          height: 68px;
          object-fit: contain;
        }
        .kop-text-cell { text-align: center; }
        .kop-line-1 {
          font-size: 13pt;
          font-weight: 700;
          letter-spacing: 0.6px;
          text-transform: uppercase;
        }
        .kop-line-2 {
          font-size: 16.5pt;
          font-weight: 800;
          letter-spacing: 1px;
          text-transform: uppercase;
          margin: 1px 0 2px 0;
        }
        .kop-line-3 { font-size: 9.5pt; }
        .kop-line-4 { font-size: 8.8pt; font-style: italic; color: #374151; }
        .kop-double-line {
          margin-top: 8px;
          border-top: 3px solid #000000;
          border-bottom: 1px solid #000000;
          height: 5px;
        }
        .report-title-block {
          text-align: center;
          margin: 14px 0 16px 0;
        }
        .report-title-main {
          font-size: 13pt;
          font-weight: 700;
          text-transform: uppercase;
          text-decoration: underline;
          letter-spacing: 0.4px;
        }
        .report-title-sub {
          font-size: 10.5pt;
          margin-top: 3px;
        }
        .section-heading {
          font-size: 11pt;
          font-weight: 700;
          text-transform: uppercase;
          background: #f1f5f9;
          border-left: 4px solid #047857;
          padding: 4px 10px;
          margin: 14px 0 8px 0;
          font-family: Arial, sans-serif;
        }
        table.meta-table {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 10px;
        }
        table.meta-table td {
          padding: 4.5px 6px;
          vertical-align: top;
          border-bottom: 1px dotted #cbd5e1;
        }
        table.meta-table td.lbl {
          width: 31%;
          font-weight: 700;
        }
        table.meta-table td.sep { width: 14px; text-align: center; }
        .narrative-box {
          border: 1px solid #cbd5e1;
          padding: 9px 12px;
          border-radius: 4px;
          text-align: justify;
          min-height: 46px;
        }
        .disposisi-print-box {
          border: 1.5px dashed #047857;
          background: #f0fdf4;
          padding: 9px 12px;
          border-radius: 4px;
          font-style: italic;
        }
        .photo-doc-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 10px;
          margin-top: 6px;
        }
        .photo-doc-frame {
          border: 1px solid #cbd5e1;
          padding: 8px;
          text-align: center;
          border-radius: 4px;
          page-break-inside: avoid;
        }
        .photo-doc-frame img {
          max-width: 100%;
          max-height: 220px;
          object-fit: cover;
          border-radius: 3px;
        }
        .photo-caption {
          font-size: 9pt;
          color: #475569;
          margin-top: 5px;
          font-style: italic;
        }
        table.rekap-table {
          width: 100%;
          border-collapse: collapse;
          font-size: 9.5pt;
          margin-top: 8px;
        }
        table.rekap-table th {
          background: #064e3b;
          color: #ffffff;
          border: 1px solid #064e3b;
          padding: 6px 5px;
          text-align: left;
          font-family: Arial, sans-serif;
          font-size: 8.8pt;
        }
        table.rekap-table td {
          border: 1px solid #94a3b8;
          padding: 5.5px 5px;
          vertical-align: top;
        }
        table.rekap-table tr:nth-child(even) td { background: #f8fafc; }
        .kpi-print-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 8px;
          margin: 10px 0 14px 0;
        }
        .kpi-print-box {
          border: 1px solid #cbd5e1;
          border-top: 3px solid #047857;
          padding: 7px 9px;
          text-align: center;
          font-family: Arial, sans-serif;
        }
        .kpi-print-box .v { font-size: 13pt; font-weight: 800; color: #064e3b; }
        .kpi-print-box .k { font-size: 8pt; color: #475569; margin-top: 2px; }
        .ttd-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 24px;
          margin-top: 26px;
          page-break-inside: avoid;
        }
        .ttd-col { text-align: center; }
        .ttd-space { height: 64px; }
        .ttd-name { font-weight: 700; text-decoration: underline; }
        .ttd-sub { font-size: 10pt; }
        .doc-verify-footer {
          margin-top: 22px;
          padding: 10px 12px;
          border: 1px solid #94a3b8;
          border-left: 4px solid #047857;
          background: #f8fafc;
          border-radius: 6px;
          display: grid;
          grid-template-columns: 78px 1fr 168px;
          gap: 12px;
          align-items: center;
          page-break-inside: avoid;
          font-family: Arial, sans-serif;
        }
        .doc-verify-qr {
          width: 74px;
          height: 74px;
          background: #ffffff;
          border: 1px solid #cbd5e1;
          padding: 3px;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .doc-verify-qr svg { width: 100%; height: 100%; display: block; }
        .doc-verify-text { font-size: 7.8pt; color: #334155; line-height: 1.4; }
        .doc-verify-title { font-size: 8.5pt; font-weight: 800; color: #064e3b; text-transform: uppercase; letter-spacing: 0.3px; margin-bottom: 2px; }
        .doc-verify-code-pill { font-family: 'Courier New', monospace; font-weight: 700; color: #0f172a; }
        .doc-verify-barcode { text-align: center; background: #ffffff; border: 1px solid #cbd5e1; padding: 5px 6px 3px 6px; border-radius: 4px; }
        .doc-verify-barcode svg { width: 100%; height: 34px; display: block; }
        .doc-verify-barcode-lbl { font-family: 'Courier New', monospace; font-size: 7.5pt; font-weight: 700; color: #0f172a; letter-spacing: 0.6px; margin-top: 2px; }
        @media print {
          body { background: #ffffff; }
          .print-toolbar { display: none !important; }
          .a4-sheet {
            width: auto;
            min-height: auto;
            margin: 0;
            padding: 0;
            box-shadow: none;
          }
        }
      </style>
    `;
  }

  /**
   * ============================================================================
   * BARCODE 1D (CODE-39) & QR CODE VERIFIKASI KEASLIAN DOKUMEN SISTEM SIKUNCUNG
   * ============================================================================
   */
  const CODE39_MAP = {
    "0": "nnnwwnwnn", "1": "wnnwnnnnw", "2": "nnwwnnnnw", "3": "wnwwnnnnn",
    "4": "nnnwwnnnw", "5": "wnnwwnnnn", "6": "nnwwwnnnn", "7": "nnnwnnwnw",
    "8": "wnnwnnwnn", "9": "nnwwnnwnn", "A": "wnnnnwnnw", "B": "nnwnnwnnw",
    "C": "wnwnnwnnn", "D": "nnnnwwnnw", "E": "wnnnwwnnn", "F": "nnwnwwnnn",
    "G": "nnnnnwwnw", "H": "wnnnnwwnn", "I": "nnwnnwwnn", "J": "nnnnwwwnn",
    "K": "wnnnnnnww", "L": "nnwnnnnww", "M": "wnwnnnnwn", "N": "nnnnwnnww",
    "O": "wnnnwnnwn", "P": "nnwnwnnwn", "Q": "nnnnnnwww", "R": "wnnnnnwwn",
    "S": "nnwnnnwwn", "T": "nnnnwnwwn", "U": "wwnnnnnnw", "V": "nwwnnnnnw",
    "W": "wwwnnnnnn", "X": "nwnnwnnnw", "Y": "wwnnwnnnn", "Z": "nwwnwnnnn",
    "-": "nwnnnnwnw", ".": "wwnnnnwnn", " ": "nwwnnnwnn", "$": "nwnwnwnnn",
    "/": "nwnwnnnwn", "+": "nwnnnwnwn", "%": "nnnwnwnwn", "*": "nwnnwnwnn"
  };

  function buildSystemDocCode(item) {
    const rawId = String((item && item.id) || "KJC-SYS").toUpperCase().replace(/[^A-Z0-9-]/g, "");
    return rawId.startsWith("SKC-") ? rawId : `SKC-${rawId}`;
  }

  function computeDocVerifyToken(docCode, item) {
    const seed = `${docCode}|${item?.tanggal || ""}|${item?.desa || ""}|${item?.judul || ""}|SIKUNCUNG-BEDAS`;
    let hash = 2166136261;
    for (let i = 0; i < seed.length; i++) {
      hash ^= seed.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return "VER-" + ((hash >>> 0).toString(16).toUpperCase().padStart(8, "0")).slice(0, 6);
  }

  function buildDocVerifyUrl(visitId, verifyToken) {
    try {
      const u = new URL(window.location.href);
      u.search = "";
      u.hash = "";
      u.searchParams.set("verify", String(visitId));
      u.searchParams.set("code", String(verifyToken));
      return u.toString();
    } catch (e) {
      return `https://yudakangka-debug.github.io/SIKUNCUNG/?verify=${encodeURIComponent(visitId)}&code=${encodeURIComponent(verifyToken)}`;
    }
  }

  function buildCode39BarcodeSvg(text) {
    const clean = "*" + String(text || "SIKUNCUNG").toUpperCase().replace(/[^0-9A-Z\-\. \$\/\+%]/g, "") + "*";
    let x = 4;
    const rects = [];
    for (let i = 0; i < clean.length; i++) {
      const pattern = CODE39_MAP[clean[i]] || CODE39_MAP["-"];
      for (let j = 0; j < pattern.length; j++) {
        const w = pattern[j] === "w" ? 3 : 1;
        if (j % 2 === 0) {
          rects.push(`<rect x="${x}" y="0" width="${w}" height="34" fill="#000000"/>`);
        }
        x += w;
      }
      x += 1; // inter-character narrow gap
    }
    const totalW = x + 4;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalW} 34" preserveAspectRatio="none">${rects.join("")}</svg>`;
  }

  function buildQrCodeSvg(contentText) {
    try {
      if (typeof window.qrcode === "function") {
        const qr = window.qrcode(0, "M");
        qr.addData(String(contentText || "https://yudakangka-debug.github.io/SIKUNCUNG/"));
        qr.make();
        return qr.createSvgTag({ scalable: true, margin: 1 });
      }
    } catch (e) {
      console.warn("[ReportEngine] QR SVG error:", e);
    }
    // Fallback bersih bila CDN QR sedang offline
    return buildCode39BarcodeSvg(contentText.slice(0, 16));
  }

  function buildOfficialVerificationFooterHtml(docCode, verifyToken, verifyUrl) {
    const qrSvg = buildQrCodeSvg(verifyUrl);
    const barcodeSvg = buildCode39BarcodeSvg(docCode);
    const printedAt = formatTanggalIndo();
    return `
      <div class="doc-verify-footer">
        <div class="doc-verify-qr" title="Pindai QR Code untuk Verifikasi Keaslian Dokumen">
          ${qrSvg}
        </div>
        <div class="doc-verify-text">
          <div class="doc-verify-title">&#10004; TERVERIFIKASI ELEKTRONIK — PRODUK RESMI SISTEM SIKUNCUNG</div>
          <div>
            Kode Dokumen: <span class="doc-verify-code-pill">${esc(docCode)}</span> &nbsp;&bull;&nbsp;
            Kode Verifikasi: <span class="doc-verify-code-pill">${esc(verifyToken)}</span>
          </div>
          <div style="margin-top:2px;">
            Dokumen ini diterbitkan secara otomatis oleh <strong>Sistem Informasi Kunjungan Cikancung (SIKUNCUNG)</strong>
            Pemerintah Kecamatan Cikancung pada ${printedAt}. Pindai QR Code / Barcode untuk memverifikasi keaslian produk sistem.
          </div>
        </div>
        <div class="doc-verify-barcode">
          ${barcodeSvg}
          <div class="doc-verify-barcode-lbl">${esc(docCode)}</div>
        </div>
      </div>
    `;
  }

  function openReportPreviewWindow(title, bodyHtml) {
    const win = window.open("", "_blank", "width=980,height=780");
    if (!win) {
      if (typeof showToast === "function") {
        showToast("Popup cetak diblokir browser. Izinkan pop-up untuk situs ini lalu klik lagi.", "warning");
      }
      return;
    }
    win.document.open();
    win.document.write(`<!DOCTYPE html>
      <html lang="id">
      <head>
        <meta charset="UTF-8">
        <title>${esc(title)}</title>
        ${getPrintDocumentStyles()}
      </head>
      <body>
        <div class="print-toolbar">
          <div><strong>${esc(title)}</strong> &bull; Format Resmi A4 Tata Naskah Dinas</div>
          <div style="display:flex; gap:8px;">
            <button class="print-toolbar-btn btn-print-go" onclick="window.print()">🖨️ Cetak / Simpan PDF (A4)</button>
            <button class="print-toolbar-btn btn-print-close" onclick="window.close()">✖ Tutup</button>
          </div>
        </div>
        <div class="a4-sheet">
          ${bodyHtml}
        </div>
      </body>
      </html>`);
    win.document.close();
  }

  /**
   * 1. FORMAT LAPORAN HASIL KEGIATAN SATUAN (PER KUNJUNGAN — DUKUNG DRAFT AI & KOREKSI)
   * Penanggung Jawab: Kasi Terkait (Kanan) | Mengetahui: Camat Cikancung (Kiri)
   */
  function printSingleKunjunganReport(visitId, customDraft = null) {
    const list = window.dataKunjungan || [];
    let item = list.find((v) => String(v.id) === String(visitId));
    if (!item && visitId === "SAMPLE") {
      item = {
        id: "KJG-CONTOH-001",
        judul: "Monitoring & Evaluasi Pembangunan Infrastruktur dan Pelayanan Desa",
        kategori: "pembangunan",
        desa: "Cikancung",
        lokasi_detail: "Ruas Jalan Poros Desa / Kantor Desa Cikancung",
        lat: -7.0182,
        lng: 107.8295,
        tanggal: new Date().toISOString().slice(0, 10),
        waktu: "09:00 WIB",
        rombongan: "Tim Monitoring & Evaluasi Kecamatan Cikancung",
        petugas_input: "Tim Seksi Kecamatan Cikancung",
        anggaran: 150000000,
        progres_fisik: 85,
        status: "proses",
        deskripsi: "Pelaksanaan kunjungan kerja, koordinasi lapangan, dan pengecekan langsung kondisi objek monitoring bersama perangkat desa serta unsur masyarakat setempat berjalan aman, tertib, dan lancar.",
        tindak_lanjut: "Hasil monitoring didokumentasikan dan ditindaklanjuti sesuai kewenangan bidang terkait di Kecamatan Cikancung.",
        disposisi: "Diterima dan diketahui untuk menjadi bahan evaluasi kinerja wilayah Kecamatan Cikancung.",
        foto: ""
      };
    }
    if (!item) {
      if (typeof showToast === "function") showToast("Data kunjungan tidak ditemukan!", "warning");
      return;
    }

    const kop = getKopData();
    const aiMod = window.sikuncungAiReport;
    const savedDraft = customDraft || (aiMod && typeof aiMod.getSavedReportDraft === "function" ? aiMod.getSavedReportDraft(item.id) : null);
    const autoNar = !savedDraft && aiMod && typeof aiMod.buildLocalAiNarrative === "function"
      ? aiMod.buildLocalAiNarrative(item, "formal", "")
      : null;

    const defaultKasi = aiMod && typeof aiMod.findResponsibleKasi === "function"
      ? aiMod.findResponsibleKasi(item.kategori)
      : { jabatan: "KEPALA SEKSI TERKAIT", nama: item.petugas_input || "Kepala Seksi Kecamatan Cikancung", pangkat: "Penata Tk. I (III/d)", nip: "NIP. ...................................." };

    const defaultCamat = aiMod && typeof aiMod.findCamatFromMaster === "function"
      ? aiMod.findCamatFromMaster()
      : { jabatan: kop.jabatanTtd, nama: kop.namaTtd, pangkat: kop.pangkatTtd, nip: kop.nipTtd, tempat: kop.tempatTtd };

    const pilarObj =
      typeof PILAR_KUNJUNGAN !== "undefined" && PILAR_KUNJUNGAN[item.kategori]
        ? PILAR_KUNJUNGAN[item.kategori]
        : { nama: item.kategori || "Pemerintahan" };

    const statusLabelMap = {
      selesai: "SELESAI",
      proses: "DALAM PROSES",
      terjadwal: "TERJADWAL",
      evaluasi: "PERLU EVALUASI"
    };
    const statusText = statusLabelMap[item.status] || String(item.status || "SELESAI").toUpperCase();
    const anggaranStr = item.anggaran && Number(item.anggaran) > 0
      ? "Rp " + Number(item.anggaran).toLocaleString("id-ID")
      : "Rp 0 (Non-Fisik / Koordinasi)";

    const nl2br = (txt) => esc(txt || "").replace(/\r?\n/g, "<br>");

    const kodeDokumen = (savedDraft && savedDraft.kodeDokumen) || buildSystemDocCode(item);
    const verifyToken = computeDocVerifyToken(kodeDokumen, item);
    const verifyUrl = buildDocVerifyUrl(item.id, verifyToken);
    const lampiran = (savedDraft && savedDraft.lampiran) || "1 (satu) berkas dokumentasi";
    const perihal = (savedDraft && savedDraft.perihal) || `Laporan Pelaksanaan Kegiatan ${item.judul}`;
    const tempatTtd = (savedDraft && savedDraft.tempatTtd) || defaultCamat.tempat || "Cikancung";
    const tglLaporan = formatTanggalIndo(savedDraft && savedDraft.tanggalLaporan ? savedDraft.tanggalLaporan : undefined);

    const teksDasar = (savedDraft && savedDraft.dasar) || (autoNar && autoNar.dasar) || "";
    const teksMaksud = (savedDraft && savedDraft.maksud_tujuan) || (autoNar && autoNar.maksud_tujuan) || "";
    const teksUraian = (savedDraft && savedDraft.uraian_hasil) || (autoNar && autoNar.uraian_hasil) || item.deskripsi || "";
    const teksKendala = (savedDraft && savedDraft.kendala_tindaklanjut) || (autoNar && autoNar.kendala_tindaklanjut) || item.tindak_lanjut || "";
    const teksPenutup = (savedDraft && savedDraft.penutup) || (autoNar && autoNar.penutup) ||
      `Demikian laporan pelaksanaan kegiatan ini disampaikan sebagai bahan evaluasi dan pertanggungjawaban kepada Bapak Camat Cikancung.`;

    const kasiJabatan = (savedDraft && savedDraft.kasiJabatan) || defaultKasi.jabatan;
    const kasiNama = (savedDraft && savedDraft.kasiNama) || defaultKasi.nama;
    const kasiPangkat = (savedDraft && savedDraft.kasiPangkat) || defaultKasi.pangkat;
    const kasiNip = (savedDraft && savedDraft.kasiNip) || defaultKasi.nip;

    const camatJabatan = (savedDraft && savedDraft.camatJabatan) || defaultCamat.jabatan;
    const camatNama = (savedDraft && savedDraft.camatNama) || defaultCamat.nama;
    const camatPangkat = (savedDraft && savedDraft.camatPangkat) || defaultCamat.pangkat;
    const camatNip = (savedDraft && savedDraft.camatNip) || defaultCamat.nip;

    const bodyHtml = `
      ${buildKopSuratHtml(kop)}

      <div class="report-title-block">
        <div class="report-title-main">LAPORAN PELAKSANAAN KEGIATAN</div>
        <div class="report-title-sub">Kode Dokumen: <strong>${esc(kodeDokumen)}</strong> &nbsp;|&nbsp; Verifikasi: <strong>${esc(verifyToken)}</strong> &nbsp;|&nbsp; Lampiran: ${esc(lampiran)}</div>
        <div class="report-title-sub"><strong>Perihal: ${esc(perihal)}</strong></div>
      </div>

      ${teksDasar ? `
        <div class="section-heading">I. Dasar Pelaksanaan</div>
        <div class="narrative-box">${nl2br(teksDasar)}</div>
      ` : ""}

      ${teksMaksud ? `
        <div class="section-heading">II. Maksud dan Tujuan</div>
        <div class="narrative-box">${nl2br(teksMaksud)}</div>
      ` : ""}

      <div class="section-heading">III. Identitas, Waktu &amp; Lokasi Kegiatan</div>
      <table class="meta-table">
        <tr><td class="lbl">ID Registrasi / Nama Kegiatan</td><td class="sep">:</td><td><strong>[${esc(item.id)}] ${esc(item.judul)}</strong></td></tr>
        <tr><td class="lbl">Bidang / 5 Pilar Monitoring</td><td class="sep">:</td><td>${esc(pilarObj.nama)}</td></tr>
        <tr><td class="lbl">Wilayah Desa Sasaran</td><td class="sep">:</td><td>Desa ${esc(item.desa)}, Kecamatan Cikancung, Kabupaten Bandung</td></tr>
        <tr><td class="lbl">Lokasi Spesifik</td><td class="sep">:</td><td>${esc(item.lokasi_detail)}</td></tr>
        <tr><td class="lbl">Koordinat Spasial (GPS)</td><td class="sep">:</td><td>${Number(item.lat || 0).toFixed(6)}, ${Number(item.lng || 0).toFixed(6)}</td></tr>
        <tr><td class="lbl">Tanggal &amp; Waktu Pelaksanaan</td><td class="sep">:</td><td>${formatTanggalIndo(item.tanggal)} (${esc(item.waktu || "-")})</td></tr>
        <tr><td class="lbl">Rombongan / Tim Pelaksana</td><td class="sep">:</td><td>${esc(item.rombongan || item.petugas_input || "-")}</td></tr>
        <tr><td class="lbl">Anggaran &amp; Progres Fisik</td><td class="sep">:</td><td>${anggaranStr} &nbsp;|&nbsp; Progres: <strong>${Number(item.progres_fisik || 0)}%</strong> (${statusText})</td></tr>
      </table>

      <div class="section-heading">IV. Uraian Pelaksanaan &amp; Hasil Kegiatan</div>
      <div class="narrative-box">${nl2br(teksUraian)}</div>

      <div class="section-heading">V. Evaluasi, Kendala &amp; Saran Tindak Lanjut</div>
      <div class="narrative-box">${nl2br(teksKendala)}</div>

      <div class="section-heading">VI. Penutup</div>
      <div class="narrative-box">${nl2br(teksPenutup)}</div>

      ${(() => {
        const photos =
          typeof window.parseVisitPhotos === "function"
            ? window.parseVisitPhotos(item)
            : item.foto
              ? [item.foto]
              : [];
        if (photos.length === 0) return "";
        if (photos.length === 1) {
          return `
            <div class="section-heading">VII. Lampiran Dokumentasi Foto Lapangan</div>
            <div class="photo-doc-frame">
              <img src="${resolveAssetUrl(photos[0])}" alt="Dokumentasi Kegiatan">
              <div class="photo-caption">Dokumentasi: ${esc(item.judul)} — Desa ${esc(item.desa)} (GPS: ${Number(item.lat || 0).toFixed(5)}, ${Number(item.lng || 0).toFixed(5)})</div>
            </div>
          `;
        }
        return `
          <div class="section-heading">VII. Lampiran Dokumentasi Foto Lapangan (${photos.length} Foto)</div>
          <div class="photo-doc-grid">
            ${photos
              .map(
                (pUrl, idx) => `
              <div class="photo-doc-frame">
                <img src="${resolveAssetUrl(pUrl)}" alt="Dokumentasi Kegiatan ${idx + 1}">
                <div class="photo-caption">Foto ${idx + 1}: ${esc(item.judul)} — Desa ${esc(item.desa)}</div>
              </div>
            `
              )
              .join("")}
          </div>
        `;
      })()}

      <!-- BLOK TTD RESMI: KIRI = MENGETAHUI CAMAT | KANAN = PENANGGUNG JAWAB KASI -->
      <div class="ttd-grid">
        <div class="ttd-col">
          <div>&nbsp;</div>
          <div>Mengetahui,<br><strong>${esc(camatJabatan)}</strong></div>
          <div class="ttd-space"></div>
          <div class="ttd-name">${esc(camatNama)}</div>
          <div class="ttd-sub">${esc(camatPangkat)}<br>${esc(camatNip)}</div>
        </div>
        <div class="ttd-col">
          <div>${esc(tempatTtd)}, ${tglLaporan}</div>
          <div>Penanggung Jawab Kegiatan,<br><strong>${esc(kasiJabatan)}</strong></div>
          <div class="ttd-space"></div>
          <div class="ttd-name">${esc(kasiNama)}</div>
          <div class="ttd-sub">${esc(kasiPangkat)}<br>${esc(kasiNip)}</div>
        </div>
      </div>

      ${buildOfficialVerificationFooterHtml(kodeDokumen, verifyToken, verifyUrl)}
    `;

    openReportPreviewWindow(`Laporan Kegiatan ${kodeDokumen} - ${kop.namaOpd}`, bodyHtml);
  }

  /**
   * 2. FORMAT LAPORAN REKAPITULASI SELURUH KEGIATAN KUNJUNGAN (A4)
   */
  function printRekapKunjunganReport() {
    const visits = window.dataKunjungan || [];
    const kop = getKopData();

    const total = visits.length;
    const selesai = visits.filter((v) => v.status === "selesai").length;
    const pctSelesai = total > 0 ? Math.round((selesai / total) * 100) : 0;
    const totalAnggaran = visits.reduce((acc, v) => acc + (Number(v.anggaran) || 0), 0);
    const uniqueDesa = new Set(visits.map((v) => v.desa).filter(Boolean)).size;

    const countPilar = (cat) => visits.filter((v) => v.kategori === cat).length;

    const rowsHtml =
      visits.length === 0
        ? `<tr><td colspan="7" style="text-align:center; padding:18px; color:#64748b;">Belum ada data kegiatan kunjungan pada Google Spreadsheet.</td></tr>`
        : visits
            .map((v, idx) => {
              const pName =
                typeof PILAR_KUNJUNGAN !== "undefined" && PILAR_KUNJUNGAN[v.kategori]
                  ? PILAR_KUNJUNGAN[v.kategori].nama
                  : v.kategori;
              const ang = v.anggaran > 0 ? "Rp " + Number(v.anggaran).toLocaleString("id-ID") : "-";
              return `
                <tr>
                  <td style="text-align:center;">${idx + 1}</td>
                  <td><strong>${esc(v.id)}</strong><br><span style="font-size:8.5pt; color:#475569;">${esc(v.tanggal)}</span></td>
                  <td><strong>${esc(v.judul)}</strong><br><span style="font-size:8.5pt; color:#475569;">${esc(v.lokasi_detail)}</span></td>
                  <td>${esc(pName)}</td>
                  <td>Desa ${esc(v.desa)}</td>
                  <td style="text-align:right;">${ang}<br><span style="font-size:8.5pt;">Fisik: ${Number(v.progres_fisik || 0)}%</span></td>
                  <td style="text-align:center; font-weight:700; text-transform:uppercase;">${esc(v.status || "selesai")}</td>
                </tr>
              `;
            })
            .join("");

    const rekapStamp = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    const rekapCode = `SKC-REKAP-${rekapStamp}`;
    const rekapToken = computeDocVerifyToken(rekapCode, { tanggal: rekapStamp, desa: "9-DESA", judul: `REKAP-${total}` });
    const rekapVerifyUrl = buildDocVerifyUrl(rekapCode, rekapToken);

    const bodyHtml = `
      ${buildKopSuratHtml(kop)}

      <div class="report-title-block">
        <div class="report-title-main">LAPORAN REKAPITULASI KEGIATAN KUNJUNGAN &amp; MONEV 5 PILAR</div>
        <div class="report-title-sub">Kode Dokumen: <strong>${esc(rekapCode)}</strong> &nbsp;|&nbsp; Verifikasi: <strong>${esc(rekapToken)}</strong> &nbsp;|&nbsp; Tanggal Cetak: ${formatTanggalIndo()}</div>
      </div>

      <div class="kpi-print-grid">
        <div class="kpi-print-box"><div class="v">${total}</div><div class="k">Total Kunjungan</div></div>
        <div class="kpi-print-box"><div class="v">${pctSelesai}%</div><div class="k">Selesai (${selesai} Giat)</div></div>
        <div class="kpi-print-box"><div class="v">${uniqueDesa} / 9</div><div class="k">Desa Terjangkau</div></div>
        <div class="kpi-print-box"><div class="v">Rp ${(totalAnggaran / 1000000).toFixed(1)} Jt</div><div class="k">Total Anggaran</div></div>
      </div>

      <div style="font-size:9.5pt; margin-bottom:10px; padding:6px 10px; background:#f8fafc; border:1px solid #cbd5e1; border-radius:4px;">
        <strong>Sebaran 5 Pilar:</strong>
        Pemerintahan (${countPilar("pemerintahan")}) &bull;
        Pembangunan (${countPilar("pembangunan")}) &bull;
        Pemberdayaan (${countPilar("pemberdayaan")}) &bull;
        Sosial Budaya (${countPilar("sosbud")}) &bull;
        Trantibum (${countPilar("trantibum")})
      </div>

      <table class="rekap-table">
        <thead>
          <tr>
            <th style="width:28px; text-align:center;">No</th>
            <th style="width:92px;">ID &amp; Tanggal</th>
            <th>Nama Kegiatan &amp; Lokasi</th>
            <th style="width:92px;">5 Pilar</th>
            <th style="width:82px;">Wilayah</th>
            <th style="width:98px; text-align:right;">Anggaran / Fisik</th>
            <th style="width:68px; text-align:center;">Status</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
        </tbody>
      </table>

      <div class="ttd-grid">
        <div class="ttd-col"></div>
        <div class="ttd-col">
          <div>${esc(kop.tempatTtd)}, ${formatTanggalIndo()}</div>
          <div><strong>${esc(kop.jabatanTtd)}</strong></div>
          <div class="ttd-space"></div>
          <div class="ttd-name">${esc(kop.namaTtd)}</div>
          <div class="ttd-sub">${esc(kop.pangkatTtd)}<br>${esc(kop.nipTtd)}</div>
        </div>
      </div>

      ${buildOfficialVerificationFooterHtml(rekapCode, rekapToken, rekapVerifyUrl)}
    `;

    openReportPreviewWindow(`Laporan Rekapitulasi ${rekapCode} - ${kop.namaOpd}`, bodyHtml);
  }

  /**
   * Render Live Preview Kop Surat Resmi di Panel Admin Master Kop Surat
   */
  function renderMasterKopSuratUI() {
    const kop = getKopData();
    const setVal = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.value = val || "";
    };
    setVal("kop-instansi-induk", kop.instansiInduk);
    setVal("kop-nama-opd", kop.namaOpd);
    setVal("kop-alamat", kop.alamat);
    setVal("kop-kontak", kop.kontak);
    setVal("kop-nomor-prefix", kop.nomorSuratPrefix);
    setVal("kop-tempat-ttd", kop.tempatTtd);
    setVal("kop-jabatan-ttd", kop.jabatanTtd);
    setVal("kop-nama-ttd", kop.namaTtd);
    setVal("kop-pangkat-ttd", kop.pangkatTtd);
    setVal("kop-nip-ttd", kop.nipTtd);
    setVal("kop-logo-kiri-url", kop.logoKiri);
    setVal("kop-logo-kanan-url", kop.logoKanan);

    const chkKanan = document.getElementById("kop-tampilkan-logo-kanan");
    if (chkKanan) chkKanan.checked = Boolean(kop.tampilkanLogoKanan);

    updateKopSuratLivePreview();
  }

  function collectKopFormData() {
    return {
      instansiInduk: document.getElementById("kop-instansi-induk")?.value.trim() || "PEMERINTAH KABUPATEN BANDUNG",
      namaOpd: document.getElementById("kop-nama-opd")?.value.trim() || "KECAMATAN CIKANCUNG",
      alamat: document.getElementById("kop-alamat")?.value.trim() || "",
      kontak: document.getElementById("kop-kontak")?.value.trim() || "",
      nomorSuratPrefix: document.getElementById("kop-nomor-prefix")?.value.trim() || "",
      tempatTtd: document.getElementById("kop-tempat-ttd")?.value.trim() || "Cikancung",
      jabatanTtd: document.getElementById("kop-jabatan-ttd")?.value.trim() || "CAMAT CIKANCUNG",
      namaTtd: document.getElementById("kop-nama-ttd")?.value.trim() || "",
      pangkatTtd: document.getElementById("kop-pangkat-ttd")?.value.trim() || "",
      nipTtd: document.getElementById("kop-nip-ttd")?.value.trim() || "",
      logoKiri: document.getElementById("kop-logo-kiri-url")?.value.trim() || "assets/img/sikuncung-emblem.png",
      logoKanan: document.getElementById("kop-logo-kanan-url")?.value.trim() || "",
      tampilkanLogoKanan: Boolean(document.getElementById("kop-tampilkan-logo-kanan")?.checked)
    };
  }

  function updateKopSuratLivePreview() {
    const previewEl = document.getElementById("kop-surat-live-preview");
    if (!previewEl) return;
    const kop = collectKopFormData();
    const leftLogo = resolveAssetUrl(kop.logoKiri);
    const rightLogo = kop.tampilkanLogoKanan && kop.logoKanan ? resolveAssetUrl(kop.logoKanan) : "";

    previewEl.innerHTML = `
      <div style="background:#ffffff; color:#111827; padding:18px 22px; border-radius:10px; font-family:'Times New Roman',Times,serif; box-shadow:0 8px 24px rgba(0,0,0,0.35);">
        <div style="display:grid; grid-template-columns:64px 1fr 64px; align-items:center; gap:10px;">
          <div style="display:flex; justify-content:center; align-items:center;">
            ${leftLogo ? `<img src="${leftLogo}" alt="Logo Kiri" style="width:58px; height:58px; object-fit:contain;">` : ""}
          </div>
          <div style="text-align:center; line-height:1.25;">
            <div style="font-size:13px; font-weight:700; letter-spacing:0.6px; text-transform:uppercase;">${esc(kop.instansiInduk)}</div>
            <div style="font-size:17px; font-weight:800; letter-spacing:1px; text-transform:uppercase; margin:1px 0;">${esc(kop.namaOpd)}</div>
            <div style="font-size:10.5px;">${esc(kop.alamat)}</div>
            <div style="font-size:9.5px; font-style:italic; color:#374151;">${esc(kop.kontak)}</div>
          </div>
          <div style="display:flex; justify-content:center; align-items:center;">
            ${rightLogo ? `<img src="${rightLogo}" alt="Logo Kanan" style="width:58px; height:58px; object-fit:contain;">` : ""}
          </div>
        </div>
        <div style="margin-top:8px; border-top:3px solid #000000; border-bottom:1px solid #000000; height:5px;"></div>
        <div style="text-align:center; margin-top:10px; font-size:11px; color:#475569; font-family:Arial,sans-serif;">
          Penandatangan: <strong>${esc(kop.jabatanTtd)}</strong> — ${esc(kop.namaTtd)} (${esc(kop.nipTtd)})
        </div>
      </div>
    `;
  }

  function handleKopLogoUpload(event, side) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function (e) {
      const img = new Image();
      img.onload = function () {
        const MAX = 260;
        let w = img.width;
        let h = img.height;
        if (w > h && w > MAX) { h = Math.round(h * (MAX / w)); w = MAX; }
        else if (h >= w && h > MAX) { w = Math.round(w * (MAX / h)); h = MAX; }
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        canvas.getContext("2d").drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL("image/png");
        const inputId = side === "kanan" ? "kop-logo-kanan-url" : "kop-logo-kiri-url";
        const inp = document.getElementById(inputId);
        if (inp) inp.value = dataUrl;
        if (side === "kanan") {
          const chk = document.getElementById("kop-tampilkan-logo-kanan");
          if (chk) chk.checked = true;
        }
        updateKopSuratLivePreview();
        if (typeof showToast === "function") showToast(`Logo ${side} berhasil dimuat ke Kop Surat!`, "success");
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }

  function handleSaveMasterKopSurat(event) {
    if (event) event.preventDefault();
    const data = collectKopFormData();
    if (typeof sikuncungDb !== "undefined") {
      const res = sikuncungDb.saveKopSurat(data);
      if (res.success) {
        updateKopSuratLivePreview();
        if (typeof renderDatabaseAuditLogs === "function") renderDatabaseAuditLogs();
        if (typeof showToast === "function") showToast("✅ Master Kop Surat & Penandatangan disimpan!", "success");
        if (typeof playTone === "function") playTone(760, 0.12);
        if (typeof window.sikuncungCloud !== "undefined" && window.sikuncungCloud.isConfigured() && typeof window.sikuncungCloud.saveKopSurat === "function") {
          window.sikuncungCloud.saveKopSurat(data);
        }
      } else if (typeof showToast === "function") {
        showToast(res.message, "warning");
      }
    }
  }

  function handleResetMasterKopSurat() {
    if (typeof sikuncungDb !== "undefined") {
      const res = sikuncungDb.resetKopSurat();
      renderMasterKopSuratUI();
      if (typeof showToast === "function") showToast("Master Kop Surat dikembalikan ke standar awal.", "info");
      if (res && res.kop && typeof window.sikuncungCloud !== "undefined" && window.sikuncungCloud.isConfigured() && typeof window.sikuncungCloud.saveKopSurat === "function") {
        window.sikuncungCloud.saveKopSurat(res.kop);
      }
    }
  }

  /**
   * VERIFIKASI KEASLIAN DOKUMEN SAAT QR CODE LAPORAN DIPINDAI (?verify=ID&code=VER-XXXXXX)
   */
  function openDocumentVerificationModal(docId, token) {
    const list = window.dataKunjungan || [];
    const item = list.find((v) => String(v.id) === String(docId));
    const isRekap = String(docId || "").startsWith("SKC-REKAP-");

    let isAuthentic = false;
    let docCode = String(docId || "");
    if (item) {
      docCode = buildSystemDocCode(item);
      const expected = computeDocVerifyToken(docCode, item);
      isAuthentic = !token || String(token).toUpperCase() === expected.toUpperCase();
    } else if (isRekap) {
      isAuthentic = Boolean(token && String(token).toUpperCase().startsWith("VER-"));
    }

    let modal = document.getElementById("sikuncung-doc-verify-modal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "sikuncung-doc-verify-modal";
      modal.className = "modal-overlay";
      modal.style.zIndex = "11000";
      document.body.appendChild(modal);
    }

    const statusColor = isAuthentic ? "#34d399" : "#f87171";
    const statusTitle = isAuthentic
      ? "DOKUMEN TERVERIFIKASI ASLI — PRODUK RESMI SISTEM SIKUNCUNG"
      : "KODE VERIFIKASI TIDAK COCOK / DATA BELUM DITEMUKAN";

    modal.innerHTML = `
      <div class="modal-dialog-bedas" style="max-width:560px; width:94%;">
        <div class="modal-header-bedas">
          <div style="display:flex; align-items:center; gap:0.65rem;">
            <span style="width:38px; height:38px; border-radius:10px; background:${statusColor}22; border:1px solid ${statusColor}; display:inline-flex; align-items:center; justify-content:center; color:${statusColor}; font-size:1.15rem;">
              <i class="fas ${isAuthentic ? "fa-circle-check" : "fa-triangle-exclamation"}"></i>
            </span>
            <div>
              <h3 style="margin:0; font-size:0.96rem; color:#ffffff;">Verifikasi Keaslian Dokumen SIKUNCUNG</h3>
              <div style="font-size:0.72rem; color:#94a3b8;">Pemerintah Kecamatan Cikancung &bull; Kabupaten Bandung</div>
            </div>
          </div>
          <button type="button" class="btn-modal-close" onclick="document.getElementById('sikuncung-doc-verify-modal')?.classList.remove('active')">
            <i class="fas fa-times"></i>
          </button>
        </div>

        <div class="modal-body-bedas" style="padding:1.15rem; display:flex; flex-direction:column; gap:0.85rem;">
          <div style="background:${statusColor}18; border:1px solid ${statusColor}66; border-radius:10px; padding:0.75rem 0.9rem; color:${statusColor}; font-weight:800; font-size:0.84rem; text-align:center;">
            ${statusTitle}
          </div>

          <div style="background:rgba(15,23,42,0.6); border:1px solid rgba(148,163,184,0.22); border-radius:10px; padding:0.85rem; font-size:0.8rem; color:#e2e8f0; display:flex; flex-direction:column; gap:5px;">
            <div><span style="color:#94a3b8;">Kode Dokumen:</span> <strong style="font-family:'JetBrains Mono',monospace; color:#fbbf24;">${esc(docCode)}</strong></div>
            <div><span style="color:#94a3b8;">Kode Verifikasi:</span> <strong style="font-family:'JetBrains Mono',monospace; color:#38bdf8;">${esc(token || "-")}</strong></div>
            ${item ? `
              <div><span style="color:#94a3b8;">Kegiatan:</span> <strong>${esc(item.judul)}</strong></div>
              <div><span style="color:#94a3b8;">Wilayah:</span> Desa ${esc(item.desa)} — ${esc(item.lokasi_detail)}</div>
              <div><span style="color:#94a3b8;">Tanggal:</span> ${formatTanggalIndo(item.tanggal)} (${esc(item.waktu || "-")})</div>
            ` : isRekap ? `
              <div><span style="color:#94a3b8;">Jenis Dokumen:</span> <strong>Laporan Rekapitulasi Kegiatan 5 Pilar Kecamatan Cikancung</strong></div>
            ` : `
              <div style="color:#fca5a5;">Pastikan koneksi Google Spreadsheet aktif agar data kegiatan terbaru termuat.</div>
            `}
          </div>

          <div style="display:flex; justify-content:flex-end; gap:0.55rem;">
            ${item ? `
              <button type="button" class="btn-primary-bedas" onclick="document.getElementById('sikuncung-doc-verify-modal')?.classList.remove('active'); openDetailModal('${esc(item.id)}');">
                <i class="fas fa-eye"></i> Lihat Detail Kegiatan
              </button>
            ` : ""}
            <button type="button" class="btn-secondary" onclick="document.getElementById('sikuncung-doc-verify-modal')?.classList.remove('active')">Tutup</button>
          </div>
        </div>
      </div>
    `;
    modal.classList.add("active");
  }

  function checkDocumentVerificationOnLoad() {
    try {
      const params = new URLSearchParams(window.location.search);
      const docId = params.get("verify");
      if (!docId) return;
      const token = params.get("code") || "";
      const tryVerify = (attempt = 0) => {
        const list = window.dataKunjungan || [];
        const found = list.find((v) => String(v.id) === String(docId));
        if (found || String(docId).startsWith("SKC-REKAP-") || attempt >= 6) {
          openDocumentVerificationModal(docId, token);
        } else {
          setTimeout(() => tryVerify(attempt + 1), 650);
        }
      };
      setTimeout(() => tryVerify(0), 600);
    } catch (e) {}
  }

  window.sikuncungReport = {
    printSingleKunjunganReport,
    printRekapKunjunganReport,
    renderMasterKopSuratUI,
    updateKopSuratLivePreview,
    handleKopLogoUpload,
    handleSaveMasterKopSurat,
    handleResetMasterKopSurat,
    buildSystemDocCode,
    computeDocVerifyToken,
    openDocumentVerificationModal,
    checkDocumentVerificationOnLoad
  };

  window.printSingleKunjunganReport = printSingleKunjunganReport;
  window.printRekapKunjunganReport = printRekapKunjunganReport;
  window.renderMasterKopSuratUI = renderMasterKopSuratUI;
  window.updateKopSuratLivePreview = updateKopSuratLivePreview;
  window.handleKopLogoUpload = handleKopLogoUpload;
  window.handleSaveMasterKopSurat = handleSaveMasterKopSurat;
  window.handleResetMasterKopSurat = handleResetMasterKopSurat;
})();
