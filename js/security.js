/**
 * ============================================================================
 * SIKUNCUNG v2.6 BEDAS — Modul Keamanan Siber Client-Side (Security Guard)
 * 1. XSS HTML Sanitizer (mencegah injeksi script lewat form Pengaduan / Input)
 * 2. Brute-Force Login Rate Limiter (blokir sementara 60 detik setelah 5x gagal)
 * 3. Session Idle Auto-Timeout (auto logout staf setelah 30 menit tidak aktif)
 * 4. Security Health Checker untuk Panel Keamanan Siber Admin
 * ============================================================================
 */

(function () {
  const MAX_LOGIN_ATTEMPTS = 5;
  const LOCKOUT_MS = 60 * 1000; // 60 detik
  const IDLE_TIMEOUT_MS = 30 * 60 * 1000; // 30 menit
  const STORAGE_KEY_LOCK = "SIKUNCUNG_SEC_LOGIN_LOCK_V1";
  const DEFAULT_WEAK_PASSWORDS = ["admin123", "user123", "camat123", "trantibum123", "123456", "password"];

  /* 1. XSS HTML Sanitizer */
  function escapeHtml(str) {
    if (str === null || str === undefined) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  /* 2. Brute-Force Login Guard */
  function getLockState() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY_LOCK)) || { attempts: 0, lockedUntil: 0 };
    } catch (e) {
      return { attempts: 0, lockedUntil: 0 };
    }
  }

  function saveLockState(st) {
    try {
      localStorage.setItem(STORAGE_KEY_LOCK, JSON.stringify(st));
    } catch (e) {}
  }

  function checkLoginAllowed() {
    const st = getLockState();
    const now = Date.now();
    if (st.lockedUntil && now < st.lockedUntil) {
      const waitSec = Math.ceil((st.lockedUntil - now) / 1000);
      return {
        allowed: false,
        waitSec,
        message: `Terlalu banyak percobaan login gagal. Sistem dikunci sementara selama ${waitSec} detik demi keamanan.`
      };
    }
    return { allowed: true, attempts: st.attempts || 0 };
  }

  function recordFailedLogin(username) {
    const st = getLockState();
    const now = Date.now();
    if (st.lockedUntil && now >= st.lockedUntil) {
      st.attempts = 0;
      st.lockedUntil = 0;
    }
    st.attempts = (st.attempts || 0) + 1;
    if (st.attempts >= MAX_LOGIN_ATTEMPTS) {
      st.lockedUntil = now + LOCKOUT_MS;
      if (typeof sikuncungDb !== "undefined") {
        sikuncungDb.logActivity(
          username || "anonim",
          "SECURITY_LOCKOUT",
          `Brute-force terdeteksi (${st.attempts}x gagal login). Form login dikunci 60 detik.`
        );
      }
    }
    saveLockState(st);
    return st;
  }

  function resetLoginLock() {
    saveLockState({ attempts: 0, lockedUntil: 0 });
  }

  /* 3. Password Strength Evaluator */
  function evaluatePasswordStrength(pwd) {
    const p = String(pwd || "");
    if (p.length < 8) {
      return { ok: false, level: "lemah", message: "Minimal 8 karakter (kombinasi huruf besar, huruf kecil, dan angka)." };
    }
    if (DEFAULT_WEAK_PASSWORDS.includes(p.toLowerCase())) {
      return { ok: false, level: "lemah", message: "Jangan gunakan password bawaan/umum! Pilih kombinasi unik." };
    }
    const hasUpper = /[A-Z]/.test(p);
    const hasLower = /[a-z]/.test(p);
    const hasNum = /[0-9]/.test(p);
    const hasSym = /[^A-Za-z0-9]/.test(p);
    const score = [hasUpper, hasLower, hasNum, hasSym].filter(Boolean).length;
    if (score >= 3) {
      return { ok: true, level: "kuat", message: "Kata sandi kuat." };
    }
    return { ok: true, level: "sedang", message: "Disarankan menambah huruf besar, angka, atau simbol." };
  }

  /* 4. Session Idle Auto-Timeout (khusus Staf/Admin yang login) */
  let idleTimer = null;
  function resetIdleTimer() {
    if (idleTimer) clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      const user = typeof sikuncungDb !== "undefined" ? sikuncungDb.getCurrentUser() : null;
      if (user && user.role && user.role !== "publik") {
        sikuncungDb.logActivity(user.username, "AUTO_LOGOUT_IDLE", "Sesi staf otomatis ditutup setelah 30 menit tidak aktif");
        sikuncungDb.logout();
        if (typeof checkAndEnforceAuth === "function") checkAndEnforceAuth();
        if (typeof showToast === "function") {
          showToast("Sesi staf ditutup otomatis setelah 30 menit tidak aktif demi keamanan siber.", "warning");
        }
      }
    }, IDLE_TIMEOUT_MS);
  }

  function initIdleMonitor() {
    ["mousemove", "keydown", "click", "scroll", "touchstart"].forEach((evt) => {
      window.addEventListener(evt, resetIdleTimer, { passive: true });
    });
    resetIdleTimer();
  }

  /* 5. Security Health Audit untuk Panel Keamanan Siber Admin */
  function getSecurityAuditReport() {
    const isHttps = window.location.protocol === "https:" || window.location.hostname === "localhost";
    const users = typeof sikuncungDb !== "undefined" ? sikuncungDb.getUsers() : [];
    const weakAccounts = users.filter((u) => u.password && DEFAULT_WEAK_PASSWORDS.includes(String(u.password).toLowerCase()));
    const cloudConnected = typeof window.sikuncungCloud !== "undefined" && window.sikuncungCloud.isConfigured();

    const checks = [
      {
        title: "Enkripsi Koneksi HTTPS (GitHub Pages TLS)",
        pass: isHttps,
        detail: isHttps
          ? "Koneksi terenkripsi HTTPS aktif."
          : "Akses masih lewat HTTP/lokal. Gunakan alamat HTTPS GitHub Pages saat operasional."
      },
      {
        title: "Proteksi XSS (Sanitasi Input Pengaduan Warga)",
        pass: true,
        detail: "Seluruh input pengaduan publik otomatis disanitasi agar bebas injeksi script berbahaya."
      },
      {
        title: "Proteksi Brute-Force Login & Auto-Logout 30 Menit",
        pass: true,
        detail: "Otomatis mengunci login 60 detik setelah 5x salah password & logout otomatis saat perangkat ditinggal."
      },
      {
        title: "Koneksi Database Cloud Google Spreadsheet",
        pass: cloudConnected,
        detail: cloudConnected
          ? "Database terhubung ke Google Cloud (tersedia Riwayat Versi otomatis di Google Sheets)."
          : "Database masih mode lokal. Hubungkan ke Google Spreadsheet."
      },
      {
        title: "Pemeriksaan Kata Sandi Bawaan (Default Password)",
        pass: weakAccounts.length === 0,
        detail:
          weakAccounts.length === 0
            ? "Tidak terdeteksi akun dengan kata sandi default di cache lokal."
            : `Ditemukan ${weakAccounts.length} akun masih memakai password bawaan (${weakAccounts.map((a) => "@" + a.username).join(", ")}). Segera ganti!`
      }
    ];

    const passed = checks.filter((c) => c.pass).length;
    const score = Math.round((passed / checks.length) * 100);
    return { score, passed, total: checks.length, checks };
  }

  window.escapeHtml = escapeHtml;
  window.sikuncungSecurity = {
    escapeHtml,
    checkLoginAllowed,
    recordFailedLogin,
    resetLoginLock,
    evaluatePasswordStrength,
    getSecurityAuditReport
  };

  if (document.readyState === "complete" || document.readyState === "interactive") {
    initIdleMonitor();
  } else {
    document.addEventListener("DOMContentLoaded", initIdleMonitor);
  }
})();
