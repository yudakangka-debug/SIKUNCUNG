/**
 * ============================================================================
 * SIKUNCUNG - Sistem Informasi Kunjungan Cikancung (Versi 2.6 BEDAS)
 * Backend Google Apps Script (GAS) Engine
 * Integrasi Penuh: Google Sheets (Database) & Google Drive (Penyimpanan Foto)
 * Pemerintah Kecamatan Cikancung, Kabupaten Bandung
 * ============================================================================
 */

var CONFIG = {
  SPREADSHEET_NAME: "DATABASE_SIKUNCUNG_CIKANCUNG_BEDAS",
  DRIVE_FOLDER_NAME: "SIKUNCUNG_DOKUMENTASI_KUNJUNGAN",
  SHEET_KUNJUNGAN: "Kunjungan",
  SHEET_DESA: "Master_Desa",
  SHEET_PEJABAT: "Pejabat_Struktural",
  SHEET_KOP_SURAT: "Master_Kop_Surat",
  SHEET_MEDSOS: "Master_Medsos",
  SHEET_ASPIRASI: "Aspirasi",
  SHEET_USERS: "Pengguna",
  SHEET_LOGS: "Audit_Logs",
  SHEET_TRAFFIC: "Traffic_Pengunjung"
};

/*  ============================================================================ */
/*  1. WEB APP ENTRY POINT & ROUTING */
/*  ============================================================================ */

function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  var params = (e && e.parameter) ? e.parameter : {};
  var action = params.action ? String(params.action).trim() : '';

  /*  Mode JSON REST API (untuk GitHub Pages / Frontend Eksternal) */
  if (action === 'ping') {
    return jsonResponse(apiPing());
  } else if (action === 'getInitialData') {
    return jsonResponse(apiGetInitialData());
  } else if (action === 'getDriveStorage') {
    return jsonResponse(apiGetDriveStorageStatus());
  }

  /*  Mode HTML Web App (jika file HTML ikut dipasang di proyek GAS) */
  var page = params.page ? String(params.page).toLowerCase() : 'index';
  try {
    var template;
    if (page === 'manual') {
      template = HtmlService.createTemplateFromFile('ManualBook');
      return template.evaluate()
        .setTitle('Buku Panduan Pengguna - SIKUNCUNG v2.6 BEDAS')
        .addMetaTag('viewport', 'width=device-width, initial-scale=1.0')
        .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
    } else if (page === 'login') {
      template = HtmlService.createTemplateFromFile('Login');
      return template.evaluate()
        .setTitle('Portal Login - SIKUNCUNG BEDAS')
        .addMetaTag('viewport', 'width=device-width, initial-scale=1.0')
        .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
    }

    template = HtmlService.createTemplateFromFile('Index');
    return template.evaluate()
      .setTitle('SIKUNCUNG - Sistem Informasi Kunjungan Cikancung | Kabupaten Bandung BEDAS')
      .addMetaTag('viewport', 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no')
      .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
  } catch (err) {
    /*  Jika hanya Code.gs yang dipasang (mode API-Only untuk GitHub Pages) */
    return jsonResponse(apiPing());
  }
}

function doPost(e) {
  try {
    var raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    var body = JSON.parse(raw);
    var action = body.action || '';
    var result = { success: false, message: 'Aksi tidak dikenal: ' + action };

    if (action === 'ping') {
      result = apiPing();
    } else if (action === 'getInitialData') {
      result = apiGetInitialData();
    } else if (action === 'saveKunjungan') {
      result = apiSaveKunjungan(body.data);
    } else if (action === 'updateKunjungan') {
      result = apiUpdateKunjungan(body.id, body.data);
    } else if (action === 'deleteKunjungan') {
      result = apiDeleteKunjungan(body.id);
    } else if (action === 'bulkSyncKunjungan') {
      result = apiBulkSyncKunjungan(body.data);
    } else if (action === 'saveDesa') {
      result = apiSaveDesa(body.data);
    } else if (action === 'savePejabat') {
      result = apiSavePejabat(body.data);
    } else if (action === 'saveKopSurat') {
      result = apiSaveKopSurat(body.data);
    } else if (action === 'saveSocialConfig') {
      result = apiSaveSocialConfig(body.data);
    } else if (action === 'saveAspirasi') {
      result = apiSaveAspirasi(body.data);
    } else if (action === 'updateAspirasiStatus') {
      result = apiUpdateAspirasiStatus(body.id, body.status);
    } else if (action === 'deleteAspirasi') {
      result = apiDeleteAspirasi(body.id);
    } else if (action === 'login') {
      result = apiLoginUser(body.username, body.password);
    } else if (action === 'addUser') {
      result = apiAddUser(body.data);
    } else if (action === 'updateUser') {
      result = apiUpdateUser(body.data);
    } else if (action === 'deleteUser') {
      result = apiDeleteUser(body.id);
    } else if (action === 'changePassword') {
      result = apiChangePassword(body.username, body.oldPassword, body.newPassword);
    } else if (action === 'trackTraffic') {
      result = apiTrackTraffic(body.data);
    } else if (action === 'getTrafficStats') {
      result = apiGetTrafficStats();
    } else if (action === 'getDriveStorage') {
      result = apiGetDriveStorageStatus();
    } else if (action === 'restoreFullBackup') {
      result = apiRestoreFullBackup(body.data);
    } else if (action === 'createDriveSnapshot') {
      result = apiCreateDriveSnapshot();
    }

    return jsonResponse(result);
  } catch (err) {
    return jsonResponse({ success: false, error: err.toString() });
  }
}

function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}

function getScriptUrl() {
  try {
    return ScriptApp.getService().getUrl();
  } catch (e) {
    return "";
  }
}

/*  ============================================================================ */
/*  2. ONE-CLICK AUTO SETUP DATABASE & DRIVE */
/*  ============================================================================ */

function setupSikuncungDatabaseAndDrive() {
  var props = PropertiesService.getScriptProperties();

  /*  1. Setup Spreadsheet */
  var ss;
  var ssId = props.getProperty('SPREADSHEET_ID');
  if (ssId) {
    try {
      ss = SpreadsheetApp.openById(ssId);
    } catch (e) {
      ss = null;
    }
  }

  if (!ss) {
    var files = DriveApp.getFilesByName(CONFIG.SPREADSHEET_NAME);
    if (files.hasNext()) {
      ss = SpreadsheetApp.open(files.next());
    } else {
      ss = SpreadsheetApp.create(CONFIG.SPREADSHEET_NAME);
    }
    props.setProperty('SPREADSHEET_ID', ss.getId());
  }

  /*  2. Setup Folder Google Drive */
  var folder;
  var folderId = props.getProperty('DRIVE_FOLDER_ID');
  if (folderId) {
    try {
      folder = DriveApp.getFolderById(folderId);
    } catch (e) {
      folder = null;
    }
  }

  if (!folder) {
    var folders = DriveApp.getFoldersByName(CONFIG.DRIVE_FOLDER_NAME);
    if (folders.hasNext()) {
      folder = folders.next();
    } else {
      folder = DriveApp.createFolder(CONFIG.DRIVE_FOLDER_NAME);
    }
    try {
      folder.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    } catch (e) {}
    props.setProperty('DRIVE_FOLDER_ID', folder.getId());
  }

  /*  3. Inisialisasi Tiap Sheet Master & Transaksi */
  initSheetKunjungan(ss);
  initSheetDesa(ss);
  initSheetPejabat(ss);
  initSheetKopSurat(ss);
  initSheetMedsos(ss);
  initSheetAspirasi(ss);
  initSheetUsers(ss);
  initSheetLogs(ss);
  ensureTrafficSheet(ss);

  /*  Hapus Sheet default jika ada sheet lain */
  var defaultSheet = ss.getSheetByName('Sheet1') || ss.getSheetByName('Sheet 1');
  if (defaultSheet && ss.getSheets().length > 1) {
    try { ss.deleteSheet(defaultSheet); } catch(e) {}
  }

  var msg = "SETUP SIKUNCUNG BERHASIL!\n\n" +
    "1. Spreadsheet Database: " + ss.getUrl() + "\n" +
    "2. Folder Google Drive: " + folder.getUrl() + "\n\n" +
    "Seluruh tabel Kunjungan, Master Desa, Aspirasi, Pengguna, dan Audit Logs telah aktif!";

  Logger.log(msg);
  return {
    success: true,
    spreadsheetUrl: ss.getUrl(),
    driveFolderUrl: folder.getUrl(),
    message: msg
  };
}

function getDatabaseSpreadsheet() {
  var props = PropertiesService.getScriptProperties();
  var ssId = props.getProperty('SPREADSHEET_ID');
  if (ssId) {
    try {
      return SpreadsheetApp.openById(ssId);
    } catch(e) {}
  }
  var files = DriveApp.getFilesByName(CONFIG.SPREADSHEET_NAME);
  if (files.hasNext()) {
    var ss = SpreadsheetApp.open(files.next());
    props.setProperty('SPREADSHEET_ID', ss.getId());
    return ss;
  }
  /*  Jika belum ada, jalankan setup otomatis */
  setupSikuncungDatabaseAndDrive();
  return SpreadsheetApp.openById(props.getProperty('SPREADSHEET_ID'));
}

