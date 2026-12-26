/**
 * SIKUNCUNG - Sistem Informasi Kunjungan Cikancung
 * Database Master & Seed Data (Kecamatan Cikancung, Kabupaten Bandung)
 * Tema: Bandung BEDAS (Bangkit, Edukatif, Dinamis, Agamis, Sejahtera)
 */

// 9 Desa di Kecamatan Cikancung beserta profil spasial & demografi
const DAFTAR_DESA = [
  {
    id: "cikancung",
    nama: "Cikancung",
    kepalaDesa: "H. Agus Rustandi",
    kantorDesa: "Jl. Ciluluk - Cikancung No. 12",
    lat: -6.9922,
    lng: 107.8275,
    luasWilayah: "3.42 km²",
    jumlahPenduduk: "12.450 Jiwa",
    jumlahRW: 14,
    jumlahRT: 52,
    warna: "#10b981",
    polygon: [
      [-6.9850, 107.8220],
      [-6.9860, 107.8340],
      [-6.9980, 107.8360],
      [-7.0010, 107.8240],
      [-6.9850, 107.8220]
    ]
  },
  {
    id: "cihanyir",
    nama: "Cihanyir",
    kepalaDesa: "H. Dudi Suhendar",
    kantorDesa: "Jl. Desa Cihanyir No. 45",
    lat: -7.0145,
    lng: 107.8210,
    luasWilayah: "4.15 km²",
    jumlahPenduduk: "9.870 Jiwa",
    jumlahRW: 11,
    jumlahRT: 44,
    warna: "#059669",
    polygon: [
      [-7.0010, 107.8150],
      [-7.0020, 107.8280],
      [-7.0250, 107.8290],
      [-7.0260, 107.8140],
      [-7.0010, 107.8150]
    ]
  },
  {
    id: "cikasungka",
    nama: "Cikasungka",
    kepalaDesa: "Asep Rohimat",
    kantorDesa: "Jl. Cisalada - Cikasungka No. 8",
    lat: -6.9850,
    lng: 107.8080,
    luasWilayah: "3.20 km²",
    jumlahPenduduk: "11.120 Jiwa",
    jumlahRW: 13,
    jumlahRT: 48,
    warna: "#34d399",
    polygon: [
      [-6.9750, 107.8000],
      [-6.9760, 107.8180],
      [-6.9950, 107.8170],
      [-6.9940, 107.7990],
      [-6.9750, 107.8000]
    ]
  },
  {
    id: "ciluluk",
    nama: "Ciluluk",
    kepalaDesa: "Deden Wahyudin",
    kantorDesa: "Jl. Raya Cicalengka - Majalaya No. 88",
    lat: -6.9790,
    lng: 107.8220,
    luasWilayah: "2.85 km²",
    jumlahPenduduk: "13.800 Jiwa",
    jumlahRW: 15,
    jumlahRT: 60,
    warna: "#047857",
    polygon: [
      [-6.9680, 107.8150],
      [-6.9690, 107.8300],
      [-6.9860, 107.8290],
      [-6.9850, 107.8140],
      [-6.9680, 107.8150]
    ]
  },
  {
    id: "hegarmanah",
    nama: "Hegarmanah",
    kepalaDesa: "Iwan Setiawan, S.Pd",
    kantorDesa: "Kp. Pasir Salam RT 02/05",
    lat: -7.0280,
    lng: 107.8350,
    luasWilayah: "5.60 km²",
    jumlahPenduduk: "8.430 Jiwa",
    jumlahRW: 10,
    jumlahRT: 38,
    warna: "#065f46",
    polygon: [
      [-7.0150, 107.8260],
      [-7.0160, 107.8460],
      [-7.0420, 107.8440],
      [-7.0400, 107.8240],
      [-7.0150, 107.8260]
    ]
  },
  {
    id: "mandalasari",
    nama: "Mandalasari",
    kepalaDesa: "H. Tatang Supriatna",
    kantorDesa: "Jl. Lapang Mandalasari No. 3",
    lat: -7.0050,
    lng: 107.8420,
    luasWilayah: "3.75 km²",
    jumlahPenduduk: "10.250 Jiwa",
    jumlahRW: 12,
    jumlahRT: 46,
    warna: "#10b981",
    polygon: [
      [-6.9960, 107.8350],
      [-6.9970, 107.8520],
      [-7.0180, 107.8500],
      [-7.0170, 107.8330],
      [-6.9960, 107.8350]
    ]
  },
  {
    id: "mekarlaksana",
    nama: "Mekarlaksana",
    kepalaDesa: "Dra. Siti Masitoh",
    kantorDesa: "Kp. Bojongasih RW 03",
    lat: -6.9910,
    lng: 107.8450,
    luasWilayah: "3.10 km²",
    jumlahPenduduk: "10.950 Jiwa",
    jumlahRW: 12,
    jumlahRT: 45,
    warna: "#059669",
    polygon: [
      [-6.9820, 107.8360],
      [-6.9830, 107.8550],
      [-7.0000, 107.8540],
      [-6.9990, 107.8350],
      [-6.9820, 107.8360]
    ]
  },
  {
    id: "srirahayu",
    nama: "Srirahayu",
    kepalaDesa: "Rahmat Hidayat",
    kantorDesa: "Jl. Perkebunan Srirahayu No. 17",
    lat: -7.0180,
    lng: 107.8550,
    luasWilayah: "4.80 km²",
    jumlahPenduduk: "8.900 Jiwa",
    jumlahRW: 11,
    jumlahRT: 40,
    warna: "#34d399",
    polygon: [
      [-7.0080, 107.8480],
      [-7.0090, 107.8680],
      [-7.0320, 107.8660],
      [-7.0310, 107.8460],
      [-7.0080, 107.8480]
    ]
  },
  {
    id: "tanjunglaya",
    nama: "Tanjunglaya",
    kepalaDesa: "Endang Suherman",
    kantorDesa: "Kp. Tanjunglaya Hilir RW 02",
    lat: -6.9980,
    lng: 107.8630,
    luasWilayah: "3.90 km²",
    jumlahPenduduk: "9.320 Jiwa",
    jumlahRW: 11,
    jumlahRT: 42,
    warna: "#047857",
    polygon: [
      [-6.9870, 107.8540],
      [-6.9880, 107.8740],
      [-7.0120, 107.8730],
      [-7.0110, 107.8530],
      [-6.9870, 107.8540]
    ]
  }
];

