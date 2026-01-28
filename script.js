// =====================================================
// (0) FORCE START AT TOP (prevents loading mid-page)
// =====================================================
(function () {
  try {
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  } catch (e) {}

  function hardResetToTop() {
    try {
      if (location.hash) {
        history.replaceState(null, "", location.pathname + location.search);
      }
    } catch (e) {}

    try {
      window.scrollTo(0, 0);
    } catch (e) {}

    if (document.body) {
      document.body.classList.remove("is-light");
      document.body.classList.remove("is-scrolled");
    }

    // Reset theory fade vars
    try {
      document.documentElement.style.setProperty("--theoryWhite", "0");
      document.documentElement.style.setProperty("--theoryText", "0");
    } catch (e) {}
  }

  document.addEventListener("DOMContentLoaded", hardResetToTop);
  window.addEventListener("load", () => setTimeout(hardResetToTop, 0));
})();

// =====================================================
// GLOBALS / HELPERS
// =====================================================
function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}
function easeSoft(t) {
  t = clamp01(t);
  return 0.5 - 0.5 * Math.cos(Math.PI * t);
}
function remap01(v, a, b) {
  return clamp01((v - a) / (b - a));
}

function getPinnedProgress(sectionEl) {
  if (!sectionEl) return -1;
  const rect = sectionEl.getBoundingClientRect();
  const vh = window.innerHeight;
  const total = rect.height - vh;
  if (total <= 0) return -1;
  const scrolled = Math.min(Math.max(-rect.top, 0), total);
  return scrolled / total;
}

function applyRevealAbsCentered(el, amount) {
  if (!el) return;
  const t = easeSoft(amount);
  const y = (1 - t) * 18;
  const blur = (1 - t) * 1.6;
  el.style.opacity = String(t);
  el.style.transform = `translate(-50%, -50%) translateY(${y}px)`;
  el.style.filter = `blur(${blur}px)`;
}
function applyRevealCentered(el, amount) {
  if (!el) return;
  const t = easeSoft(amount);
  const y = (1 - t) * 18;
  const blur = (1 - t) * 1.6;
  el.style.opacity = String(t);
  el.style.transform = `translateY(${y}px)`;
  el.style.filter = `blur(${blur}px)`;
}
function applyRevealFlowCentered(el, amount) {
  if (!el) return;
  const t = easeSoft(amount);
  const y = (1 - t) * 18;
  const blur = (1 - t) * 1.6;
  el.style.opacity = String(t);
  el.style.transform = `translateY(calc(${y}px + var(--quote-raise)))`;
  el.style.filter = `blur(${blur}px)`;
}

function rectInflated(r, pad) {
  return {
    left: r.left - pad,
    top: r.top - pad,
    right: r.right + pad,
    bottom: r.bottom + pad,
    width: r.width + pad * 2,
    height: r.height + pad * 2,
  };
}
function pointInsideRect(x, y, r) {
  return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
}
function distToRect(x, y, r) {
  const dx = x < r.left ? r.left - x : x > r.right ? x - r.right : 0;
  const dy = y < r.top ? r.top - y : y > r.bottom ? y - r.bottom : 0;
  return Math.sqrt(dx * dx + dy * dy);
}

// =====================================================
// DOM REFS
// =====================================================
let loaderEl, loaderTextEl;
let micGateEl, micEnableBtnEl, micSkipBtnEl, micStatusEl;

let dissolveZoneEl,
  silenceSectionEl,
  chaosSectionEl,
  waterSectionEl,
  vibeGapEl,
  vibeSectionEl,
  theorySectionEl,
  timelineSectionEl;

let silenceQ1El, silenceQ2El, waterQuoteEl;
let vibeIntroEl, vibeCaptionEl;

let timelineEl, stageEl, ellipseSvg, ellipseEl, tItems = [];

// chaos blurred layer canvas
let chaosWrapEl = null;
let chaosCanvas = null;
let chaosCtx = null;

// BLUE FLASH (existing DOM element #blueFlash)
let blueFlashEl = null;
let blueFlashTimer = null;
let blueFlashActive = false;
let blueFlashRAF = 0;

let blueFlashState = {
  t0: 0,
  durIn: 850,
  durHold: 650,
  durOut: 1150,
  x0: 0,
  y0: 0,
  x1: 0,
  y1: 0,
  rot0: 0,
  rot1: 0,
  s0: 1,
  s1: 1,
  oMax: 0.14,
  c0: "#00002b",
  c1: "#0020ff",
  pulseAtEnd: false,
  pulseAmp: 0.0,
};

// EXTRA BLUE PULSE (new DOM element #bluePulse)
let bluePulseEl = null;
let bluePulseTimer = null;
let bluePulseActive = false;
let bluePulseRAF = 0;

let bluePulseState = {
  t0: 0,
  durIn: 520,
  durHold: 420,
  durOut: 900,
  x0: 0,
  y0: 0,
  x1: 0,
  y1: 0,
  rot0: 0,
  rot1: 0,
  s0: 1,
  s1: 1,
  oMax: 0.22,
  pulseAtEnd: true,
  pulseAmp: 0.22,
};

// =====================================================
// SCROLL ANCHORS
// =====================================================
let DISSOLVE_RANGE_PX = 1;
let SILENCE_START_PX = 0;
let CHAOS_START_PX = 0;
let WATER_START_PX = 0;
let VIBE_GAP_START_PX = 0;
let VIBE_START_PX = 0;
let THEORY_START_PX = 0;

// =====================================================
// p5 STATE
// =====================================================
let img = null;
let bustDots = [];
let dissolveProgress = 0;

let imgCenterX = 0;
let imgCenterY = 0;
let maxDistFromCenter = 1;

let cellSize = 4;

// bust placement
const IMAGE_AREA_SCALE = 1.04;
const TARGET_CENTER_X = 0.72;
const TARGET_CENTER_Y = 0.54;

// water
let waterDots = [];
let ripples = [];
let trailParticles = [];
let gridStep = 5;
let wasInWater = false;

// chaos pixels (generated field)
let chaosPts = [];
let chaosGrid = 12;

// cymatics
let cymDots = [];
let cymBuilt = false;

let modeA = { n: 2, m: 3, k: 1.0 };
let modeB = { n: 3, m: 5, k: 1.1 };
let modeBlend = 0;
let modeHold = 0;
let smoothMic = 0;

// mic
let mic = null;
let micEnabled = false;
let micDenied = false;
let micStarting = false;
let fft = null;

// theme
let enteredLight = false;

// =====================================================
// CYMATICS LAYOUT (BIGGER, BUT RESPECT CAPTION AREA)
// =====================================================
const CYM_CAPTION_SAFE_PX = 96;

function getCymArea() {
  const usableH = Math.max(1, height - CYM_CAPTION_SAFE_PX);
  const cx = width * 0.50;
  const cy = usableH * 0.52;
  const plateR = Math.min(width, usableH) * 0.49;
  return { cx, cy, plateR, usableH };
}

// =====================================================
// PARTICLE TUNING (RESPONSIVE CONSISTENCY)
// =====================================================
function updateParticleTuning() {
  const minSide = Math.min(window.innerWidth || 1, window.innerHeight || 1);
  const g = Math.round(minSide / 70);
  chaosGrid = Math.max(12, Math.min(18, g));

  const wStep = Math.round(minSide / 220);
  gridStep = Math.max(5, Math.min(8, wStep || 5));
}

// =====================================================
// LOADER
// =====================================================
function hideLoader() {
  if (!loaderEl) return;
  loaderEl.classList.add("is-hidden");
  loaderEl.setAttribute("aria-busy", "false");
}
function showLoaderError(msg) {
  if (loaderTextEl) loaderTextEl.textContent = msg;
}

// =====================================================
// MIC (robust start + visible status)
// =====================================================
function setMicStatus(msg) {
  if (!micStatusEl) return;
  micStatusEl.textContent = msg || "";
}