function getPhotoDriveFolder() {
  var props = PropertiesService.getScriptProperties();
  var folderId = props.getProperty('DRIVE_FOLDER_ID');
  if (folderId) {
    try {
      return DriveApp.getFolderById(folderId);
    } catch(e) {}
  }
  var folders = DriveApp.getFoldersByName(CONFIG.DRIVE_FOLDER_NAME);
  if (folders.hasNext()) {
    var folder = folders.next();
    props.setProperty('DRIVE_FOLDER_ID', folder.getId());
    return folder;
  }
  var newFolder = DriveApp.createFolder(CONFIG.DRIVE_FOLDER_NAME);
  try {
    newFolder.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  } catch(e) {}
  props.setProperty('DRIVE_FOLDER_ID', newFolder.getId());
  return newFolder;
}

/*  ============================================================================ */
/*  3. GOOGLE DRIVE PHOTO UPLOADER */
/*  ============================================================================ */

function uploadPhotoToDrive(base64Data, filename) {
  if (!base64Data || typeof base64Data !== 'string') return '';
  if (!base64Data.startsWith('data:image')) {
    /*  Sudah berupa URL eksternal (Unsplash, dll) */
    return base64Data;
  }

  try {
    var folder = getPhotoDriveFolder();
    var parts = base64Data.split(',');
    var header = parts[0];
    var data = parts[1];
    var mimeMatch = header.match(/:(.*?);/);
    var mimeType = mimeMatch ? mimeMatch[1] : 'image/jpeg';
    var decoded = Utilities.base64Decode(data);
    var cleanFilename = (filename || ('foto_' + Utilities.formatDate(new Date(), 'GMT+7', 'yyyyMMdd_HHmmss'))) + '.jpg';

    var blob = Utilities.newBlob(decoded, mimeType, cleanFilename);
    var file = folder.createFile(blob);
    try {
      file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    } catch(e) {}

    /*  Mengembalikan URL view langsung */
    return 'https://drive.google.com/thumbnail?id=' + file.getId() + '&sz=w1200';
  } catch (err) {
    Logger.log('Error upload foto ke Drive: ' + err);
    return base64Data; /* fallback */
  }
}

/*  ============================================================================ */
/*  4. SHEET INITIALIZERS & HEADERS */
/*  ============================================================================ */

function formatSheetHeader(sheet, headers) {
  sheet.clear();
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  var headerRange = sheet.getRange(1, 1, 1, headers.length);
  headerRange.setBackground('#047857');
  headerRange.setFontColor('#ffffff');
  headerRange.setFontWeight('bold');
  headerRange.setFontFamily('Arial');
  headerRange.setFontSize(10);
  sheet.setFrozenRows(1);
}

function initSheetKunjungan(ss) {
  var sheet = ss.getSheetByName(CONFIG.SHEET_KUNJUNGAN) || ss.insertSheet(CONFIG.SHEET_KUNJUNGAN);
  var headers = [
    "id", "judul", "kategori", "desa", "lokasi_detail",
    "lat", "lng", "tanggal", "waktu", "rombongan",
    "petugas_input", "anggaran", "progres_fisik", "status",
    "deskripsi", "tindak_lanjut", "foto", "rating_kepuasan", "disposisi", "timestamp"
  ];
  if (sheet.getLastRow() === 0) {
    formatSheetHeader(sheet, headers);
  }
}

function initSheetDesa(ss) {
  var sheet = ss.getSheetByName(CONFIG.SHEET_DESA) || ss.insertSheet(CONFIG.SHEET_DESA);
  var headers = [
    "id", "nama", "kepalaDesa", "kantorDesa", "lat", "lng",
    "luasWilayah", "jumlahPenduduk", "jumlahRW", "jumlahRT", "warna", "polygon"
  ];
  if (sheet.getLastRow() === 0) {
    formatSheetHeader(sheet, headers);
    /*  Masukkan data 9 Desa awal Cikancung */
    var defaultDesa = [
      ["cikancung", "Cikancung", "H. Agus Rustandi", "Jl. Ciluluk - Cikancung No. 12", -6.9922, 107.8275, "3.42 km²", "12.450 Jiwa", 14, 52, "#10b981", JSON.stringify([[-6.985,107.822],[-6.986,107.834],[-6.998,107.836],[-7.001,107.824],[-6.985,107.822]])],
      ["cihanyir", "Cihanyir", "H. Dudi Suhendar", "Jl. Desa Cihanyir No. 45", -7.0145, 107.8210, "4.15 km²", "9.870 Jiwa", 11, 44, "#059669", JSON.stringify([[-7.001,107.815],[-7.002,107.828],[-7.025,107.829],[-7.026,107.814],[-7.001,107.815]])],
      ["cikasungka", "Cikasungka", "Asep Rohimat", "Jl. Cisalada - Cikasungka No. 8", -6.9850, 107.8080, "3.20 km²", "11.120 Jiwa", 13, 48, "#34d399", JSON.stringify([[-6.975,107.801],[-6.976,107.816],[-6.995,107.817],[-6.994,107.802],[-6.975,107.801]])],
      ["ciluluk", "Ciluluk", "Drs. Dadang Hidayat", "Jl. Raya Ciluluk No. 88", -6.9985, 107.8140, "2.95 km²", "10.340 Jiwa", 12, 46, "#047857", JSON.stringify([[-6.990,107.808],[-6.991,107.820],[-7.008,107.821],[-7.007,107.809],[-6.990,107.808]])],
      ["hegarmanah", "Hegarmanah", "Kurniawan, S.Pd", "Jl. Hegarmanah RW 03", -7.0320, 107.8340, "5.60 km²", "8.750 Jiwa", 10, 38, "#065f46", JSON.stringify([[-7.020,107.825],[-7.021,107.845],[-7.045,107.844],[-7.044,107.826],[-7.020,107.825]])],
      ["mandalasari", "Mandalasari", "Dadan Ramdhani", "Jl. Mandalasari No. 19", -7.0220, 107.8060, "4.80 km²", "9.120 Jiwa", 11, 42, "#0d9488", JSON.stringify([[-7.010,107.798],[-7.011,107.814],[-7.034,107.815],[-7.033,107.799],[-7.010,107.798]])],
      ["mekarlaksana", "Mekarlaksana", "Iwan Kuswandi", "Jl. Desa Mekarlaksana No. 5", -7.0060, 107.8390, "3.85 km²", "10.600 Jiwa", 12, 45, "#14b8a6", JSON.stringify([[-6.998,107.831],[-6.999,107.848],[-7.015,107.847],[-7.014,107.830],[-6.998,107.831]])],
      ["srirahayu", "Srirahayu", "Yayat Hidayat", "Jl. Srirahayu No. 22", -7.0380, 107.8190, "5.10 km²", "8.900 Jiwa", 10, 40, "#0f766e", JSON.stringify([[-7.026,107.810],[-7.027,107.828],[-7.050,107.827],[-7.049,107.811],[-7.026,107.810]])],
      ["tanjunglaya", "Tanjunglaya", "Cecep Suryana", "Jl. Raya Tanjunglaya No. 101", -6.9780, 107.8240, "3.10 km²", "13.200 Jiwa", 15, 56, "#2dd4bf", JSON.stringify([[-6.968,107.816],[-6.969,107.832],[-6.988,107.833],[-6.987,107.817],[-6.968,107.816]])]
    ];
    sheet.getRange(2, 1, defaultDesa.length, defaultDesa[0].length).setValues(defaultDesa);
  }
}

