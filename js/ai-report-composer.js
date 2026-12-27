/**
 * ============================================================================
 * SIKUNCUNG v2.6 BEDAS — AI Activity Report Form & Narrative Composer
 * - Formulir Penyusunan Laporan Kegiatan Lengkap berbantuan AI
 * - Semua bagian dapat dikoreksi bebas oleh pembuat laporan
 * - Penanggung Jawab otomatis: Kasi sesuai 5 Pilar (dari Master Pejabat)
 * - TTD Mengetahui: Camat Cikancung (dari Master Kop Surat / Pejabat)
 * - Dual AI Engine: Smart Tata Naskah Dinas Lokal (Instan & Gratis) +
 *   Opsional Google Gemini API (jika Admin mengisi API Key sendiri)
 * ============================================================================
 */

(function () {
  const STORAGE_KEY_DRAFTS = "SIKUNCUNG_AI_REPORT_DRAFTS_V1";
  const STORAGE_KEY_GEMINI = "SIKUNCUNG_GEMINI_API_KEY_V1";

  let activeVisitId = null;

  function esc(str) {
    if (typeof window.escapeHtml === "function") return window.escapeHtml(str);
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function getKopData() {
    if (typeof sikuncungDb !== "undefined" && typeof sikuncungDb.getKopSurat === "function") {
      return sikuncungDb.getKopSurat();
    }
    return {
      instansiInduk: "PEMERINTAH KABUPATEN BANDUNG",
      namaOpd: "KECAMATAN CIKANCUNG",
      nomorSuratPrefix: "090/        /Kec.Ckc/" + new Date().getFullYear(),
      tempatTtd: "Cikancung",
      jabatanTtd: "CAMAT CIKANCUNG",
      namaTtd: "Dr. H. Aep Kurnia, M.Si",
      pangkatTtd: "Pembina Tk. I (IV/b)",
      nipTtd: "NIP. 19720514 199803 1 004"
    };
  }

  function getPejabatList() {
    if (typeof sikuncungDb !== "undefined" && typeof sikuncungDb.getPejabat === "function") {
      return sikuncungDb.getPejabat();
    }
    return typeof PROFIL_PEJABAT_KECAMATAN !== "undefined" ? PROFIL_PEJABAT_KECAMATAN : [];
  }

  /**
   * Temukan Kasi Penanggung Jawab yang paling sesuai dengan 5 Pilar kegiatan
   */
  function findResponsibleKasi(kategori) {
    const list = getPejabatList();
    const cat = String(kategori || "pemerintahan").toLowerCase();

    const keywordMap = {
      pemerintahan: ["pemerintahan", "pejabat-kasi-pem"],
      pembangunan: ["pembangunan", "pejabat-kasi-pemb"],
      pemberdayaan: ["pemberdayaan", "pejabat-kasi-pm"],
      sosbud: ["sosial", "budaya", "sosbud", "pejabat-kasi-sosbud"],
      trantibum: ["trantibum", "ketenteraman", "ketertiban", "pejabat-kasi-trantibum"]
    };

    const keys = keywordMap[cat] || keywordMap.pemerintahan;
    let found = list.find((p) => {
      const hay = `${p.id || ""} ${p.jabatan || ""} ${p.bidang || ""}`.toLowerCase();
      return keys.some((k) => hay.includes(k));
    });

    if (!found) {
      found = list.find((p) => Number(p.level) === 3) || list[0];
    }

    if (found) {
      return {
        id: found.id || "",
        jabatan: String(found.jabatan || "KEPALA SEKSI").toUpperCase(),
        nama: found.nama || "Kepala Seksi Kecamatan Cikancung",
        pangkat: found.pangkat || "Penata Tk. I (III/d)",
        nip: found.nip || "NIP. ...................................."
      };
    }

    return {
      id: "",
      jabatan: "KEPALA SEKSI PEMERINTAHAN",
      nama: "H. Tatang Supriatna, S.IP",
      pangkat: "Penata Tk. I (III/d)",
      nip: "NIP. ...................................."
    };
  }

  function findCamatFromMaster() {
    const kop = getKopData();
    const list = getPejabatList();
    const camat = list.find((p) => Number(p.level) === 1 || String(p.jabatan || "").toLowerCase().includes("camat"));
    return {
      jabatan: kop.jabatanTtd || "CAMAT CIKANCUNG",
      nama: (camat && camat.nama) || kop.namaTtd || "Dr. H. Aep Kurnia, M.Si",
      pangkat: (camat && camat.pangkat) || kop.pangkatTtd || "Pembina Tk. I (IV/b)",
      nip: kop.nipTtd || "NIP. 19720514 199803 1 004",
      tempat: kop.tempatTtd || "Cikancung"
    };
  }

  function getVisitOrSample(visitId) {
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
        rombongan: "Tim Monitoring & Evaluasi Kecamatan Cikancung bersama Pemerintah Desa",
        petugas_input: "Tim Seksi Pembangunan Kecamatan Cikancung",
        anggaran: 150000000,
        progres_fisik: 85,
        status: "proses",
        deskripsi: "Pengecekan fisik lapangan, pengukuran volume pekerjaan, serta koordinasi bersama Kepala Desa dan TPK Desa setempat.",
        tindak_lanjut: "Agar TPK Desa mempercepat penyelesaian sisa pekerjaan 15% sesuai spesifikasi RAB dan melampirkan dokumentasi 100%.",
        disposisi: "Lanjutkan pengawasan berkala hingga tuntas 100%.",
        foto: ""
      };
    }
    return item || null;
  }

  function loadAllDrafts() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_DRAFTS);
      return raw ? JSON.parse(raw) : {};
    } catch (e) {
      return {};
    }
  }

  function getSavedReportDraft(visitId) {
    const all = loadAllDrafts();
    return all[String(visitId)] || null;
  }

  function saveReportDraft(visitId, draft) {
    try {
      const all = loadAllDrafts();
      all[String(visitId)] = { ...draft, updatedAt: new Date().toISOString() };
      localStorage.setItem(STORAGE_KEY_DRAFTS, JSON.stringify(all));
      return true;
    } catch (e) {
      return false;
    }
  }

  function formatTanggalIndo(dateStr) {
    const months = [
      "Januari", "Februari", "Maret", "April", "Mei", "Juni",
      "Juli", "Agustus", "September", "Oktober", "November", "Desember"
    ];
    let d = new Date();
    if (dateStr) {
      const p = new Date(dateStr);
      if (!isNaN(p.getTime())) d = p;
    }
    return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
  }

  /**
   * SMART AI COMPOSER LOKAL — Standar Tata Naskah Dinas Pemerintah Kabupaten Bandung
   * Menghasilkan narasi lengkap, terstruktur, formal & kontekstual per 5 Pilar
   */
  function buildLocalAiNarrative(item, style = "formal", extraNotes = "") {
    const pilarMap = {
      pemerintahan: {
        nama: "Pemerintahan",
        dasarKhusus: "Program Kerja Seksi Pemerintahan Kecamatan Cikancung dalam pembinaan penyelenggaraan pemerintahan desa, pelayanan administrasi kependudukan, dan tata kelola APBDes.",
        maksud: `Melaksanakan pembinaan, pemantauan langsung, serta sinkronisasi penyelenggaraan administrasi pemerintahan desa dan kualitas pelayanan publik kepada masyarakat di Desa ${item.desa}.`,
        tujuan: `Memastikan tertib administrasi desa, ketepatan layanan publik, serta koordinasi kelembagaan pemerintah desa dan BPD berjalan optimal sesuai prinsip Bandung BEDAS.`
      },
      pembangunan: {
        nama: "Pembangunan",
        dasarKhusus: "Program Kerja Seksi Pembangunan Kecamatan Cikancung dalam pengendalian, monitoring, dan evaluasi pelaksanaan pembangunan infrastruktur fisik dan sarana prasarana desa.",
        maksud: `Melaksanakan peninjauan lapangan, verifikasi volume dan mutu pekerjaan fisik, serta evaluasi serapan anggaran kegiatan di Desa ${item.desa}.`,
        tujuan: `Memastikan pelaksanaan pembangunan fisik berjalan tepat mutu, tepat waktu, tepat sasaran, dan akuntabel sesuai perencanaan serta bermanfaat langsung bagi warga.`
      },
      pemberdayaan: {
        nama: "Pemberdayaan Masyarakat",
        dasarKhusus: "Program Kerja Seksi Pemberdayaan Masyarakat Kecamatan Cikancung dalam penguatan UMKM, ketahanan pangan, BUMDes, Posyandu, dan kemandirian ekonomi desa.",
        maksud: `Melaksanakan pendampingan, monitoring perkembangan kelompok masyarakat/UMKM/kelembagaan desa, serta menggali potensi pemberdayaan di Desa ${item.desa}.`,
        tujuan: `Meningkatkan kapasitas masyarakat, keberlanjutan usaha ekonomi produktif, serta peran aktif lembaga kemasyarakatan desa di wilayah Kecamatan Cikancung.`
      },
      sosbud: {
        nama: "Sosial Budaya",
        dasarKhusus: "Program Kerja Seksi Sosial Budaya Kecamatan Cikancung dalam pembinaan kesejahteraan sosial, pendidikan, kesehatan, keagamaan, kepemudaan, dan pelestarian seni budaya.",
        maksud: `Melaksanakan pemantauan kegiatan sosial kemasyarakatan, penyaluran/koordinasi program kesejahteraan warga, serta pembinaan unsur sosial budaya di Desa ${item.desa}.`,
        tujuan: `Memastikan program pelayanan sosial, kesehatan, dan pembinaan kemasyarakatan berjalan tepat sasaran, inklusif, dan harmonis di tengah masyarakat.`
      },
      trantibum: {
        nama: "Ketenteraman & Ketertiban Umum (Trantibum)",
        dasarKhusus: "Program Kerja Seksi Trantibum Kecamatan Cikancung dalam pemeliharaan ketenteraman dan ketertiban umum, pembinaan Satlinmas desa, pengawasan Perda, dan kesiapsiagaan wilayah.",
        maksud: `Melaksanakan patroli monitoring wilayah, deteksi dini potensi gangguan ketertiban umum/kebencanaan, serta koordinasi bersama unsur Satlinmas, Babinsa, dan Bhabinkamtibmas di Desa ${item.desa}.`,
        tujuan: `Menjaga situasi wilayah yang aman, tertib, kondusif, dan responsif terhadap setiap dinamika maupun pengaduan masyarakat di Desa ${item.desa}.`
      }
    };

    const pInfo = pilarMap[String(item.kategori || "pemerintahan").toLowerCase()] || pilarMap.pemerintahan;
    const tglIndo = formatTanggalIndo(item.tanggal);
    const anggaranNum = Number(item.anggaran) || 0;
    const anggaranClause = anggaranNum > 0
      ? `dengan dukungan alokasi anggaran sebesar Rp ${anggaranNum.toLocaleString("id-ID")}`
      : `yang bersifat kegiatan koordinasi, pembinaan, dan monitoring non-fisik`;
    const progresNum = Number(item.progres_fisik ?? 100);
    const statusMap = {
      selesai: "telah selesai dilaksanakan dengan baik (100%)",
      proses: `masih dalam tahap pelaksanaan dengan capaian progres sebesar ${progresNum}%`,
      terjadwal: "telah dipersiapkan dan dijadwalkan untuk tahap pelaksanaan berikutnya",
      evaluasi: `memerlukan evaluasi teknis lanjutan pada capaian progres ${progresNum}%`
    };
    const statusDesc = statusMap[item.status] || `mencapai progres ${progresNum}%`;

    const catatanAsli = String(item.deskripsi || "").trim();
    const tindakAsli = String(item.tindak_lanjut || "").trim();
    const ekstra = String(extraNotes || "").trim();
    const tim = item.rombongan || item.petugas_input || `Tim Seksi ${pInfo.nama} Kecamatan Cikancung`;

    const dasar =
      `1. Undang-Undang Nomor 23 Tahun 2014 tentang Pemerintahan Daerah beserta peraturan pelaksanaannya terkait penyelenggaraan tugas dan kewenangan Kecamatan.\n` +
      `2. Peraturan Bupati Bandung tentang Tugas Pokok, Fungsi, dan Tata Kerja Pemerintah Kecamatan di Lingkungan Pemerintah Kabupaten Bandung.\n` +
      `3. ${pInfo.dasarKhusus}\n` +
      `4. Arahan Bapak Camat Cikancung tentang pelaksanaan monitoring terpadu 5 Pilar (SIKUNCUNG BEDAS) di 9 Desa wilayah Kecamatan Cikancung.`;

    const maksud_tujuan =
      `Maksud:\n${pInfo.maksud}\n\n` +
      `Tujuan:\n${pInfo.tujuan}`;

    let uraian_hasil = "";
    if (style === "ringkas") {
      uraian_hasil =
        `Pada hari/tanggal ${tglIndo} pukul ${item.waktu || "09:00 WIB"}, ${tim} telah melaksanakan kegiatan "${item.judul}" bertempat di ${item.lokasi_detail}, Desa ${item.desa}, Kecamatan Cikancung (koordinat GPS ${Number(item.lat || 0).toFixed(5)}, ${Number(item.lng || 0).toFixed(5)}).\n\n` +
        `Kegiatan bidang ${pInfo.nama} ini dilaksanakan ${anggaranClause} dan berdasarkan hasil pemantauan lapangan ${statusDesc}. ` +
        `${catatanAsli ? catatanAsli + " " : ""}${ekstra ? ekstra : ""}\n\n` +
        `Secara umum kegiatan berjalan tertib, aman, serta mendapat dukungan penuh dari Pemerintah Desa ${item.desa} dan masyarakat setempat.`;
    } else if (style === "teknis") {
      uraian_hasil =
        `1. Persiapan & Koordinasi Awal:\n` +
        `Pada tanggal ${tglIndo} pukul ${item.waktu || "09:00 WIB"}, ${tim} melakukan koordinasi awal dengan Pemerintah Desa ${item.desa} sebelum menuju lokasi objek monitoring di ${item.lokasi_detail} (GPS: ${Number(item.lat || 0).toFixed(6)}, ${Number(item.lng || 0).toFixed(6)}).\n\n` +
        `2. Temuan & Verifikasi Lapangan:\n` +
        `Berdasarkan pemeriksaan langsung pada kegiatan "${item.judul}" (Bidang ${pInfo.nama}, ${anggaranClause}), kondisi pelaksanaan saat ini ${statusDesc}. ` +
        `${catatanAsli ? `Catatan lapangan: ${catatanAsli}` : "Pelaksanaan berjalan sesuai jadwal dan standar operasional yang berlaku."}` +
        `${ekstra ? `\nInformasi tambahan lapangan: ${ekstra}` : ""}\n\n` +
        `3. Evaluasi Capaian & Dokumentasi:\n` +
        `Seluruh data lokasi, capaian progres (${progresNum}%), serta dokumentasi foto kegiatan telah direkam secara spasial pada sistem SIKUNCUNG Kecamatan Cikancung sebagai bahan pertanggungjawaban dan pemantauan berkelanjutan.`;
    } else {
      // Gaya Formal Tata Naskah Dinas Lengkap
      uraian_hasil =
        `Sebagai bagian dari upaya peningkatan kualitas penyelenggaraan pemerintahan dan pelayanan publik di wilayah Kecamatan Cikancung, pada tanggal ${tglIndo} mulai pukul ${item.waktu || "09:00 WIB"}, ${tim} telah melaksanakan kegiatan "${item.judul}" yang berlokasi di ${item.lokasi_detail}, Desa ${item.desa}, Kecamatan Cikancung, Kabupaten Bandung (titik koordinat GPS ${Number(item.lat || 0).toFixed(5)}, ${Number(item.lng || 0).toFixed(5)}).\n\n` +
        `Kegiatan ini merupakan bagian dari fokus monitoring Bidang ${pInfo.nama} ${anggaranClause}. Selama pelaksanaan di lapangan, tim melakukan peninjauan langsung, dialog koordinatif bersama unsur Pemerintah Desa ${item.desa} serta perwakilan masyarakat setempat, dan verifikasi kesesuaian pelaksanaan terhadap target yang direncanakan.\n\n` +
        `Berdasarkan hasil pemantauan lapangan, kegiatan dimaksud ${statusDesc}. ` +
        `${catatanAsli ? catatanAsli + " " : ""}` +
        `${ekstra ? `\n\nAdapun rincian pelaksanaan dan catatan penting lainnya di lapangan meliputi: ${ekstra}` : ""}\n\n` +
        `Secara keseluruhan rangkaian kegiatan berlangsung dengan tertib, aman, lancar, dan penuh sinergi, serta seluruh bukti fisik/dokumentasi kegiatan telah diarsipkan pada sistem informasi SIKUNCUNG BEDAS.`;
    }

    const kendala_tindaklanjut =
      `1. Evaluasi & Catatan Lapangan:\n` +
      `${tindakAsli ? tindakAsli : `Secara umum tidak ditemukan kendala prinsipil selama pelaksanaan kegiatan di Desa ${item.desa}; koordinasi lintas unsur tetap perlu dipertahankan.`}\n\n` +
      `2. Rekomendasi Tindak Lanjut:\n` +
      `- Melakukan pemantauan berkala terhadap perkembangan hasil kegiatan "${item.judul}" bersama Pemerintah Desa ${item.desa}.\n` +
      `- Menindaklanjuti setiap masukan teknis masyarakat maupun arahan pimpinan (${item.disposisi ? `"${item.disposisi}"` : "menunggu disposisi lebih lanjut dari Bapak Camat Cikancung"}).\n` +
      `- Mendokumentasikan laporan akhir secara berjenjang sebagai bahan evaluasi kinerja Kecamatan Cikancung.`;

    const penutup =
      `Demikian laporan pelaksanaan kegiatan "${item.judul}" di Desa ${item.desa} ini kami susun dan sampaikan sebagai bahan laporan, evaluasi, serta pertanggungjawaban pelaksanaan tugas kepada Bapak Camat Cikancung. Atas perhatian, bimbingan, dan arahan Bapak Camat, kami ucapkan terima kasih.`;

    return {
      dasar,
      maksud_tujuan,
      uraian_hasil,
      kendala_tindaklanjut,
      penutup,
      engineLabel: "AI Tata Naskah Dinas SIKUNCUNG"
    };
  }

  /**
   * Opsional: Panggil Google Gemini API jika pembuat laporan / Admin mengisi Gemini API Key
   */
  async function generateWithGeminiIfAvailable(item, style, extraNotes) {
    const apiKey = (localStorage.getItem(STORAGE_KEY_GEMINI) || "").trim();
    if (!apiKey) return null;

    const styleDesc =
      style === "ringkas"
        ? "ringkas, padat, eksekutif untuk pimpinan"
        : style === "teknis"
          ? "terstruktur poin-poin teknis monitoring dan evaluasi lapangan"
          : "resmi, lengkap, mendalam sesuai Tata Naskah Dinas Pemerintahan Daerah Indonesia";

    const prompt = `Anda adalah asisten penyusun Laporan Kegiatan Resmi Pemerintah Kecamatan Cikancung, Kabupaten Bandung (Bandung BEDAS).
Susunlah draf laporan kegiatan dalam Bahasa Indonesia baku dengan gaya ${styleDesc} berdasarkan data berikut:
- Judul Kegiatan: ${item.judul}
- Bidang / Pilar: ${item.kategori}
- Desa: ${item.desa}
- Lokasi Spesifik: ${item.lokasi_detail}
- Koordinat GPS: ${item.lat}, ${item.lng}
- Tanggal & Waktu: ${item.tanggal} (${item.waktu || "-"})
- Tim / Rombongan: ${item.rombongan || item.petugas_input || "-"}
- Anggaran: Rp ${Number(item.anggaran || 0).toLocaleString("id-ID")}
- Progres Fisik: ${Number(item.progres_fisik ?? 100)}% (Status: ${item.status})
- Catatan Lapangan Awal: ${item.deskripsi || "-"}
- Tindak Lanjut Awal: ${item.tindak_lanjut || "-"}
- Catatan Tambahan Pembuat Laporan: ${extraNotes || "-"}

Kembalikan HANYA JSON valid tanpa markdown dengan struktur tepat:
{
  "dasar": "3-4 poin dasar pelaksanaan resmi bernomor",
  "maksud_tujuan": "Maksud dan Tujuan kegiatan yang jelas",
  "uraian_hasil": "Uraian lengkap 2-3 paragraf mengenai pelaksanaan, hasil lapangan, dan capaian",
  "kendala_tindaklanjut": "Permasalahan/evaluasi dan rekomendasi tindak lanjut",
  "penutup": "Kalimat penutup laporan resmi kepada Camat Cikancung"
}`;

    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
      const resp = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.45, responseMimeType: "application/json" }
        })
      });
      if (!resp.ok) return null;
      const json = await resp.json();
      const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text || "";
      const cleaned = rawText.replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
      const parsed = JSON.parse(cleaned);
      if (parsed && parsed.uraian_hasil) {
        return {
          dasar: String(parsed.dasar || ""),
          maksud_tujuan: String(parsed.maksud_tujuan || ""),
          uraian_hasil: String(parsed.uraian_hasil || ""),
          kendala_tindaklanjut: String(parsed.kendala_tindaklanjut || ""),
          penutup: String(parsed.penutup || ""),
          engineLabel: "Google Gemini AI + Tata Naskah Dinas"
        };
      }
    } catch (err) {
      console.warn("[AI Report] Gemini fallback ke AI Lokal:", err);
    }
    return null;
  }

  /**
   * Buka Modal Formulir Penyusunan Laporan Kegiatan Berbantuan AI (Dapat Dikoreksi)
   */
  function openLaporanKegiatanFormModal(visitId) {
    const item = getVisitOrSample(visitId);
    if (!item) {
      if (typeof showToast === "function") showToast("Data kegiatan tidak ditemukan!", "warning");
      return;
    }

    activeVisitId = item.id;
    const kop = getKopData();
    const camat = findCamatFromMaster();
    const defaultKasi = findResponsibleKasi(item.kategori);
    const pejabatList = getPejabatList();
    const saved = getSavedReportDraft(item.id);
    const aiInit = saved || buildLocalAiNarrative(item, "formal", "");

    const rawId = String(item.id || "KJC-SYS").toUpperCase().replace(/[^A-Z0-9-]/g, "");
    const defaultKode = rawId.startsWith("SKC-") ? rawId : `SKC-${rawId}`;
    const kodeDokumen = (saved && saved.kodeDokumen) || defaultKode;
    const lampiran = (saved && saved.lampiran) || `${Math.max(1, (typeof parseVisitPhotos === "function" ? parseVisitPhotos(item).length : 1))} (satu) berkas dokumentasi`;
    const perihal = (saved && saved.perihal) || `Laporan Pelaksanaan Kegiatan ${item.judul}`;
    const tanggalLaporan = (saved && saved.tanggalLaporan) || new Date().toISOString().slice(0, 10);
    const tempatTtd = (saved && saved.tempatTtd) || camat.tempat || "Cikancung";

    const kasiJabatan = (saved && saved.kasiJabatan) || defaultKasi.jabatan;
    const kasiNama = (saved && saved.kasiNama) || defaultKasi.nama;
    const kasiPangkat = (saved && saved.kasiPangkat) || defaultKasi.pangkat;
    const kasiNip = (saved && saved.kasiNip) || defaultKasi.nip;

    const camatJabatan = (saved && saved.camatJabatan) || camat.jabatan;
    const camatNama = (saved && saved.camatNama) || camat.nama;
    const camatPangkat = (saved && saved.camatPangkat) || camat.pangkat;
    const camatNip = (saved && saved.camatNip) || camat.nip;

    const kasiOptionsHtml = pejabatList
      .filter((p) => Number(p.level) >= 2)
      .map((p) => {
        const selected = String(p.nama || "").trim() === String(kasiNama).trim() ? "selected" : "";
        return `<option value="${esc(p.id)}" ${selected}>${esc(p.jabatan)} — ${esc(p.nama)}</option>`;
      })
      .join("");

    let modal = document.getElementById("sikuncung-ai-report-modal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "sikuncung-ai-report-modal";
      modal.className = "modal-overlay";
      modal.style.zIndex = "10600";
      document.body.appendChild(modal);
    }

    const savedGeminiKey = localStorage.getItem(STORAGE_KEY_GEMINI) || "";

    modal.innerHTML = `
      <div class="modal-dialog-bedas" style="max-width:980px; width:96%; max-height:93vh; overflow-y:auto;">
        <div class="modal-header-bedas">
          <div style="display:flex; align-items:center; gap:0.7rem;">
            <span style="width:38px; height:38px; border-radius:10px; background:linear-gradient(135deg,#0ea5e9,#10b981); display:inline-flex; align-items:center; justify-content:center; color:#fff; font-size:1.1rem;">
              <i class="fas fa-wand-magic-sparkles"></i>
            </span>
            <div>
              <h3 style="margin:0; font-size:1.05rem; color:#ffffff;">Form Laporan Kegiatan Resmi (Dibantu AI &amp; Dapat Dikoreksi)</h3>
              <div style="font-size:0.74rem; color:#94a3b8;">${esc(item.id)} &bull; Desa ${esc(item.desa)} &bull; Penanggung Jawab: Kasi &bull; Mengetahui: Camat</div>
            </div>
          </div>
          <button type="button" class="btn-modal-close" onclick="closeLaporanKegiatanFormModal()">
            <i class="fas fa-times"></i>
          </button>
        </div>

        <form id="form-ai-laporan-kegiatan" onsubmit="handleSaveAndPrintAiLaporan(event)" style="padding:1.15rem; display:flex; flex-direction:column; gap:1rem;">
          <!-- KOTAK ASISTEN AI PENYUSUN NARASI LAPORAN -->
          <div style="background:linear-gradient(135deg, rgba(14,165,233,0.14), rgba(16,185,129,0.12)); border:1px solid rgba(56,189,248,0.4); border-radius:14px; padding:1rem;">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem; margin-bottom:0.65rem;">
              <div style="font-size:0.84rem; font-weight:800; color:#7dd3fc; display:flex; align-items:center; gap:6px;">
                <i class="fas fa-sparkles"></i>
                <span>Asisten AI Penyusun Deskripsi &amp; Narasi Laporan Dinas</span>
              </div>
              <span id="ai-report-engine-badge" style="font-size:10.5px; font-weight:700; padding:2px 9px; border-radius:999px; background:rgba(16,185,129,0.22); color:#34d399;">
                ${esc(aiInit.engineLabel || "Siap Bantu Susun Otomatis")}
              </span>
            </div>

            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:0.65rem; align-items:end;">
              <div>
                <label style="display:block; font-size:0.73rem; font-weight:700; color:#cbd5e1; margin-bottom:4px;">Gaya Bahasa Laporan</label>
                <select id="lap-ai-style" class="form-control-select" style="font-size:0.8rem;">
                  <option value="formal">Formal Tata Naskah Dinas (Lengkap)</option>
                  <option value="teknis">Teknis Monitoring &amp; Evaluasi (Poin-Poin)</option>
                  <option value="ringkas">Ringkas Eksekutif Pimpinan</option>
                </select>
              </div>
              <div style="grid-column: span 1;">
                <label style="display:block; font-size:0.73rem; font-weight:700; color:#cbd5e1; margin-bottom:4px;">Poin Tambahan untuk AI (Opsional — mis. jumlah hadir, panjang jalan, dll.)</label>
                <input type="text" id="lap-ai-extra-notes" class="form-control-input"
                  placeholder="Cth: Hadir 30 warga, Kades & BPD; kondisi cerah; panjang jalan 200m..."
                  style="font-size:0.8rem;">
              </div>
              <button type="button" id="btn-run-ai-compose" class="btn-primary-bedas" onclick="runAiComposeFullReport()"
                style="padding:0.62rem 1rem; justify-content:center; white-space:nowrap;">
                <i class="fas fa-wand-magic-sparkles"></i> Susun Ulang dengan AI
              </button>
            </div>

            <details style="margin-top:0.6rem;">
              <summary style="font-size:0.72rem; color:#94a3b8; cursor:pointer;">⚙️ Pengaturan Opsional: Gunakan Google Gemini AI Key (jika ingin narasi generatif cloud)</summary>
              <div style="display:flex; gap:0.5rem; margin-top:0.45rem; flex-wrap:wrap;">
                <input type="password" id="lap-gemini-apikey" class="form-control-input" value="${esc(savedGeminiKey)}"
                  placeholder="Tempel Gemini API Key Anda (disimpan lokal di browser ini saja)"
                  style="flex:1; min-width:220px; font-size:0.75rem;">
                <button type="button" class="btn-table-action" onclick="saveLapGeminiKey()" style="font-size:0.74rem; color:#34d399;">
                  <i class="fas fa-save"></i> Simpan Key
                </button>
              </div>
            </details>
          </div>

          <!-- IDENTITAS DOKUMEN LAPORAN (KODE SISTEM + BARCODE VERIFIKASI, TANPA NOMOR SURAT) -->
          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(210px, 1fr)); gap:0.75rem;">
            <div>
              <label class="form-label"><i class="fas fa-barcode" style="color:#34d399;"></i> Kode Dokumen Sistem (Tanpa Nomor Surat)</label>
              <input type="text" id="lap-kode-dokumen" class="form-control-input" value="${esc(kodeDokumen)}"
                style="font-family:'JetBrains Mono',monospace; font-weight:700; color:#fbbf24;" required>
              <div style="font-size:0.68rem; color:#94a3b8; margin-top:3px;">Otomatis tercetak QR Code &amp; Barcode verifikasi keaslian produk SIKUNCUNG.</div>
            </div>
            <div>
              <label class="form-label">Lampiran</label>
              <input type="text" id="lap-lampiran" class="form-control-input" value="${esc(lampiran)}">
            </div>
            <div>
              <label class="form-label">Tempat &amp; Tanggal Laporan</label>
              <div style="display:grid; grid-template-columns:1fr 1fr; gap:6px;">
                <input type="text" id="lap-tempat-ttd" class="form-control-input" value="${esc(tempatTtd)}" placeholder="Cikancung">
                <input type="date" id="lap-tanggal-laporan" class="form-control-input" value="${esc(tanggalLaporan)}">
              </div>
            </div>
            <div style="grid-column: 1 / -1;">
              <label class="form-label">Perihal / Judul Laporan Kegiatan</label>
              <input type="text" id="lap-perihal" class="form-control-input" value="${esc(perihal)}" required>
            </div>
          </div>

          <!-- ISI LAPORAN (SEMUA DAPAT DIKOREKSI LANGSUNG OLEH PEMBUAT LAPORAN) -->
          <div style="display:flex; flex-direction:column; gap:0.75rem;">
            <div>
              <label class="form-label"><i class="fas fa-book-open" style="color:#38bdf8;"></i> I. Dasar Pelaksanaan <span style="font-size:0.7rem; color:#94a3b8;">(Bisa dikoreksi)</span></label>
              <textarea id="lap-dasar" rows="3" class="form-control-textarea" style="font-size:0.82rem; line-height:1.5;">${esc(aiInit.dasar)}</textarea>
            </div>

            <div>
              <label class="form-label"><i class="fas fa-bullseye" style="color:#34d399;"></i> II. Maksud dan Tujuan Kegiatan <span style="font-size:0.7rem; color:#94a3b8;">(Bisa dikoreksi)</span></label>
              <textarea id="lap-maksud" rows="3" class="form-control-textarea" style="font-size:0.82rem; line-height:1.5;">${esc(aiInit.maksud_tujuan)}</textarea>
            </div>

            <div>
              <label class="form-label"><i class="fas fa-file-lines" style="color:#fbbf24;"></i> III. Uraian Lengkap Pelaksanaan &amp; Hasil Kegiatan <span style="font-size:0.7rem; color:#94a3b8;">(Bisa dikoreksi)</span></label>
              <textarea id="lap-uraian" rows="6" class="form-control-textarea" style="font-size:0.82rem; line-height:1.55;">${esc(aiInit.uraian_hasil)}</textarea>
            </div>

            <div>
              <label class="form-label"><i class="fas fa-clipboard-check" style="color:#f472b6;"></i> IV. Evaluasi / Kendala &amp; Saran Tindak Lanjut <span style="font-size:0.7rem; color:#94a3b8;">(Bisa dikoreksi)</span></label>
              <textarea id="lap-kendala" rows="4" class="form-control-textarea" style="font-size:0.82rem; line-height:1.5;">${esc(aiInit.kendala_tindaklanjut)}</textarea>
            </div>

            <div>
              <label class="form-label"><i class="fas fa-flag-checkered" style="color:#a78bfa;"></i> V. Penutup <span style="font-size:0.7rem; color:#94a3b8;">(Bisa dikoreksi)</span></label>
              <textarea id="lap-penutup" rows="2" class="form-control-textarea" style="font-size:0.82rem; line-height:1.5;">${esc(aiInit.penutup)}</textarea>
            </div>
          </div>

          <!-- BLOK TANDA TANGAN RESMI: KIRI = MENGETAHUI CAMAT | KANAN = PENANGGUNG JAWAB KASI -->
          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(300px, 1fr)); gap:1rem; border-top:1px solid var(--border-subtle); padding-top:1rem;">
            <!-- KIRI: MENGETAHUI CAMAT CIKANCUNG -->
            <div style="background:rgba(251,191,36,0.06); border:1px solid rgba(251,191,36,0.35); border-radius:12px; padding:0.9rem; display:flex; flex-direction:column; gap:0.55rem;">
              <div style="font-size:0.8rem; font-weight:800; color:#fbbf24;">
                <i class="fas fa-stamp"></i> TTD Kiri — Mengetahui (Pimpinan / Camat)
              </div>
              <div>
                <label style="display:block; font-size:0.72rem; color:#cbd5e1; margin-bottom:3px;">Jabatan Mengetahui</label>
                <input type="text" id="lap-camat-jabatan" class="form-control-input" value="${esc(camatJabatan)}" style="font-size:0.78rem;">
              </div>
              <div>
                <label style="display:block; font-size:0.72rem; color:#cbd5e1; margin-bottom:3px;">Nama Lengkap Camat</label>
                <input type="text" id="lap-camat-nama" class="form-control-input" value="${esc(camatNama)}" style="font-size:0.78rem;">
              </div>
              <div style="display:grid; grid-template-columns:1fr 1fr; gap:0.5rem;">
                <div>
                  <label style="display:block; font-size:0.72rem; color:#cbd5e1; margin-bottom:3px;">Pangkat / Golongan</label>
                  <input type="text" id="lap-camat-pangkat" class="form-control-input" value="${esc(camatPangkat)}" style="font-size:0.76rem;">
                </div>
                <div>
                  <label style="display:block; font-size:0.72rem; color:#cbd5e1; margin-bottom:3px;">NIP Camat</label>
                  <input type="text" id="lap-camat-nip" class="form-control-input" value="${esc(camatNip)}" style="font-size:0.76rem;">
                </div>
              </div>
            </div>

            <!-- KANAN: PENANGGUNG JAWAB (KASI PEMBUAT LAPORAN) -->
            <div style="background:rgba(16,185,129,0.08); border:1px solid rgba(16,185,129,0.4); border-radius:12px; padding:0.9rem; display:flex; flex-direction:column; gap:0.55rem;">
              <div style="font-size:0.8rem; font-weight:800; color:#34d399;">
                <i class="fas fa-user-tie"></i> TTD Kanan — Penanggung Jawab (Kasi Terkait)
              </div>
              <div>
                <label style="display:block; font-size:0.72rem; color:#cbd5e1; margin-bottom:3px;">Pilih Kasi dari Master Struktur Organisasi</label>
                <select id="lap-kasi-select" class="form-control-select" onchange="handleLapKasiDropdownChange(this.value)" style="font-size:0.78rem;">
                  <option value="">-- Pilih Kasi / Pejabat Penanggung Jawab --</option>
                  ${kasiOptionsHtml}
                </select>
              </div>
              <div>
                <label style="display:block; font-size:0.72rem; color:#cbd5e1; margin-bottom:3px;">Jabatan Penanggung Jawab</label>
                <input type="text" id="lap-kasi-jabatan" class="form-control-input" value="${esc(kasiJabatan)}" style="font-size:0.78rem;">
              </div>
              <div>
                <label style="display:block; font-size:0.72rem; color:#cbd5e1; margin-bottom:3px;">Nama Lengkap Kasi &amp; Gelar</label>
                <input type="text" id="lap-kasi-nama" class="form-control-input" value="${esc(kasiNama)}" style="font-size:0.78rem;">
              </div>
              <div style="display:grid; grid-template-columns:1fr 1fr; gap:0.5rem;">
                <div>
                  <label style="display:block; font-size:0.72rem; color:#cbd5e1; margin-bottom:3px;">Pangkat / Golongan</label>
                  <input type="text" id="lap-kasi-pangkat" class="form-control-input" value="${esc(kasiPangkat)}" style="font-size:0.76rem;">
                </div>
                <div>
                  <label style="display:block; font-size:0.72rem; color:#cbd5e1; margin-bottom:3px;">NIP Kasi</label>
                  <input type="text" id="lap-kasi-nip" class="form-control-input" value="${esc(kasiNip)}" style="font-size:0.76rem;">
                </div>
              </div>
            </div>
          </div>

          <!-- TOMBOL AKSI SIMPAN KOREKSI & CETAK A4 -->
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.75rem; padding-top:0.5rem;">
            <label style="display:inline-flex; align-items:center; gap:7px; font-size:0.76rem; color:#cbd5e1; cursor:pointer;">
              <input type="checkbox" id="lap-sync-visit-desc" checked>
              <span>Perbarui juga ringkasan deskripsi kegiatan dengan hasil koreksi ini</span>
            </label>
            <div style="display:flex; gap:0.6rem; flex-wrap:wrap;">
              <button type="button" class="btn-table-action" onclick="handleSaveOnlyAiLaporan()" style="color:#34d399; border-color:rgba(52,211,153,0.45);">
                <i class="fas fa-save"></i> Simpan Koreksi Draft
              </button>
              <button type="submit" class="btn-primary-bedas" style="padding:0.68rem 1.3rem;">
                <i class="fas fa-print"></i> Simpan &amp; Cetak Laporan Resmi A4 (PDF)
              </button>
            </div>
          </div>
        </form>
      </div>
    `;

    modal.classList.add("active");
    if (typeof playTone === "function") playTone(620, 0.08);
  }

  function closeLaporanKegiatanFormModal() {
    const modal = document.getElementById("sikuncung-ai-report-modal");
    if (modal) modal.classList.remove("active");
  }

  function handleLapKasiDropdownChange(pejabatId) {
    if (!pejabatId) return;
    const list = getPejabatList();
    const p = list.find((x) => String(x.id) === String(pejabatId));
    if (!p) return;
    const setV = (id, v) => {
      const el = document.getElementById(id);
      if (el) el.value = v || "";
    };
    setV("lap-kasi-jabatan", String(p.jabatan || "").toUpperCase());
    setV("lap-kasi-nama", p.nama || "");
    setV("lap-kasi-pangkat", p.pangkat || "");
    if (p.nip) setV("lap-kasi-nip", p.nip);
  }

  function saveLapGeminiKey() {
    const val = document.getElementById("lap-gemini-apikey")?.value.trim() || "";
    if (val) {
      localStorage.setItem(STORAGE_KEY_GEMINI, val);
      if (typeof showToast === "function") showToast("✅ Gemini API Key disimpan lokal di browser ini!", "success");
    } else {
      localStorage.removeItem(STORAGE_KEY_GEMINI);
      if (typeof showToast === "function") showToast("Gemini API Key dihapus (menggunakan AI Tata Naskah Dinas Lokal).", "info");
    }
  }

  async function runAiComposeFullReport() {
    const item = getVisitOrSample(activeVisitId);
    if (!item) return;

    const btn = document.getElementById("btn-run-ai-compose");
    const badge = document.getElementById("ai-report-engine-badge");
    const style = document.getElementById("lap-ai-style")?.value || "formal";
    const extraNotes = document.getElementById("lap-ai-extra-notes")?.value.trim() || "";

    if (btn) {
      btn.disabled = true;
      btn.innerHTML = `<i class="fas fa-spinner fa-spin"></i> AI sedang menyusun...`;
    }

    let result = await generateWithGeminiIfAvailable(item, style, extraNotes);
    if (!result) {
      result = buildLocalAiNarrative(item, style, extraNotes);
    }

    const setV = (id, v) => {
      const el = document.getElementById(id);
      if (el) el.value = v || "";
    };
    setV("lap-dasar", result.dasar);
    setV("lap-maksud", result.maksud_tujuan);
    setV("lap-uraian", result.uraian_hasil);
    setV("lap-kendala", result.kendala_tindaklanjut);
    setV("lap-penutup", result.penutup);

    if (badge) badge.textContent = result.engineLabel;
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = `<i class="fas fa-wand-magic-sparkles"></i> Susun Ulang dengan AI`;
    }
    if (typeof showToast === "function") {
      showToast(`✨ Narasi laporan selesai disusun oleh ${result.engineLabel}! Silakan koreksi bila perlu.`, "success");
    }
    if (typeof playTone === "function") playTone(740, 0.1);
  }

  function collectAiLaporanForm() {
    const val = (id) => document.getElementById(id)?.value.trim() || "";
    return {
      kodeDokumen: val("lap-kode-dokumen"),
      lampiran: val("lap-lampiran"),
      tempatTtd: val("lap-tempat-ttd") || "Cikancung",
      tanggalLaporan: val("lap-tanggal-laporan") || new Date().toISOString().slice(0, 10),
      perihal: val("lap-perihal"),
      dasar: val("lap-dasar"),
      maksud_tujuan: val("lap-maksud"),
      uraian_hasil: val("lap-uraian"),
      kendala_tindaklanjut: val("lap-kendala"),
      penutup: val("lap-penutup"),
      camatJabatan: val("lap-camat-jabatan") || "CAMAT CIKANCUNG",
      camatNama: val("lap-camat-nama"),
      camatPangkat: val("lap-camat-pangkat"),
      camatNip: val("lap-camat-nip"),
      kasiJabatan: val("lap-kasi-jabatan") || "KEPALA SEKSI",
      kasiNama: val("lap-kasi-nama"),
      kasiPangkat: val("lap-kasi-pangkat"),
      kasiNip: val("lap-kasi-nip")
    };
  }

  function persistCurrentLaporanDraft() {
    if (!activeVisitId) return null;
    const draft = collectAiLaporanForm();
    saveReportDraft(activeVisitId, draft);

    const syncVisit = Boolean(document.getElementById("lap-sync-visit-desc")?.checked);
    if (syncVisit && activeVisitId !== "KJG-CONTOH-001") {
      const idx = (window.dataKunjungan || []).findIndex((v) => String(v.id) === String(activeVisitId));
      if (idx !== -1) {
        window.dataKunjungan[idx].deskripsi = draft.uraian_hasil || window.dataKunjungan[idx].deskripsi;
        window.dataKunjungan[idx].tindak_lanjut = draft.kendala_tindaklanjut || window.dataKunjungan[idx].tindak_lanjut;
        if (typeof saveStateToLocalStorage === "function") saveStateToLocalStorage();
        if (typeof window.sikuncungCloud !== "undefined" && window.sikuncungCloud.isConfigured()) {
          window.sikuncungCloud.updateKunjungan(activeVisitId, window.dataKunjungan[idx]);
        }
      }
    }
    return draft;
  }

  function handleSaveOnlyAiLaporan() {
    const draft = persistCurrentLaporanDraft();
    if (draft && typeof showToast === "function") {
      showToast("✅ Koreksi laporan kegiatan berhasil disimpan!", "success");
    }
  }

  function handleSaveAndPrintAiLaporan(event) {
    if (event) event.preventDefault();
    const draft = persistCurrentLaporanDraft();
    if (!draft) return;

    closeLaporanKegiatanFormModal();
    if (typeof window.printSingleKunjunganReport === "function") {
      window.printSingleKunjunganReport(activeVisitId === "KJG-CONTOH-001" ? "SAMPLE" : activeVisitId, draft);
    }
  }

  /**
   * Asisten AI cepat langsung di Form Input Kunjungan Baru (isi otomatis deskripsi & tindak lanjut)
   */
  function assistInputKunjunganWithAi() {
    const judul = document.getElementById("input-judul")?.value.trim() || "";
    const lokasi = document.getElementById("input-lokasi")?.value.trim() || "Wilayah Desa Sasaran";
    if (!judul) {
      if (typeof showToast === "function") {
        showToast("Isi terlebih dahulu Nama / Judul Kegiatan agar AI dapat menyusun deskripsinya.", "warning");
      }
      document.getElementById("input-judul")?.focus();
      return;
    }

    const kategori = document.querySelector('input[name="kategori_radio"]:checked')?.value || "pemerintahan";
    const desa = document.getElementById("input-desa")?.value || "Cikancung";
    const tanggal = document.getElementById("input-tanggal")?.value || new Date().toISOString().slice(0, 10);
    const waktu = document.getElementById("input-waktu")?.value || "09:00 WIB";
    const rombongan = document.getElementById("input-rombongan")?.value.trim() || "Tim Monitoring Kecamatan Cikancung";
    const anggaran = parseInt(document.getElementById("input-anggaran")?.value, 10) || 0;
    const progres = parseInt(document.getElementById("input-progres")?.value, 10) || 100;
    const status = document.getElementById("input-status")?.value || "selesai";
    const lat = parseFloat(document.getElementById("input-lat")?.value) || -6.9922;
    const lng = parseFloat(document.getElementById("input-lng")?.value) || 107.8275;
    const existingCatatan = document.getElementById("input-deskripsi")?.value.trim() || "";

    const tempItem = {
      judul, kategori, desa, lokasi_detail: lokasi, tanggal, waktu,
      rombongan, anggaran, progres_fisik: progres, status, lat, lng,
      deskripsi: "", tindak_lanjut: ""
    };

    const aiRes = buildLocalAiNarrative(tempItem, "formal", existingCatatan);
    const descEl = document.getElementById("input-deskripsi");
    const tlEl = document.getElementById("input-tindak-lanjut");
    if (descEl) descEl.value = aiRes.uraian_hasil;
    if (tlEl && !tlEl.value.trim()) tlEl.value = aiRes.kendala_tindaklanjut;

    if (typeof showToast === "function") {
      showToast("✨ Deskripsi & Rekomendasi Tindak Lanjut berhasil disusun AI! Silakan koreksi bila perlu.", "success");
    }
    if (typeof playTone === "function") playTone(760, 0.1);
  }

  // Expose API
  window.sikuncungAiReport = {
    openLaporanKegiatanFormModal,
    closeLaporanKegiatanFormModal,
    runAiComposeFullReport,
    handleLapKasiDropdownChange,
    saveLapGeminiKey,
    handleSaveOnlyAiLaporan,
    handleSaveAndPrintAiLaporan,
    assistInputKunjunganWithAi,
    getSavedReportDraft,
    findResponsibleKasi,
    findCamatFromMaster,
    buildLocalAiNarrative
  };

  window.openLaporanKegiatanFormModal = openLaporanKegiatanFormModal;
  window.closeLaporanKegiatanFormModal = closeLaporanKegiatanFormModal;
  window.runAiComposeFullReport = runAiComposeFullReport;
  window.handleLapKasiDropdownChange = handleLapKasiDropdownChange;
  window.saveLapGeminiKey = saveLapGeminiKey;
  window.handleSaveOnlyAiLaporan = handleSaveOnlyAiLaporan;
  window.handleSaveAndPrintAiLaporan = handleSaveAndPrintAiLaporan;
  window.assistInputKunjunganWithAi = assistInputKunjunganWithAi;
})();
