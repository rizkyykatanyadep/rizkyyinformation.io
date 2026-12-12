/* =====================================================
   RizkyyInformation — animasi intro
   Teks masuk huruf per huruf, lalu bintang berputar
   mengelilingi teks. Bisa di-skip (tombol Skip / Esc / Enter).
   ===================================================== */
(function RizkyyInformation() {
  const intro = document.getElementById("intro");
  if (!intro) { document.body.classList.remove("intro-active"); document.body.classList.add("ready"); return; }
  const skip = document.getElementById("introSkip");
  const stage = document.getElementById("introStage");
  const text = document.getElementById("introText");
  const layer = document.getElementById("starLayer");

  const LETTER_STEP = 75;   // jeda antar huruf (ms)
  const ORBIT_TIME = 3000;  // lama bintang berputar setelah teks lengkap (ms)

  let done = false, raf = 0;
  const timers = [];
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));

  function finish() {
    if (done) return;
    done = true;
    timers.forEach(clearTimeout);
    cancelAnimationFrame(raf);
    intro.classList.add("out");
    document.body.classList.remove("intro-active");
    document.body.classList.add("ready");
    document.removeEventListener("keydown", onKey);
    setTimeout(() => intro.remove(), 1000);
  }
  function onKey(e) {
    if (e.key === "Escape" || e.key === "Enter") { e.preventDefault(); finish(); }
  }

  if (matchMedia("(prefers-reduced-motion: reduce)").matches) { finish(); return; }

  // 1) Huruf masuk satu-satu
  let count = 0;
  intro.querySelectorAll(".intro-line").forEach(line => {
    [...line.dataset.text].forEach(ch => {
      const s = document.createElement("span");
      s.className = "ch";
      s.setAttribute("aria-hidden", "true");
      s.textContent = ch;
      s.style.setProperty("--cd", (300 + count * LETTER_STEP) + "ms");
      line.appendChild(s);
      count++;
    });
  });
  const lettersDone = 300 + count * LETTER_STEP + 550;

  // 2) Bintang berputar mengelilingi teks
  const STAR = '<svg viewBox="0 0 24 24"><path d="M12 0C13 8 16 11 24 12 16 13 13 16 12 24 11 16 8 13 0 12 8 11 11 8 12 0Z"/></svg>';
  const TRAIL = 9;
  const stars = [];
  for (let k = 0; k < TRAIL; k++) {
    const el = document.createElement("div");
    el.className = "star";
    el.innerHTML = STAR;
    layer.appendChild(el);
    stars.push(el);
  }
  function startOrbit() {
    const sr = stage.getBoundingClientRect();
    const tr = text.getBoundingClientRect();
    const cx = tr.left - sr.left + tr.width / 2;
    const cy = tr.top - sr.top + tr.height / 2;
    const a = tr.width / 2 + 36;
    const b = tr.height / 2 + 34;
    layer.classList.add("on");
    const t0 = performance.now();
    (function frame(now) {
      const t = (now - t0) / 1000;
      stars.forEach((el, k) => {
        const ang = t * 2.3 - k * 0.12 - Math.PI / 2;
        el.style.transform =
          `translate(${cx + a * Math.cos(ang)}px, ${cy + b * Math.sin(ang)}px) rotate(${t * 200 - k * 25}deg) scale(${1 - k * 0.09})`;
        el.style.opacity = String(Math.max(0, 1 - k * 0.12));
      });
      raf = requestAnimationFrame(frame);
    })(t0);
    later(finish, ORBIT_TIME);
  }
  later(startOrbit, lettersDone);

  skip.addEventListener("click", finish);
  document.addEventListener("keydown", onKey);
})();

/* =====================================================
   Foto profil: bisa digeser, ditahan = berubah jadi Venom,
   dilepas = balik ke foto awal.
   - Foto Venom: taruh file "venom.jpg" di folder yang sama.
   - Kalau venom.jpg belum ada, foto kamu otomatis jadi
     gelap + efek tinta sebagai gantinya.
   ===================================================== */