function initSheetPejabat(ss) {
  var sheet = ss.getSheetByName(CONFIG.SHEET_PEJABAT) || ss.insertSheet(CONFIG.SHEET_PEJABAT);
  var headers = ["id", "level", "atasan_langsung", "jabatan", "nama", "pangkat", "bidang", "warna", "icon", "avatar", "tupoksi"];
  if (sheet.getLastRow() === 0) {
    formatSheetHeader(sheet, headers);
  }
  if (sheet.getLastRow() <= 1) {
    var defaultPejabat = [
      ["pejabat-camat", 1, "Bupati Bandung", "Camat Cikancung", "Dr. H. Aep Kurnia, M.Si", "Pembina Tk. I (IV/b)", "Pimpinan Kecamatan", "#fbbf24", "fa-crown", "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80", "Memimpin, mengoordinasikan, dan mengawasi seluruh penyelenggaraan pemerintahan umum, pembangunan, pemberdayaan, sosial budaya, dan ketertiban umum di 9 Desa Kecamatan Cikancung."],
      ["pejabat-sekmat", 2, "Camat Cikancung", "Sekretaris Kecamatan (Sekcam)", "H. Agus Salim, S.Sos., M.Si", "Pembina (IV/a)", "Kesekretariatan Kecamatan", "#10b981", "fa-building-columns", "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80", "Membantu Camat dalam pengoordinasian administrasi kesekretariatan serta membawahi langsung Kasubbag Program & Keuangan dan Kasubbag Umum & Kepegawaian."],
      ["pejabat-kasubag-prog", 2.5, "Sekretaris Kecamatan (Sekcam)", "Kasubbag Program & Keuangan", "Rian Hendrayana, S.STP", "Penata Tk. I (III/d)", "Subbagian Program & Keuangan (Kesekretariatan)", "#34d399", "fa-chart-line", "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=200&q=80", "Berada di bawah Sekcam; menyusun rencana kerja, anggaran, evaluasi pelaporan kinerja, dan pengelolaan sistem informasi Kecamatan Cikancung."],
      ["pejabat-kasubag-umum", 2.5, "Sekretaris Kecamatan (Sekcam)", "Kasubbag Umum & Kepegawaian", "Hj. Neni Suryani, S.AP", "Penata Tk. I (III/d)", "Subbagian Umum & Kepegawaian (Kesekretariatan)", "#34d399", "fa-folder-open", "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=200&q=80", "Berada di bawah Sekcam; mengelola tata naskah dinas, kearsipan, perlengkapan kantor, protokol, serta administrasi aparatur kecamatan."],
      ["pejabat-kasi-pem", 3, "Camat Cikancung", "Kepala Seksi Pemerintahan", "H. Tatang Supriatna, S.IP", "Penata Tk. I (III/d)", "Pilar Pemerintahan", "#3b82f6", "fa-landmark", "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=200&q=80", "Pembinaan tata kelola pemerintahan desa, evaluasi APBDes, pelayanan administrasi kependudukan (Adminduk), dan fasilitasi BPD."],
      ["pejabat-kasi-pemb", 3, "Camat Cikancung", "Kepala Seksi Pembangunan", "Ir. Dadan Ramdani", "Penata Tk. I (III/d)", "Pilar Pembangunan", "#f59e0b", "fa-hard-hat", "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=200&q=80", "Monitoring dan evaluasi pembangunan infrastruktur fisik desa (jalan, jembatan, drainase, TPT, Rutilahu Bedas) serta fasilitas publik."],
      ["pejabat-kasi-pm", 3, "Camat Cikancung", "Kepala Seksi Pemberdayaan Masyarakat", "Dra. Siti Masitoh", "Penata Tk. I (III/d)", "Pilar Pemberdayaan", "#10b981", "fa-seedling", "https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=200&q=80", "Pembinaan UMKM, kelompok tani/ternak, ketahanan pangan, penguatan Bumdes, Posyandu & percepatan penurunan stunting."],
      ["pejabat-kasi-sosbud", 3, "Camat Cikancung", "Kepala Seksi Sosial Budaya", "Drs. Asep Kurniawan", "Penata Tk. I (III/d)", "Pilar Sosial Budaya", "#ec4899", "fa-users", "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=200&q=80", "Koordinasi bantuan sosial, kesehatan, pendidikan, kegiatan keagamaan, pelestarian seni budaya Sunda, serta pembinaan Karang Taruna."],
      ["pejabat-kasi-trantibum", 3, "Camat Cikancung", "Kepala Seksi Trantibum", "H. Endang Suhendar, S.H", "Penata Tk. I (III/d)", "Pilar Trantibum", "#ef4444", "fa-shield-halved", "https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=200&q=80", "Penyelenggaraan ketenteraman dan ketertiban umum, pembinaan Satpol PP Kecamatan & Satlinmas 9 desa, pengawasan Perda, dan siaga bencana."]
    ];
    sheet.getRange(2, 1, defaultPejabat.length, defaultPejabat[0].length).setValues(defaultPejabat);
  }
}

function initSheetKopSurat(ss) {
  var sheet = ss.getSheetByName(CONFIG.SHEET_KOP_SURAT) || ss.insertSheet(CONFIG.SHEET_KOP_SURAT);
  var headers = ["kunci", "nilai"];
  if (sheet.getLastRow() === 0) {
    formatSheetHeader(sheet, headers);
  }
  if (sheet.getLastRow() <= 1) {
    var rows = [
      ["logoKiri", "assets/img/sikuncung-emblem.png"],
      ["logoKanan", ""],
      ["tampilkanLogoKanan", "false"],
      ["instansiInduk", "PEMERINTAH KABUPATEN BANDUNG"],
      ["namaOpd", "KECAMATAN CIKANCUNG"],
      ["alamat", "Jl. Raya Ciluluk – Cikancung No. 12, Cikancung, Kabupaten Bandung 40396"],
      ["kontak", "Telepon: (022) 7950-123 • Email: kecamatancikancung@bandungkab.go.id • Portal: SIKUNCUNG BEDAS"],
      ["nomorSuratPrefix", "090/        /Kec.Ckc/" + new Date().getFullYear()],
      ["tempatTtd", "Cikancung"],
      ["jabatanTtd", "CAMAT CIKANCUNG"],
      ["namaTtd", "Dr. H. Aep Kurnia, M.Si"],
      ["pangkatTtd", "Pembina Tk. I (IV/b)"],
      ["nipTtd", "NIP. 19720514 199803 1 004"]
    ];
    sheet.getRange(2, 1, rows.length, 2).setValues(rows);
  }
}

function initSheetMedsos(ss) {
  var sheet = ss.getSheetByName(CONFIG.SHEET_MEDSOS) || ss.insertSheet(CONFIG.SHEET_MEDSOS);
  var headers = ["kunci", "nilai"];
  if (sheet.getLastRow() === 0) {
    formatSheetHeader(sheet, headers);
  }
  if (sheet.getLastRow() <= 1) {
    var rows = [
      ["facebookUrl", "https://www.facebook.com/"],
      ["instagramHandle", "@kecamatan_cikancung"],
      ["instagramUrl", "https://www.instagram.com/"],
      ["wagName", "WAG Kecamatan Cikancung BEDAS"],
      ["wagInviteUrl", ""],
      ["hashtags", "#KecamatanCikancung #BandungBEDAS #KabupatenBandung #SIKUNCUNG"]
    ];
    sheet.getRange(2, 1, rows.length, 2).setValues(rows);
  }
}

function initSheetAspirasi(ss) {
  var sheet = ss.getSheetByName(CONFIG.SHEET_ASPIRASI) || ss.insertSheet(CONFIG.SHEET_ASPIRASI);
  var headers = ["id", "nama", "desa", "kategori", "pesan", "tanggal", "status", "timestamp"];
  if (sheet.getLastRow() === 0) {
    formatSheetHeader(sheet, headers);
    var defaultAspirasi = [
      ["ASP-001", "Ujang Suherman", "Cihanyir", "Pembangunan", "Mohon Bapak Camat meninjau perbaikan saluran drainase RW 04 Cihanyir karena rawan meluap saat hujan deras.", "12 Okt 2026", "Ditindaklanjuti", new Date().toISOString()],
      ["ASP-002", "Eneng Rohaeti", "Hegarmanah", "Pemberdayaan", "Alhamdulillah bibit kopi Arabika bantuan Pemkab Bedas tumbuh sangat subur. Hatur nuhun pembinaannya.", "10 Okt 2026", "Selesai", new Date().toISOString()]
    ];
    sheet.getRange(2, 1, defaultAspirasi.length, defaultAspirasi[0].length).setValues(defaultAspirasi);
  }
}

function initSheetUsers(ss) {
  var sheet = ss.getSheetByName(CONFIG.SHEET_USERS) || ss.insertSheet(CONFIG.SHEET_USERS);
  var headers = ["id", "username", "password", "nama", "role", "jabatan", "avatar", "status", "lastLogin"];
  if (sheet.getLastRow() === 0) {
    formatSheetHeader(sheet, headers);
    var defaultUsers = [
      ["USR-001", "admin", "admin123", "Administrator Kecamatan", "admin", "Kasubag Program & IT Kecamatan Cikancung", "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=160&q=80", "aktif", "2026-10-13 13:45 WIB"],
      ["USR-002", "pengguna", "user123", "Petugas Monev Lapangan", "pengguna", "Surveyor & Pelaksana Lapangan Cikancung", "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=160&q=80", "aktif", "2026-10-13 11:20 WIB"],
      ["USR-003", "camat", "camat123", "Dr. H. Aep Kurnia, M.Si", "camat", "Camat Cikancung (Pimpinan Eksekutif)", "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=160&q=80", "aktif", "2026-10-13 14:00 WIB"]
    ];
    sheet.getRange(2, 1, defaultUsers.length, defaultUsers[0].length).setValues(defaultUsers);
  }
}

function initSheetLogs(ss) {
  var sheet = ss.getSheetByName(CONFIG.SHEET_LOGS) || ss.insertSheet(CONFIG.SHEET_LOGS);
  var headers = ["waktu", "user", "aksi", "keterangan"];
  if (sheet.getLastRow() === 0) {
    formatSheetHeader(sheet, headers);
    var defaultLogs = [
      [Utilities.formatDate(new Date(), 'GMT+7', 'yyyy-MM-dd HH:mm') + ' WIB', "system", "INIT_DATABASE", "Database SIKUNCUNG v2.6 Bandung BEDAS terhubung ke Google Cloud."]
    ];
    sheet.getRange(2, 1, defaultLogs.length, defaultLogs[0].length).setValues(defaultLogs);
  }
}