function getFriendlyMicError(err) {
  const name = (err && err.name) || "";
  if (name === "NotAllowedError" || name === "PermissionDeniedError") {
    return "MICROPHONE BLOCKED — ALLOW IT IN BROWSER SETTINGS.";
  }
  if (name === "NotFoundError" || name === "DevicesNotFoundError") {
    return "NO MICROPHONE DEVICE FOUND.";
  }
  if (name === "NotReadableError" || name === "TrackStartError") {
    return "MICROPHONE IN USE BY ANOTHER APP.";
  }
  if (name === "SecurityError") {
    return "MICROPHONE REQUIRES HTTPS / LOCALHOST.";
  }
  return "MICROPHONE FAILED TO START.";
}

// Best-effort: prompt browser permission via native getUserMedia first.
// Then connect p5.AudioIn (it uses getUserMedia internally, but this helps Safari/Chrome edge cases).
async function ensureGUMPermission() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return null;
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
    },
    video: false,
  });
  return stream;
}

async function resumeP5AudioContext() {
  try {
    await userStartAudio(); // p5 requirement: must be inside a user gesture
  } catch (e) {}
  try {
    const ctx = getAudioContext();
    if (ctx && ctx.state !== "running") await ctx.resume();
  } catch (e) {}
}

async function enableMic() {
  if (micEnabled || micDenied || micStarting) return;
  micStarting = true;
  setMicStatus("REQUESTING MICROPHONE…");

  let gumStream = null;

  try {
    // MUST happen in the click handler callstack; we call enableMic() directly from click.
    await resumeP5AudioContext();

    // Force permission prompt reliably
    gumStream = await ensureGUMPermission();
    setMicStatus("MICROPHONE ENABLED.");

    if (!mic) mic = new p5.AudioIn();

    // Some browsers need a tiny delay after permission
    await new Promise((r) => setTimeout(r, 50));

    mic.start(
      () => {
        micEnabled = true;
        micDenied = false;

        if (!fft) fft = new p5.FFT(0.82, 1024);
        fft.setInput(mic);

        setMicStatus("MICROPHONE ENABLED.");
        micStarting = false;

        // We can stop the gum stream tracks; p5 has its own stream now.
        try {
          if (gumStream) gumStream.getTracks().forEach((t) => t.stop());
        } catch (e) {}
      },
      (err) => {
        micEnabled = false;
        micDenied = true;
        micStarting = false;

        setMicStatus(getFriendlyMicError(err));
        try {
          if (gumStream) gumStream.getTracks().forEach((t) => t.stop());
        } catch (e) {}
      }
    );
  } catch (err) {
    micEnabled = false;
    micDenied = true;
    micStarting = false;
    setMicStatus(getFriendlyMicError(err));
    try {
      if (gumStream) gumStream.getTracks().forEach((t) => t.stop());
    } catch (e) {}
  }
}

function getMicAmp() {
  if (!micEnabled || !mic) return 0;

  const lvl = mic.getLevel();
  const boosted = lvl * 175;
  const compressed = 1 - Math.exp(-boosted * 1.05);
  const floor = 0.02;

  return clamp01(Math.max(0, compressed - floor) / (1 - floor));
}

function getSpectralEnergy() {
  if (!micEnabled || !fft) return { centroid: 0.25, bass: 0, mid: 0, treble: 0 };

  const spectrum = fft.analyze();
  const centroid = clamp01(fft.getCentroid() / 8000);

  const n = spectrum.length;
  const band = (a, b) => {
    const ia = Math.floor(a * n);
    const ib = Math.floor(b * n);
    let sum = 0;
    for (let i = ia; i < ib; i++) sum += spectrum[i];
    return clamp01((sum / Math.max(1, ib - ia)) / 255);
  };

  return {
    centroid,
    bass: band(0.0, 0.1),
    mid: band(0.1, 0.35),
    treble: band(0.35, 0.9),
  };
}

function closeMicGate() {
  if (micGateEl) micGateEl.classList.add("is-hidden");
  document.body.classList.remove("no-scroll");

  try {
    if (location.hash) history.replaceState(null, "", location.pathname + location.search);
  } catch (e) {}

  try {
    window.scrollTo(0, 0);
  } catch (e) {}
}

// =====================================================
// ANCHORS / SCROLL STATE
// =====================================================
function computeStoryAnchors() {
  dissolveZoneEl = document.getElementById("dissolveZone");
  silenceSectionEl = document.getElementById("silenceSection");
  chaosSectionEl = document.getElementById("chaosSection");
  waterSectionEl = document.getElementById("waterSection");
  vibeGapEl = document.querySelector(".vibe-gap");
  vibeSectionEl = document.getElementById("vibeSection");
  theorySectionEl = document.getElementById("theorySection");
  timelineSectionEl = document.getElementById("timelineSection");

  // Make silence + water last longer (feel smoother)
  try {
    if (silenceSectionEl) silenceSectionEl.style.height = "420vh";
    if (waterSectionEl) waterSectionEl.style.height = "360vh";
  } catch (e) {}

  SILENCE_START_PX = silenceSectionEl
    ? silenceSectionEl.offsetTop
    : Math.round(window.innerHeight * 2.2);

  CHAOS_START_PX = chaosSectionEl
    ? chaosSectionEl.offsetTop
    : SILENCE_START_PX + Math.round(window.innerHeight * 1.2);

  WATER_START_PX = waterSectionEl
    ? waterSectionEl.offsetTop
    : CHAOS_START_PX + Math.round(window.innerHeight * 1.2);

  VIBE_GAP_START_PX = vibeGapEl
    ? vibeGapEl.offsetTop
    : WATER_START_PX + Math.round(window.innerHeight * 1.2);

  VIBE_START_PX = vibeSectionEl
    ? vibeSectionEl.offsetTop
    : WATER_START_PX + Math.round(window.innerHeight * 1.2);

  THEORY_START_PX = theorySectionEl
    ? theorySectionEl.offsetTop
    : VIBE_START_PX + Math.round(window.innerHeight * 4.0);

  DISSOLVE_RANGE_PX = Math.max(1, SILENCE_START_PX);
}

// =====================================================
// UI: SILENCE TEXT TIMING (longer holds)
// =====================================================
function updateSilencePinned() {
  if (!silenceSectionEl) return;
  const p = getPinnedProgress(silenceSectionEl);
  if (p < 0) return;

  // Q1
  const q1In = remap01(p, 0.05, 0.14);
  const q1HoldStart = 0.14;
  const q1HoldEnd = 0.56;
  const q1Out = remap01(p, 0.56, 0.64);

  let q1 = 0;
  if (p < q1HoldStart) q1 = q1In;
  else if (p < q1HoldEnd) q1 = 1;
  else if (p < 0.64) q1 = 1 - q1Out;

  // Q2
  const q2In = remap01(p, 0.66, 0.74);
  const q2HoldStart = 0.74;
  const q2HoldEnd = 0.965;
  const q2Out = remap01(p, 0.965, 0.995);

  let q2 = 0;
  if (p < q2HoldStart) q2 = q2In;
  else if (p < q2HoldEnd) q2 = 1;
  else if (p < 0.995) q2 = 1 - q2Out;

  applyRevealAbsCentered(silenceQ1El, q1);
  applyRevealAbsCentered(silenceQ2El, q2);
}

// =====================================================
// WATER (text longer, matching vibe text feel)
// =====================================================
function getWaterEffectStrength() {
  if (!waterSectionEl) return 0;
  const p = getPinnedProgress(waterSectionEl);
  if (p < 0) return 0;

  const inS = easeSoft(remap01(p, 0.08, 0.20));
  const outS = 1 - easeSoft(remap01(p, 0.88, 0.985));
  return clamp01(Math.min(1, inS) * Math.min(1, outS));
}

function updateWaterPinnedText() {
  if (!waterSectionEl || !waterQuoteEl) return;
  const p = getPinnedProgress(waterSectionEl);
  if (p < 0) return;

  const wIn = remap01(p, 0.10, 0.22);
  const wHoldStart = 0.22;
  const wHoldEnd = 0.86;
  const wOut = remap01(p, 0.86, 0.97);

  let w = 0;
  if (p < wHoldStart) w = wIn;
  else if (p < wHoldEnd) w = 1;
  else if (p < 0.97) w = 1 - wOut;

  applyRevealFlowCentered(waterQuoteEl, w);
}

