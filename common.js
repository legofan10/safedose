// Shared by every page: helpers, dragging, the simple reader, menu and links.
(function () {
  const { glint, rng, gauss } = window.SafeDose, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = x => x * x * (3 - 2 * x);
  const wait = ms => new Promise(r => setTimeout(r, ms)), DARK = [0.085, 0.095, 0.125];

  // Runs fn on every frame, but only while el is on screen.
  function whileVisible(el, fn) {
    let on = false, id = 0; const loop = t => { fn(t); if (on) id = requestAnimationFrame(loop); };
    new IntersectionObserver(([e]) => { if (e.isIntersecting && !on) { on = true; id = requestAnimationFrame(loop); } else if (!e.isIntersecting) { on = false; cancelAnimationFrame(id); } }, { rootMargin: "80px" }).observe(el);
  }
  // Calls fn while the page scrolls (and once at the start).
  function onScroll(fn) { let q = 0; const go = () => { q = 0; fn(); }, ask = () => { if (!q) q = requestAnimationFrame(go); }; addEventListener("scroll", ask, { passive: true }); addEventListener("resize", ask); fn(); }
  // Drag (or arrow keys) to turn something. move(dx, dy) is in pixels.
  function drag(el, move, end) {
    let p = null; el.tabIndex = 0;
    el.addEventListener("pointerdown", e => { p = [e.clientX, e.clientY]; el.setPointerCapture(e.pointerId); el.classList.add("grab"); });
    el.addEventListener("pointermove", e => { if (!p) return; move(e.clientX - p[0], e.pointerType === "touch" ? 0 : e.clientY - p[1]); p = [e.clientX, e.clientY]; });
    ["pointerup", "pointercancel"].forEach(n => el.addEventListener(n, () => { p = null; el.classList.remove("grab"); end && end(); }));
    el.addEventListener("keydown", e => { const k = { ArrowLeft: [-24, 0], ArrowRight: [24, 0], ArrowUp: [0, -24], ArrowDown: [0, 24] }[e.key]; if (k) { e.preventDefault(); move(...k); } });
  }

  // A simple version of our reader: five lights, then place, color and flash, plus the print check (does each bright point go bright and dark?).
  const LIGHTS = [[0, 0.3, 3.4], [1.5, 0.2, 3.2], [-1.5, 0.2, 3.2], [0.1, 1.7, 3.2], [-0.1, -1.4, 3.2]], pattern = f => LIGHTS.map(l => glint(f, l, 6));
  // What the camera reads: a few flakes missed, small errors in place and brightness. A print has the same dots but never changes.
  function read(flakes, print) {
    const r = rng(Math.floor(Math.random() * 1e9));
    return flakes.filter(() => r() > 0.07).map(f => ({ src: f, x: f.x + gauss(r) * 0.005, y: f.y + gauss(r) * 0.005, z: f.z, c: r() > 0.03 ? f.c : (f.c + 1) % 4, pat: (print ? [0.6, 0.6, 0.6, 0.6, 0.6] : pattern(f)).map(v => clamp(v + gauss(r) * 0.06)) }));
  }
  function compare(record, scan) {
    const used = new Set(), pairs = [];
    record.forEach(f => { let best = -1, bd = 0.022; scan.forEach((s, i) => { const d = Math.hypot(s.x - f.x, s.y - f.y); if (!used.has(i) && s.c === f.c && d < bd) { bd = d; best = i; } }); if (best >= 0) { used.add(best); pairs.push([f, scan[best]]); } });
    let ab = 0, aa = 0, bb = 0;                                         // correlation of each flake's five brightnesses, its own average removed
    pairs.forEach(([f, s]) => { const m = p => p.reduce((a, b) => a + b) / 5, mf = m(f.pat), ms = m(s.pat); f.pat.forEach((v, i) => { const a = v - mf, b = s.pat[i] - ms; ab += a * b; aa += a * a; bb += b * b; }); });
    // Print check: for each bright point, 1 - (its dimmest photo / its brightest photo); the middle value over the scan. A mirror swings toward 1, ink stays near 0.
    const sw = scan.map(s => 1 - Math.min(...s.pat) / Math.max(0.05, ...s.pat)).sort((a, b) => a - b);
    return { place: pairs.length / record.length, flash: pairs.length >= 20 ? Math.max(0, ab / Math.sqrt(aa * bb || 1)) : null, swing: sw.length >= 20 ? sw[sw.length >> 1] : null, hit: used };
  }
  window.SafeDose.ui = { $, $$, still, clamp, ease, wait, DARK, whileVisible, onScroll, drag, LIGHTS, pattern, read, compare };

  /* ---------- the coated pill shown on this page: a new random one each time the page opens ---------- */
  const HUE = ["#f2b01e", "#f0568c", "#12b5a0", "#3d6bff"], fresh1 = () => Math.floor(Math.random() * 4e9) + 1;
  const sample = {
    seed: fresh1(), listen: [],
    flakes(n = 300, size = 1.2) { return window.SafeDose.makeFlakes(this.seed, n, size); },
    name() { const h = (this.seed >>> 0).toString(16).toUpperCase().padStart(8, "0"); return h.slice(0, 4) + "-" + h.slice(4); },
    renew() { this.seed = fresh1(); this.listen.forEach(f => f()); }
  };
  // The SafeDose lettering, drawn for us from the shape mica grows in: straight sides, 30 degree slopes, 120 degree corners.
  const WORD = { d: "M84.0 41.2L84.0 24.2L42.0 0.0L0.0 24.2L0.0 52.0L57.0 87.9L57.0 92.2L42.0 100.8L27.0 92.2L27.0 77.2L0.0 92.8L0.0 107.8L42.0 132.0L84.0 107.8L84.0 80.0L27.0 44.1L27.0 39.8L42.0 31.2L57.0 39.8L57.0 56.8ZM97.0 24.2L139.0 0.0L181.0 24.2L181.0 132.0L154.0 132.0L154.0 98.0L124.0 98.0L124.0 132.0L97.0 132.0ZM124.0 39.8L124.0 74.0L154.0 74.0L154.0 39.8L139.0 31.2ZM194.0 0.0L272.0 0.0L256.4 27.0L221.0 27.0L221.0 52.0L260.0 52.0L244.4 79.0L221.0 79.0L221.0 116.4L194.0 132.0ZM283.0 0.0L361.0 0.0L345.4 27.0L310.0 27.0L310.0 52.0L349.0 52.0L333.4 79.0L310.0 79.0L310.0 105.0L345.4 105.0L361.0 132.0L283.0 132.0ZM372.0 0.0L410.0 0.0L456.0 26.2L456.0 105.8L410.0 132.0L372.0 132.0ZM399.0 27.0L399.0 105.0L404.0 105.0L429.0 93.2L429.0 38.8L404.0 27.0ZM469.0 24.2L511.0 0.0L553.0 24.2L553.0 107.8L511.0 132.0L469.0 107.8ZM496.0 39.8L496.0 92.2L511.0 100.8L526.0 92.2L526.0 39.8L511.0 31.2ZM650.0 41.2L650.0 24.2L608.0 0.0L566.0 24.2L566.0 52.0L623.0 87.9L623.0 92.2L608.0 100.8L593.0 92.2L593.0 77.2L566.0 92.8L566.0 107.8L608.0 132.0L650.0 107.8L650.0 80.0L593.0 44.1L593.0 39.8L608.0 31.2L623.0 39.8L623.0 56.8ZM663.0 0.0L741.0 0.0L725.4 27.0L690.0 27.0L690.0 52.0L729.0 52.0L713.4 79.0L690.0 79.0L690.0 105.0L725.4 105.0L741.0 132.0L663.0 132.0Z", w: 739, h: 132 };
  Object.assign(window.SafeDose.ui, { sample, HUE, WORD });

  /* ---------- the page is coated too: flakes in the background flash as the light passes ---------- */
  const torch = { x: innerWidth * 0.68, y: innerHeight * 0.42, seen: -1e9, tilt: false }; window.SafeDose.ui.torch = torch;
  const cv = document.createElement("canvas"); cv.id = "coat"; cv.setAttribute("aria-hidden", "true"); const solo = document.body.classList.contains("solo"); if (!solo) document.body.prepend(cv);          // the app page has no flakes behind it
  const g = cv.getContext("2d"), r0 = rng(88), TILE = 1500, bits = Array.from({ length: 260 }, () => ({ x: r0(), y: r0() * TILE, s: 2.2 + 4 * r0() ** 2, c: Math.floor(r0() * 4), a: r0() * 6, nx: Math.tan(gauss(r0) * 0.16), ny: Math.tan(gauss(r0) * 0.16), k: 5 + Math.floor(r0() * 3) }));
  // Flakes stay out from under the words. The list of text boxes is refreshed now and then because parts of the page change size.
  let words = [], fresh = -1e9; const clear = () => { const now = performance.now(); if (now - fresh < 600) return; fresh = now; words = $$("h1,h2,h3,p,li,button,summary,label,figcaption,.stop,.meter,.slide,.dotgrid,.scrub,.chain,.throws,.picks,.nav a,.year,#c-trip,#c-num,#hist,#thick,.marks b,.marks span").map(e => e.getBoundingClientRect()).filter(r => r.width && r.bottom > -400 && r.top < innerHeight + 400).map(r => [r.left - 6, r.top + scrollY - 4, r.right + 6, r.bottom + scrollY + 4]); };
  let queued = 0; const ask = () => { if (!queued && !solo) queued = requestAnimationFrame(paint); };
  function paint() {
    queued = 0; clear(); const d = Math.min(2, devicePixelRatio || 1), w = innerWidth, h = innerHeight; if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); }
    g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); const R = Math.max(420, w * 0.36), l = g.createRadialGradient(torch.x, torch.y, 0, torch.x, torch.y, R); l.addColorStop(0, "#fffffff0"); l.addColorStop(0.45, "#ffffff70"); l.addColorStop(1, "#ffffff00"); g.fillStyle = l; g.fillRect(0, 0, w, h);
    const n = Math.min(bits.length, Math.round(w * TILE / 9000));
    for (let i = 0; i < n; i++) {
      const b = bits[i]; let y = (b.y - scrollY) % TILE; if (y < 0) y += TILE; if (y > h + 10) continue;
      // Same rule as a real flake: it flashes when it faces halfway between the flashlight and the camera above.
      const x = b.x * w; let room = 99; for (const q of words) { const p = y + scrollY; room = Math.min(room, Math.hypot(Math.max(q[0] - x, 0, x - q[2]), Math.max(q[1] - p, 0, p - q[3]))); if (!room) break; } if (!room) continue; const lx = (torch.x - x) / 460, ly = (torch.y - y) / 460, L = Math.sqrt(lx * lx + ly * ly + 1), hz = 1 / L + 1, a = Math.hypot(lx / L / hz - b.nx, ly / L / hz - b.ny) / 0.11, v = Math.exp(-a * a / 2), s = b.s * (1 + v * 0.5);
      g.save(); g.translate(x, y); g.rotate(b.a); g.globalAlpha = 0.28 + 0.72 * v; g.fillStyle = HUE[b.c]; g.beginPath(); for (let k = 0; k < b.k; k++) { const q = k / b.k * 6.283; g.lineTo(Math.cos(q) * s, Math.sin(q) * s * (0.7 + 0.15 * ((k * 7) % 3))); } g.fill();
      if (v > 0.35) { g.rotate(-b.a); g.globalAlpha = v; const q = Math.min(b.s * (2 + 5 * v), room + 4); g.beginPath(); g.moveTo(0, -q); g.quadraticCurveTo(0, 0, q, 0); g.quadraticCurveTo(0, 0, 0, q); g.quadraticCurveTo(0, 0, -q, 0); g.quadraticCurveTo(0, 0, 0, -q); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.arc(0, 0, Math.min(b.s * 0.45, q * 0.14), 0, 7); g.fill(); }
      g.restore();
    }
  }
  addEventListener("pointermove", e => { torch.x = e.clientX; torch.y = e.clientY; torch.seen = performance.now(); ask(); }, { passive: true });
  addEventListener("deviceorientation", e => { if (e.gamma === null || e.beta === null) return; torch.x = innerWidth * (0.5 + clamp(e.gamma / 50, -0.6, 0.6)); torch.y = innerHeight * (0.45 + clamp((e.beta - 45) / 60, -0.6, 0.6)); torch.tilt = true; torch.seen = performance.now(); ask(); });
  addEventListener("scroll", ask, { passive: true }); addEventListener("resize", ask); paint();
  if (!still && !solo) setInterval(() => { if (document.hidden || performance.now() - torch.seen < 3000) return; const t = performance.now() / 2600; torch.x = innerWidth * (0.55 + 0.33 * Math.sin(t)); torch.y = innerHeight * (0.45 + 0.28 * Math.cos(t * 0.8)); ask(); }, 50);

  const S = window.SITE || {}, id = (S.video || "").match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/), vm = (S.video || "").match(/vimeo\.com\/(\d+)/);
  if ((id || vm) && $("#video")) { const f = document.createElement("iframe"); f.src = id ? `https://www.youtube-nocookie.com/embed/${id[1]}` : `https://player.vimeo.com/video/${vm[1]}`; f.title = "SafeDose Innovation Video"; f.loading = "lazy"; f.allow = "fullscreen; picture-in-picture"; f.allowFullscreen = true; $("#frame").append(f); $("#video").hidden = false; }
  const c = $("#contact"), link = (h, x) => { const a = document.createElement("a"); a.href = h; a.textContent = x; c.append(a); c.hidden = false; };
  if (S.email) link("mailto:" + S.email, S.email); if (S.instagram) link(S.instagram, "Instagram");

  /* ---------- blister pack menu: one pill per part, popped once you have been there ---------- */
  const pack = $("#pack");
  if (pack) {
    pack.querySelectorAll("a").forEach(a => { if ($(a.getAttribute("href")).hidden) a.remove(); });
    const links = [...pack.querySelectorAll("a")], secs = links.map(a => $(a.getAttribute("href")));
    links.forEach(a => a.insertAdjacentHTML("afterbegin", "<i><u></u></i>"));
    onScroll(() => { const y = innerHeight * 0.45; let at = -1; secs.forEach((s, i) => { if (s.getBoundingClientRect().top < y) at = i; }); links.forEach((a, i) => { a.classList.toggle("popped", i <= at); if (i === at) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); }); });
  }

  /* ---------- top menu on small screens ---------- */
  const open = $("#menu"), nav = $("#nav");
  if (open) { const set = on => { nav.classList.toggle("open", on); document.documentElement.classList.toggle("locked", on); open.setAttribute("aria-expanded", on); open.textContent = on ? "Close" : "Menu"; }; open.addEventListener("click", () => set(!nav.classList.contains("open"))); addEventListener("keydown", e => { if (e.key === "Escape" && nav.classList.contains("open")) { set(false); open.focus(); } }); nav.querySelectorAll("nav a").forEach(a => a.addEventListener("click", () => set(false))); addEventListener("pageshow", () => set(false)); }
})();