/*  ============================================================================ */
/*  5. DATA API METHODS (READ & WRITE) */
/*  ============================================================================ */

function apiGetInitialData() {
  try {
    var ss = getDatabaseSpreadsheet();

    /*  1. Kunjungan */
    var sKunjungan = ss.getSheetByName(CONFIG.SHEET_KUNJUNGAN);
    var kunjungan = [];
    if (sKunjungan && sKunjungan.getLastRow() > 1) {
      var data = sKunjungan.getRange(2, 1, sKunjungan.getLastRow() - 1, sKunjungan.getLastColumn()).getValues();
      for (var i = 0; i < data.length; i++) {
        var row = data[i];
        kunjungan.push({
          id: String(row[0] || ''),
          judul: String(row[1] || ''),
          kategori: String(row[2] || 'pemerintahan'),
          desa: String(row[3] || ''),
          lokasi_detail: String(row[4] || ''),
          lat: parseFloat(row[5]) || -6.9922,
          lng: parseFloat(row[6]) || 107.8275,
          tanggal: row[7] instanceof Date ? Utilities.formatDate(row[7], 'GMT+7', 'yyyy-MM-dd') : String(row[7] || ''),
          waktu: String(row[8] || ''),
          rombongan: String(row[9] || ''),
          petugas_input: String(row[10] || ''),
          anggaran: Number(row[11]) || 0,
          progres_fisik: Number(row[12]) || 0,
          status: String(row[13] || 'selesai'),
          deskripsi: String(row[14] || ''),
          tindak_lanjut: String(row[15] || ''),
          foto: String(row[16] || ''),
          rating_kepuasan: Number(row[17]) || 5,
          disposisi: String(row[18] || '')
        });
      }
    }

    /*  2. Master Desa */
    var sDesa = ss.getSheetByName(CONFIG.SHEET_DESA);
    var desa = [];
    if (sDesa && sDesa.getLastRow() > 1) {
      var dData = sDesa.getRange(2, 1, sDesa.getLastRow() - 1, sDesa.getLastColumn()).getValues();
      for (var j = 0; j < dData.length; j++) {
        var dRow = dData[j];
        var poly = [];
        try { poly = JSON.parse(dRow[11]); } catch(e) {}
        desa.push({
          id: String(dRow[0] || ''),
          nama: String(dRow[1] || ''),
          kepalaDesa: String(dRow[2] || ''),
          kantorDesa: String(dRow[3] || ''),
          lat: parseFloat(dRow[4]) || -6.9922,
          lng: parseFloat(dRow[5]) || 107.8275,
          luasWilayah: String(dRow[6] || ''),
          jumlahPenduduk: String(dRow[7] || ''),
          jumlahRW: parseInt(dRow[8]) || 0,
          jumlahRT: parseInt(dRow[9]) || 0,
          warna: String(dRow[10] || '#10b981'),
          polygon: poly
        });
      }
    }

    /*  3. Aspirasi */
    var sAspirasi = ss.getSheetByName(CONFIG.SHEET_ASPIRASI);
    var aspirasi = [];
    if (sAspirasi && sAspirasi.getLastRow() > 1) {
      var aData = sAspirasi.getRange(2, 1, sAspirasi.getLastRow() - 1, sAspirasi.getLastColumn()).getValues();
      for (var k = 0; k < aData.length; k++) {
        var aRow = aData[k];
        aspirasi.push({
          id: String(aRow[0] || ''),
          nama: String(aRow[1] || ''),
          desa: String(aRow[2] || ''),
          kategori: String(aRow[3] || ''),
          pesan: String(aRow[4] || ''),
          tanggal: String(aRow[5] || ''),
          status: String(aRow[6] || 'Baru')
        });
      }
    }

    /*  4. Pengguna (masking password agar tidak pernah dikirim via API publik) */
    var sUsers = ss.getSheetByName(CONFIG.SHEET_USERS);
    var users = [];
    if (sUsers && sUsers.getLastRow() > 1) {
      var uData = sUsers.getRange(2, 1, sUsers.getLastRow() - 1, sUsers.getLastColumn()).getValues();
      for (var l = 0; l < uData.length; l++) {
        var uRow = uData[l];
        users.push({
          id: String(uRow[0] || ''),
          username: String(uRow[1] || ''),
          nama: String(uRow[3] || ''),
          role: String(uRow[4] || 'pengguna'),
          jabatan: String(uRow[5] || ''),
          avatar: String(uRow[6] || ''),
          status: String(uRow[7] || 'aktif'),
          lastLogin: String(uRow[8] || '-')
        });
      }
    }

    /*  5. Logs */
    var sLogs = ss.getSheetByName(CONFIG.SHEET_LOGS);
    var logs = [];
    if (sLogs && sLogs.getLastRow() > 1) {
      var lData = sLogs.getRange(2, 1, Math.min(sLogs.getLastRow() - 1, 50), sLogs.getLastColumn()).getValues();
      for (var m = 0; m < lData.length; m++) {
        var lRow = lData[m];
        logs.push({
          waktu: String(lRow[0] || ''),
          user: String(lRow[1] || ''),
          aksi: String(lRow[2] || ''),
          keterangan: String(lRow[3] || '')
        });
      }
    }

    /*  5b. Master Struktur Organisasi / Pejabat Struktural */
    var sPejabat = ss.getSheetByName(CONFIG.SHEET_PEJABAT);
    if (!sPejabat || sPejabat.getLastRow() <= 1) {
      initSheetPejabat(ss);
      sPejabat = ss.getSheetByName(CONFIG.SHEET_PEJABAT);
    }
    var pejabat = [];
    if (sPejabat && sPejabat.getLastRow() > 1) {
      var pCols = sPejabat.getLastColumn();
      var pData = sPejabat.getRange(2, 1, sPejabat.getLastRow() - 1, pCols).getValues();
      var hasAtasanCol = pCols >= 11;
      for (var p = 0; p < pData.length; p++) {
        var pRow = pData[p];
        if (!pRow[0] && !pRow[3]) continue;
        pejabat.push({
          id: String(pRow[0] || ('pejabat-' + p)),
          level: parseFloat(pRow[1]) || 3,
          atasan_langsung: hasAtasanCol ? String(pRow[2] || '') : '',
          jabatan: String(hasAtasanCol ? pRow[3] : pRow[2] || ''),
          nama: String(hasAtasanCol ? pRow[4] : pRow[3] || ''),
          pangkat: String(hasAtasanCol ? pRow[5] : pRow[4] || ''),
          bidang: String(hasAtasanCol ? pRow[6] : pRow[5] || ''),
          warna: String(hasAtasanCol ? pRow[7] : pRow[6] || '#10b981'),
          icon: String(hasAtasanCol ? pRow[8] : pRow[7] || 'fa-user-tie'),
          avatar: String(hasAtasanCol ? pRow[9] : pRow[8] || ''),
          tupoksi: String(hasAtasanCol ? pRow[10] : pRow[9] || '')
        });
      }
    }

    /*  5c. Master Kop Surat */
    var sKop = ss.getSheetByName(CONFIG.SHEET_KOP_SURAT);
    if (!sKop || sKop.getLastRow() <= 1) {
      initSheetKopSurat(ss);
      sKop = ss.getSheetByName(CONFIG.SHEET_KOP_SURAT);
    }
    var kopSurat = {};
    if (sKop && sKop.getLastRow() > 1) {
      var kData = sKop.getRange(2, 1, sKop.getLastRow() - 1, 2).getValues();
      for (var ki = 0; ki < kData.length; ki++) {
        var kKey = String(kData[ki][0] || '').trim();
        var kVal = kData[ki][1];
        if (kKey) {
          kopSurat[kKey] = kKey === 'tampilkanLogoKanan' ? (String(kVal).toLowerCase() === 'true') : String(kVal || '');
        }
      }
    }

    /*  5d. Master Media Sosial & WAG */
    var sMedsos = ss.getSheetByName(CONFIG.SHEET_MEDSOS);
    if (!sMedsos || sMedsos.getLastRow() <= 1) {
      initSheetMedsos(ss);
      sMedsos = ss.getSheetByName(CONFIG.SHEET_MEDSOS);
    }
    var socialConfig = {};
    if (sMedsos && sMedsos.getLastRow() > 1) {
      var mData = sMedsos.getRange(2, 1, sMedsos.getLastRow() - 1, 2).getValues();
      for (var mi = 0; mi < mData.length; mi++) {
        var mKey = String(mData[mi][0] || '').trim();
        if (mKey) socialConfig[mKey] = String(mData[mi][1] || '');
      }
    }

    return {
      success: true,
      kunjungan: kunjungan,
      desa: desa,
      pejabat: pejabat,
      kopSurat: kopSurat,
      socialConfig: socialConfig,
      aspirasi: aspirasi,
      users: users,
      logs: logs
    };
  } catch (err) {
    Logger.log('apiGetInitialData error: ' + err);
    return { success: false, error: err.toString() };
  }
}