// =====================================================
// VIBE INTRO + CAPTION
// =====================================================
function updateVibePinned() {
  if (!vibeSectionEl) return;
  const p = getPinnedProgress(vibeSectionEl);
  if (p < 0) return;

  const inT = remap01(p, 0.10, 0.20);
  const holdEnd = 0.36;
  const outT = remap01(p, 0.36, 0.46);

  let introA = 0;
  if (p < 0.20) introA = inT;
  else if (p < holdEnd) introA = 1;
  else if (p < 0.46) introA = 1 - outT;

  applyRevealCentered(vibeIntroEl, introA);

  const capIn = remap01(p, 0.52, 0.62);
  const capHoldEnd = 0.86;
  const capOut = remap01(p, 0.86, 0.94);

  let capA = 0;
  if (p < 0.62) capA = capIn;
  else if (p < capHoldEnd) capA = 1;
  else if (p < 0.94) capA = 1 - capOut;

  if (vibeCaptionEl) {
    const t = easeSoft(capA);
    const blur = (1 - t) * 1.2;
    vibeCaptionEl.style.opacity = String(t);
    vibeCaptionEl.style.filter = `blur(${blur}px)`;
    vibeCaptionEl.style.transform = `translateX(-50%) translateY(${(1 - t) * 10}px)`;
  }
}

// =====================================================
// THEORY FADE (SLOWER / more scroll)
// =====================================================
function updateTheoryFadeAndTheme() {
  if (!vibeSectionEl) return;

  const p = getPinnedProgress(vibeSectionEl);
  if (p < 0) return;

  // Slower, more gentle transition into white
  const TRANSITION_START = 0.82;
  const TRANSITION_END = 0.99;
  const totalSpan = TRANSITION_END - TRANSITION_START;

  const whiteEnd = TRANSITION_START + totalSpan * 0.62;
  const textStart = whiteEnd;
  const textEnd = TRANSITION_END;

  const whiteT = easeSoft(remap01(p, TRANSITION_START, whiteEnd));
  const textT = easeSoft(remap01(p, textStart, textEnd));

  try {
    document.documentElement.style.setProperty("--theoryWhite", String(whiteT));
    document.documentElement.style.setProperty("--theoryText", String(textT));
  } catch (e) {}

  if (!enteredLight && whiteT > 0.02) {
    enteredLight = true;
    document.body.classList.add("is-light");
  }
  if (enteredLight && whiteT < 0.01) {
    enteredLight = false;
    document.body.classList.remove("is-light");
  }
}

// =====================================================
// UI STATES
// =====================================================
function updateUIStates() {
  const y = window.scrollY || 0;

  if (y > 10) document.body.classList.add("is-scrolled");
  else document.body.classList.remove("is-scrolled");

  dissolveProgress = clamp01(y / DISSOLVE_RANGE_PX);

  updateSilencePinned();
  updateWaterPinnedText();
  updateVibePinned();
  updateTheoryFadeAndTheme();
  updateTimelineByPinnedScroll();

  enforceBlueFlashVisibility();
  enforceBluePulseVisibility();
}

function setupScroll() {
  computeStoryAnchors();
  updateUIStates();

  window.addEventListener("scroll", updateUIStates, { passive: true });

  window.addEventListener("resize", () => {
    updateParticleTuning();
    computeStoryAnchors();
    updateUIStates();
    if (img) buildBustDots();
    buildChaosField();
    buildWaterDotsField();
    buildCymaticsDots();
    computeTimelineAnchorsRobust();
    resizeChaosCanvas();
  });

  window.addEventListener("orientationchange", () => {
    setTimeout(() => {
      updateParticleTuning();
      computeStoryAnchors();
      updateUIStates();
      if (img) buildBustDots();
      buildChaosField();
      buildWaterDotsField();
      buildCymaticsDots();
      computeTimelineAnchorsRobust();
      resizeChaosCanvas();
    }, 250);
  });
}

// =====================================================
// IMAGE LOAD
// =====================================================
function loadBustImage() {
  loadImage(
    "images/busta_helen.png",
    (loadedImg) => {
      img = loadedImg;

      updateParticleTuning();
      buildBustDots();
      buildChaosField();
      buildWaterDotsField();
      buildCymaticsDots();
      cymBuilt = true;

      requestAnimationFrame(() => hideLoader());

      // timeline anchors after fonts settle
      try {
        if (document.fonts && document.fonts.ready) {
          document.fonts.ready.then(() => {
            computeTimelineAnchorsRobust();
          });
        }
      } catch (e) {}
    },
    () => {
      showLoaderError("FAILED TO LOAD IMAGE");
      console.error("Image failed to load: images/busta_helen.png");
    }
  );
}

// =====================================================
// TIMELINE (ellipse anchors + your line lengths)
// =====================================================
let timelineFlipped = true;

function setupTimeline() {
  timelineEl = document.getElementById("timeline");
  if (!timelineEl) return;

  stageEl = timelineEl.querySelector(".timeline__stage");
  ellipseSvg = timelineEl.querySelector(".timeline__ellipse");
  ellipseEl = timelineEl.querySelector(".timeline__ellipse ellipse");
  tItems = Array.from(timelineEl.querySelectorAll(".timeline__item"));

  // positions stay
  const xPercents = [0.14, 0.36, 0.62, 0.88];

  // YOUR REQUEST:
  // t1 shortest (lowest), t2 biggest (highest), t3 a bit shorter than t2 (still higher than t1), t4 same as t1
  const lineLens = [280, 460, 380, 280];

  tItems.forEach((it, i) => {
    it.style.setProperty("--x", `${xPercents[i] * 100}%`);
    it.style.setProperty("--lineLen", `${lineLens[i]}px`);
    it.style.setProperty("--lineProg", "0");
    it.style.setProperty("--labelOpacity", "0");
  });

  // flip ellipse visually (kept from your original code)
  if (ellipseSvg) {
    ellipseSvg.style.transform = "translateX(-50%) scaleX(-1)";
    ellipseSvg.style.transformOrigin = "50% 50%";
  }
  if (ellipseEl) ellipseEl.style.strokeDashoffset = "3000";

  computeTimelineAnchorsRobust();
  installTimelineObservers();
}

function installTimelineObservers() {
  if (!stageEl) return;

  try {
    const ro = new ResizeObserver(() => {
      computeTimelineAnchorsRobust();
    });
    ro.observe(stageEl);
  } catch (e) {}

  setTimeout(computeTimelineAnchorsRobust, 150);
  setTimeout(computeTimelineAnchorsRobust, 450);
}

function computeTimelineAnchorsRobust() {
  if (!stageEl || !ellipseSvg || !tItems || tItems.length === 0) return;

  const stageRect = stageEl.getBoundingClientRect();
  const svgRect = ellipseSvg.getBoundingClientRect();

  // SVG viewBox parameters
  const vbW = 1000;
  const vbH = 360;
  const cx0 = 500;
  const cy0 = 180;
  const rx = 460;
  const ry = 150;

  tItems.forEach((it) => {
    const xPercent = parseFloat(getComputedStyle(it).getPropertyValue("--x")) / 100;
    const clientX = stageRect.left + xPercent * stageRect.width;

    // map clientX into svg (0..1)
    let nx = (clientX - svgRect.left) / Math.max(1, svgRect.width);
    nx = clamp01(nx);

    let xSvg = nx * vbW;
    if (timelineFlipped) xSvg = vbW - xSvg;

    // ellipse intersection (lower half)
    const dx = (xSvg - cx0) / rx;
    const inside = 1 - dx * dx;

    let ySvg;
    if (inside <= 0) ySvg = cy0 + ry;
    else ySvg = cy0 + ry * Math.sqrt(inside);

    const ny = ySvg / vbH;
    const clientY = svgRect.top + ny * svgRect.height;

    // anchorBottom measured from stage bottom so the line truly starts on the ellipse
    const anchorBottom = stageRect.bottom - clientY;
    it.style.setProperty("--anchorBottom", `${Math.max(0, anchorBottom)}px`);
  });
}