(function photoInteraction() {
  const frame = document.getElementById("photoFrame");
  const img = document.getElementById("profilePhoto");
  const hint = document.getElementById("photoHint");
  if (!frame || !img) return;

  const ORIGINAL = img.getAttribute("src");
  const VENOM = "venom.jpg";
  const RETURN_ON_RELEASE = true; // false = foto tetap di posisi terakhir setelah dilepas

  let hasVenom = false;
  const probe = new Image();
  probe.onload = () => { hasVenom = true; };
  probe.src = VENOM;

  let held = false, x = 0, y = 0, sx = 0, sy = 0, tilt = 0, lastX = 0, base = null;
  let morphTimer, tiltTimer;

  function morph() {
    frame.classList.add("morphing");
    clearTimeout(morphTimer);
    morphTimer = setTimeout(() => frame.classList.remove("morphing"), 650);
  }
  function toVenom() {
    morph();
    frame.classList.add("venom");
    if (hasVenom) setTimeout(() => { if (held) img.src = VENOM; }, 150);
    else frame.classList.add("no-venom-img");
  }
  function toNormal() {
    morph();
    frame.classList.remove("venom", "no-venom-img");
    setTimeout(() => { if (!held) img.src = ORIGINAL; }, 150);
  }
  function setPos() {
    frame.style.setProperty("--x", x + "px");
    frame.style.setProperty("--y", y + "px");
    frame.style.setProperty("--r", tilt + "deg");
  }
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  function press(e) {
    if (held) return;
    held = true;
    const r = frame.getBoundingClientRect();
    base = { left: r.left - x, top: r.top - y, w: r.width, h: r.height };
    sx = e.clientX - x; sy = e.clientY - y; lastX = e.clientX;
    frame.classList.add("dragging");
    hint && hint.classList.add("gone");
    toVenom();
  }
  function release() {
    if (!held) return;
    held = false;
    frame.classList.remove("dragging");
    tilt = 0;
    if (RETURN_ON_RELEASE) { x = 0; y = 0; }
    setPos();
    toNormal();
  }

  frame.addEventListener("pointerdown", e => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    frame.setPointerCapture(e.pointerId);
    press(e);
  });
  frame.addEventListener("pointermove", e => {
    if (!held) return;
    x = clamp(e.clientX - sx, -base.left, window.innerWidth - base.left - base.w);
    y = clamp(e.clientY - sy, -base.top, window.innerHeight - base.top - base.h);
    tilt += (clamp((e.clientX - lastX) * 0.7, -12, 12) - tilt) * 0.3;
    lastX = e.clientX;
    setPos();
    clearTimeout(tiltTimer);
    tiltTimer = setTimeout(() => { tilt = 0; setPos(); }, 90);
  });
  frame.addEventListener("pointerup", release);
  frame.addEventListener("pointercancel", release);
  frame.addEventListener("contextmenu", e => e.preventDefault());

  // Keyboard: tahan Spasi / Enter untuk berubah
  frame.setAttribute("tabindex", "0");
  frame.setAttribute("role", "img");
  frame.addEventListener("keydown", e => {
    if ((e.key === " " || e.key === "Enter") && !e.repeat) {
      e.preventDefault();
      press({ clientX: 0, clientY: 0 });
    }
  });
  frame.addEventListener("keyup", e => {
    if (e.key === " " || e.key === "Enter") release();
  });
})();

// Tahun otomatis
document.getElementById("year").textContent = new Date().getFullYear();

// Animasi elemen saat masuk ke layar
const revealItems = document.querySelectorAll(".reveal");
if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver((entries, obs) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        obs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  revealItems.forEach(item => observer.observe(item));
} else {
  revealItems.forEach(item => item.classList.add("visible"));
}


/* =====================================================
   Liquid glass + 3D
   ===================================================== */