function apiSaveKunjungan(kunjunganData) {
  try {
    if (!kunjunganData || !kunjunganData.id) {
      return { success: false, message: 'Data kunjungan tidak valid!' };
    }

    var ss = getDatabaseSpreadsheet();
    var sheet = ss.getSheetByName(CONFIG.SHEET_KUNJUNGAN);

    /*  Upload foto (tunggal atau multi-foto JSON array) ke Google Drive jika berformat Base64 */
    var fotoDriveUrl = kunjunganData.foto || '';
    if (typeof fotoDriveUrl === 'string' && fotoDriveUrl.trim().charAt(0) === '[') {
      try {
        var fotoArr = JSON.parse(fotoDriveUrl);
        if (Array.isArray(fotoArr)) {
          var uploadedList = [];
          for (var fIdx = 0; fIdx < fotoArr.length; fIdx++) {
            var itemFoto = String(fotoArr[fIdx] || '');
            if (itemFoto.indexOf('data:image') === 0) {
              itemFoto = uploadPhotoToDrive(itemFoto, 'foto_' + kunjunganData.id + '_' + (fIdx + 1));
            }
            if (itemFoto) uploadedList.push(itemFoto);
          }
          fotoDriveUrl = uploadedList.length === 1 ? uploadedList[0] : JSON.stringify(uploadedList);
          kunjunganData.foto = fotoDriveUrl;
        }
      } catch (parseErr) {
        Logger.log('Parse multi-foto error: ' + parseErr);
      }
    } else if (typeof fotoDriveUrl === 'string' && fotoDriveUrl.startsWith('data:image')) {
      fotoDriveUrl = uploadPhotoToDrive(fotoDriveUrl, 'foto_' + kunjunganData.id + '_' + new Date().getTime());
      kunjunganData.foto = fotoDriveUrl;
    }

    var rowValues = [
      kunjunganData.id,
      kunjunganData.judul || '',
      kunjunganData.kategori || 'pemerintahan',
      kunjunganData.desa || '',
      kunjunganData.lokasi_detail || '',
      parseFloat(kunjunganData.lat) || -6.9922,
      parseFloat(kunjunganData.lng) || 107.8275,
      kunjunganData.tanggal || '',
      kunjunganData.waktu || '',
      kunjunganData.rombongan || '',
      kunjunganData.petugas_input || 'Admin',
      Number(kunjunganData.anggaran) || 0,
      Number(kunjunganData.progres_fisik) || 0,
      kunjunganData.status || 'selesai',
      kunjunganData.deskripsi || '',
      kunjunganData.tindak_lanjut || '',
      fotoDriveUrl,
      Number(kunjunganData.rating_kepuasan) || 5,
      kunjunganData.disposisi || '',
      new Date().toISOString()
    ];

    /*  Cek apakah ID sudah ada (Update atau Insert) */
    var foundRow = -1;
    if (sheet.getLastRow() > 1) {
      var ids = sheet.getRange(2, 1, sheet.getLastRow() - 1, 1).getValues();
      for (var i = 0; i < ids.length; i++) {
        if (String(ids[i][0]) === String(kunjunganData.id)) {
          foundRow = i + 2;
          break;
        }
      }
    }

    if (foundRow > 0) {
      sheet.getRange(foundRow, 1, 1, rowValues.length).setValues([rowValues]);
    } else {
      sheet.appendRow(rowValues);
    }

    apiLogActivity(kunjunganData.petugas_input || 'Admin', 'INPUT_KUNJUNGAN', 'Menyimpan kegiatan: [' + kunjunganData.id + '] ' + kunjunganData.judul);

    return {
      success: true,
      visit: kunjunganData,
      photoUrl: fotoDriveUrl
    };
  } catch (err) {
    Logger.log('apiSaveKunjungan error: ' + err);
    return { success: false, error: err.toString() };
  }
}

function apiUpdateKunjungan(id, kunjunganData) {
  kunjunganData.id = id;
  return apiSaveKunjungan(kunjunganData);
}

function apiDeleteKunjungan(id) {
  try {
    var ss = getDatabaseSpreadsheet();
    var sheet = ss.getSheetByName(CONFIG.SHEET_KUNJUNGAN);
    if (!sheet || sheet.getLastRow() <= 1) return { success: true };

    var ids = sheet.getRange(2, 1, sheet.getLastRow() - 1, 1).getValues();
    for (var i = 0; i < ids.length; i++) {
      if (String(ids[i][0]) === String(id)) {
        sheet.deleteRow(i + 2);
        apiLogActivity('admin', 'HAPUS_KUNJUNGAN', 'Menghapus data kunjungan ID: ' + id);
        return { success: true };
      }
    }
    return { success: true };
  } catch (err) {
    return { success: false, error: err.toString() };
  }
}

function apiSaveAspirasi(aspirasiData) {
  try {
    var ss = getDatabaseSpreadsheet();
    var sheet = ss.getSheetByName(CONFIG.SHEET_ASPIRASI);
    var newId = aspirasiData.id || ('ASP-' + String(sheet.getLastRow()).padStart(3, '0'));

    var row = [
      newId,
      aspirasiData.nama || 'Warga',
      aspirasiData.desa || 'Cikancung',
      aspirasiData.kategori || 'Umum',
      aspirasiData.pesan || '',
      aspirasiData.tanggal || Utilities.formatDate(new Date(), 'GMT+7', 'dd MMM yyyy'),
      aspirasiData.status || 'Baru',
      new Date().toISOString()
    ];

    sheet.appendRow(row);
    apiLogActivity(aspirasiData.nama || 'Warga', 'KIRIM_ASPIRASI', 'Aspirasi warga Desa ' + aspirasiData.desa + ': ' + (aspirasiData.pesan || '').substring(0, 40));

    aspirasiData.id = newId;
    return { success: true, aspirasi: aspirasiData };
  } catch (err) {
    return { success: false, error: err.toString() };
  }
}

function apiUpdateAspirasiStatus(id, newStatus) {
  try {
    var ss = getDatabaseSpreadsheet();
    var sheet = ss.getSheetByName(CONFIG.SHEET_ASPIRASI);
    if (!sheet || sheet.getLastRow() <= 1) return { success: false };

    var ids = sheet.getRange(2, 1, sheet.getLastRow() - 1, 1).getValues();
    for (var i = 0; i < ids.length; i++) {
      if (String(ids[i][0]) === String(id)) {
        sheet.getRange(i + 2, 7).setValue(newStatus);
        apiLogActivity('admin', 'UPDATE_ASPIRASI', 'Mengubah status aspirasi ID ' + id + ' menjadi ' + newStatus);
        return { success: true };
      }
    }
    return { success: false, message: 'ID aspirasi tidak ditemukan' };
  } catch (err) {
    return { success: false, error: err.toString() };
  }
}

function apiDeleteAspirasi(id) {
  try {
    var ss = getDatabaseSpreadsheet();
    var sheet = ss.getSheetByName(CONFIG.SHEET_ASPIRASI);
    if (!sheet || sheet.getLastRow() <= 1) return { success: true };

    var ids = sheet.getRange(2, 1, sheet.getLastRow() - 1, 1).getValues();
    for (var i = 0; i < ids.length; i++) {
      if (String(ids[i][0]) === String(id)) {
        sheet.deleteRow(i + 2);
        apiLogActivity('admin', 'HAPUS_ASPIRASI', 'Menghapus aspirasi warga ID: ' + id);
        return { success: true };
      }
    }
    return { success: true };
  } catch (err) {
    return { success: false, error: err.toString() };
  }
}

function apiSaveDesa(desaList) {
  try {
    var ss = getDatabaseSpreadsheet();
    var sheet = ss.getSheetByName(CONFIG.SHEET_DESA);
    if (!sheet) return { success: false };

    if (sheet.getLastRow() > 1) {
      sheet.deleteRows(2, sheet.getLastRow() - 1);
    }

    var rows = [];
    for (var i = 0; i < desaList.length; i++) {
      var d = desaList[i];
      rows.push([
        d.id,
        d.nama,
        d.kepalaDesa || '',
        d.kantorDesa || '',
        d.lat,
        d.lng,
        d.luasWilayah || '',
        d.jumlahPenduduk || '',
        d.jumlahRW || 0,
        d.jumlahRT || 0,
        d.warna || '#10b981',
        JSON.stringify(d.polygon || [])
      ]);
    }

    if (rows.length > 0) {
      sheet.getRange(2, 1, rows.length, rows[0].length).setValues(rows);
    }
    apiLogActivity('admin', 'UPDATE_MASTER_DESA', 'Memperbarui master profil 9 Desa Cikancung');
    return { success: true };
  } catch (err) {
    return { success: false, error: err.toString() };
  }
}