function updateTimelineByPinnedScroll() {
  if (!timelineSectionEl || !timelineEl || !ellipseEl || tItems.length === 0) return;

  const p = getPinnedProgress(timelineSectionEl);
  if (p < 0) return;

  timelineEl.classList.add("is-on");

  const eP = clamp01(p / 0.22);
  ellipseEl.style.strokeDashoffset = String(3000 * (1 - eP));

  const itemBlock = 0.17;
  const start0 = 0.26;

  tItems.forEach((it, idx) => {
    const start = start0 + idx * itemBlock;
    const t = clamp01((p - start) / itemBlock);

    const linePhase = 0.65;
    const lineProg = clamp01(t / linePhase);
    const textProg = clamp01((t - linePhase) / (1 - linePhase));

    it.style.setProperty("--lineProg", String(lineProg));
    it.style.setProperty("--labelOpacity", String(textProg));
  });
}

// =====================================================
// PERIODS (accordion)
// =====================================================
function setupPeriods() {
  const items = Array.from(document.querySelectorAll(".js-period"));
  if (items.length === 0) return;

  const toggle = (el) => {
    const isOpen = el.classList.contains("is-open");
    items.forEach((i) => i.classList.remove("is-open"));
    if (!isOpen) el.classList.add("is-open");
  };

  items.forEach((el) => {
    const bar = el.querySelector(".period__bar");
    if (bar) {
      bar.style.cursor = "pointer";
      bar.addEventListener("click", () => toggle(el));
    }
  });
}

// =====================================================
// CHAOS BLURRED CANVAS (DOM CANVAS IN #chaosWrap)
// =====================================================
function setupChaosCanvas() {
  chaosWrapEl = document.getElementById("chaosWrap");
  if (!chaosWrapEl) return;

  chaosWrapEl.style.zIndex = "0";
  chaosWrapEl.style.pointerEvents = "none";

  chaosCanvas = document.createElement("canvas");
  chaosCanvas.setAttribute("aria-hidden", "true");
  chaosCanvas.style.width = "100%";
  chaosCanvas.style.height = "100%";
  chaosCanvas.style.display = "block";
  chaosCanvas.style.pointerEvents = "none";

  chaosWrapEl.innerHTML = "";
  chaosWrapEl.appendChild(chaosCanvas);

  chaosCtx = chaosCanvas.getContext("2d", { alpha: true, desynchronized: true });
  resizeChaosCanvas();
}

function resizeChaosCanvas() {
  if (!chaosCanvas) return;

  const dpr = 1;
  const w = Math.max(1, Math.floor(window.innerWidth * dpr));
  const h = Math.max(1, Math.floor(window.innerHeight * dpr));

  if (chaosCanvas.width !== w) chaosCanvas.width = w;
  if (chaosCanvas.height !== h) chaosCanvas.height = h;
}

// =====================================================
// BLUE FLASH
// =====================================================
function setupBlueFlashLayer() {
  blueFlashEl = document.getElementById("blueFlash");
  if (!blueFlashEl) return;

  blueFlashEl.style.animation = "none";
  blueFlashEl.style.opacity = "0";
  blueFlashEl.style.background = "transparent";

  scheduleNextBlueFlash();
}

function isInDarkModeVisual() {
  if (!document.body) return true;
  if (document.body.classList.contains("is-light")) return false;

  const tw = parseFloat(
    getComputedStyle(document.documentElement).getPropertyValue("--theoryWhite") || "0"
  );
  if (tw > 0.02) return false;

  return true;
}

function enforceBlueFlashVisibility() {
  if (!blueFlashEl) return;

  if (!isInDarkModeVisual() && !blueFlashActive) {
    blueFlashEl.style.opacity = "0";
    blueFlashEl.style.background = "transparent";
  }

  if (!isInDarkModeVisual() && blueFlashActive) {
    blueFlashActive = false;
    try {
      cancelAnimationFrame(blueFlashRAF);
    } catch (e) {}
    blueFlashEl.style.opacity = "0";
    blueFlashEl.style.background = "transparent";
  }
}

function pickBluePalette() {
  const picks = [
    ["#000015", "#0010a8"],
    ["#00002b", "#0020ff"],
    ["#000040", "#0017d8"],
    ["#00001a", "#0031ff"],
    ["#000022", "#0b3cff"],
  ];
  const k = Math.floor(Math.random() * picks.length);
  return { c0: picks[k][0], c1: picks[k][1] };
}

function getVisibleAvoidRects() {
  const rects = [];

  const candidates = [
    silenceQ1El,
    silenceQ2El,
    waterQuoteEl,
    vibeIntroEl,
    vibeCaptionEl,
    document.querySelector(".topbar__inner"),
    document.querySelector(".hero__content"),
  ];

  for (const el of candidates) {
    if (!el) continue;
    const cs = getComputedStyle(el);
    const op = parseFloat(cs.opacity || "1");
    if (op < 0.06) continue;

    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) continue;

    rects.push(rectInflated(r, 120));
  }

  return rects;
}

function pickBluePositionPreferEmpty() {
  const vw = Math.max(1, window.innerWidth);
  const vh = Math.max(1, window.innerHeight);

  const avoid = getVisibleAvoidRects();

  let best = { x: 0, y: 0, score: -1 };

  const tries = 22;
  for (let i = 0; i < tries; i++) {
    const x = Math.random() * vw;
    const y = Math.random() * vh;

    let inside = false;
    let minD = Infinity;

    for (const r of avoid) {
      if (pointInsideRect(x, y, r)) {
        inside = true;
        minD = 0;
        break;
      }
      const d = distToRect(x, y, r);
      if (d < minD) minD = d;
    }

    const score = inside ? -999 : Math.min(600, minD);

    if (score > best.score) best = { x, y, score };

    if (!inside && minD > 220 && Math.random() < 0.65) return { x, y };
  }

  return { x: best.x, y: best.y };
}

function scheduleNextBlueFlash() {
  if (blueFlashTimer) clearTimeout(blueFlashTimer);

  const nextMs = Math.floor(4500 + Math.random() * 5000);

  blueFlashTimer = setTimeout(() => {
    tryStartBlueFlash();
    scheduleNextBlueFlash();
  }, nextMs);
}

function tryStartBlueFlash() {
  if (!blueFlashEl) return;
  if (blueFlashActive) return;
  if (!isInDarkModeVisual()) return;

  const vw = Math.max(1, window.innerWidth);
  const vh = Math.max(1, window.innerHeight);

  const pal = pickBluePalette();

  blueFlashState.t0 = performance.now();
  blueFlashState.durIn = 650 + Math.random() * 650;
  blueFlashState.durHold = 260 + Math.random() * 820;
  blueFlashState.durOut = 900 + Math.random() * 1500;
  blueFlashState.oMax = 0.10 + Math.random() * 0.10;

  const p0 = pickBluePositionPreferEmpty();
  const dx = (Math.random() * 2 - 1) * vw * 0.16;
  const dy = (Math.random() * 2 - 1) * vh * 0.16;

  blueFlashState.x0 = p0.x - vw * 0.50;
  blueFlashState.y0 = p0.y - vh * 0.50;
  blueFlashState.x1 = blueFlashState.x0 + dx;
  blueFlashState.y1 = blueFlashState.y0 + dy;

  blueFlashState.rot0 = (Math.random() * 2 - 1) * 6;
  blueFlashState.rot1 = blueFlashState.rot0 + (Math.random() * 2 - 1) * 10;

  blueFlashState.s0 = 0.80 + Math.random() * 0.85;
  blueFlashState.s1 = blueFlashState.s0 + (Math.random() * 2 - 1) * 0.22;

  blueFlashState.pulseAtEnd = Math.random() < 0.40;
  blueFlashState.pulseAmp = blueFlashState.pulseAtEnd ? 0.10 + Math.random() * 0.22 : 0.0;

  blueFlashState.c0 = pal.c0;
  blueFlashState.c1 = pal.c1;

  const blobN = 3 + Math.floor(Math.random() * 3);
  const blobs = [];

  for (let i = 0; i < blobN; i++) {
    const ax = 18 + Math.random() * 64;
    const ay = 18 + Math.random() * 64;
    const rOuter = 42 + Math.random() * 26;
    const rInner = 18 + Math.random() * 14;

    blobs.push(
      `radial-gradient(circle at ${ax}% ${ay}%,
        rgba(0, 32, 255, ${0.10 + Math.random() * 0.08}) 0%,
        rgba(0, 32, 255, ${0.06 + Math.random() * 0.06}) ${rInner}%,
        rgba(0, 0, 0, 0) ${rOuter}%)`
    );
  }

  blueFlashEl.style.background = blobs.join(", ");

  blueFlashActive = true;
  blueFlashRAF = requestAnimationFrame(tickBlueFlash);
}