// Chrome/Edge: aktifkan pembiasan kaca (SVG filter di backdrop-filter)
(function detectRefraction() {
  const brands = (navigator.userAgentData && navigator.userAgentData.brands) || [];
  if (brands.some(b => /Chromium/i.test(b.brand))) document.documentElement.classList.add("lg-refract");
})();

// Indikator navbar yang bergeser seperti cairan
(function navIndicator() {
  const nav = document.querySelector(".nav-glass");
  if (!nav) return;
  const links = [...nav.querySelectorAll("a")];
  const ind = document.createElement("span");
  ind.className = "nav-indicator";
  ind.setAttribute("aria-hidden", "true");
  nav.prepend(ind);

  let hovered = null;
  const activeLink = () => links.find(a => a.classList.contains("active")) || null;
  function place() {
    const a = hovered || activeLink();
    if (!a) { ind.style.opacity = "0"; return; }
    ind.style.opacity = "1";
    ind.style.width = a.offsetWidth + "px";
    ind.style.transform = `translateX(${a.offsetLeft}px)`;
  }
  links.forEach(a => {
    a.addEventListener("pointerenter", () => { hovered = a; place(); });
    a.addEventListener("pointerleave", () => { hovered = null; place(); });
    a.addEventListener("focus", () => { hovered = a; place(); });
    a.addEventListener("blur", () => { hovered = null; place(); });
    new MutationObserver(place).observe(a, { attributes: true, attributeFilter: ["class"] });
  });
  window.addEventListener("resize", place);
  place();
})();

// Parallax mouse di hero + cahaya mengikuti kursor + tilt 3D kartu
(function pointerEffects() {
  if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;

  const hero = document.querySelector(".hero-visual");
  const glow = document.getElementById("cursorGlow");
  let pending = null, raf = 0;

  window.addEventListener("pointermove", e => {
    if (e.pointerType !== "mouse") return;
    pending = e;
    if (!raf) raf = requestAnimationFrame(() => {
      raf = 0;
      const ev = pending;
      if (hero) {
        hero.style.setProperty("--px", ((ev.clientX / innerWidth - 0.5) * 2).toFixed(3));
        hero.style.setProperty("--py", ((ev.clientY / innerHeight - 0.5) * 2).toFixed(3));
      }
      if (glow) {
        glow.classList.add("on");
        glow.style.setProperty("--cx", ev.clientX + "px");
        glow.style.setProperty("--cy", ev.clientY + "px");
      }
    });
  }, { passive: true });

  // Tilt 3D: selector, kemiringan maksimum (derajat)
  const targets = [[".project-card", 9], [".about-points div", 10], [".skill-item", 4.5], [".social-btn", 8]];
  targets.forEach(([sel, max]) => {
    document.querySelectorAll(sel).forEach(el => {
      el.setAttribute("data-tilt", "");
      let r = 0;
      el.addEventListener("pointerenter", () => el.classList.add("tilting"));
      el.addEventListener("pointermove", e => {
        if (e.pointerType !== "mouse") return;
        cancelAnimationFrame(r);
        r = requestAnimationFrame(() => {
          const b = el.getBoundingClientRect();
          const x = (e.clientX - b.left) / b.width;
          const y = (e.clientY - b.top) / b.height;
          el.style.setProperty("--ry", ((x - 0.5) * 2 * max).toFixed(2) + "deg");
          el.style.setProperty("--rx", ((0.5 - y) * 2 * max).toFixed(2) + "deg");
          el.style.setProperty("--tx", ((x - 0.5) * 2).toFixed(3));
          el.style.setProperty("--ty", ((y - 0.5) * 2).toFixed(3));
          el.style.setProperty("--mx", (x * 100).toFixed(1) + "%");
          el.style.setProperty("--my", (y * 100).toFixed(1) + "%");
        });
      });
      el.addEventListener("pointerleave", () => {
        cancelAnimationFrame(r);
        el.classList.remove("tilting");
        ["--rx", "--ry", "--tx", "--ty"].forEach(p => el.style.removeProperty(p));
      });
    });
  });
})();