function apiSavePejabat(pejabatList) {
  try {
    if (!Array.isArray(pejabatList)) return { success: false, message: 'Format daftar pejabat tidak valid' };
    var ss = getDatabaseSpreadsheet();
    var sheet = ss.getSheetByName(CONFIG.SHEET_PEJABAT) || ss.insertSheet(CONFIG.SHEET_PEJABAT);
    var headers = ["id", "level", "atasan_langsung", "jabatan", "nama", "pangkat", "bidang", "warna", "icon", "avatar", "tupoksi"];
    formatSheetHeader(sheet, headers);

    var rows = [];
    for (var i = 0; i < pejabatList.length; i++) {
      var p = pejabatList[i];
      var lvl = parseFloat(p.level) || 3;
      var atasan = p.atasan_langsung || (lvl === 1 ? 'Bupati Bandung' : (lvl === 2.5 ? 'Sekretaris Kecamatan (Sekcam)' : 'Camat Cikancung'));
      var avatarUrl = p.avatar || '';
      if (typeof avatarUrl === 'string' && avatarUrl.startsWith('data:image')) {
        avatarUrl = uploadPhotoToDrive(avatarUrl, 'pejabat_' + (p.id || i));
      }
      rows.push([
        p.id || ('pejabat-' + i),
        lvl,
        atasan,
        p.jabatan || '',
        p.nama || '',
        p.pangkat || '',
        p.bidang || '',
        p.warna || '#10b981',
        p.icon || 'fa-user-tie',
        avatarUrl,
        p.tupoksi || ''
      ]);
    }

    if (rows.length > 0) {
      sheet.getRange(2, 1, rows.length, rows[0].length).setValues(rows);
    }
    apiLogActivity('admin', 'UPDATE_STRUKTUR_ORGANISASI', 'Memperbarui Master Struktur Organisasi (' + rows.length + ' Pejabat) di Google Spreadsheet');
    return { success: true, count: rows.length };
  } catch (err) {
    return { success: false, error: err.toString() };
  }
}

function apiSaveKopSurat(kopData) {
  try {
    if (!kopData || typeof kopData !== 'object') return { success: false, message: 'Data Kop Surat tidak valid' };
    var ss = getDatabaseSpreadsheet();
    var sheet = ss.getSheetByName(CONFIG.SHEET_KOP_SURAT) || ss.insertSheet(CONFIG.SHEET_KOP_SURAT);
    formatSheetHeader(sheet, ["kunci", "nilai"]);

    var logoKiri = String(kopData.logoKiri || '');
    if (logoKiri.indexOf('data:image') === 0) {
      logoKiri = uploadPhotoToDrive(logoKiri, 'kop_logo_kiri_' + new Date().getTime());
    }
    var logoKanan = String(kopData.logoKanan || '');
    if (logoKanan.indexOf('data:image') === 0) {
      logoKanan = uploadPhotoToDrive(logoKanan, 'kop_logo_kanan_' + new Date().getTime());
    }

    var rows = [
      ["logoKiri", logoKiri],
      ["logoKanan", logoKanan],
      ["tampilkanLogoKanan", kopData.tampilkanLogoKanan ? "true" : "false"],
      ["instansiInduk", String(kopData.instansiInduk || '')],
      ["namaOpd", String(kopData.namaOpd || '')],
      ["alamat", String(kopData.alamat || '')],
      ["kontak", String(kopData.kontak || '')],
      ["nomorSuratPrefix", String(kopData.nomorSuratPrefix || '')],
      ["tempatTtd", String(kopData.tempatTtd || '')],
      ["jabatanTtd", String(kopData.jabatanTtd || '')],
      ["namaTtd", String(kopData.namaTtd || '')],
      ["pangkatTtd", String(kopData.pangkatTtd || '')],
      ["nipTtd", String(kopData.nipTtd || '')]
    ];
    sheet.getRange(2, 1, rows.length, 2).setValues(rows);
    apiLogActivity('admin', 'UPDATE_MASTER_KOP', 'Memperbarui Master Kop Surat & Logo di Google Spreadsheet');
    return { success: true, logoKiri: logoKiri, logoKanan: logoKanan };
  } catch (err) {
    return { success: false, error: err.toString() };
  }
}

function apiSaveSocialConfig(cfg) {
  try {
    if (!cfg || typeof cfg !== 'object') return { success: false, message: 'Data Medsos tidak valid' };
    var ss = getDatabaseSpreadsheet();
    var sheet = ss.getSheetByName(CONFIG.SHEET_MEDSOS) || ss.insertSheet(CONFIG.SHEET_MEDSOS);
    formatSheetHeader(sheet, ["kunci", "nilai"]);
    var rows = [
      ["facebookUrl", String(cfg.facebookUrl || '')],
      ["instagramHandle", String(cfg.instagramHandle || '')],
      ["instagramUrl", String(cfg.instagramUrl || '')],
      ["wagName", String(cfg.wagName || '')],
      ["wagInviteUrl", String(cfg.wagInviteUrl || '')],
      ["hashtags", String(cfg.hashtags || '')]
    ];
    sheet.getRange(2, 1, rows.length, 2).setValues(rows);
    apiLogActivity('admin', 'UPDATE_MASTER_MEDSOS', 'Memperbarui Master Media Sosial (FB/IG/WAG) di Google Spreadsheet');
    return { success: true };
  } catch (err) {
    return { success: false, error: err.toString() };
  }
}

function apiLoginUser(username, password) {
  try {
    var ss = getDatabaseSpreadsheet();
    var sheet = ss.getSheetByName(CONFIG.SHEET_USERS);
    if (!sheet || sheet.getLastRow() <= 1) return { success: false, message: 'Database user kosong' };

    var data = sheet.getRange(2, 1, sheet.getLastRow() - 1, sheet.getLastColumn()).getValues();
    for (var i = 0; i < data.length; i++) {
      var u = data[i];
      if (String(u[1]).toLowerCase() === String(username).toLowerCase().trim() && String(u[2]) === String(password)) {
        if (String(u[7]).toLowerCase() !== 'aktif') {
          return { success: false, message: 'Akun Anda dinonaktifkan' };
        }
        var lastLoginStr = Utilities.formatDate(new Date(), 'GMT+7', 'yyyy-MM-dd HH:mm') + ' WIB';
        sheet.getRange(i + 2, 9).setValue(lastLoginStr);
        apiLogActivity(u[1], 'LOGIN_BERHASIL', 'User ' + u[3] + ' berhasil masuk via Google Apps Script');

        return {
          success: true,
          user: {
            id: u[0],
            username: u[1],
            nama: u[3],
            role: u[4],
            jabatan: u[5],
            avatar: u[6],
            loginTime: lastLoginStr
          }
        };
      }
    }
    return { success: false, message: 'Username atau password salah!' };
  } catch (err) {
    return { success: false, error: err.toString() };
  }
}

function apiAddUser(userData) {
  try {
    var ss = getDatabaseSpreadsheet();
    var sheet = ss.getSheetByName(CONFIG.SHEET_USERS);
    if (!sheet) return { success: false, message: 'Sheet Pengguna tidak ditemukan' };

    var newId = userData.id || ('USR-' + String(sheet.getLastRow()).padStart(3, '0'));
    var username = String(userData.username || '').toLowerCase().trim();

    if (sheet.getLastRow() > 1) {
      var existing = sheet.getRange(2, 2, sheet.getLastRow() - 1, 1).getValues();
      for (var i = 0; i < existing.length; i++) {
        if (String(existing[i][0]).toLowerCase().trim() === username) {
          return { success: false, message: 'Username sudah terdaftar di Google Sheets!' };
        }
      }
    }

    var row = [
      newId,
      username,
      userData.password || '123456',
      userData.nama || username,
      userData.role || 'pengguna',
      userData.jabatan || 'Petugas Lapangan',
      userData.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=160&q=80',
      userData.status || 'aktif',
      '-'
    ];

    sheet.appendRow(row);
    apiLogActivity('admin', 'TAMBAH_PENGGUNA', 'Admin menambahkan pengguna: ' + username + ' (' + (userData.role || 'pengguna') + ')');
    userData.id = newId;
    return { success: true, user: userData };
  } catch (err) {
    return { success: false, error: err.toString() };
  }
}

function apiUpdateUser(userData) {
  try {
    var ss = getDatabaseSpreadsheet();
    var sheet = ss.getSheetByName(CONFIG.SHEET_USERS);
    if (!sheet || sheet.getLastRow() <= 1) return { success: false, message: 'Database kosong' };

    var data = sheet.getRange(2, 1, sheet.getLastRow() - 1, sheet.getLastColumn()).getValues();
    for (var i = 0; i < data.length; i++) {
      var row = data[i];
      if (String(row[0]) === String(userData.id) || String(row[1]).toLowerCase() === String(userData.username).toLowerCase().trim()) {
        var rowNum = i + 2;
        if (userData.nama) sheet.getRange(rowNum, 4).setValue(userData.nama);
        if (userData.role) sheet.getRange(rowNum, 5).setValue(userData.role);
        if (userData.jabatan) sheet.getRange(rowNum, 6).setValue(userData.jabatan);
        if (userData.avatar) sheet.getRange(rowNum, 7).setValue(userData.avatar);
        if (userData.status) sheet.getRange(rowNum, 8).setValue(userData.status);
        if (userData.password && userData.password.length >= 6) {
          sheet.getRange(rowNum, 3).setValue(userData.password);
        }
        apiLogActivity('admin', 'UPDATE_PENGGUNA', 'Admin memperbarui profil pengguna: ' + row[1]);
        return { success: true };
      }
    }
    return { success: false, message: 'Pengguna tidak ditemukan' };
  } catch (err) {
    return { success: false, error: err.toString() };
  }
}