function tickBlueFlash(now) {
  if (!blueFlashEl || !blueFlashActive) return;

  if (!isInDarkModeVisual()) {
    blueFlashActive = false;
    blueFlashEl.style.opacity = "0";
    blueFlashEl.style.background = "transparent";
    return;
  }

  const t = now - blueFlashState.t0;
  const aIn = blueFlashState.durIn;
  const aHold = blueFlashState.durHold;
  const aOut = blueFlashState.durOut;

  let op = 0;

  if (t <= aIn) {
    op = easeSoft(t / aIn) * blueFlashState.oMax;
  } else if (t <= aIn + aHold) {
    op = blueFlashState.oMax * 0.92;
  } else if (t <= aIn + aHold + aOut) {
    const tt = (t - aIn - aHold) / aOut;
    op = (1 - easeSoft(tt)) * blueFlashState.oMax;
  } else {
    blueFlashActive = false;
    blueFlashEl.style.opacity = "0";
    blueFlashEl.style.background = "transparent";
    return;
  }

  const totalDur = aIn + aHold + aOut;
  const driftT = clamp01(t / totalDur);

  const x = blueFlashState.x0 + (blueFlashState.x1 - blueFlashState.x0) * easeSoft(driftT);
  const y = blueFlashState.y0 + (blueFlashState.y1 - blueFlashState.y0) * easeSoft(driftT);
  const r = blueFlashState.rot0 + (blueFlashState.rot1 - blueFlashState.rot0) * easeSoft(driftT);

  let s = blueFlashState.s0 + (blueFlashState.s1 - blueFlashState.s0) * easeSoft(driftT);

  if (blueFlashState.pulseAtEnd) {
    const endStart = 0.78;
    if (driftT > endStart) {
      const pp = remap01(driftT, endStart, 1.0);
      const pulse = Math.sin(pp * Math.PI * 3.0) * blueFlashState.pulseAmp * (1 - pp);
      s *= 1 + pulse;
      op *= 1 + Math.max(0, pulse) * 0.35;
    }
  }

  blueFlashEl.style.opacity = String(op);
  blueFlashEl.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${r}deg) scale(${s})`;

  blueFlashRAF = requestAnimationFrame(tickBlueFlash);
}

// =====================================================
// EXTRA BLUE PULSE
// =====================================================
function setupBluePulseLayer() {
  bluePulseEl = document.getElementById("bluePulse");
  if (!bluePulseEl) return;

  bluePulseEl.style.animation = "none";
  bluePulseEl.style.opacity = "0";
  bluePulseEl.style.background = "transparent";

  scheduleNextBluePulse();
}

function isCenterInSection(el) {
  if (!el) return false;
  const r = el.getBoundingClientRect();
  const vh = window.innerHeight || 1;
  const cy = vh * 0.52;
  return r.top <= cy && r.bottom >= cy;
}

function isInDarkEffectTerritory() {
  const y = window.scrollY || 0;
  if (y < SILENCE_START_PX) return false;
  if (y >= THEORY_START_PX - (window.innerHeight || 1) * 0.20) return false;
  return true;
}

function isInEmptyDarkSection() {
  if (!isInDarkModeVisual()) return false;
  if (!isInDarkEffectTerritory()) return false;

  if (isCenterInSection(chaosSectionEl)) return true;
  if (isCenterInSection(vibeGapEl)) return true;

  return false;
}

function enforceBluePulseVisibility() {
  if (!bluePulseEl) return;

  if ((!isInDarkModeVisual() || !isInEmptyDarkSection()) && !bluePulseActive) {
    bluePulseEl.style.opacity = "0";
    bluePulseEl.style.background = "transparent";
  }

  if ((!isInDarkModeVisual() || !isInEmptyDarkSection()) && bluePulseActive) {
    bluePulseActive = false;
    try {
      cancelAnimationFrame(bluePulseRAF);
    } catch (e) {}
    bluePulseEl.style.opacity = "0";
    bluePulseEl.style.background = "transparent";
  }
}

function scheduleNextBluePulse() {
  if (bluePulseTimer) clearTimeout(bluePulseTimer);

  const nextMs = Math.floor(2600 + Math.random() * 4200);

  bluePulseTimer = setTimeout(() => {
    tryStartBluePulse();
    scheduleNextBluePulse();
  }, nextMs);
}

function tryStartBluePulse() {
  if (!bluePulseEl) return;
  if (bluePulseActive) return;
  if (!isInEmptyDarkSection()) return;

  const vw = Math.max(1, window.innerWidth);
  const vh = Math.max(1, window.innerHeight);

  bluePulseState.t0 = performance.now();

  bluePulseState.durIn = 420 + Math.random() * 520;
  bluePulseState.durHold = 220 + Math.random() * 520;
  bluePulseState.durOut = 700 + Math.random() * 980;

  bluePulseState.oMax = 0.16 + Math.random() * 0.12;
  bluePulseState.pulseAtEnd = true;
  bluePulseState.pulseAmp = 0.16 + Math.random() * 0.20;

  const p0 = pickBluePositionPreferEmpty();

  const dx = (Math.random() * 2 - 1) * vw * 0.08;
  const dy = (Math.random() * 2 - 1) * vh * 0.08;

  bluePulseState.x0 = p0.x - vw * 0.50;
  bluePulseState.y0 = p0.y - vh * 0.50;
  bluePulseState.x1 = bluePulseState.x0 + dx;
  bluePulseState.y1 = bluePulseState.y0 + dy;

  bluePulseState.rot0 = (Math.random() * 2 - 1) * 4;
  bluePulseState.rot1 = bluePulseState.rot0 + (Math.random() * 2 - 1) * 6;

  bluePulseState.s0 = 0.45 + Math.random() * 0.55;
  bluePulseState.s1 = bluePulseState.s0 + (Math.random() * 2 - 1) * 0.12;

  const blobN = 2 + Math.floor(Math.random() * 2);
  const blobs = [];
  for (let i = 0; i < blobN; i++) {
    const ax = 26 + Math.random() * 48;
    const ay = 26 + Math.random() * 48;
    const rOuter = 34 + Math.random() * 18;
    const rInner = 14 + Math.random() * 10;

    blobs.push(
      `radial-gradient(circle at ${ax}% ${ay}%,
        rgba(0, 64, 255, ${0.22 + Math.random() * 0.14}) 0%,
        rgba(0, 64, 255, ${0.12 + Math.random() * 0.10}) ${rInner}%,
        rgba(0, 0, 0, 0) ${rOuter}%)`
    );
  }
  bluePulseEl.style.background = blobs.join(", ");

  bluePulseActive = true;
  bluePulseRAF = requestAnimationFrame(tickBluePulse);
}

function tickBluePulse(now) {
  if (!bluePulseEl || !bluePulseActive) return;

  if (!isInEmptyDarkSection()) {
    bluePulseActive = false;
    bluePulseEl.style.opacity = "0";
    bluePulseEl.style.background = "transparent";
    return;
  }

  const t = now - bluePulseState.t0;
  const aIn = bluePulseState.durIn;
  const aHold = bluePulseState.durHold;
  const aOut = bluePulseState.durOut;

  let op = 0;

  if (t <= aIn) {
    op = easeSoft(t / aIn) * bluePulseState.oMax;
  } else if (t <= aIn + aHold) {
    op = bluePulseState.oMax * 0.96;
  } else if (t <= aIn + aHold + aOut) {
    const tt = (t - aIn - aHold) / aOut;
    op = (1 - easeSoft(tt)) * bluePulseState.oMax;
  } else {
    bluePulseActive = false;
    bluePulseEl.style.opacity = "0";
    bluePulseEl.style.background = "transparent";
    return;
  }

  const totalDur = aIn + aHold + aOut;
  const driftT = clamp01(t / totalDur);

  const x = bluePulseState.x0 + (bluePulseState.x1 - bluePulseState.x0) * easeSoft(driftT);
  const y = bluePulseState.y0 + (bluePulseState.y1 - bluePulseState.y0) * easeSoft(driftT);
  const r = bluePulseState.rot0 + (bluePulseState.rot1 - bluePulseState.rot0) * easeSoft(driftT);

  let s = bluePulseState.s0 + (bluePulseState.s1 - bluePulseState.s0) * easeSoft(driftT);

  const endStart = 0.70;
  if (driftT > endStart) {
    const pp = remap01(driftT, endStart, 1.0);
    const pulse = Math.sin(pp * Math.PI * 3.2) * bluePulseState.pulseAmp * (1 - pp);
    s *= 1 + pulse;
    op *= 1 + Math.max(0, pulse) * 0.55;
  }

  bluePulseEl.style.opacity = String(op);
  bluePulseEl.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${r}deg) scale(${s})`;

  bluePulseRAF = requestAnimationFrame(tickBluePulse);
}