/* =====================================================
   PAGER — scroll wajib satu-satu
   Hanya satu section yang terlihat. Section lain tersembunyi
   sampai kamu scroll / geser ke bawah (atau pakai menu, titik
   di kanan, atau keyboard). Tidak ada scroll bebas.
   Kalau isi satu section lebih tinggi dari layar (HP kecil),
   isinya bisa digulir di dalam section itu; pindah section
   baru terjadi setelah sampai ujung dan gesek lagi.
   ===================================================== */
(function pager() {
  const panels = [...document.querySelectorAll(".panel")];
  if (!panels.length) return;
  const navLinks = [...document.querySelectorAll(".nav-glass a")];
  const progress = document.getElementById("progress");
  const backToTop = document.getElementById("backToTop");
  const dotsBox = document.getElementById("pagerDots");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const TRANSITION = reduce ? 0 : 900;

  const idOf = p => p.id || "home";
  const labelOf = p => ({ home: "Beranda", about: "About", projects: "Project", skills: "Skill", contact: "Contact" })[idOf(p)] || idOf(p);

  // Elemen di dalam tiap panel yang muncul berurutan
  const stagger = ["#about .section-heading", "#about .about-lead", "#about .about-detail",
    "#projects .section-heading", "#projects .project-card",
    "#skills .section-heading", "#skills .skills-intro", "#skills .skill-item",
    "#contact .eyebrow", "#contact h2", "#contact .contact-copy", "#contact .social-btn"];
  stagger.forEach(sel => document.querySelectorAll(sel).forEach((el, k) => {
    el.classList.add("st");
    const group = sel.split(" ")[0];
    const sameGroup = [...document.querySelectorAll(stagger.filter(s => s.startsWith(group)).join(","))];
    el.style.setProperty("--i", sameGroup.indexOf(el));
  }));

  // Titik indikator
  const dots = panels.map((p, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.setAttribute("aria-label", labelOf(p));
    b.title = labelOf(p);
    b.addEventListener("click", () => go(i));
    dotsBox.appendChild(b);
    return b;
  });

  let index = 0, locked = false, lockTimer = 0;

  function render() {
    panels.forEach((p, i) => {
      p.classList.toggle("is-active", i === index);
      p.classList.toggle("is-before", i < index);
      p.setAttribute("aria-hidden", i === index ? "false" : "true");
      if (i === index) p.removeAttribute("inert"); else p.setAttribute("inert", "");
    });
    dots.forEach((d, i) => { d.classList.toggle("on", i === index); d.toggleAttribute("aria-current", i === index); });
    const id = idOf(panels[index]);
    navLinks.forEach(a => a.classList.toggle("active", a.getAttribute("href") === "#" + id));
    if (progress) progress.style.transform = `scaleX(${(index + 1) / panels.length})`;
    if (backToTop) backToTop.classList.toggle("visible", index > 0);
    document.body.classList.toggle("at-last", index === panels.length - 1);
  }

  function go(i) {
    i = Math.max(0, Math.min(panels.length - 1, i));
    if (i === index || locked) return;
    index = i;
    panels[index].scrollTop = 0;
    render();
    locked = true;
    clearTimeout(lockTimer);
    lockTimer = setTimeout(() => { locked = false; }, TRANSITION + 80);
    try { history.replaceState(null, "", "#" + idOf(panels[index])); } catch (_) {}
  }
  window.__goPage = go; // untuk debugging / dipakai tombol lain

  const active = () => panels[index];
  const canScroll = (el, dir) => {                   // dir: +1 turun, -1 naik
    const max = el.scrollHeight - el.clientHeight;
    if (max <= 2) return false;
    return dir > 0 ? el.scrollTop < max - 2 : el.scrollTop > 2;
  };
  const introOn = () => document.body.classList.contains("intro-active");

  /* ---- Mouse wheel / trackpad ---- */
  let wheelSum = 0, wheelReset = 0, consumed = false, lastWheel = 0;
  window.addEventListener("wheel", e => {
    if (e.ctrlKey) return;                                       // zoom
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;         // geser horizontal
    if (introOn()) { e.preventDefault(); return; }
    const dir = e.deltaY > 0 ? 1 : -1;
    const el = active();
    const now = performance.now();
    const gap = now - lastWheel;
    lastWheel = now;

    if (!locked && !consumed && canScroll(el, dir)) return;       // gulir di dalam section yang tinggi
    e.preventDefault();                                           // tidak ada scroll bebas

    // satu gesekan = satu halaman. Momentum trackpad (event beruntun) diabaikan
    // sampai ada jeda singkat.
    if (gap >= 120 && !locked) consumed = false;
    if (consumed || locked) return;

    clearTimeout(wheelReset);
    wheelReset = setTimeout(() => { wheelSum = 0; }, 160);
    wheelSum += e.deltaY;
    if (Math.abs(wheelSum) < 40) return;                          // abaikan gesekan kecil tak sengaja
    wheelSum = 0;
    consumed = true;
    go(index + dir);
  }, { passive: false });

  /* ---- Sentuhan (HP / tablet) ---- */
  let t0 = null;
  window.addEventListener("touchstart", e => {
    if (introOn() || e.touches.length !== 1) { t0 = null; return; }
    const t = e.touches[0];
    t0 = { x: t.clientX, y: t.clientY, st: active().scrollTop, time: performance.now() };
  }, { passive: true });
  window.addEventListener("touchend", e => {
    if (!t0) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - t0.x, dy = t.clientY - t0.y;
    const start = t0; t0 = null;
    if (Math.abs(dy) < 55 || Math.abs(dx) > Math.abs(dy) * 0.8) return;   // harus gesekan vertikal yang jelas
    const dir = dy < 0 ? 1 : -1;                                           // geser ke atas = halaman berikutnya
    const el = active();
    if (el.scrollTop !== start.st) return;                                  // section tinggi masih menggulir di dalam
    if (canScroll(el, dir)) return;                                         // belum sampai ujung
    go(index + dir);
  }, { passive: true });

  /* ---- Keyboard ---- */
  window.addEventListener("keydown", e => {
    if (introOn() || e.altKey || e.ctrlKey || e.metaKey) return;
    const tag = (document.activeElement && document.activeElement.tagName) || "";
    if (/INPUT|TEXTAREA|SELECT/.test(tag)) return;
    const k = e.key;
    let dir = 0;
    if (k === "ArrowDown" || k === "PageDown") dir = 1;
    else if (k === "ArrowUp" || k === "PageUp") dir = -1;
    else if (k === " " && !/BUTTON|A/.test(tag)) dir = e.shiftKey ? -1 : 1;
    else if (k === "Home") { e.preventDefault(); go(0); return; }
    else if (k === "End") { e.preventDefault(); go(panels.length - 1); return; }
    if (!dir) return;
    e.preventDefault();
    const el = active();
    if (canScroll(el, dir)) { el.scrollBy({ top: dir * el.clientHeight * 0.8, behavior: "smooth" }); return; }
    go(index + dir);
  });

  /* ---- Link internal (#about, #projects, ...) ---- */
  document.addEventListener("click", e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute("href").slice(1);
    const i = panels.findIndex(p => idOf(p) === id);
    if (i < 0) return;
    e.preventDefault();
    go(i);
  });
  if (backToTop) backToTop.addEventListener("click", () => go(0));

  // Buka langsung ke section dari URL (#projects dst.)
  const h = location.hash.slice(1);
  const start = panels.findIndex(p => idOf(p) === h);
  if (start > 0) index = start;
  render();
})();