function apiDeleteUser(userId) {
  try {
    var ss = getDatabaseSpreadsheet();
    var sheet = ss.getSheetByName(CONFIG.SHEET_USERS);
    if (!sheet || sheet.getLastRow() <= 1) return { success: true };

    var data = sheet.getRange(2, 1, sheet.getLastRow() - 1, 2).getValues();
    for (var i = 0; i < data.length; i++) {
      if (String(data[i][0]) === String(userId)) {
        if (String(data[i][1]).toLowerCase() === 'admin') {
          return { success: false, message: 'Akun Super Admin utama tidak boleh dihapus!' };
        }
        sheet.deleteRow(i + 2);
        apiLogActivity('admin', 'HAPUS_PENGGUNA', 'Admin menghapus akun pengguna ID: ' + userId);
        return { success: true };
      }
    }
    return { success: true };
  } catch (err) {
    return { success: false, error: err.toString() };
  }
}

function apiChangePassword(username, oldPassword, newPassword) {
  try {
    var ss = getDatabaseSpreadsheet();
    var sheet = ss.getSheetByName(CONFIG.SHEET_USERS);
    if (!sheet || sheet.getLastRow() <= 1) return { success: false, message: 'Database kosong' };

    var data = sheet.getRange(2, 1, sheet.getLastRow() - 1, 3).getValues();
    for (var i = 0; i < data.length; i++) {
      if (String(data[i][1]).toLowerCase() === String(username).toLowerCase().trim()) {
        if (oldPassword && String(data[i][2]) !== String(oldPassword)) {
          return { success: false, message: 'Kata sandi lama salah!' };
        }
        sheet.getRange(i + 2, 3).setValue(newPassword);
        apiLogActivity(username, 'GANTI_PASSWORD', 'Pengguna ' + username + ' berhasil memperbarui kata sandi di Google Sheets');
        return { success: true, message: 'Kata sandi berhasil diperbarui di Google Sheets!' };
      }
    }
    return { success: false, message: 'Pengguna tidak ditemukan' };
  } catch (err) {
    return { success: false, error: err.toString() };
  }
}

function apiLogActivity(user, aksi, keterangan) {
  try {
    var ss = getDatabaseSpreadsheet();
    var sheet = ss.getSheetByName(CONFIG.SHEET_LOGS);
    if (sheet) {
      var waktu = Utilities.formatDate(new Date(), 'GMT+7', 'yyyy-MM-dd HH:mm') + ' WIB';
      sheet.appendRow([waktu, user, aksi, keterangan]);
      /*  Jaga maksimal 150 baris terakhir */
      if (sheet.getLastRow() > 150) {
        sheet.deleteRow(2);
      }
    }
  } catch (e) {}
}

function apiPing() {
  try {
    var ss = getDatabaseSpreadsheet();
    var folder = getPhotoDriveFolder();
    var countRows = function(name) {
      var sh = ss.getSheetByName(name);
      return sh && sh.getLastRow() > 1 ? sh.getLastRow() - 1 : 0;
    };
    return {
      success: true,
      service: 'SIKUNCUNG Google Sheets API v2.6 BEDAS',
      status: 'online',
      spreadsheetName: ss.getName(),
      spreadsheetUrl: ss.getUrl(),
      driveFolderUrl: folder.getUrl(),
      counts: {
        kunjungan: countRows(CONFIG.SHEET_KUNJUNGAN),
        desa: countRows(CONFIG.SHEET_DESA),
        aspirasi: countRows(CONFIG.SHEET_ASPIRASI),
        users: countRows(CONFIG.SHEET_USERS),
        logs: countRows(CONFIG.SHEET_LOGS)
      },
      serverTime: Utilities.formatDate(new Date(), 'GMT+7', 'yyyy-MM-dd HH:mm:ss') + ' WIB'
    };
  } catch (err) {
    return { success: false, error: err.toString() };
  }
}

function apiBulkSyncKunjungan(list) {
  try {
    if (!Array.isArray(list) || list.length === 0) {
      return { success: false, message: 'Daftar kunjungan kosong.' };
    }
    var ss = getDatabaseSpreadsheet();
    var sheet = ss.getSheetByName(CONFIG.SHEET_KUNJUNGAN);
    if (!sheet) {
      initSheetKunjungan(ss);
      sheet = ss.getSheetByName(CONFIG.SHEET_KUNJUNGAN);
    }

    var existingIds = {};
    if (sheet.getLastRow() > 1) {
      var ids = sheet.getRange(2, 1, sheet.getLastRow() - 1, 1).getValues();
      for (var i = 0; i < ids.length; i++) {
        existingIds[String(ids[i][0])] = true;
      }
    }

    var newRows = [];
    for (var j = 0; j < list.length; j++) {
      var k = list[j];
      if (!k || !k.id || existingIds[String(k.id)]) continue;
      var fotoUrl = k.foto || '';
      if (typeof fotoUrl === 'string' && fotoUrl.startsWith('data:image')) {
        fotoUrl = uploadPhotoToDrive(fotoUrl, 'foto_' + k.id);
      }
      newRows.push([
        k.id,
        k.judul || '',
        k.kategori || 'pemerintahan',
        k.desa || '',
        k.lokasi_detail || '',
        parseFloat(k.lat) || -6.9922,
        parseFloat(k.lng) || 107.8275,
        k.tanggal || '',
        k.waktu || '',
        k.rombongan || '',
        k.petugas_input || 'Admin',
        Number(k.anggaran) || 0,
        Number(k.progres_fisik) || 0,
        k.status || 'selesai',
        k.deskripsi || '',
        k.tindak_lanjut || '',
        fotoUrl,
        Number(k.rating_kepuasan) || 5,
        k.disposisi || '',
        new Date().toISOString()
      ]);
    }

    if (newRows.length > 0) {
      sheet.getRange(sheet.getLastRow() + 1, 1, newRows.length, newRows[0].length).setValues(newRows);
      apiLogActivity('admin', 'BULK_SYNC_KUNJUNGAN', 'Sinkronisasi massal ' + newRows.length + ' data kunjungan ke Google Sheets');
    }

    return {
      success: true,
      inserted: newRows.length,
      totalInSheet: Math.max(0, sheet.getLastRow() - 1)
    };
  } catch (err) {
    return { success: false, error: err.toString() };
  }
}

/*  ============================================================================ */
/*  10. ANALITIK TRAFIK & PENGUNJUNG PORTAL GLOBAL (Traffic_Pengunjung) */
/*  ============================================================================ */

function ensureTrafficSheet(ss) {
  var sheetName = CONFIG.SHEET_TRAFFIC || "Traffic_Pengunjung";
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
    sheet.appendRow(["timestamp", "tanggal", "visitor_id", "session_id", "device", "tipe_pengunjung", "menu", "referrer"]);
    sheet.getRange(1, 1, 1, 8).setFontWeight("bold").setBackground("#064e3b").setFontColor("#ffffff");
  }
  return sheet;
}

function apiTrackTraffic(payload) {
  try {
    var ss = getDatabaseSpreadsheet();
    var sheet = ensureTrafficSheet(ss);
    var p = payload || {};
    var now = new Date();
    var todayKey = p.dateKey || Utilities.formatDate(now, "GMT+7", "yyyy-MM-dd");

    sheet.appendRow([
      now.toISOString(),
      todayKey,
      String(p.visitorId || "anon"),
      String(p.sessionId || ""),
      String(p.device || "desktop"),
      String(p.roleType || "Warga Publik"),
      String(p.menu || "gis"),
      String(p.referrer || "Akses Langsung")
    ]);

    return apiGetTrafficStats();
  } catch (err) {
    return { success: false, error: err.toString() };
  }
}

