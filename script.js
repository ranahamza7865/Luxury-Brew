/* Luxury Brew — behavior layer (vanilla JS, no dependencies) */
(() => {
  "use strict";

  document.documentElement.classList.add("has-script");

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(pointer: fine)").matches;

  /* ---------- scroll: progress bar + header state ---------- */
  const progress = document.getElementById("progress");
  const header = document.getElementById("site-header");
  let ticking = false;

  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      const y = window.scrollY;
      if (progress) progress.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
      if (header) header.classList.toggle("scrolled", y > 40);
      ticking = false;
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- reveal on scroll ---------- */
  const revealEls = document.querySelectorAll("[data-reveal]");
  if ("IntersectionObserver" in window && !reducedMotion) {
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            io.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.15, rootMargin: "0px 0px -40px 0px" }
    );
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("is-visible"));
  }

  /* ---------- parallax (hero background, about photos, specialty images) ---------- */
  const heroBg = document.getElementById("hero-bg");
  const parallaxEls = Array.from(document.querySelectorAll("[data-parallax]"));
  const specImgs = Array.from(document.querySelectorAll(".spec-media img"));

  function applyParallax() {
    if (reducedMotion) return;
    const vh = window.innerHeight;
    if (heroBg) {
      const rect = heroBg.parentElement.getBoundingClientRect();
      if (rect.bottom > 0 && rect.top < vh) {
        heroBg.style.setProperty("--py", `${rect.top * 0.08}px`);
      }
    }
    for (const el of parallaxEls) {
      const rect = el.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > vh) continue;
      const progress = 1 - (rect.top + rect.height / 2) / vh;
      const factor = parseFloat(el.dataset.parallax || "0");
      el.style.setProperty("--p", `${(progress * factor).toFixed(1)}`);
    }
    for (const img of specImgs) {
      const holder = img.parentElement.getBoundingClientRect();
      if (holder.bottom < 0 || holder.top > vh) continue;
      const center = holder.top + holder.height / 2;
      const offset = ((center - vh / 2) / vh) * 24;
      img.style.setProperty("--sp", offset.toFixed(1));
    }
  }
  if (!reducedMotion) {
    window.addEventListener("scroll", () => requestAnimationFrame(applyParallax), { passive: true });
    window.addEventListener("resize", applyParallax);
    applyParallax();
  }

  /* ---------- 3D tilt menu cards ---------- */
  if (finePointer && !reducedMotion) {
    document.querySelectorAll("[data-tilt]").forEach((card) => {
      const MAX = 7;
      card.addEventListener("mousemove", (e) => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width;
        const y = (e.clientY - r.top) / r.height;
        card.style.setProperty("--rx", `${(0.5 - y) * MAX}deg`);
        card.style.setProperty("--ry", `${(x - 0.5) * MAX}deg`);
        card.style.setProperty("--mx", `${x * 100}%`);
        card.style.setProperty("--my", `${y * 100}%`);
      });
      card.addEventListener("mouseleave", () => {
        card.style.setProperty("--rx", "0deg");
        card.style.setProperty("--ry", "0deg");
      });
    });
  }

  /* ---------- experience accordion + image crossfade ---------- */
  const stepItems = Array.from(document.querySelectorAll(".step"));
  const stepHeads = Array.from(document.querySelectorAll(".step-head"));
  const stepImgs = Array.from(document.querySelectorAll("[data-step-img]"));
  const stageNum = document.getElementById("stage-num");

  function activateStep(index) {
    stepItems.forEach((item, i) => item.classList.toggle("is-open", i === index));
    stepHeads.forEach((head, i) => head.setAttribute("aria-expanded", String(i === index)));
    stepImgs.forEach((img, i) => {
      img.classList.toggle("is-active", i === index);
      if (i === index) img.loading = "eager";
    });
    if (stageNum) stageNum.textContent = String(index + 1).padStart(2, "0");
  }
  stepHeads.forEach((head) => {
    head.addEventListener("click", () => activateStep(Number(head.dataset.step)));
  });
  if (stepImgs.length) stepImgs[0].classList.add("is-active");

  /* ---------- review slider ---------- */
  const reviews = Array.from(document.querySelectorAll(".review"));
  const dots = Array.from(document.querySelectorAll(".dot"));
  const slider = document.getElementById("review-slider");
  let current = 0;
  let timer = null;
  let stopped = false;

  function showReview(index, fromAuto) {
    if (index === current) return;
    const prev = current;
    current = (index + reviews.length) % reviews.length;
    reviews.forEach((r, i) => {
      r.classList.toggle("is-active", i === current);
      r.classList.toggle("was-active", i === prev);
    });
    dots.forEach((d, i) => d.classList.toggle("is-active", i === current));
    if (!fromAuto) stopped = true; // user took control: stop auto-advance
  }
  function startAuto() {
    if (reducedMotion || stopped || timer) return;
    timer = window.setInterval(() => showReview(current + 1, true), 7000);
  }
  function stopAuto() {
    if (timer) { window.clearInterval(timer); timer = null; }
  }

  document.querySelector("[data-prev]").addEventListener("click", () => { stopAuto(); showReview(current - 1); });
  document.querySelector("[data-next]").addEventListener("click", () => { stopAuto(); showReview(current + 1); });
  dots.forEach((d) => d.addEventListener("click", () => { stopAuto(); showReview(Number(d.dataset.dot)); }));
  if (slider) {
    slider.addEventListener("mouseenter", stopAuto);
    slider.addEventListener("focusin", stopAuto);
    slider.addEventListener("mouseleave", startAuto);
    slider.addEventListener("focusout", startAuto);
  }
  startAuto();

  const lightbox = document.getElementById("lightbox");
const lightboxImg = document.getElementById("lightbox-img");
const closeLightbox = () => { if (lightbox && lightbox.open) lightbox.close(); };
  if (lightbox) {
    lightbox.addEventListener("click", (e) => {
      if (e.target === lightbox) closeLightbox();
    });
    const closeBtn = document.getElementById("lightbox-close");
    if (closeBtn) closeBtn.addEventListener("click", closeLightbox);
  }

  /* ---------- mobile menu ---------- */
  const menuToggle = document.getElementById("menu-toggle");
  const mobileMenu = document.getElementById("mobile-menu");

  function openMenu() {
    if (!mobileMenu) return;
    mobileMenu.hidden = false;
    requestAnimationFrame(() => mobileMenu.classList.add("open"));
    menuToggle.setAttribute("aria-expanded", "true");
    menuToggle.setAttribute("aria-label", "Close menu");
    document.body.style.overflow = "hidden";
    const first = mobileMenu.querySelector("a");
    if (first) first.focus({ preventScroll: true });
  }
  function closeMenu() {
    if (!mobileMenu || mobileMenu.hidden) return;
    mobileMenu.classList.remove("open");
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Open menu");
    document.body.style.overflow = "";
    window.setTimeout(() => { mobileMenu.hidden = true; }, 320);
    menuToggle.focus({ preventScroll: true });
  }
  if (menuToggle && mobileMenu) {
    menuToggle.addEventListener("click", () => {
      mobileMenu.hidden ? openMenu() : closeMenu();
    });
    mobileMenu.querySelectorAll("a").forEach((a) => a.addEventListener("click", closeMenu));
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") { closeMenu(); closeLightbox(); }
    });
  }

  /* ---------- reservation form (honest demo: no endpoint yet) ---------- */
  const form = document.getElementById("reserve-form");
  const note = document.getElementById("form-note");
  if (form && note) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      note.textContent = "Nothing was sent. This demo form needs a booking endpoint before it can take reservations.";
    });
  }
})();