// =====================================================
// p5 SETUP
// =====================================================
function setup() {
  document.body.classList.remove("is-light");
  document.body.classList.remove("is-scrolled");
  enteredLight = false;

  try {
    document.documentElement.style.setProperty("--theoryWhite", "0");
    document.documentElement.style.setProperty("--theoryText", "0");
  } catch (e) {}

  loaderEl = document.getElementById("loader");
  loaderTextEl = document.getElementById("loaderText");

  micGateEl = document.getElementById("micGate");
  micEnableBtnEl = document.getElementById("micEnableBtn");
  micSkipBtnEl = document.getElementById("micSkipBtn");
  micStatusEl = document.getElementById("micStatus");

  setMicStatus("");

  if (micGateEl) micGateEl.classList.remove("is-hidden");
  document.body.classList.add("no-scroll");

  micEnabled = false;
  micDenied = false;
  micStarting = false;
  smoothMic = 0;

  silenceQ1El = document.getElementById("silenceQuote1");
  silenceQ2El = document.getElementById("silenceQuote2");
  waterQuoteEl = document.getElementById("waterQuote");

  vibeIntroEl = document.getElementById("vibeIntro");
  vibeCaptionEl = document.getElementById("vibeCaption");

  if (vibeCaptionEl) {
    vibeCaptionEl.textContent = "SOUNDS BECAME SIGNALS - VIBRATIONS I COULD READ WITH MY SKIN.";
  }

  if (micEnableBtnEl) {
    micEnableBtnEl.addEventListener("click", async () => {
      await enableMic();
      closeMicGate();
    });
  }
  if (micSkipBtnEl) {
    micSkipBtnEl.addEventListener("click", () => closeMicGate());
  }

  // IMPORTANT: mount canvas into sketchWrap (exists in HTML)
  createCanvas(windowWidth, windowHeight).parent("sketchWrap");
  pixelDensity(1);
  noStroke();

  updateParticleTuning();

  setupChaosCanvas();
  setupBlueFlashLayer();
  setupBluePulseLayer();

  setupTimeline();
  setupPeriods();
  setupScroll();
  loadBustImage();
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);

  updateParticleTuning();

  computeStoryAnchors();
  if (img) buildBustDots();
  buildChaosField();
  buildWaterDotsField();
  buildCymaticsDots();
  computeTimelineAnchorsRobust();
  resizeChaosCanvas();
}

// =====================================================
// BUST DOTS (BUILD)
// =====================================================
function buildBustDots() {
  if (!img) return;

  bustDots = [];
  const temp = img.get();

  const maxSize = 650;
  if (temp.width > temp.height && temp.width > maxSize) temp.resize(maxSize, 0);
  else if (temp.height >= temp.width && temp.height > maxSize) temp.resize(0, maxSize);

  temp.loadPixels();

  const maxW = width * 0.92;
  const maxH = height * 0.92;

  let scaleFactor = Math.min(maxW / temp.width, maxH / temp.height);
  scaleFactor *= IMAGE_AREA_SCALE;

  const dispW = temp.width * scaleFactor;
  const dispH = temp.height * scaleFactor;

  const targetCx = width * TARGET_CENTER_X;
  const targetCy = height * TARGET_CENTER_Y;

  const offsetX = targetCx - dispW / 2;
  const offsetY = targetCy - dispH / 2;

  imgCenterX = offsetX + dispW / 2;
  imgCenterY = offsetY + dispH / 2;
  maxDistFromCenter = 0;

  const initialSpread = Math.min(width, height) * 0.34;
  const dissolveSpread = Math.max(width, height) * 0.95;

  for (let y = 0; y < temp.height; y += cellSize) {
    for (let x = 0; x < temp.width; x += cellSize) {
      const idx = 4 * (y * temp.width + x);
      const r = temp.pixels[idx];
      const g = temp.pixels[idx + 1];
      const b = temp.pixels[idx + 2];
      const a = temp.pixels[idx + 3];
      if (a < 10) continue;

      const bright = (r + g + b) / 3;
      const strength = 1 - bright / 255.0;
      if (strength < 0.02) continue;

      const bx = offsetX + x * scaleFactor;
      const by = offsetY + y * scaleFactor;
      const size = map(strength, 0, 1, 1.2, cellSize * 1.15);

      const a1 = random(TWO_PI);
      const ix = bx + cos(a1) * initialSpread;
      const iy = by + sin(a1) * initialSpread;

      const a2 = random(TWO_PI);
      const dx = bx + cos(a2) * dissolveSpread * (0.8 + random(0.5));
      const dy = by + sin(a2) * dissolveSpread * (0.8 + random(0.5));

      const distToCenter = dist(bx, by, imgCenterX, imgCenterY);
      if (distToCenter > maxDistFromCenter) maxDistFromCenter = distToCenter;

      bustDots.push({
        bx,
        by,
        ix,
        iy,
        dx,
        dy,
        cx: ix,
        cy: iy,
        size,
        state: "scattered",
        jitterSeed: random(1000),
        distToCenter,
      });
    }
  }
}

// =====================================================
// BUST DOTS (DRAW)
// =====================================================
function drawBust() {
  if (!img || bustDots.length === 0) return;

  const dotCol = 245;
  const hovering = mouseX >= 0 && mouseX <= width && mouseY >= 0 && mouseY <= height;
  const allowHoverAssemble = dissolveProgress === 0;
  const radius = Math.min(width, height) * 0.3;

  rectMode(CENTER);

  for (let d of bustDots) {
    let targetX = d.ix;
    let targetY = d.iy;

    if (d.state === "scattered") {
      const amp = 2.2;
      const tt = frameCount * 0.03 + d.jitterSeed;
      targetX = d.ix + sin(tt) * amp;
      targetY = d.iy + cos(tt * 1.2) * amp;
    }

    if (allowHoverAssemble && hovering) {
      const distToMouse = dist(mouseX, mouseY, d.bx, d.by);
      if (distToMouse < radius) {
        const f = 1 - distToMouse / radius;
        targetX = lerp(d.ix, d.bx, f);
        targetY = lerp(d.iy, d.by, f);
        if (f > 0.8) d.state = "assembled";
        else if (d.state !== "assembled") d.state = "assembling";
      }
    }

    if (d.state === "assembled" && dissolveProgress === 0) {
      const amp = 1.5;
      const tt = frameCount * 0.05 + d.jitterSeed;
      targetX = d.bx + sin(tt) * amp;
      targetY = d.by + cos(tt * 1.3) * amp;
    }

    let alpha = 255;

    if (dissolveProgress > 0) {
      const edgeFactor = d.distToCenter / maxDistFromCenter;
      const start = (1 - edgeFactor) * 0.55;
      const local = (dissolveProgress - start) / (1 - start);
      const tLocal = constrain(local, 0, 1);

      targetX = lerp(d.bx, d.dx, tLocal);
      targetY = lerp(d.by, d.dy, tLocal);

      alpha = 255 * (1 - tLocal);
      const sizeScale = 0.12 + 0.88 * (1 - tLocal);
      const finalSize = d.size * sizeScale;

      d.cx = lerp(d.cx, targetX, 0.03);
      d.cy = lerp(d.cy, targetY, 0.03);

      if (alpha > 0.8) {
        fill(dotCol, alpha);
        rect(d.cx, d.cy, finalSize, finalSize);
      }
      continue;
    }

    const speed = d.state === "assembled" || d.state === "assembling" ? 0.28 : 0.03;
    d.cx = lerp(d.cx, targetX, speed);
    d.cy = lerp(d.cy, targetY, speed);

    fill(dotCol, alpha);
    rect(d.cx, d.cy, d.size, d.size);
  }
}

