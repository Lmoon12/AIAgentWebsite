/* ── FORMA — Scroll-Driven Site ── */

const FRAME_COUNT = 145;
const FRAME_SPEED = 2.0;
const FRAMES_DIR = "frames/";

// ── State
const frames = new Array(FRAME_COUNT);
let loadedCount = 0;
let currentFrame = 0;
let bgColor = "#1A1410";

// ── Elements
const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");
const canvasWrap = document.getElementById("canvas-wrap");
const loader = document.getElementById("loader");
const loaderBar = document.getElementById("loader-bar");
const loaderPercent = document.getElementById("loader-percent");
const heroSection = document.getElementById("hero");
const scrollContainer = document.getElementById("scroll-container");
const darkOverlay = document.getElementById("dark-overlay");
const marqueeWrap = document.getElementById("marquee");

// ── Canvas sizing
function resizeCanvas() {
  const dpr = window.devicePixelRatio || 1;
  canvas.width = window.innerWidth * dpr;
  canvas.height = window.innerHeight * dpr;
  ctx.scale(dpr, dpr);
  drawFrame(currentFrame);
}

window.addEventListener("resize", resizeCanvas);
resizeCanvas();

// ── Sample background color from frame edges
function sampleBgColor(img) {
  const tmpCanvas = document.createElement("canvas");
  tmpCanvas.width = img.naturalWidth;
  tmpCanvas.height = img.naturalHeight;
  const tmpCtx = tmpCanvas.getContext("2d");
  tmpCtx.drawImage(img, 0, 0);
  try {
    const d = tmpCtx.getImageData(0, 0, 1, 1).data;
    bgColor = `rgb(${d[0]},${d[1]},${d[2]})`;
  } catch (e) {}
}

// ── Draw frame
function drawFrame(index) {
  const img = frames[index];
  if (!img) return;
  const cw = canvas.width / (window.devicePixelRatio || 1);
  const ch = canvas.height / (window.devicePixelRatio || 1);
  const iw = img.naturalWidth;
  const ih = img.naturalHeight;
  const IMAGE_SCALE = 0.88;
  const scale = Math.max(cw / iw, ch / ih) * IMAGE_SCALE;
  const dw = iw * scale;
  const dh = ih * scale;
  const dx = (cw - dw) / 2;
  const dy = (ch - dh) / 2;
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, cw, ch);
  ctx.drawImage(img, dx, dy, dw, dh);
}

// ── Preloader
function loadFrame(i) {
  return new Promise((resolve) => {
    const img = new Image();
    const num = String(i + 1).padStart(4, "0");
    img.src = `${FRAMES_DIR}frame_${num}.webp`;
    img.onload = () => {
      frames[i] = img;
      loadedCount++;
      const pct = Math.round((loadedCount / FRAME_COUNT) * 100);
      loaderBar.style.width = pct + "%";
      loaderPercent.textContent = pct + "%";
      if (i % 20 === 0) sampleBgColor(img);
      resolve();
    };
    img.onerror = () => { loadedCount++; resolve(); };
  });
}

async function preload() {
  // Phase 1: first 10 frames
  const phase1 = [];
  for (let i = 0; i < Math.min(10, FRAME_COUNT); i++) phase1.push(loadFrame(i));
  await Promise.all(phase1);
  drawFrame(0);

  // Phase 2: remaining
  const phase2 = [];
  for (let i = 10; i < FRAME_COUNT; i++) phase2.push(loadFrame(i));
  await Promise.all(phase2);

  // Hide loader
  loader.classList.add("hidden");
  setTimeout(() => { loader.style.display = "none"; }, 700);
  initScene();
}

// ── Lenis smooth scroll
function initLenis() {
  const lenis = new Lenis({
    duration: 1.2,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
  });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
}

// ── Hero word-split reveal
function initHeroReveal() {
  const words = document.querySelectorAll(".hero-heading .word");
  gsap.from(words, {
    y: "105%",
    opacity: 0,
    stagger: 0.12,
    duration: 1.1,
    ease: "power4.out",
    delay: 0.3,
  });
  gsap.from(".hero-tagline", { opacity: 0, y: 20, duration: 1, ease: "power3.out", delay: 0.9 });
  gsap.from(".hero-standalone .section-label", { opacity: 0, y: 10, duration: 0.8, ease: "power3.out", delay: 0.2 });
}

// ── Hero transition + canvas reveal
function initHeroTransition() {
  ScrollTrigger.create({
    trigger: scrollContainer,
    start: "top top",
    end: "bottom bottom",
    scrub: true,
    onUpdate: (self) => {
      const p = self.progress;

      // Hero fades out quickly
      heroSection.style.opacity = Math.max(0, 1 - p * 18);

      // Canvas circle-wipe reveal
      const wipeProgress = Math.min(1, Math.max(0, (p - 0.01) / 0.07));
      const radius = wipeProgress * 80;
      canvasWrap.style.clipPath = `circle(${radius}% at 50% 50%)`;
    },
  });
}

// ── Frame binding
function initFrameScroll() {
  ScrollTrigger.create({
    trigger: scrollContainer,
    start: "top top",
    end: "bottom bottom",
    scrub: true,
    onUpdate: (self) => {
      const accelerated = Math.min(self.progress * FRAME_SPEED, 1);
      const index = Math.min(Math.floor(accelerated * FRAME_COUNT), FRAME_COUNT - 1);
      if (index !== currentFrame) {
        currentFrame = index;
        requestAnimationFrame(() => drawFrame(currentFrame));
      }
    },
  });
}

