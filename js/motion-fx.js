/**
 * ============================================================================
 * SIKUNCUNG v2.6 BEDAS — Interactive Motion & Modern FX Engine
 * 1. Lightweight Smart-City Particle Telemetry Canvas (#bedas-fx-canvas)
 * 2. Cursor-Following Luminous Spotlight + Subtle 3D Magnetic Tilt
 * 3. Staggered Cascade Entrance on Tab Switch & Dynamic Card Renders
 * 4. Smooth Numeric Roll-Up Counters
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
   * 1. INTERACTIVE SMART-CITY PARTICLE CONSTELLATION CANVAS
   * ======================================================================== */
  function initParticleCanvas() {
    if (prefersReduced) return;
    if (document.getElementById("bedas-fx-canvas")) return;

    const canvas = document.createElement("canvas");
    canvas.id = "bedas-fx-canvas";
    document.body.insertBefore(canvas, document.body.firstChild);

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let w = (canvas.width = window.innerWidth);
    let h = (canvas.height = window.innerHeight);
    let animId = null;
    const mouse = { x: -9999, y: -9999 };

    const count = Math.min(44, Math.max(20, Math.floor((w * h) / 38000)));
    const palette = [
      "rgba(52, 211, 153, ", // Emerald
      "rgba(251, 191, 36, ", // Bedas Gold
      "rgba(56, 189, 248, "  // Sky Cyan
    ];

    const nodes = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.42,
      vy: (Math.random() - 0.5) * 0.42,
      r: Math.random() * 1.9 + 1.0,
      color: palette[i % palette.length],
      phase: Math.random() * Math.PI * 2
    }));

    function onResize() {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
    }
    window.addEventListener("resize", onResize, { passive: true });
    window.addEventListener(
      "mousemove",
      (e) => {
        mouse.x = e.clientX;
        mouse.y = e.clientY;
      },
      { passive: true }
    );
    window.addEventListener(
      "mouseleave",
      () => {
        mouse.x = -9999;
        mouse.y = -9999;
      },
      { passive: true }
    );

    function drawFrame(t) {
      if (document.hidden) {
        animId = requestAnimationFrame(drawFrame);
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

        // Subtle repulsion/attraction halo near cursor
        const dxm = mouse.x - n.x;
        const dym = mouse.y - n.y;
        const dm = Math.hypot(dxm, dym);
        if (dm < 140 && dm > 1) {
          n.x -= (dxm / dm) * 0.25;
          n.y -= (dym / dm) * 0.25;
        }

        const pulse = 0.45 + 0.35 * Math.sin(t * 0.0018 + n.phase);
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fillStyle = n.color + pulse.toFixed(2) + ")";
        ctx.fill();

        // Connect nearby nodes
        for (let j = i + 1; j < nodes.length; j++) {
          const m = nodes[j];
          const dist = Math.hypot(n.x - m.x, n.y - m.y);
          if (dist < 135) {
            const alpha = (1 - dist / 135) * 0.16;
            ctx.beginPath();
            ctx.moveTo(n.x, n.y);
            ctx.lineTo(m.x, m.y);
            ctx.strokeStyle = "rgba(52, 211, 153, " + alpha.toFixed(3) + ")";
            ctx.lineWidth = 0.8;
            ctx.stroke();
          }
        }

        // Connect to cursor
        if (dm < 165) {
          const alpha = (1 - dm / 165) * 0.28;
          ctx.beginPath();
          ctx.moveTo(n.x, n.y);
          ctx.lineTo(mouse.x, mouse.y);
          ctx.strokeStyle = "rgba(251, 191, 36, " + alpha.toFixed(3) + ")";
          ctx.lineWidth = 0.9;
          ctx.stroke();
        }
      }

      animId = requestAnimationFrame(drawFrame);
    }

    animId = requestAnimationFrame(drawFrame);
  }

  /* ========================================================================
   * 2. CURSOR SPOTLIGHT & SUBTLE 3D TILT (DELEGATED, ZERO MEMORY LEAK)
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

    // Watch dynamic renders (org chart, pejabat cards, aspirasi feed)
    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.addedNodes && m.addedNodes.length > 0) {
          tagCards(m.target instanceof Element ? m.target : document);
        }
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });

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

        card.style.setProperty("--mx", x.toFixed(1) + "px");
        card.style.setProperty("--my", y.toFixed(1) + "px");

        if (card.matches(TILT_SELECTOR)) {
          const rx = ((y / rect.height) - 0.5) * -7.5;
          const ry = ((x / rect.width) - 0.5) * 7.5;
          card.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-3px)`;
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
   * 3. STAGGERED CASCADE ENTRANCE FOR ACTIVE TAB PANELS
   * ======================================================================== */
  function triggerTabCascade(tabId) {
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
      // Force reflow so animation replays cleanly on tab switch
      void el.offsetWidth;
      el.classList.add("fx-cascade-item");
    });

    if (tabId === "dashboard") {
      animateCounters(["#hero-kunjungan-count", "#kpi-total-kunjungan", "#kpi-bulan-ini"]);
    }
  }

  /* ========================================================================
   * 4. SMOOTH NUMERIC ROLL-UP COUNTERS
   * ======================================================================== */
  function animateCounters(selectors) {
    if (prefersReduced) return;
    selectors.forEach((sel) => {
      const el = document.querySelector(sel);
      if (!el) return;
      const raw = (el.textContent || "").trim();
      const target = parseInt(raw.replace(/[^0-9]/g, ""), 10);
      if (isNaN(target) || target <= 0) return;
      const suffix = raw.replace(/[0-9.,]/g, "");
      const duration = 680;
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
    animateCounters
  };

  function bootMotionFx() {
    if (window._sikuncungMotionBooted) return;
    window._sikuncungMotionBooted = true;
    initParticleCanvas();
    initSpotlightAndTilt();
    setTimeout(() => {
      animateCounters(["#warga-stat-kunjungan", "#warga-stat-aduan", "#warga-stat-selesai"]);
    }, 350);
  }

  if (document.readyState === "complete" || document.readyState === "interactive") {
    bootMotionFx();
  } else {
    document.addEventListener("DOMContentLoaded", bootMotionFx);
  }
})();
