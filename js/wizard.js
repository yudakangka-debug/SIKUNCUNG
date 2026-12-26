/**
 * SIKUNCUNG - Sistem Informasi Kunjungan Cikancung
 * Modul Onboarding & Setup Wizard Memulai Aplikasi
 * Tema: Bandung BEDAS
 */

let wizardCurrentStep = 1;
const TOTAL_WIZARD_STEPS = 5;

/**
 * Inisialisasi Wizard pada Load Halaman
 */
function initWizard() {
  const hasSeenWizard = localStorage.getItem("SIKUNCUNG_WIZARD_SEEN");
  const isStaffLoggedIn =
    typeof sikuncungDb !== "undefined" &&
    sikuncungDb.getCurrentUser() &&
    sikuncungDb.getCurrentUser().role !== "publik";

  // Jangan tampilkan popup wizard otomatis untuk Warga; hanya jika staf login pertama kali
  if (!hasSeenWizard && isStaffLoggedIn) {
    setTimeout(() => {
      openWizardModal();
    }, 600);
  }

  // Setup Role Cards Click di Langkah 2
  setupWizardRoleCards();

  // Setup Preference Switches di Langkah 5
  setupWizardPreferences();
}

/**
 * Buka Modal Wizard
 */
function openWizardModal() {
  const modal = document.getElementById("sikuncung-wizard-modal");
  if (!modal) return;

  wizardCurrentStep = 1;
  updateWizardStepView();
  modal.classList.add("active");
  playTone(587.33, 0.12, "triangle"); // D5 tone
}

/**
 * Tutup Modal Wizard
 */
function closeWizardModal() {
  const modal = document.getElementById("sikuncung-wizard-modal");
  if (!modal) return;

  // Cek apakah opsi "Jangan tampilkan lagi" dicentang
  const dontShowCheck = document.getElementById("wizard-dont-show-again");
  if (dontShowCheck && dontShowCheck.checked) {
    localStorage.setItem("SIKUNCUNG_WIZARD_SEEN", "true");
  }

  modal.classList.remove("active");
  playTone(440, 0.08);
}

/**
 * Pindah Langkah Wizard (Next / Prev / Jump)
 */
function wizardGoToStep(stepNumber) {
  if (stepNumber < 1 || stepNumber > TOTAL_WIZARD_STEPS) return;
  wizardCurrentStep = stepNumber;
  updateWizardStepView();
  playTone(520 + (stepNumber * 40), 0.08);
}

function wizardNextStep() {
  if (wizardCurrentStep < TOTAL_WIZARD_STEPS) {
    wizardCurrentStep++;
    updateWizardStepView();
    playTone(600 + (wizardCurrentStep * 30), 0.08);
  } else {
    // Selesai wizard
    finishWizard();
  }
}

function wizardPrevStep() {
  if (wizardCurrentStep > 1) {
    wizardCurrentStep--;
    updateWizardStepView();
    playTone(480, 0.08);
  }
}

/**
 * Perbarui Tampilan Step & Stepper UI
 */
function updateWizardStepView() {
  // Update Step Panels
  document.querySelectorAll(".wizard-step-panel").forEach((panel, idx) => {
    panel.classList.toggle("active", idx + 1 === wizardCurrentStep);
  });

  // Update Stepper Progress Bar Circles
  document.querySelectorAll(".wizard-step-item").forEach((item, idx) => {
    const stepNum = idx + 1;
    item.classList.remove("active", "completed");

    if (stepNum === wizardCurrentStep) {
      item.classList.add("active");
    } else if (stepNum < wizardCurrentStep) {
      item.classList.add("completed");
    }
  });

  // Update Nav Buttons
  const btnPrev = document.getElementById("wizard-btn-prev");
  const btnNext = document.getElementById("wizard-btn-next");
  const btnNextText = document.getElementById("wizard-btn-next-text");

  if (btnPrev) {
    btnPrev.style.visibility = wizardCurrentStep === 1 ? "hidden" : "visible";
  }

  if (btnNextText) {
    if (wizardCurrentStep === TOTAL_WIZARD_STEPS) {
      btnNextText.textContent = "🚀 Mulai Jelajah SIKUNCUNG";
    } else {
      btnNextText.textContent = "Lanjut Langkah Berikutnya →";
    }
  }
}

/**
 * Setup Interaksi Pemilihan Role di Langkah 2
 */
function setupWizardRoleCards() {
  document.querySelectorAll(".wizard-role-card").forEach(card => {
    card.addEventListener("click", () => {
      const selectedRole = card.dataset.role;

      // Update UI active card
      document.querySelectorAll(".wizard-role-card").forEach(c => c.classList.remove("selected"));
      card.classList.add("selected");

      // Terapkan ke state aplikasi utama
      if (typeof applyUserRole === "function") {
        applyUserRole(selectedRole);
      }

      playTone(680, 0.1);
      showToast(`Peran terpilih: ${card.querySelector("h4")?.textContent}`, "success");
    });
  });

  // Set initial selected card sesuai currentUserRole
  const currentRole = window.currentUserRole || "camat";
  const defaultCard = document.querySelector(`.wizard-role-card[data-role="${currentRole}"]`);
  if (defaultCard) {
    defaultCard.classList.add("selected");
  }
}

/**
 * Setup Switch Pengaturan Awal di Langkah 5
 */
function setupWizardPreferences() {
  // Toggle Tema
  const themeSwitch = document.getElementById("wizard-pref-theme");
  if (themeSwitch) {
    themeSwitch.checked = !document.body.classList.contains("light-theme"); // true jika dark
    themeSwitch.addEventListener("change", (e) => {
      if (e.target.checked) {
        document.body.classList.remove("light-theme");
      } else {
        document.body.classList.add("light-theme");
      }
    });
  }
}

/**
 * Selesai Wizard dan Luncurkan Aplikasi Penuh
 */
function finishWizard() {
  localStorage.setItem("SIKUNCUNG_WIZARD_SEEN", "true");

  // Rayakan dengan Confetti
  if (typeof confetti === "function") {
    confetti({
      particleCount: 120,
      spread: 80,
      origin: { y: 0.55 },
      colors: ["#10b981", "#fbbf24", "#3b82f6", "#ffffff"]
    });
  }

  playTone(880, 0.25, "triangle");

  closeWizardModal();
  showToast("Selamat datang di SIKUNCUNG! Aplikasi siap digunakan.", "success");

  // Bawa ke Peta GIS
  if (typeof switchTab === "function") {
    switchTab("gis");
  }
}

// Inisialisasi saat siap
function startSikuncungWizard() {
  if (window.sikuncungWizardInitialized) return;
  window.sikuncungWizardInitialized = true;
  initWizard();
}

if (document.readyState === "complete" || document.readyState === "interactive") {
  setTimeout(startSikuncungWizard, 400);
} else {
  document.addEventListener("DOMContentLoaded", startSikuncungWizard);
}
setTimeout(startSikuncungWizard, 1200);

