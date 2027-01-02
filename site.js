(function () {
  const { Tablet, makeFlakes, glint, rng, ui } = window.SafeDose, { $, $$, still, clamp, ease, wait, DARK, whileVisible, onScroll, drag, LIGHTS, pattern, read, compare, sample, torch, HUE } = ui;
  const LOOK = { body: DARK, amb: 0.28, dim: 0.98 }, GREY = { body: [0.5, 0.54, 0.57], amb: 0.2, dim: 0.76 };

  /* ---------- hero: a coated pill, lit by the same light as the page ---------- */
  if ($("#c-hero")) {
    const c = $("#c-hero"), sec = $("#pill"), t = new Tablet(c, { flakes: sample.flakes(420, 1.05), ...LOOK, rx: -0.5, ry: -0.3, scale: 0.8 }), now = [0.6, 1.6]; let held = -1e9, run = 0, vx = 0;
    const place = () => { const wide = innerWidth > 860; const mid = innerWidth > 560; t.scale = wide ? Math.min(0.76, 0.48 * innerWidth / innerHeight) : mid ? 0.52 : 0.72; t.off = wide ? [0.4, 0.06] : mid ? [0.16, -0.3] : [0.12, -0.33]; t.draw(); }; place(); addEventListener("resize", place);
   
    async function drop() { const me = ++run; if (!still) for (let i = 0; i <= 80 && me === run; i++) { t.fall = i / 80; await new Promise(requestAnimationFrame); } if (me === run) { t.fall = 1; t.draw(); } }
    sample.listen.push(() => { t.setFlakes(sample.flakes(420, 1.05)); drop(); }); $("#recoat").addEventListener("click", () => { sample.renew(); vx = 0.09; });
    drag(c, (x, y) => { held = performance.now(); t.ry = clamp(t.ry + x / 170, -1.2, 1.2); t.rx = clamp(t.rx + y / 170, -1.35, 0.6); vx = 0; t.draw(); });
    const aim = () => { const r = sec.getBoundingClientRect(); return [(torch.x / r.width * 2 - 1) * 2.4 - 0.4, (1 - (torch.y - r.top) / r.height * 2) * 2 + 1.1]; };
    whileVisible(sec, ms => { const G = aim(); now[0] += (G[0] - now[0]) * 0.12; now[1] += (G[1] - now[1]) * 0.12; t.light = [now[0], now[1], 3]; if (vx) { t.ry += vx; vx *= 0.93; if (Math.abs(vx) < 0.002) vx = 0; } else if (!still && ms - held > 2500) { t.ry += (-0.3 + now[0] * 0.05 - t.ry) * 0.04; t.rx += (-0.5 + now[1] * 0.03 - t.rx) * 0.04; } t.draw(); });
    if (!still) { t.fall = 0; drop(); }
    // iPhones ask before sharing tilt; other phones just send it.
    const E = window.DeviceOrientationEvent, b = $("#tilt"); if (E && E.requestPermission && matchMedia("(pointer: coarse)").matches) { b.hidden = false; b.addEventListener("click", () => E.requestPermission().then(() => { b.hidden = true; }).catch(() => { b.textContent = "Tilt is switched off on this phone"; })); }
  }

  /* ---------- history ---------- */
  if ($("#h-range")) {
    const H = [
      ["Someone poisoned the bottles", "Seven people in the Chicago area died after someone put cyanide in Tylenol capsules. Drug makers added foil seals, and federal rules for tamper-resistant packaging followed.", "The protection went on the <b>bottle</b>.", "bottle", "https://www.pbs.org/newshour/health/tylenol-murders-1982", "PBS NewsHour"],
      ["Fakes reached pharmacy shelves", "Counterfeit Lipitor, a cholesterol medicine, reached patients in ordinary 90-tablet bottles. More than 18 million tablets were recalled.", "<b>Nothing</b> on the tablets themselves was protected.", "none", "https://www.justice.gov/archive/criminal/cybercrime/press-releases/2006/albersPlea.htm", "U.S. Department of Justice"],
      ["Every package got a number", "A new federal law required drug makers to put a product identifier on each package and each case of medicine.", "The protection went on the <b>package</b>.", "box", "https://www.law.cornell.edu/uscode/text/21/360eee-1", "21 U.S.C. 360eee-1"],
      ["Fake pills arrived with no package at all", "In western states, Washington included, the share of overdose deaths with signs of counterfeit pills went from 4.7% in mid-2019 to 14.7% at the end of 2021.", "These pills had <b>no package</b> to protect.", "none", "https://www.cdc.gov/mmwr/volumes/72/wr/mm7235a3.htm", "CDC, 2023"],
      ["Protect the pill itself", "The pill is the one part of the medicine that always reaches the patient, so that’s where we want to put the proof.", "The protection goes on the <b>pill</b>.", "tablet", "", ""]], Y = ["1982", "2003", "2013", "2021", "Next"];
    const b = $$(".years button"), art = $("#h-art"), s = $("#h-range"), ride = $("#ride"), pin = $("#ride .ride-pin"), skip = $("#onward"), moving = [$("#h-year"), art, $("#h-title").parentElement]; let cur = -1, held = false, aim = 0, aimed = -1e9;
    const show = i => {
      if (i === cur) return; const [t, p, f, on, u, q] = H[i], way = i > cur ? 1 : -1; s.setAttribute("aria-valuetext", Y[i]); b.forEach((x, k) => x.setAttribute("aria-pressed", k === i)); $("#h-year").textContent = Y[i]; $("#h-title").textContent = t; $("#h-text").textContent = p; $("#h-fix").innerHTML = f; $("#h-src").innerHTML = u ? `Source: <a href="${u}">${q}</a>` : ""; art.dataset.on = on; art.dataset.i = i;
      if (cur >= 0 && !still) moving.forEach((e, k) => e.animate([{ opacity: 0, translate: `${way * (k ? 26 : 90)}px 0` }, { opacity: 1, translate: "0 0" }], { duration: 420, easing: "cubic-bezier(.2,.7,.2,1)" })); cur = i;
    };
    // The page holds still here while scrolling moves the slider. On very short screens it doesn't pin, and the slider works by hand.
    const room = () => ride.offsetHeight - pin.offsetHeight, put = v => { s.value = v; s.style.setProperty("--p", v * 25 + "%"); };
    const go = (v, how) => { if (room() < 200) { put(v); show(Math.round(v)); } else scrollTo({ top: ride.getBoundingClientRect().top + scrollY + (0.05 + 0.225 * v) * room(), behavior: how || (still ? "instant" : "smooth") }); };
    const step = k => { const now = performance.now(); aim = clamp((now - aimed < 700 ? aim : cur) + k, 0, 4); aimed = now; go(aim); };
    s.step = "any"; b.forEach((x, i) => x.addEventListener("click", () => go(i)));
    s.addEventListener("input", () => { held = true; put(+s.value); show(Math.round(s.value)); go(+s.value, "instant"); });
    s.addEventListener("change", () => { held = false; go(Math.round(s.value)); });
    s.addEventListener("keydown", e => { const k = { ArrowRight: 1, ArrowUp: 1, PageUp: 1, ArrowLeft: -1, ArrowDown: -1, PageDown: -1, Home: -9, End: 9 }[e.key]; if (k) { e.preventDefault(); step(k); } });
    put(0); show(0);
    onScroll(() => {
      const r = ride.getBoundingClientRect(), long = room() >= 200; skip.classList.toggle("on", long && r.top < innerHeight * 0.5 && r.bottom > innerHeight * 0.98); if (!long || held) return;
      const v = 4 * clamp((-r.top / room() - 0.05) / 0.9), k = Math.floor(v); put(still ? Math.round(v) : k + ease(clamp((v - k - 0.2) / 0.6))); show(Math.round(v));      // rests a moment on each year
    });
  }

  /* ---------- the Lipitor case: drag the pill along ---------- */
  if ($("#case-range")) {
    const S = [["The fakes looked right.", "Pfizer said the fakes closely resembled real Lipitor, though some may have been slightly thicker."], ["They came in normal-looking bottles.", "The tablets moved through a distributor and a repackager in 90-tablet bottles with printed lot numbers."], ["They sat on pharmacy shelves.", "The label was the only thing a pharmacist could check, and the label looked fine."], ["Patients took them.", "Some people noticed that their pills dissolved faster and tasted slightly bitter. A handful of those complaints started the FDA’s investigation."], ["Everything had to be pulled.", "The recall grew to more than 18 million tablets. If each tablet had been on record, a pharmacist could have checked a few before anyone took one."]];
    const s = $("#case-range"), pill = $("#case-pill"), show = i => { s.setAttribute("aria-valuetext", S[i][0]); $("#case-h").textContent = S[i][0]; $("#case-p").textContent = S[i][1]; pill.style.transform = `translateX(${[90, 295, 500, 705, 910][i]}px)`; $$("#case-map .stop").forEach((g, k) => { g.classList.toggle("on", k === i); g.classList.toggle("past", k < i); }); };
    s.addEventListener("input", () => show(+s.value)); show(0);
  }

  /* ---------- picture links: the light follows the pointer across each one ---------- */
  $$(".grid a").forEach(a => a.addEventListener("pointermove", e => { const r = a.getBoundingClientRect(); a.style.setProperty("--mx", (e.clientX - r.left) / r.width * 100 + "%"); a.style.setProperty("--my", (e.clientY - r.top) / r.height * 100 + "%"); }, { passive: true }));

  /* ---------- the story: lines light up as you scroll ---------- */
  { const l = $$("#story .say p"); onScroll(() => l.forEach(p => { const y = p.getBoundingClientRect().top / innerHeight; p.style.opacity = still ? 1 : clamp((0.92 - y) / 0.3, 0.14, 1); })); }

  /* ---------- how it works: scroll drives the coating ---------- */
  if ($("#c-how")) {
    const sec = $("#c-how").closest("section"), arts = $$(".steps article"), dots = $$(".dots i"), t = new Tablet($("#c-how"), { flakes: sample.flakes(420, 0.95), ...LOOK, showFilm: true, mist: true, drop: 0.62, coat1: 0, coat2: 0, fall: 0 }); let prev = "", p = 0; sample.listen.push(() => { t.setFlakes(sample.flakes(420, 0.95)); prev = ""; t.draw(); });
    const step = () => {
      const r = sec.getBoundingClientRect(), goal = clamp(-r.top / (r.height - innerHeight)); p += (goal - p) * (still ? 1 : 0.14); if (Math.abs(goal - p) < 0.0004) p = goal;
      const wide = innerWidth > 860, key = [p.toFixed(4), innerWidth, innerHeight].join(); if (key === prev) return; prev = key;
      const now = Math.min(3, Math.floor(goal * 4)); arts.forEach((a, i) => a.classList.toggle("on", i === now)); dots.forEach((d, i) => d.classList.toggle("on", i === now));
      t.coat1 = ease(clamp((p - 0.16) / 0.09)); t.fall = clamp((p - 0.2) / 0.31); t.coat2 = ease(clamp((p - 0.79) / 0.08));
      const face = ease(clamp((p - 0.85) / 0.13)); t.rx = -1.12 + 1.0 * face; t.ry = 0.35 - 0.3 * face + p * 0.15;
      t.light = [-2 + p * 3.6, 2.2 - face * 1.2, 3]; t.scale = wide ? 0.72 : 0.74; t.off = wide ? [0.4, -0.06] : [0, 0.3]; t.draw(); spray();
    };
    // Drawn over the tablet: the spray (droplets of clear coat, then droplets carrying flakes), warm air that dries them, and the fine mist of the glaze.
    const HIGH = 0.62, TINT = window.SafeDose.COLORS.map(q => `rgb(${q.map(v => Math.round(v * 255)).join()})`);
    const spray = () => {
      if (t.dead || p < 0.1 || p > 0.92) return; const g = t.ctx, k = t.canvas.width / Math.max(1, t.canvas.clientWidth), c0 = t.screen(0, 0, 0), c1 = t.screen(1, 0, 0), sc = clamp(Math.hypot(c1[0] - c0[0], c1[1] - c0[1]) / k / 300, 0.4, 1.2), dot = (x, y, r, f) => { g.beginPath(); g.arc(x, y, r * k * sc, 0, 7); g.fillStyle = f; g.fill(); }, bell = (a, b) => clamp(Math.min(p - a, b - p) / 0.03), up = q => (1 - q) * (1 - q) * 2.1 * HIGH;
      const on = Math.max(bell(0.11, 0.5), bell(0.76, 0.89)), [nx, ny] = t.screen(0, 0, 2.1 * HIGH + 0.12), [mx, my] = t.screen(0, 0, 2.1 * HIGH + 0.55), turn = Math.atan2(nx - mx, my - ny);
      if (on > 0) { const [ax, ay] = t.screen(-0.85, 0, 0.3), [bx, by] = t.screen(0.85, 0, 0.3); g.globalAlpha = on; g.beginPath(); g.moveTo(nx, ny); g.lineTo(ax, ay); g.lineTo(bx, by); g.closePath(); g.fillStyle = "rgba(143,163,255,.13)"; g.fill(); g.save(); g.translate(nx, ny); g.rotate(turn); g.scale(k * sc, k * sc); g.fillStyle = "#c5cccf"; g.fillRect(-15, -62, 30, 48); g.fillStyle = "#8fa3ff"; g.fillRect(-7, -14, 14, 14); g.restore(); g.globalAlpha = 1; }
      t.flakes.forEach((f, i) => {
        if (i % 3 === 0) { const d = (f.delay * 7.31) % 1, q = clamp((p - 0.11) / 0.12 * 1.6 - d * 0.6); if (q > 0 && q < 1) { const [x, y] = t.screen(f.x, f.y, f.z + up(q)); dot(x, y, 2.4, "rgba(200,212,255,.85)"); } }   // the clear coat alone comes first
        const q = clamp(t.fall * 1.6 - f.delay * 0.6); if (q <= 0) return;
        if (q < 1) { const [x, y] = t.screen(f.x, f.y, f.z + up(q)), r = 3.4 + 110 * f.s; dot(x, y, r, "rgba(190,204,255,.55)"); g.strokeStyle = "rgba(255,255,255,.7)"; g.lineWidth = k; g.stroke(); dot(x, y, r * 0.45, TINT[f.c]); return; }   // a droplet with its flake inside
        const wet = 1 - clamp((p - (0.2 + 0.31 * (1 + 0.6 * f.delay) / 1.6)) / 0.16); if (wet > 0) { const [x, y] = t.screen(f.x, f.y, f.z); dot(x, y, (2 + 100 * f.s) * (0.45 + 0.55 * wet), `rgba(190,204,255,${0.5 * wet})`); }   // it dries where it landed
        if (i % 2 === 0) { const d = (f.delay * 3.77) % 1, m = clamp((p - 0.76) / 0.1 * 1.6 - d * 0.6); if (m > 0 && m < 1) { const [x, y] = t.screen(f.x * 1.05, f.y * 1.05, f.z + up(m)); dot(x, y, 1.2, "rgba(223,229,255,.8)"); } }   // the glaze: a fine mist with no flakes in it
      });
      const warm = bell(0.5, 0.76); if (warm > 0) { g.lineWidth = 2.5 * k; g.lineCap = "round"; for (let j = 0; j < 5; j++) { const y0 = -0.7 + j * 0.35, ph = (p * 14 + j * 0.23) % 1, x0 = -1.5 + ph * 2.1; g.strokeStyle = `rgba(255,190,90,${0.75 * warm * Math.sin(ph * Math.PI)})`; g.beginPath(); for (let u = 0; u <= 1.001; u += 0.1) { const [x, y] = t.screen(x0 + u * 0.9, y0 + Math.sin(u * 6.3 + j) * 0.05, 0.42); u ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); } }
    };
    let run = 0; const tick = () => { step(); const r = sec.getBoundingClientRect(); run = Math.abs(clamp(-r.top / (r.height - innerHeight)) - p) > 1e-6 ? requestAnimationFrame(tick) : 0; };
    const wake = () => { if (!run) run = requestAnimationFrame(tick); };
    step(); addEventListener("scroll", wake, { passive: true }); addEventListener("resize", wake);
  }

  /* ---------- a real pill beside a printed copy ---------- */
  if ($("#c-real")) {
    const o = { ...LOOK, scale: 0.9 }, a = new Tablet($("#c-real"), o), b = new Tablet($("#c-print"), { ...o, print: 1 }), s = $("#light"), box = $("#copy"); let f, touched = false, made = false;
    const go = () => { const v = s.value / 100, L = [v * 2.7, 0.9 + 0.5 * Math.cos(v * 3), 3.2]; a.light = L; b.light = L; a.draw(); if (made) b.draw(); const n = f.filter(k => glint(k, L) > 0.5).length; $("#n-real").textContent = `${n} flakes flashing`; $("#n-print").textContent = made ? "0 flakes flashing" : ""; s.setAttribute("aria-valuetext", `${n} flakes flashing on the coated pill`); };
    const load = () => { f = sample.flakes(300, 1.15); a.setFlakes(f); b.setFlakes(f); go(); }; sample.listen.push(load);
    $("#snap").addEventListener("click", () => { made = true; box.classList.add("made"); go(); });
    s.addEventListener("input", () => { touched = true; go(); }); addEventListener("resize", go);
    $$(".twins canvas").forEach(c => c.addEventListener("pointermove", e => { const r = c.getBoundingClientRect(); touched = true; s.value = ((e.clientX - r.left) / r.width * 2 - 1) * 100; go(); }));
    load(); let t0 = 0; whileVisible($(".twins"), ms => { if (touched || still) return; t0 = t0 || ms; s.value = -Math.cos((ms - t0) / 1900) * 70; go(); });
  }

  /* ---------- knockout: which marks survive ---------- */
  if ($("#marks")) {
    const WHY = [["It stayed on the package"], ["It’s one code for the whole package", "The same on every pill", "Usually the same on every pill"], ["", "Needs a lab tool"], ["The copy looks just as good", "", "The copy looks just as good"]], m = $$("#marks > div"), b = $$("#throws button"), hit = new Set(), out = $("#k-out");
    const show = () => { let left = 0; m.forEach((x, i) => { const k = x.dataset.out.split(",").filter(Boolean).map(Number).find(q => hit.has(q)); x.classList.toggle("down", k !== undefined); if (k === undefined) left++; if (!x.dataset.why || k === undefined) x.dataset.why = k === undefined ? "" : WHY[k][i] || ""; x.querySelector("span").textContent = x.dataset.why || (hit.size ? "This would still work" : ""); }); b.forEach((x, i) => x.setAttribute("aria-pressed", hit.has(i))); out.textContent = !hit.size ? "" : left === 1 ? "SafeDose is the only one left. Tap a problem again to remove it." : `${left} of the 4 marks would still work.`; return left; };
    b.forEach((x, i) => x.addEventListener("click", () => { hit.has(i) ? hit.delete(i) : hit.add(i); show(); })); show();
    const t = new Tablet($("#c-last"), { ...LOOK, flakes: sample.flakes(200, 1.7), scale: 0.92, light: [0.5, 0.8, 3.2] }); t.draw(); addEventListener("resize", () => t.draw()); sample.listen.push(() => { t.setFlakes(sample.flakes(200, 1.7)); t.draw(); });
  }

  /* ---------- play with the flakes: place, color, lean, wear ---------- */
  if ($("#c-play")) {
    const cv = $("#c-play"), dust = $("#c-dust"), items = $$("#acc .it"), said = $("#pl-read"), num = $("#pl-n"), lean = $("#pl-l"), t = new Tablet(cv, { flakes: [], scale: 0.88, ...LOOK });
    let mode = 0, seed = sample.seed % 1e8, color = -1, all = [], scan = [], gone = new Set(), held = -1e9, run = 0;
    const flashing = (f, L) => glint(f, L, 4.5) > 0.5;
    const shown = () => mode === 1 && color >= 0 ? all.filter(f => f.c === color) : mode === 3 ? all.filter(f => !gone.has(f)) : all;
    const show = () => { t.setFlakes(shown()); t.draw(); };
    function make() { all = makeFlakes(seed, +num.value, 1.1, +lean.value); gone = new Set(); scan = read(all); tell(); show(); }
    function maps() {
      const c = $("#c-maps"), d = Math.min(2, devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight; if (!w) return; c.width = w * d; c.height = h * d; const g = c.getContext("2d"); g.scale(d, d); const step = w / 5, R = Math.min(step * 0.45, h / 2 - 1);
      LIGHTS.forEach((L, i) => { const x = step * (i + 0.5), y = h / 2; g.fillStyle = "#14161c"; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); all.forEach(f => { const on = flashing(f, L); g.fillStyle = on ? HUE[f.c] : "#ffffff30"; g.beginPath(); g.arc(x + f.x * R, y - f.y * R, on ? 2.3 : 0.8, 0, 7); g.fill(); }); });
    }
    function tell() {
      $("#pl-n-v").textContent = num.value; $("#pl-l-v").textContent = +lean.value ? `about ${lean.value}°` : "flat";
      const names = ["gold", "rose", "teal", "blue"], n = names.map((x, i) => all.filter(f => f.c === i).length);
      said.textContent = [`${all.length} flakes, all placed at random`, color < 0 ? names.map((x, i) => `${n[i]} ${x}`).join(", ") : `${n[color]} ${names[color]} flakes`, "Move across the pill to aim the flashlight", `${all.length - gone.size} of ${all.length} flakes left`][mode];
      if (mode === 2) maps();
      if (mode === 3) { const v = compare(all.map(f => ({ ...f, pat: pattern(f) })), scan.filter(p => !gone.has(p.src))).place, ok = v >= 0.35; $("#pl-m").textContent = Math.round(v * 100) + "%"; $("#pl-m-b").style.width = v * 100 + "%"; $("#pl-say").textContent = !gone.size ? "It matches. Now start rubbing." : ok ? "It still matches its record." : "It no longer matches. Too many flakes are gone."; $("#pl-say").className = "verdict " + (ok ? "yes" : "no"); said.textContent += ok ? ", still a match" : ", no match"; }
    }
    function open(i) {
      mode = i; items.forEach((x, k) => { x.classList.toggle("on", k === i); x.querySelector("button").setAttribute("aria-expanded", k === i); x.querySelector(".fold").inert = k !== i; });
      cv.classList.toggle("rub", i === 3); if (i === 3) { t.rx = t.ry = 0; } tell(); show();
    }
    items.forEach((x, i) => x.querySelector("button").addEventListener("click", () => open(i)));
    async function drop() { const me = ++run; if (!still) for (let i = 0; i <= 55 && me === run; i++) { t.fall = i / 55; t.draw(); await new Promise(requestAnimationFrame); } if (me === run) { t.fall = 1; t.draw(); } }
    $("#pl-drop").addEventListener("click", () => { seed += 1; make(); drop(); });
    num.addEventListener("input", make); lean.addEventListener("input", make);
    $$("#hues button").forEach(b => b.addEventListener("click", () => { color = +b.dataset.c; $$("#hues button").forEach(x => x.setAttribute("aria-pressed", x === b)); tell(); show(); }));

    // Rubbing: flakes under the finger come off a few at a time and drop as dust.
    let bits = [], falling = 0;
    const fall = () => {
      const d = Math.min(2, devicePixelRatio || 1), w = dust.clientWidth, h = dust.clientHeight; if (dust.width !== Math.round(w * d)) { dust.width = Math.round(w * d); dust.height = Math.round(h * d); } const g = dust.getContext("2d"); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h);
      bits = bits.filter(b => b.y < h + 9); bits.forEach(b => { b.vy += 0.22; b.x += b.vx; b.y += b.vy; b.a += b.va; g.save(); g.translate(b.x, b.y); g.rotate(b.a); g.scale(1, 0.25 + 0.75 * Math.abs(Math.cos(b.a * 2.3))); g.fillStyle = HUE[b.c]; g.fillRect(-2.6, -2.6, 5.2, 5.2); g.restore(); });
      falling = bits.length ? requestAnimationFrame(fall) : 0;
    };
    const off = f => { gone.add(f); if (still) return; const [x, y] = t.project(f); bits.push({ x, y, c: f.c, vx: (Math.random() - 0.5) * 3, vy: -Math.random() * 2.5, a: Math.random() * 6, va: (Math.random() - 0.5) * 0.4 }); };
    const after = () => { tell(); show(); if (bits.length && !falling) falling = requestAnimationFrame(fall); };
    const rub = (x, y) => { const R = cv.clientWidth * 0.075; let n = 0; all.forEach(f => { if (gone.has(f)) return; const [a, b] = t.project(f); if (Math.hypot(a - x, b - y) < R && Math.random() < 0.3) { off(f); n++; } }); if (n) after(); };
    $("#pl-back").addEventListener("click", () => { gone = new Set(); tell(); show(); drop(); });
    $("#pl-rub").addEventListener("click", () => { const left = all.filter(f => !gone.has(f)); for (let i = 0; i < Math.ceil(all.length * 0.12) && left.length; i++) off(left.splice(Math.floor(Math.random() * left.length), 1)[0]); after(); });

    drag(cv, (x, y) => { if (mode === 3) return; held = performance.now(); t.ry = clamp(t.ry + x / 140, -1.2, 1.2); t.rx = clamp(t.rx + y / 140, -1.3, 1.3); t.draw(); });
    let down = false; cv.addEventListener("pointerdown", () => { down = true; }); addEventListener("pointerup", () => { down = false; }); addEventListener("pointercancel", () => { down = false; });
    cv.addEventListener("pointermove", e => { const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; held = performance.now(); if (mode === 3 && (down || e.pointerType === "mouse")) rub(x, y); if (!down || mode === 3) { t.light = [(x / r.width * 2 - 1) * 2.4, (1 - y / r.height * 2) * 1.8 + 0.4, 3.2]; t.draw(); } });
    addEventListener("resize", () => { t.draw(); if (mode === 2) maps(); });
    make(); open(0);
    let first = true; whileVisible(cv, ms => { if (first && cv.getBoundingClientRect().top < innerHeight * 0.6) { first = false; drop(); } if (still || ms - held < 2500) return; t.light = [Math.sin(ms / 1700) * 1.7, 0.6 + Math.cos(ms / 2300) * 0.9, 3.2]; t.draw(); });
    window.SafeDose.play = { open, state: () => [mode, all.length, gone.size, $("#pl-say").textContent, $("#pl-m").textContent, said.textContent].join(" | ") };
  }

  /* ---------- 200 model tablets, one dot each (outputs/31_uniqueness) ---------- */
  if ($("#dots")) {
    const g = $("#dots"), b = $$("#dot-seg button"); g.innerHTML = Array.from({ length: 200 }, (_, i) => `<i style="transition-delay:${(i % 20) * 22 + Math.floor(i / 20) * 34}ms"></i>`).join("");
    const show = k => { b.forEach(x => x.setAttribute("aria-pressed", x.dataset.k === k)); g.classList.toggle("yes", k === "own"); $("#dot-n").innerHTML = k === "own" ? "All 200 pills matched their own record." : "None of the 200 pills matched a wrong record."; };
    b.forEach(x => x.addEventListener("click", () => show(x.dataset.k))); show("own");
    if (!still) { g.classList.remove("yes"); const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); if (b[0].getAttribute("aria-pressed") === "true") g.classList.add("yes"); } }, { threshold: 0.4 }); io.observe(g); }
  }

  /* ---------- our first idea: a few flakes on the second pill ---------- */
  if ($("#idea-flakes")) $("#idea-flakes").innerHTML = sample.flakes(46, 2.3).map(f => `<path fill="${HUE[f.c]}" d="M${f.shape.map(([x, y]) => `${(428 + (f.x + x) * 70).toFixed(1)} ${(200 - (f.y + y) * 70).toFixed(1)}`).join("L")}Z"/>`).join("");

  /* ---------- about us ---------- */
  $$(".bio").forEach((card, i) => {
    const who = card.dataset.who, set = ((window.SITE || {}).bios || {})[who] || {}, face = card.querySelector(".face"), im = face.querySelector("img"), c = face.querySelector("canvas"), about = card.querySelector(".about");
    const t = new Tablet(c, { flakes: makeFlakes([11, 58][i], 90, 1.9), scale: 0.94, ...LOOK }); let held = -1e9; t.draw(); new ResizeObserver(() => t.draw()).observe(c);
    card.addEventListener("pointermove", e => { const r = face.getBoundingClientRect(); held = performance.now(); t.light = [clamp((e.clientX - r.left) / r.width * 2 - 1, -1.4, 1.4) * 2, 0.6 + clamp(1 - (e.clientY - r.top) / r.height * 2, -1.4, 1.4) * 1.6, 3.2]; t.draw(); });
    if (!still) whileVisible(c, ms => { if (ms - held < 1800) return; t.light = [Math.sin(ms / 1500 + i * 2) * 1.8, 0.8 + Math.cos(ms / 2100), 3.2]; t.draw(); });
    if (set.role) card.querySelector(".role").textContent = set.role;
    // Empty spots are marked only while the site is on your own computer. Visitors to the published site never see the reminders.
    const local = ["", "localhost", "127.0.0.1"].includes(location.hostname), tries = ["jpg", "jpeg", "png"];
    const remind = (el, text) => { const p = document.createElement("p"); p.className = "todo"; p.textContent = text; el.append(p); };
    im.addEventListener("load", () => { im.hidden = false; face.classList.add("has"); });
    im.addEventListener("error", () => { if (tries.length) im.src = `img/${who}.${tries.shift()}`; else if (local) remind(face, `Photo goes here: img/${who}.jpg`); }); im.src = `img/${who}.${tries.shift()}`;
    if ((set.bio || "").trim()) { about.textContent = set.bio.trim(); about.hidden = false; } else if (local) remind(card.querySelector(".words"), `Bio goes here. Write it in config.js, next to “${who}”.`);
  });


})();