// ── Dark overlay
function initDarkOverlay() {
  const enter = 0.56;
  const leave = 0.72;
  const fade = 0.04;
  ScrollTrigger.create({
    trigger: scrollContainer,
    start: "top top",
    end: "bottom bottom",
    scrub: true,
    onUpdate: (self) => {
      const p = self.progress;
      let opacity = 0;
      if (p >= enter - fade && p <= enter) {
        opacity = (p - (enter - fade)) / fade;
      } else if (p > enter && p < leave) {
        opacity = 0.9;
      } else if (p >= leave && p <= leave + fade) {
        opacity = 0.9 * (1 - (p - leave) / fade);
      }
      darkOverlay.style.opacity = opacity;
    },
  });
}

// ── Marquee
function initMarquee() {
  const text = marqueeWrap.querySelector(".marquee-text");
  const speed = parseFloat(marqueeWrap.dataset.scrollSpeed) || -22;

  gsap.to(text, {
    xPercent: speed,
    ease: "none",
    scrollTrigger: {
      trigger: scrollContainer,
      start: "top top",
      end: "bottom bottom",
      scrub: true,
    },
  });

  // Fade in/out based on scroll
  ScrollTrigger.create({
    trigger: scrollContainer,
    start: "top top",
    end: "bottom bottom",
    scrub: true,
    onUpdate: (self) => {
      const p = self.progress;
      let op = 0;
      if (p > 0.2 && p < 0.25) op = (p - 0.2) / 0.05;
      else if (p >= 0.25 && p <= 0.65) op = 1;
      else if (p > 0.65 && p < 0.70) op = 1 - (p - 0.65) / 0.05;
      marqueeWrap.style.opacity = op;
    },
  });
}

// ── Section positioning (absolute, centered in their enter/leave range)
function positionSections() {
  const totalH = scrollContainer.offsetHeight;
  document.querySelectorAll(".scroll-section").forEach((section) => {
    const enter = parseFloat(section.dataset.enter) / 100;
    const leave = parseFloat(section.dataset.leave) / 100;
    const midpoint = (enter + leave) / 2;
    section.style.top = midpoint * totalH + "px";
    section.style.transform = "translateY(-50%)";
    section.style.width = "100%";
    section.style.minHeight = "100vh";
  });
}

// ── Counter animations
function initCounters() {
  document.querySelectorAll(".stat-number").forEach((el) => {
    const target = parseFloat(el.dataset.value);
    const decimals = parseInt(el.dataset.decimals || "0");
    gsap.fromTo(
      el,
      { textContent: 0 },
      {
        textContent: target,
        duration: 2.2,
        ease: "power1.out",
        snap: { textContent: decimals === 0 ? 1 : 0.1 },
        scrollTrigger: {
          trigger: el.closest(".scroll-section"),
          start: "top 80%",
          toggleActions: "play none none reverse",
        },
      }
    );
  });
}

// ── Section animations
function setupSectionAnimation(section) {
  const type = section.dataset.animation;
  const persist = section.dataset.persist === "true";
  const enter = parseFloat(section.dataset.enter) / 100;
  const leave = parseFloat(section.dataset.leave) / 100;

  const children = section.querySelectorAll(
    ".section-label, .section-heading, .section-body, .stat, .cta-button"
  );

  const tl = gsap.timeline({ paused: true });

  switch (type) {
    case "fade-up":
      tl.from(children, { y: 50, opacity: 0, stagger: 0.12, duration: 0.9, ease: "power3.out" });
      break;
    case "slide-left":
      tl.from(children, { x: -80, opacity: 0, stagger: 0.14, duration: 0.9, ease: "power3.out" });
      break;
    case "slide-right":
      tl.from(children, { x: 80, opacity: 0, stagger: 0.14, duration: 0.9, ease: "power3.out" });
      break;
    case "stagger-up":
      tl.from(children, { y: 60, opacity: 0, stagger: 0.15, duration: 0.8, ease: "power3.out" });
      break;
    case "clip-reveal":
      tl.from(children, {
        clipPath: "inset(100% 0 0 0)",
        opacity: 0,
        stagger: 0.15,
        duration: 1.2,
        ease: "power4.inOut",
      });
      break;
    default:
      tl.from(children, { opacity: 0, y: 30, stagger: 0.1, duration: 0.8, ease: "power3.out" });
  }

  let hasPlayed = false;

  ScrollTrigger.create({
    trigger: scrollContainer,
    start: "top top",
    end: "bottom bottom",
    scrub: false,
    onUpdate: (self) => {
      const p = self.progress;
      const inRange = p >= enter && p <= leave;

      if (inRange && !hasPlayed) {
        section.classList.add("visible");
        tl.play();
        hasPlayed = true;
      } else if (!inRange && hasPlayed && !persist) {
        if (p < enter) {
          section.classList.remove("visible");
          tl.reverse();
          hasPlayed = false;
        }
      }

      if (persist && hasPlayed) {
        section.classList.add("visible");
      }
    },
  });
}

// ── Boot
function initScene() {
  gsap.registerPlugin(ScrollTrigger);
  initLenis();
  initHeroReveal();
  positionSections();
  initHeroTransition();
  initFrameScroll();
  initDarkOverlay();
  initMarquee();
  initCounters();

  document.querySelectorAll(".scroll-section").forEach(setupSectionAnimation);
}

preload();