// =====================================================
// CHAOS FIELD (PIXEL OVERLAY) — BUILD + DRAW (TO BLURRED CANVAS)
// =====================================================
function buildChaosField() {
  chaosPts = [];

  for (let y = 0; y < height; y += chaosGrid) {
    for (let x = 0; x < width; x += chaosGrid) {
      chaosPts.push({
        x,
        y,
        seed: random(1000),
      });
    }
  }
}

function drawChaosPixelsToCtx(strength) {
  if (!chaosCtx || !chaosCanvas) return;

  chaosCtx.clearRect(0, 0, chaosCanvas.width, chaosCanvas.height);

  if (chaosPts.length === 0 || strength <= 0.001) return;
  if (document.body.classList.contains("is-light")) return;

  const tt = frameCount * 0.020;
  const baseGray = 18;
  const density = 0.42;

  for (let i = 0; i < chaosPts.length; i++) {
    const p = chaosPts[i];

    const n = noise(p.seed * 0.05, tt);
    const pulse =
      (0.55 + 0.45 * Math.sin(p.seed * 0.8 + frameCount * 0.055)) * 0.55 + n * 0.45;

    const prob = density * (0.40 + 0.60 * pulse);
    if (random() > prob) continue;

    const a = (38 + 88 * (0.55 + 0.45 * pulse)) * strength;
    if (a < 2) continue;

    chaosCtx.fillStyle = `rgba(${baseGray},${baseGray},${baseGray},${Math.min(1, a / 255)})`;
    chaosCtx.fillRect(p.x, p.y, chaosGrid, chaosGrid);
  }
}

function getGlobalChaosOverlayStrength() {
  if (document.body.classList.contains("is-light")) return 0;

  const y = window.scrollY || 0;

  if (y < SILENCE_START_PX) return 0;

  const base = 0.78;

  const fadeOutStart = THEORY_START_PX - window.innerHeight * 0.85;
  const fadeOutEnd = THEORY_START_PX - window.innerHeight * 0.10;
  const fade = 1 - easeSoft(remap01(y, fadeOutStart, fadeOutEnd));

  return clamp01(base * fade);
}

// =====================================================
// WATER FIELD (BUILD + INPUT + DRAW)
// =====================================================
function buildWaterDotsField() {
  waterDots = [];

  const centerX = width / 2;
  const centerY = height / 2;
  const waterRadius = Math.min(width, height) * 1.5;

  for (let y = 0; y < height; y += gridStep) {
    for (let x = 0; x < width; x += gridStep) {
      const d = dist(x, y, centerX, centerY);
      if (d > waterRadius) continue;
      waterDots.push({
        bx: x,
        by: y,
        cx: x,
        cy: y,
        size: random(gridStep * 0.4, gridStep * 0.9),
      });
    }
  }
}

function isWaterPhaseActive() {
  const y = window.scrollY || 0;
  return y >= WATER_START_PX && y < VIBE_GAP_START_PX;
}

function mouseMoved() {
  if (!isWaterPhaseActive()) return;
  const strength = getWaterEffectStrength();
  if (strength < 0.12) return;

  const now = millis();
  ripples.push({ x: mouseX, y: mouseY, born: now });
  if (ripples.length > 20) ripples.shift();

  const speed = dist(mouseX, mouseY, pmouseX, pmouseY);
  const count = Math.floor(map(speed, 0, 40, 1, 6, true));

  let dirX = mouseX - pmouseX;
  let dirY = mouseY - pmouseY;
  const len = Math.sqrt(dirX * dirX + dirY * dirY) || 1;
  dirX /= len;
  dirY /= len;

  for (let i = 0; i < count; i++) {
    const baseV = random(1.0, 3.0);
    trailParticles.push({
      x: mouseX + random(-6, 6),
      y: mouseY + random(-6, 6),
      vx: dirX * baseV + random(-0.3, 0.3),
      vy: dirY * baseV + random(-0.3, 0.3),
      life: 0,
      maxLife: random(30, 70),
      size: random(2, 4),
    });
  }

  if (trailParticles.length > 250) {
    trailParticles.splice(0, trailParticles.length - 250);
  }
}

function drawRippleDots(strength) {
  if (waterDots.length === 0 || ripples.length === 0) return;

  const now = millis();
  const maxRippleAge = 1500;
  ripples = ripples.filter((r) => now - r.born < maxRippleAge);

  rectMode(CENTER);

  for (let d of waterDots) {
    let ox = 0,
      oy = 0,
      s = 0;

    for (let r of ripples) {
      const age = now - r.born;
      const ageNorm = age / maxRippleAge;

      const distToCenter = dist(d.bx, d.by, r.x, r.y);
      const maxRadius = Math.min(width, height) * 0.45;
      if (distToCenter > maxRadius) continue;

      const radial = 1 - distToCenter / maxRadius;
      const envelope = 1 - ageNorm;

      const phase = distToCenter * 0.045 - age * 0.025;
      const wave = sin(phase) * radial * envelope;

      let dx = d.bx - r.x;
      let dy = d.by - r.y;
      const len = Math.sqrt(dx * dx + dy * dy) || 1;
      dx /= len;
      dy /= len;

      const amp = 22;
      ox += dx * wave * amp;
      oy += dy * wave * amp;

      s = Math.max(s, Math.abs(wave) * envelope);
    }

    const minT = 0.15;
    if (s < minT) continue;

    d.cx = lerp(d.cx, d.bx + ox, 0.3);
    d.cy = lerp(d.cy, d.by + oy, 0.3);

    const alphaBase = map(s, minT, 1, 80, 255, true);
    const alpha = alphaBase * strength;
    if (alpha < 2) continue;

    const sizeScale = map(s, minT, 1, 0.6, 1.4, true);
    const finalSize = d.size * sizeScale;

    fill(255, alpha);
    rect(d.cx, d.cy, finalSize, finalSize);
  }
}

function drawTrailParticles(strength) {
  rectMode(CENTER);

  for (let i = trailParticles.length - 1; i >= 0; i--) {
    const p = trailParticles[i];
    p.life++;
    const lifeNorm = p.life / p.maxLife;
    if (lifeNorm >= 1) {
      trailParticles.splice(i, 1);
      continue;
    }

    p.x += p.vx;
    p.y += p.vy;

    const jiggle = (1 - lifeNorm) * 0.7;
    p.x += random(-jiggle, jiggle);
    p.y += random(-jiggle, jiggle);

    const alpha = 255 * (1 - lifeNorm) * strength;
    if (alpha < 2) {
      if (strength < 0.2) trailParticles.splice(i, 1);
      continue;
    }

    const bright = 210 + 45 * (1 - lifeNorm);
    fill(bright, bright, bright, alpha);
    rect(p.x, p.y, p.size, p.size);
  }
}

// =====================================================
// CYMATICS (MODE + DRAW)
// =====================================================
function buildCymaticsDots() {
  cymDots = [];

  const area = getCymArea();
  const plateR = area.plateR;
  const cx0 = area.cx;
  const cy0 = area.cy;
  const usableH = area.usableH;

  const approxArea = Math.max(1, width * usableH);
  const count = Math.floor(Math.min(32000, Math.max(6500, approxArea / 45)));

  const scatter = Math.max(width, usableH) * 1.08;

  for (let i = 0; i < count; i++) {
    const ang = random(TWO_PI);
    const rad = plateR * Math.sqrt(random());
    const bx = cx0 + Math.cos(ang) * rad + random(-4, 4);
    const by = cy0 + Math.sin(ang) * rad + random(-4, 4);

    const a2 = random(TWO_PI);
    const dx = bx + Math.cos(a2) * scatter * (0.55 + random(0.55));
    const dy = by + Math.sin(a2) * scatter * (0.55 + random(0.55));

    cymDots.push({
      bx,
      by,
      cx: bx,
      cy: by,
      dx,
      dy,
      size: random(1.0, 3.0),
      seed: random(10000),
    });
  }
}

