/**
 * ============================================================================
 * SIKUNCUNG v2.6 BEDAS — SIGNATURE MOTION & INTERACTION ENGINE
 * - Flagship Opening Reveal Curtain (once per session, 800ms)
 * - Kinetic Live Telemetry Marquee Strip
 * - Gliding Magnetic Navigation Pill (#sig-nav-glider)
 * - Smart-City Constellation Canvas + Ambient Cursor Aura
 * - Holographic Foil + Cursor Spotlight + Smooth 3D Card Tilt
 * - Click Shockwave Ripple, Staggered Cascade & Numeric Roll-Up
 * ============================================================================
 */

(function () {
  const prefersReduced =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const SPOTLIGHT_SELECTOR = [
    ".kpi-card",
    ".pilar-overview-card",
    ".pejabat-profile-card",
    ".org-node-card",
    ".profil-kades-card",
    ".aspirasi-feed-item",
    ".chart-card-box",
    ".warga-simple-banner",
    ".bedas-hero-banner"
  ].join(",");

  const TILT_SELECTOR = [
    ".kpi-card",
    ".pilar-overview-card",
    ".pejabat-profile-card",
    ".org-node-card",
    ".profil-kades-card"
  ].join(",");

  /* ========================================================================
   * 1. FLAGSHIP OPENING REVEAL CURTAIN (NON-BLOCKING, ONCE PER SESSION)
   * ======================================================================== */
  function initBootCurtain() {
    if (prefersReduced) return;
    if (sessionStorage.getItem("SIKUNCUNG_SIG_BOOTED")) return;
    sessionStorage.setItem("SIKUNCUNG_SIG_BOOTED", "1");

    const curtain = document.createElement("div");
    curtain.id = "sig-boot-curtain";
    curtain.innerHTML = `
      <div class="sig-boot-ring">
        <img src="assets/img/sikuncung-emblem.png" alt="SIKUNCUNG">
      </div>
      <div class="sig-boot-title">SIKUNCUNG</div>
      <div class="sig-boot-sub">KECAMATAN CIKANCUNG &bull; BANDUNG BEDAS</div>
      <div class="sig-boot-bar"><span></span></div>
    `;
    document.body.appendChild(curtain);

    setTimeout(() => {
      curtain.classList.add("is-done");
      setTimeout(() => {
        if (curtain.parentNode) curtain.parentNode.removeChild(curtain);
      }, 720);
    }, 820);
  }

  /* ========================================================================
   * 2. KINETIC LIVE TELEMETRY MARQUEE RIBBON
   * ======================================================================== */
  function initMarqueeRibbon() {
    if (document.querySelector(".sig-marquee-strip")) return;
    const header = document.querySelector(".header-command-center");
    const navBar = document.querySelector(".nav-bar-container");
    if (!header || !navBar) return;

    const strip = document.createElement("div");
    strip.className = "sig-marquee-strip";
    const items = [
      "PORTAL DIGITAL KECAMATAN CIKANCUNG",
      "KABUPATEN BANDUNG BEDAS (BANGKIT, EDUKATIF, DINAMIS, AGAMIS, SEJAHTERA)",
      "5 PILAR PELAYANAN: PEMERINTAHAN • PEMBANGUNAN • PEMBERDAYAAN • SOSBUD • TRANTIBUM",
      "9 DESA TERINTEGRASI: CIKANCUNG • CIHANYIR • CIKASUNGKA • CILULUK • HEGARMANAH • MANDALASARI • MEKARLAKSANA • SRIRAHAYU • TANJUNGLAYA",
      "REALTIME CLOUD DATABASE TERHUBUNG GOOGLE SPREADSHEET & DRIVE"
    ];
    const htmlChunk = items
      .map((t) => `<span><span class="sig-marquee-dot"></span>${t}</span>`)
      .join("");
    strip.innerHTML = `<div class="sig-marquee-track">${htmlChunk}${htmlChunk}</div>`;
    header.insertBefore(strip, navBar);
  }

  /* ========================================================================
   * 3. GLIDING MAGNETIC NAVIGATION PILL
   * ======================================================================== */
  function updateNavGlider() {
    const nav = document.querySelector(".main-tabs-nav");
    if (!nav) return;

    let glider = document.getElementById("sig-nav-glider");
    if (!glider) {
      glider = document.createElement("div");
      glider.id = "sig-nav-glider";
      nav.insertBefore(glider, nav.firstChild);
    }

    const activeBtn = nav.querySelector(".tab-btn.active");
    if (!activeBtn || activeBtn.offsetWidth === 0) {
      glider.style.opacity = "0";
      return;
    }

    const navRect = nav.getBoundingClientRect();
    const btnRect = activeBtn.getBoundingClientRect();
    const leftOffset = btnRect.left - navRect.left - 4;

    glider.style.opacity = "1";
    glider.style.width = btnRect.width + "px";
    glider.style.transform = `translate3d(${leftOffset.toFixed(1)}px, 0, 0)`;
  }

  /* ========================================================================
   * 4. SMART-CITY PARTICLE CONSTELLATION + GLOBAL CURSOR AURA
   * ======================================================================== */
  function initParticleCanvas() {
    if (prefersReduced) return;
    if (document.getElementById("bedas-fx-canvas")) return;

    const canvas = document.createElement("canvas");
    canvas.id = "bedas-fx-canvas";
    document.body.insertBefore(canvas, document.body.firstChild);

    const aura = document.createElement("div");
    aura.id = "sig-cursor-aura";
    document.body.insertBefore(aura, canvas.nextSibling);

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let w = (canvas.width = window.innerWidth);
    let h = (canvas.height = window.innerHeight);
    const mouse = { x: -9999, y: -9999 };
    const isTouch = "ontouchstart" in window || navigator.maxTouchPoints > 0;

    const count = Math.min(52, Math.max(24, Math.floor((w * h) / 32000)));
    const palette = [
      "rgba(52, 211, 153, ",
      "rgba(253, 230, 138, ",
      "rgba(34, 211, 238, "
    ];

    const nodes = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.48,
      vy: (Math.random() - 0.5) * 0.48,
      r: Math.random() * 2.1 + 1.0,
      color: palette[i % palette.length],
      phase: Math.random() * Math.PI * 2
    }));

    window.addEventListener(
      "resize",
      () => {
        w = canvas.width = window.innerWidth;
        h = canvas.height = window.innerHeight;
        updateNavGlider();
      },
      { passive: true }
    );

    if (!isTouch) {
      window.addEventListener(
        "mousemove",
        (e) => {
          mouse.x = e.clientX;
          mouse.y = e.clientY;
          aura.style.opacity = "1";
          aura.style.left = e.clientX + "px";
          aura.style.top = e.clientY + "px";
        },
        { passive: true }
      );
      window.addEventListener(
        "mouseleave",
        () => {
          mouse.x = -9999;
          mouse.y = -9999;
          aura.style.opacity = "0";
        },
        { passive: true }
      );
    }

    function drawFrame(t) {
      if (document.hidden) {
        requestAnimationFrame(drawFrame);
        return;
      }

      ctx.clearRect(0, 0, w, h);

      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        n.x += n.vx;
        n.y += n.vy;

        if (n.x < -10) n.x = w + 10;
        else if (n.x > w + 10) n.x = -10;
        if (n.y < -10) n.y = h + 10;
        else if (n.y > h + 10) n.y = -10;

        const dxm = mouse.x - n.x;
        const dym = mouse.y - n.y;
        const dm = Math.hypot(dxm, dym);
        if (dm < 155 && dm > 1) {
          n.x -= (dxm / dm) * 0.32;
          n.y -= (dym / dm) * 0.32;
        }

        const pulse = 0.45 + 0.4 * Math.sin(t * 0.002 + n.phase);
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fillStyle = n.color + pulse.toFixed(2) + ")";
        ctx.fill();

        for (let j = i + 1; j < nodes.length; j++) {
          const m = nodes[j];
          const dist = Math.hypot(n.x - m.x, n.y - m.y);
          if (dist < 140) {
            const alpha = (1 - dist / 140) * 0.19;
            ctx.beginPath();
            ctx.moveTo(n.x, n.y);
            ctx.lineTo(m.x, m.y);
            ctx.strokeStyle = "rgba(52, 211, 153, " + alpha.toFixed(3) + ")";
            ctx.lineWidth = 0.85;
            ctx.stroke();
          }
        }

        if (dm < 175) {
          const alpha = (1 - dm / 175) * 0.34;
          ctx.beginPath();
          ctx.moveTo(n.x, n.y);
          ctx.lineTo(mouse.x, mouse.y);
          ctx.strokeStyle = "rgba(253, 230, 138, " + alpha.toFixed(3) + ")";
          ctx.lineWidth = 1.0;
          ctx.stroke();
        }
      }

      requestAnimationFrame(drawFrame);
    }

    requestAnimationFrame(drawFrame);
  }

  /* ========================================================================
   * 5. HOLOGRAPHIC FOIL + CURSOR SPOTLIGHT + 3D TILT + CLICK SHOCKWAVE
   * ======================================================================== */
  function initSpotlightAndTilt() {
    if (prefersReduced) return;
    const isTouch = "ontouchstart" in window || navigator.maxTouchPoints > 0;

    function tagCards(root) {
      (root || document).querySelectorAll(SPOTLIGHT_SELECTOR).forEach((el) => {
        if (!el.classList.contains("fx-spotlight-card")) {
          el.classList.add("fx-spotlight-card");
        }
      });
    }

    tagCards(document);

    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.addedNodes && m.addedNodes.length > 0) {
          tagCards(m.target instanceof Element ? m.target : document);
        }
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });

    // Click Shockwave Ripple on Primary Buttons
    document.addEventListener("click", (e) => {
      const btn = e.target && e.target.closest ? e.target.closest(".btn-primary-bedas, .btn-quick-add") : null;
      if (!btn) return;
      const rect = btn.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height);
      const ripple = document.createElement("span");
      ripple.className = "sig-ripple";
      ripple.style.width = size + "px";
      ripple.style.height = size + "px";
      ripple.style.left = e.clientX - rect.left - size / 2 + "px";
      ripple.style.top = e.clientY - rect.top - size / 2 + "px";
      btn.appendChild(ripple);
      setTimeout(() => ripple.remove(), 650);
    });

    if (isTouch) return;

    let activeTiltEl = null;

    document.addEventListener(
      "mousemove",
      (e) => {
        const card = e.target && e.target.closest ? e.target.closest(".fx-spotlight-card") : null;

        if (activeTiltEl && activeTiltEl !== card) {
          activeTiltEl.style.transform = "";
          activeTiltEl = null;
        }

        if (!card) return;

        const rect = card.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const px = Math.max(0, Math.min(100, (x / rect.width) * 100));

        card.style.setProperty("--mx", x.toFixed(1) + "px");
        card.style.setProperty("--my", y.toFixed(1) + "px");
        card.style.setProperty("--holo-x", px.toFixed(1) + "%");

        if (card.matches(TILT_SELECTOR)) {
          const rx = (y / rect.height - 0.5) * -9;
          const ry = (x / rect.width - 0.5) * 9;
          card.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-4px)`;
          activeTiltEl = card;
        }
      },
      { passive: true }
    );

    document.addEventListener(
      "mouseleave",
      () => {
        if (activeTiltEl) {
          activeTiltEl.style.transform = "";
          activeTiltEl = null;
        }
      },
      { passive: true }
    );
  }

  /* ========================================================================
   * 6. STAGGERED CASCADE & SMOOTH NUMERIC ROLL-UP COUNTERS
   * ======================================================================== */
  function triggerTabCascade(tabId) {
    updateNavGlider();
    if (prefersReduced) return;

    const panel = tabId
      ? document.getElementById("tab-" + tabId)
      : document.querySelector(".tab-content-panel.active");
    if (!panel) return;

    const items = panel.querySelectorAll(
      ".kpi-card, .pilar-overview-card, .chart-card-box, .table-panel-box, .profil-section-card, .org-node-card, .pejabat-profile-card, .profil-kades-card, .aspirasi-form-card, .aspirasi-feed-card, .aspirasi-feed-item"
    );

    items.forEach((el, idx) => {
      el.classList.remove("fx-cascade-item");
      el.style.setProperty("--stagger-idx", String(Math.min(idx, 12)));
      void el.offsetWidth;
      el.classList.add("fx-cascade-item");
    });

    if (tabId === "dashboard") {
      animateCounters(["#hero-kunjungan-count", "#kpi-total-kunjungan", "#kpi-bulan-ini"]);
    }
  }

  function animateCounters(selectors) {
    if (prefersReduced) return;
    selectors.forEach((sel) => {
      const el = document.querySelector(sel);
      if (!el) return;
      const raw = (el.textContent || "").trim();
      const target = parseInt(raw.replace(/[^0-9]/g, ""), 10);
      if (isNaN(target) || target <= 0) return;
      const suffix = raw.replace(/[0-9.,]/g, "");
      const duration = 740;
      const start = performance.now();

      function tick(now) {
        const progress = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - progress, 3);
        const val = Math.round(target * eased);
        el.textContent = val + suffix;
        if (progress < 1) {
          requestAnimationFrame(tick);
        } else {
          el.textContent = raw;
        }
      }
      requestAnimationFrame(tick);
    });
  }

  window.sikuncungMotion = {
    triggerTabCascade,
    animateCounters,
    updateNavGlider
  };

  function bootMotionFx() {
    if (window._sikuncungMotionBooted) return;
    window._sikuncungMotionBooted = true;
    initBootCurtain();
    initMarqueeRibbon();
    initParticleCanvas();
    initSpotlightAndTilt();
    setTimeout(() => {
      updateNavGlider();
      animateCounters(["#warga-stat-kunjungan", "#warga-stat-aduan", "#warga-stat-selesai"]);
    }, 320);
    setTimeout(updateNavGlider, 900);
  }

  if (document.readyState === "complete" || document.readyState === "interactive") {
    bootMotionFx();
  } else {
    document.addEventListener("DOMContentLoaded", bootMotionFx);
  }
})();