// 5 Pilar / Kategori Kunjungan
const PILAR_KUNJUNGAN = {
  pemerintahan: {
    id: "pemerintahan",
    nama: "Pemerintahan",
    icon: "landmark",
    warna: "#3b82f6", // Blue / Sapphire Bedas
    warnaHex: "#3b82f6",
    warnaBg: "rgba(59, 130, 246, 0.15)",
    warnaBorder: "rgba(59, 130, 246, 0.4)",
    deskripsi: "Supervisi APBDes, pelayanan administrasi kependudukan, koordinasi Forkopimcam, dan pembinaan aparatur desa."
  },
  pembangunan: {
    id: "pembangunan",
    nama: "Pembangunan",
    icon: "hard-hat",
    warna: "#f59e0b", // Gold / Amber Bedas
    warnaHex: "#f59e0b",
    warnaBg: "rgba(245, 158, 11, 0.15)",
    warnaBorder: "rgba(245, 158, 11, 0.4)",
    deskripsi: "Monitoring infrastruktur fisik (jalan, jembatan, TPT, rutilahu, drainase, irigasi, dan sarana publik)."
  },
  pemberdayaan: {
    id: "pemberdayaan",
    nama: "Pemberdayaan Masyarakat",
    icon: "sprout",
    warna: "#10b981", // Emerald Bedas
    warnaHex: "#10b981",
    warnaBg: "rgba(16, 185, 129, 0.15)",
    warnaBorder: "rgba(16, 185, 129, 0.4)",
    deskripsi: "Penguatan UMKM, kelompok tani/ternak, ketahanan pangan, posyandu stunting, dan pelatihan vokasi pemuda."
  },
  sosbud: {
    id: "sosbud",
    nama: "Sosial Budaya",
    icon: "heart-handshake",
    warna: "#ec4899", // Rose / Magenta Bedas
    warnaHex: "#ec4899",
    warnaBg: "rgba(236, 72, 153, 0.15)",
    warnaBorder: "rgba(236, 72, 153, 0.4)",
    deskripsi: "Safari keagamaan, bantuan sosial bencana, pelestarian seni budaya Sunda, dan kegiatan kepemudaan."
  },
  trantibum: {
    id: "trantibum",
    nama: "Trantibum",
    icon: "shield-halved",
    warna: "#ef4444", // Crimson / Red Trantibum
    warnaHex: "#ef4444",
    warnaBg: "rgba(239, 68, 68, 0.15)",
    warnaBorder: "rgba(239, 68, 68, 0.4)",
    deskripsi: "Ketenteraman & ketertiban umum, patroli Satpol PP & Linmas, penegakan Perda, kamtibmas, dan siaga bencana."
  }
};