function cymFieldPx(x, y, n, m, k, phase) {
  const area = getCymArea();
  const cx0 = area.cx;
  const cy0 = area.cy;

  const dx = x - cx0;
  const dy = y - cy0;

  const r = Math.sqrt(dx * dx + dy * dy) / (Math.min(width, area.usableH) * 0.36);
  const a = Math.atan2(dy, dx);

  const v1 = Math.sin(n * a + phase) * 0.95;
  const v2 = Math.cos(m * a - phase * 0.6) * 0.8;
  const v3 = Math.sin((n + m) * a * 0.5 + phase * 0.22) * 0.38;

  const vr1 = Math.cos(k * 7.1 * r + phase * 0.4);
  const vr2 = Math.cos(k * 3.6 * r - phase * 0.18) * 0.48;

  return (v1 + v2 + v3) * vr1 + vr2;
}

function pickModeFromSpectrum(spec, amp) {
  const c = spec.centroid;

  const base =
    c < 0.18 ? 2 : c < 0.32 ? 3 : c < 0.48 ? 4 : c < 0.62 ? 5 : c < 0.78 ? 6 : 7;

  const loudBoost = amp > 0.55 ? 3 : amp > 0.28 ? 2 : amp > 0.12 ? 1 : 0;

  const n = base + (spec.bass > 0.18 ? 1 : 0) + loudBoost;
  const m = base + 1 + (spec.treble > 0.14 ? 2 : 0) + loudBoost;

  const k = 0.92 + spec.bass * 1.05 + amp * 1.10;

  return {
    n: Math.max(2, Math.min(11, n)),
    m: Math.max(3, Math.min(14, m)),
    k: Math.max(0.9, Math.min(2.9, k)),
  };
}

function updateCymaticsMode() {
  const amp = getMicAmp();
  smoothMic = lerp(smoothMic, amp, 0.45);

  const spec = micEnabled
    ? getSpectralEnergy()
    : { centroid: 0.26, bass: 0.12, mid: 0.1, treble: 0.08 };

  const holdMin = 6;
  const holdMax = 52;
  const hold = Math.floor(lerp(holdMax, holdMin, smoothMic));

  if (modeHold <= 0) {
    modeA = { ...modeB };
    modeB = pickModeFromSpectrum(spec, smoothMic);
    modeBlend = 0;
    modeHold = hold;
  } else {
    modeHold--;
    modeBlend = clamp01(modeBlend + 0.034 + smoothMic * 0.11);
  }

  if (modeBlend >= 1) modeBlend = 1;
}

function drawCymaticsDots() {
  if (!vibeSectionEl || !cymBuilt || cymDots.length === 0) return;

  const p = getPinnedProgress(vibeSectionEl);
  if (p < 0) return;

  const on = easeSoft(remap01(p, 0.50, 0.62));
  if (on <= 0.001) return;

  const dissolveStart = 0.935;
  const dissolveEnd = 0.995;
  const dP = easeSoft(remap01(p, dissolveStart, dissolveEnd));

  const whiteFade = easeSoft(remap01(p, 0.82, 0.90));
  const globalAlpha = (1 - whiteFade) * (1 - dP) * on;
  if (globalAlpha <= 0.001) return;

  updateCymaticsMode();

  const n = Math.round(lerp(modeA.n, modeB.n, modeBlend));
  const m = Math.round(lerp(modeA.m, modeB.m, modeBlend));
  const k = lerp(modeA.k, modeB.k, modeBlend);

  const phase = frameCount * (0.011 + smoothMic * 0.22);

  const area = getCymArea();
  const plateR = area.plateR;
  const cx0 = area.cx;
  const cy0 = area.cy;
  const usableH = area.usableH;

  const stepBase = 0.65 + smoothMic * 10.5;
  const jitter = 0.45 + smoothMic * 5.4;
  const sharp = 1.25 + smoothMic * 9.8;
  const keepProb = 0.14 + smoothMic * 0.26;

  const sh = smoothMic * 16.0;
  const sx = (noise(frameCount * 0.06) - 0.5) * sh;
  const sy = (noise(999 + frameCount * 0.06) - 0.5) * sh;

  rectMode(CENTER);
  noStroke();

  const sparkleN = Math.floor(12 + smoothMic * 78);
  for (let i = 0; i < sparkleN; i++) {
    const ang = random(TWO_PI);
    const rad = plateR * Math.sqrt(random());
    const x = cx0 + Math.cos(ang) * rad + sx * 0.25;
    const y = cy0 + Math.sin(ang) * rad + sy * 0.25;

    if (y < 0 || y > usableH) continue;

    const a = (24 + 135 * smoothMic) * globalAlpha;
    if (a > 2) {
      fill(255, a);
      rect(x, y, 1.6 + random(1.8), 1.6 + random(1.8));
    }
  }

  for (let i = 0; i < cymDots.length; i++) {
    const d = cymDots[i];

    if (dP < 0.985) {
      const ang = noise(d.seed * 0.001, frameCount * 0.01) * TWO_PI * 2.0;
      const ax = Math.cos(ang) * (stepBase + random(-0.45, 0.45));
      const ay = Math.sin(ang) * (stepBase + random(-0.45, 0.45));

      const x0 = d.cx;
      const y0 = d.cy;

      const v0 = Math.abs(cymFieldPx(x0, y0, n, m, k, phase));
      const x1 = x0 + ax;
      const y1 = y0 + ay;
      const v1 = Math.abs(cymFieldPx(x1, y1, n, m, k, phase));

      if (v1 < v0 || random() < keepProb) {
        d.cx = lerp(d.cx, x1, 0.90);
        d.cy = lerp(d.cy, y1, 0.90);
      } else {
        d.cx = lerp(d.cx, x0 + ax * 0.22, 0.40);
        d.cy = lerp(d.cy, y0 + ay * 0.22, 0.40);
      }

      d.cx += (noise(d.seed * 0.01, frameCount * 0.085) - 0.5) * jitter;
      d.cy += (noise(d.seed * 0.01 + 50, frameCount * 0.085) - 0.5) * jitter;

      const ddx = d.cx - cx0;
      const ddy = d.cy - cy0;
      const rr = Math.sqrt(ddx * ddx + ddy * ddy);
      if (rr > plateR) {
        const s = plateR / Math.max(1, rr);
        d.cx = cx0 + ddx * s;
        d.cy = cy0 + ddy * s;
      }

      if (d.cy < 0) d.cy = 0;
      if (d.cy > usableH) d.cy = usableH;
    }

    const drawX = lerp(d.cx, d.dx, dP) + sx;
    const drawY = lerp(d.cy, d.dy, dP) + sy;

    if (drawY < 0 || drawY > usableH) continue;

    const f = Math.abs(cymFieldPx(d.cx, d.cy, n, m, k, phase));
    const closeness = Math.exp(-f * sharp);

    if (closeness < 0.040) continue;

    const a =
      (24 + 260 * Math.pow(closeness, 2.0)) *
      globalAlpha *
      (0.92 + smoothMic * 0.62);
    if (a < 2) continue;

    fill(255, a);
    rect(drawX, drawY, d.size, d.size);
  }
}

// =====================================================
// DRAW ROUTING
// =====================================================
function draw() {
  background(21, 21, 21);

  const y = window.scrollY || 0;

  const inWater = y >= WATER_START_PX && y < VIBE_GAP_START_PX;
  if (wasInWater && !inWater) {
    ripples = [];
    trailParticles = [];
  }
  wasInWater = inWater;

  // pixel overlay (blurred layer only)
  const chaosOverlay = getGlobalChaosOverlayStrength();
  drawChaosPixelsToCtx(chaosOverlay);

  // bust phase
  if (y < SILENCE_START_PX) {
    drawBust();
    return;
  }

  // silence + chaos phase are UI-only
  if (y < WATER_START_PX) return;

  // water
  if (y < VIBE_GAP_START_PX) {
    const strength = getWaterEffectStrength();
    if (strength > 0.01) {
      drawRippleDots(strength);
      drawTrailParticles(strength);

      if (strength < 0.25) {
        ripples = ripples.slice(-8);
        trailParticles = trailParticles.slice(-120);
      }
    }
    return;
  }

  // vibe (cymatics)
  if (y < THEORY_START_PX) {
    drawCymaticsDots();
    return;
  }

  // white sections: do not draw on main canvas
  return;
}
