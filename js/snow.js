// Global persistent snowfall.
// One engine, mounted once at the app root. Three depth layers, a slow wind,
// occasional gusts, adaptive density on slow devices, and it pauses when hidden.
// It never receives pointer events (see CSS), and it respects reduced motion.

const KEY = "december:snow";
export const SNOW_LEVELS = ["off", "light", "normal", "heavy"];
const MULT = { off: 0, light: 0.45, normal: 1, heavy: 1.8 };

// Depth layers: far flakes are small, slow and faint; near flakes are big and quick.
const LAYERS = [
  { n: 70, rMin: 0.6, rMax: 1.3, vMin: 12, vMax: 24, alpha: 0.32, drift: 0.22 },
  { n: 40, rMin: 1.2, rMax: 2.3, vMin: 26, vMax: 44, alpha: 0.58, drift: 0.55 },
  { n: 14, rMin: 2.6, rMax: 3.9, vMin: 52, vMax: 78, alpha: 0.88, drift: 1.0 },
];

function rand(a, b) { return a + Math.random() * (b - a); }

export function mountSnow(canvas) {
  const ctx = canvas.getContext("2d", { alpha: true });
  const reduceMq = window.matchMedia("(prefers-reduced-motion: reduce)");

  let stored = null;
  try { stored = localStorage.getItem(KEY); } catch { /* storage unavailable */ }
  // Reduced-motion visitors start with snow off unless they explicitly pick a level.
  let preference = SNOW_LEVELS.includes(stored) ? stored : null;
  let preview = null;
  let level;
  const lowPower = navigator.connection?.saveData || navigator.hardwareConcurrency <= 2;
  const frameInterval = 1000 / (lowPower ? 20 : 30);
  const canPan = window.matchMedia("(hover: hover) and (pointer: fine)");
  let offset = 0, targetOffset = 0;
  window.addEventListener("pointermove", e => {
    if (canPan.matches && !reduceMq.matches && e.pointerType === "mouse")
      targetOffset = (e.clientX / Math.max(1, w) - 0.5) * 12;
  }, { passive: true });

  let w = 0, h = 0, dpr = 1;
  let flakes = [];
  let raf = 0;
  let last = 0;
  let t = 0;
  let gust = 0;
  let gustTimer = rand(6, 12);
  let slowFrames = 0;
  let autoScale = lowPower ? 0.65 : 1; // reduced automatically on slow devices (not persisted)

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, lowPower ? 1 : 1.5);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    rebuild();
  }

  function rebuild() {
    flakes = [];
    if (!ctx || !MULT[level]) return;
    const area = Math.max(0.3, Math.min(1.6, (w * h) / (1280 * 800)));
    LAYERS.forEach((L, i) => {
      const count = Math.round(L.n * MULT[level] * area * autoScale);
      for (let k = 0; k < count; k++) {
        flakes.push({
          layer: i,
          x: rand(0, w),
          y: rand(0, h),
          r: rand(L.rMin, L.rMax),
          v: rand(L.vMin, L.vMax),
          phase: rand(0, Math.PI * 2),
          sway: rand(0.5, 1.4),
        });
      }
    });
  }

  function step(now) {
    raf = requestAnimationFrame(step);
    const elapsed = now - (last || now);
    if (last && elapsed < frameInterval - 1) return;
    const dt = Math.min(0.1, elapsed / 1000);
    offset += (targetOffset - offset) * Math.min(1, dt * 4);
    last = now;
    t += dt;

    // Adaptive quality: if frames run long for a while, thin the snow once.
    if (elapsed > frameInterval * 1.65) { slowFrames++; } else { slowFrames = Math.max(0, slowFrames - 1); }
    if (slowFrames > 90 && autoScale > 0.5) { autoScale = 0.5; slowFrames = 0; rebuild(); }

    // Wind: a slow base breeze, plus short gusts now and then.
    gustTimer -= dt;
    if (gustTimer <= 0) { gust = rand(20, 46); gustTimer = rand(7, 16); }
    gust *= Math.pow(0.35, dt);
    const wind = Math.sin(t * 0.21) * 10 + Math.sin(t * 0.07) * 6 + gust;

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#F4F0E8";
    for (const f of flakes) {
      const L = LAYERS[f.layer];
      f.y += f.v * dt;
      f.x += (wind * L.drift + Math.sin(t * f.sway + f.phase) * 14 * L.drift) * dt;
      if (f.y > h + 8) { f.y = -8; f.x = rand(0, w); }
      if (f.x > w + 8) f.x = -8;
      if (f.x < -8) f.x = w + 8;
      ctx.globalAlpha = L.alpha;
      ctx.beginPath();
      ctx.arc(f.x + offset * L.drift, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function start() {
    if (!ctx || raf || !MULT[level] || document.hidden || document.body.classList.contains("paused")) return;
    last = 0;
    raf = requestAnimationFrame(step);
  }
  function stop() {
    cancelAnimationFrame(raf);
    raf = 0;
  }

  function apply() {
    const next = preview ?? preference ?? (reduceMq.matches ? "off" : "normal");
    if (level === next) return;
    level = next;
    document.body.dataset.snow = level;
    rebuild();
    if (!MULT[level]) {
      stop();
      ctx?.clearRect(0, 0, w, h);
    } else {
      start();
    }
    window.dispatchEvent(new CustomEvent("snowchange", { detail: level }));
  }

  function syncPlayback() {
    if (document.hidden || document.body.classList.contains("paused")) stop();
    else start();
  }
  document.addEventListener("visibilitychange", syncPlayback);
  new MutationObserver(syncPlayback).observe(document.body, { attributes: true, attributeFilter: ["class"] });
  window.addEventListener("resize", resize);
  reduceMq.addEventListener("change", () => {
    targetOffset = offset = 0;
    apply();
  });

  // Preview changes never overwrite the visitor's preference, even when
  // the main snow button is used during a snow preview.
  window.addEventListener("preview-snow", ({ detail }) => {
    if (detail !== null && !SNOW_LEVELS.includes(detail)) return;
    preview = detail;
    apply();
  });
  window.addEventListener("storage", e => {
    if (e.key !== KEY && e.key !== null) return;
    preference = SNOW_LEVELS.includes(e.newValue) ? e.newValue : null;
    apply();
  });

  function setLevel(next) {
    if (!SNOW_LEVELS.includes(next)) return;
    if (preview !== null) preview = next;
    else {
      preference = next;
      try { localStorage.setItem(KEY, next); } catch { /* keep in memory */ }
    }
    apply();
  }

  resize();
  apply();

  return {
    getLevel: () => level,
    setLevel,
    cycle() {
      const i = SNOW_LEVELS.indexOf(level);
      setLevel(SNOW_LEVELS[(i + 1) % SNOW_LEVELS.length]);
    },
  };
}