// Data Pengguna (Multi-User Roles)
const DAFTAR_ROLES = [
  {
    id: "camat",
    nama: "Dr. H. Aep Kurnia, M.Si",
    jabatan: "Camat Cikancung (Pimpinan Eksekutif)",
    role: "camat",
    avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=160&q=80",
    badge: "Pimpinan / Camat",
    bisaTambah: true,
    bisaEdit: true,
    bisaHapus: true,
    bisaDisposisi: true,
    keterangan: "Akses penuh monitoring eksekutif, persetujuan disposisi, arahan tindak lanjut, & laporan pimpinan."
  },
  {
    id: "admin",
    nama: "Rian Hendrayana, S.STP",
    jabatan: "Admin Kecamatan / Kasubag Program",
    role: "admin",
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=160&q=80",
    badge: "Administrator",
    bisaTambah: true,
    bisaEdit: true,
    bisaHapus: true,
    bisaDisposisi: true,
    keterangan: "Akses penuh manajemen data, verifikasi laporan lapangan, kelola master desa, dan audit sistem."
  },
  {
    id: "petugas_pembangunan",
    nama: "Ir. Dadan Ramdani",
    jabatan: "Kasi Pembangunan & Perekonomian",
    role: "petugas",
    avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=160&q=80",
    badge: "Surveyor Lapangan",
    bisaTambah: true,
    bisaEdit: true,
    bisaHapus: false,
    bisaDisposisi: false,
    keterangan: "Input kunjungan monitoring proyek fisik lapangan, upload foto progres, & update status teknis."
  },
  {
    id: "trantibum",
    nama: "Kasi Trantibum Kecamatan",
    jabatan: "Seksi Ketenteraman & Ketertiban Umum (Trantibum)",
    role: "trantibum",
    avatar: "https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=160&q=80",
    badge: "Kasi Trantibum",
    bisaTambah: true,
    bisaEdit: true,
    bisaHapus: false,
    bisaDisposisi: false,
    bisaTindakLanjut: true,
    keterangan: "Patroli ketenteraman & ketertiban umum, pembinaan Linmas, penegakan Perda, & tindak lanjut aduan."
  },
  {
    id: "kasi",
    nama: "Kepala Seksi (Kasi) Kecamatan",
    jabatan: "Kepala Seksi Kecamatan Cikancung",
    role: "kasi",
    avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=160&q=80",
    badge: "Kasi (Tindak Lanjut)",
    bisaTambah: true,
    bisaEdit: true,
    bisaHapus: false,
    bisaDisposisi: false,
    bisaTindakLanjut: true,
    keterangan: "Menindaklanjuti pengaduan warga sesuai bidang seksi serta mencatat progres kunjungan lapangan."
  },
  {
    id: "perangkat",
    nama: "Perangkat Kecamatan Cikancung",
    jabatan: "Staf / Perangkat Kecamatan Cikancung",
    role: "perangkat",
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=160&q=80",
    badge: "Perangkat Kecamatan",
    bisaTambah: false,
    bisaEdit: false,
    bisaHapus: false,
    bisaDisposisi: false,
    bisaTindakLanjut: false,
    keterangan: "Memantau peta kegiatan, dashboard capaian, dan daftar pengaduan warga (mode lihat)."
  },
  {
    id: "kades_cihanyir",
    nama: "H. Dudi Suhendar",
    jabatan: "Kepala Desa Cihanyir",
    role: "kades",
    avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=160&q=80",
    badge: "Pemerintah Desa",
    bisaTambah: true, // bisa ajukan kunjungan
    bisaEdit: false,
    bisaHapus: false,
    bisaDisposisi: false,
    keterangan: "Monitoring agenda kunjungan pimpinan di wilayah desanya & pengajuan permohonan kunjungan monev."
  },
  {
    id: "publik",
    nama: "Warga Cikancung",
    jabatan: "Masyarakat / Publik Transparansi",
    role: "publik",
    avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=160&q=80",
    badge: "Masyarakat Umum",
    bisaTambah: false,
    bisaEdit: false,
    bisaHapus: false,
    bisaDisposisi: false,
    keterangan: "Melihat transparansi kunjungan kerja, capaian pembangunan, serta mengirimkan aspirasi/usulan."
  }
];