function apiGetTrafficStats() {
  try {
    var ss = getDatabaseSpreadsheet();
    var sheet = ensureTrafficSheet(ss);
    var lastRow = sheet.getLastRow();
    var todayKey = Utilities.formatDate(new Date(), "GMT+7", "yyyy-MM-dd");
    var nowMs = new Date().getTime();

    var totalVisits = 0;
    var todayVisits = 0;
    var uniqueMap = {};
    var onlineMap = {};
    var daily = {};
    var devices = { mobile: 0, desktop: 0, tablet: 0 };
    var tabs = { gis: 0, dashboard: 0, data: 0, input: 0, aspirasi: 0, profil: 0, database: 0 };
    var recentLogs = [];

    if (lastRow > 1) {
      var rows = sheet.getRange(2, 1, lastRow - 1, 8).getValues();
      totalVisits = rows.length;
      for (var i = 0; i < rows.length; i++) {
        var r = rows[i];
        var tsStr = String(r[0] || "");
        var dtKey = String(r[1] || "").slice(0, 10);
        var vid = String(r[2] || "");
        var dev = String(r[4] || "desktop").toLowerCase();
        var menu = String(r[6] || "gis").toLowerCase();

        if (vid) uniqueMap[vid] = true;
        if (dtKey) daily[dtKey] = (daily[dtKey] || 0) + 1;
        if (dtKey === todayKey) todayVisits++;

        if (devices[dev] !== undefined) devices[dev]++;
        else devices.desktop++;

        if (tabs[menu] !== undefined) tabs[menu]++;

        var parsedMs = Date.parse(tsStr);
        if (!isNaN(parsedMs) && (nowMs - parsedMs) <= 15 * 60 * 1000 && vid) {
          onlineMap[vid] = true;
        }
      }

      var startLog = Math.max(0, rows.length - 12);
      for (var j = rows.length - 1; j >= startLog; j--) {
        var lr = rows[j];
        var logDate = new Date(lr[0]);
        var waktuStr = isNaN(logDate.getTime())
          ? String(lr[1] || "")
          : Utilities.formatDate(logDate, "GMT+7", "dd MMM HH:mm") + " WIB";
        var dName = String(lr[4] || "desktop");
        recentLogs.push({
          waktu: waktuStr,
          tipe: String(lr[5] || "Warga Publik"),
          device: dName === "mobile" ? "HP Mobile" : dName === "tablet" ? "Tablet" : "Laptop/PC",
          menu: String(lr[6] || "Portal"),
          sumber: String(lr[7] || "Langsung")
        });
      }
    }

    return {
      success: true,
      stats: {
        totalVisits: totalVisits,
        todayVisits: todayVisits,
        uniqueVisitors: Object.keys(uniqueMap).length,
        onlineNow: Math.max(1, Object.keys(onlineMap).length),
        daily: daily,
        devices: devices,
        tabs: tabs,
        recentLogs: recentLogs
      }
    };
  } catch (err) {
    return { success: false, error: err.toString() };
  }
}

/*  ============================================================================ */
/*  11. STATUS PENYIMPANAN GOOGLE DRIVE (KUOTA AKUN & FOLDER DOKUMENTASI) */
/*  ============================================================================ */

function apiGetDriveStorageStatus() {
  try {
    var limitBytes = Number(DriveApp.getStorageLimit()) || 0;
    var usedBytes = Number(DriveApp.getStorageUsed()) || 0;
    var freeBytes = Math.max(0, limitBytes - usedBytes);
    var usedPercent = limitBytes > 0 ? Math.round((usedBytes / limitBytes) * 1000) / 10 : 0;

    var folder = getPhotoDriveFolder();
    var folderFileCount = 0;
    var folderUsedBytes = 0;
    var files = folder.getFiles();
    while (files.hasNext()) {
      var f = files.next();
      folderFileCount++;
      try {
        folderUsedBytes += Number(f.getSize()) || 0;
      } catch (e) {}
    }

    var ss = getDatabaseSpreadsheet();
    var statusLevel = usedPercent >= 90 ? "KRITIS" : (usedPercent >= 70 ? "PERINGATAN" : "AMAN");
    var estimatedRemainingPhotos500Kb = freeBytes > 0 ? Math.floor(freeBytes / (500 * 1024)) : 0;

    return {
      success: true,
      storage: {
        limitBytes: limitBytes,
        usedBytes: usedBytes,
        freeBytes: freeBytes,
        usedPercent: usedPercent,
        statusLevel: statusLevel,
        folderName: folder.getName(),
        folderUrl: folder.getUrl(),
        folderFileCount: folderFileCount,
        folderUsedBytes: folderUsedBytes,
        spreadsheetUrl: ss ? ss.getUrl() : "",
        estimatedRemainingPhotos500Kb: estimatedRemainingPhotos500Kb,
        checkedAt: Utilities.formatDate(new Date(), "GMT+7", "dd MMM yyyy HH:mm") + " WIB"
      }
    };
  } catch (err) {
    return { success: false, error: err.toString() };
  }
}

/*  ============================================================================ */
/*  12. POWER RESTORE KESELURUHAN & SNAPSHOT ARSIP GOOGLE DRIVE */
/*  ============================================================================ */

function apiRestoreFullBackup(payload) {
  try {
    if (!payload || typeof payload !== 'object') {
      return { success: false, message: 'Payload Power Restore tidak valid' };
    }
    var ss = getDatabaseSpreadsheet();
    var counts = { kunjungan: 0, desa: 0, pejabat: 0, aspirasi: 0 };

    /* 1. Pulihkan Kunjungan */
    if (Array.isArray(payload.kunjungan)) {
      var sKunj = ss.getSheetByName(CONFIG.SHEET_KUNJUNGAN) || ss.insertSheet(CONFIG.SHEET_KUNJUNGAN);
      var kHeaders = [
        "id", "judul", "kategori", "desa", "lokasi_detail",
        "lat", "lng", "tanggal", "waktu", "rombongan",
        "petugas_input", "anggaran", "progres_fisik", "status",
        "deskripsi", "tindak_lanjut", "foto", "rating_kepuasan", "disposisi", "timestamp"
      ];
      formatSheetHeader(sKunj, kHeaders);
      var kRows = [];
      for (var i = 0; i < payload.kunjungan.length; i++) {
        var k = payload.kunjungan[i];
        kRows.push([
          k.id || '', k.judul || '', k.kategori || 'pemerintahan', k.desa || '', k.lokasi_detail || '',
          parseFloat(k.lat) || -6.9922, parseFloat(k.lng) || 107.8275, k.tanggal || '', k.waktu || '',
          k.rombongan || '', k.petugas_input || 'Admin', Number(k.anggaran) || 0, Number(k.progres_fisik) || 0,
          k.status || 'selesai', k.deskripsi || '', k.tindak_lanjut || '', String(k.foto || ''),
          Number(k.rating_kepuasan) || 5, k.disposisi || '', new Date().toISOString()
        ]);
      }
      if (kRows.length > 0) {
        sKunj.getRange(2, 1, kRows.length, kRows[0].length).setValues(kRows);
      }
      counts.kunjungan = kRows.length;
    }

    /* 2. Pulihkan Master Desa */
    if (Array.isArray(payload.desa) && payload.desa.length > 0) {
      apiSaveDesa(payload.desa);
      counts.desa = payload.desa.length;
    }

    /* 3. Pulihkan Master Struktur Organisasi (Pejabat_Struktural) */
    if (Array.isArray(payload.pejabat) && payload.pejabat.length > 0) {
      apiSavePejabat(payload.pejabat);
      counts.pejabat = payload.pejabat.length;
    }

    /* 4. Pulihkan Master Kop Surat */
    if (payload.kopSurat && Object.keys(payload.kopSurat).length > 0) {
      apiSaveKopSurat(payload.kopSurat);
    }

    /* 5. Pulihkan Master Medsos */
    if (payload.socialConfig && Object.keys(payload.socialConfig).length > 0) {
      apiSaveSocialConfig(payload.socialConfig);
    }

    /* 6. Pulihkan Aspirasi Warga */
    if (Array.isArray(payload.aspirasi)) {
      var sAsp = ss.getSheetByName(CONFIG.SHEET_ASPIRASI) || ss.insertSheet(CONFIG.SHEET_ASPIRASI);
      formatSheetHeader(sAsp, ["id", "nama", "desa", "kategori", "pesan", "tanggal", "status", "timestamp"]);
      var aRows = [];
      for (var j = 0; j < payload.aspirasi.length; j++) {
        var a = payload.aspirasi[j];
        aRows.push([
          a.id || ('ASP-' + (j + 1)), a.nama || '', a.desa || '', a.kategori || 'Pemerintahan',
          a.pesan || '', a.tanggal || '', a.status || 'Baru', new Date().toISOString()
        ]);
      }
      if (aRows.length > 0) {
        sAsp.getRange(2, 1, aRows.length, aRows[0].length).setValues(aRows);
      }
      counts.aspirasi = aRows.length;
    }

    apiLogActivity('admin', 'POWER_RESTORE', 'Power Restore keseluruhan berhasil di Google Spreadsheet (' + counts.kunjungan + ' kunjungan, ' + counts.pejabat + ' pejabat, ' + counts.desa + ' desa, ' + counts.aspirasi + ' aduan)');
    return { success: true, counts: counts };
  } catch (err) {
    return { success: false, error: err.toString() };
  }
}

function apiCreateDriveSnapshot() {
  try {
    var ss = getDatabaseSpreadsheet();
    var folder = getPhotoDriveFolder();
    var stamp = Utilities.formatDate(new Date(), "GMT+7", "yyyyMMdd_HHmm");
    var snapName = "SNAPSHOT_SIKUNCUNG_" + stamp;
    var copiedFile = DriveApp.getFileById(ss.getId()).makeCopy(snapName, folder);
    apiLogActivity('admin', 'DRIVE_SNAPSHOT', 'Membuat arsip snapshot Google Spreadsheet di Google Drive: ' + snapName);
    return {
      success: true,
      snapshotName: snapName,
      snapshotUrl: copiedFile.getUrl()
    };
  } catch (err) {
    return { success: false, error: err.toString() };
  }
}