// Data Kunjungan dikosongkan (100% bersumber dari Google Spreadsheet secara real-time)
const SEED_KUNJUNGAN = [];

// Data Pengumuman / Notifikasi Terkini
const NOTIFIKASI_TERKINI = [
  {
    id: 1,
    judul: "Instruksi Camat: Waspada Curah Hujan Tinggi",
    pesan: "Seluruh tim monitoring lapangan diminta mendata titik rawan longsor di Cihanyir, Hegarmanah & Tanjunglaya.",
    waktu: "10 menit yang lalu",
    tipe: "warning"
  },
  {
    id: 2,
    judul: "Verifikasi Lapangan Rutilahu Mandalasari Disetujui",
    pesan: "Pencairan dana tahap 2 untuk 15 unit rumah Bedas telah ditandatangani Camat Cikancung.",
    waktu: "2 jam yang lalu",
    tipe: "success"
  },
  {
    id: 3,
    judul: "Jadwal Musrenbangdes Serentak 2026 Ditetapkan",
    pesan: "Monev pra-musrenbang dilaksanakan mulai tanggal 15 Oktober di 9 desa se-Kecamatan Cikancung.",
    waktu: "Kemarin",
    tipe: "info"
  }
];

// Profil Pejabat Struktural & Struktur Organisasi Pemerintah Kecamatan Cikancung
const PROFIL_PEJABAT_KECAMATAN = [
  {
    id: "pejabat-camat",
    level: 1,
    jabatan: "Camat Cikancung",
    nama: "Dr. H. Aep Kurnia, M.Si",
    pangkat: "Pembina Tk. I (IV/b)",
    bidang: "Pimpinan Kecamatan",
    warna: "#fbbf24",
    icon: "fa-crown",
    avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80",
    tupoksi: "Memimpin, mengoordinasikan, dan mengawasi seluruh penyelenggaraan pemerintahan umum, pembangunan, pemberdayaan, sosial budaya, dan ketertiban umum di 9 Desa Kecamatan Cikancung."
  },
  {
    id: "pejabat-sekmat",
    level: 2,
    jabatan: "Sekretaris Kecamatan (Sekcam)",
    nama: "H. Agus Salim, S.Sos., M.Si",
    pangkat: "Pembina (IV/a)",
    bidang: "Kesekretariatan Kecamatan",
    warna: "#10b981",
    icon: "fa-building-columns",
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80",
    tupoksi: "Membantu Camat dalam pengoordinasian administrasi kesekretariatan serta membawahi langsung Kasubbag Program & Keuangan dan Kasubbag Umum & Kepegawaian."
  },
  {
    id: "pejabat-kasubag-prog",
    level: 2.5,
    jabatan: "Kasubbag Program & Keuangan",
    nama: "Rian Hendrayana, S.STP",
    pangkat: "Penata Tk. I (III/d)",
    bidang: "Subbagian Program & Keuangan (Kesekretariatan)",
    warna: "#34d399",
    icon: "fa-chart-line",
    avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=200&q=80",
    tupoksi: "Berada di bawah Sekcam; menyusun rencana kerja, anggaran, evaluasi pelaporan kinerja, dan pengelolaan sistem informasi Kecamatan Cikancung."
  },
  {
    id: "pejabat-kasubag-umum",
    level: 2.5,
    jabatan: "Kasubbag Umum & Kepegawaian",
    nama: "Hj. Neni Suryani, S.AP",
    pangkat: "Penata Tk. I (III/d)",
    bidang: "Subbagian Umum & Kepegawaian (Kesekretariatan)",
    warna: "#34d399",
    icon: "fa-folder-open",
    avatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=200&q=80",
    tupoksi: "Berada di bawah Sekcam; mengelola tata naskah dinas, kearsipan, perlengkapan kantor, protokol, serta administrasi aparatur kecamatan."
  },
  {
    id: "pejabat-kasi-pem",
    level: 3,
    jabatan: "Kepala Seksi Pemerintahan",
    nama: "H. Tatang Supriatna, S.IP",
    pangkat: "Penata Tk. I (III/d)",
    bidang: "Pilar Pemerintahan",
    warna: "#3b82f6",
    icon: "fa-landmark",
    avatar: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=200&q=80",
    tupoksi: "Pembinaan tata kelola pemerintahan desa, evaluasi APBDes, pelayanan administrasi kependudukan (Adminduk), dan fasilitasi BPD."
  },
  {
    id: "pejabat-kasi-pemb",
    level: 3,
    jabatan: "Kepala Seksi Pembangunan",
    nama: "Ir. Dadan Ramdani",
    pangkat: "Penata Tk. I (III/d)",
    bidang: "Pilar Pembangunan",
    warna: "#f59e0b",
    icon: "fa-hard-hat",
    avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=200&q=80",
    tupoksi: "Monitoring dan evaluasi pembangunan infrastruktur fisik desa (jalan, jembatan, drainase, TPT, Rutilahu Bedas) serta fasilitas publik."
  },
  {
    id: "pejabat-kasi-pm",
    level: 3,
    jabatan: "Kepala Seksi Pemberdayaan Masyarakat",
    nama: "Dra. Siti Masitoh",
    pangkat: "Penata Tk. I (III/d)",
    bidang: "Pilar Pemberdayaan",
    warna: "#10b981",
    icon: "fa-seedling",
    avatar: "https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=200&q=80",
    tupoksi: "Pembinaan UMKM, kelompok tani/ternak, ketahanan pangan, penguatan Bumdes, Posyandu & percepatan penurunan stunting."
  },
  {
    id: "pejabat-kasi-sosbud",
    level: 3,
    jabatan: "Kepala Seksi Sosial Budaya",
    nama: "Drs. Asep Kurniawan",
    pangkat: "Penata Tk. I (III/d)",
    bidang: "Pilar Sosial Budaya",
    warna: "#ec4899",
    icon: "fa-users",
    avatar: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=200&q=80",
    tupoksi: "Koordinasi bantuan sosial, kesehatan, pendidikan, kegiatan keagamaan, pelestarian seni budaya Sunda, serta pembinaan Karang Taruna."
  },
  {
    id: "pejabat-kasi-trantibum",
    level: 3,
    jabatan: "Kepala Seksi Trantibum",
    nama: "H. Endang Suhendar, S.H",
    pangkat: "Penata Tk. I (III/d)",
    bidang: "Pilar Trantibum",
    warna: "#ef4444",
    icon: "fa-shield-halved",
    avatar: "https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=200&q=80",
    tupoksi: "Penyelenggaraan ketenteraman dan ketertiban umum, pembinaan Satpol PP Kecamatan & Satlinmas 9 desa, pengawasan Perda, dan siaga bencana."
  }
];
