// The pain points: six short turns the visitor takes, then the numbers.
(function () {
  const { Tablet, makeFlakes, rng, ui } = window.SafeDose, { $, $$, still, clamp, ease, whileVisible, HUE } = ui;
  const INK = "#14161c", RED = "#e0332b", BLUE = "#1b2be0", WHITE = [0.95, 0.955, 0.965];
  const pick = n => Math.floor(Math.random() * n), T = (window.SafeDose.turns = {});

  // A picture of one tablet that the flat scenes can stamp as often as they like.
  function sprite(px, o) { const c = document.createElement("canvas"), t = new Tablet(c, { px, flakes: [], fall: 0, scale: 0.9, rx: -0.5, ry: 0.12, body: WHITE, amb: 0.34, dim: 0.6, light: [-0.9, 1.5, 3], ...o }); t.draw(); if (t.dead) { c.width = c.height = px; const g = c.getContext("2d"); g.fillStyle = "#f2f3f5"; g.beginPath(); g.arc(px / 2, px / 2, px * 0.44, 0, 7); g.fill(); } return c; }
  // Sets a canvas up for drawing in CSS pixels.
  function fit(c) { const d = Math.min(2, devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight; if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); } const g = c.getContext("2d"); g.setTransform(d, 0, 0, d, 0, 0); return [g, w, h]; }
  const spot = (c, e) => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const plain = sprite(220), flat = sprite(120, { rx: 0, ry: 0, scale: 0.93 });

  /* ---------- title screens: a crowd of identical pills you can push around ---------- */
  $$("canvas.crowd").forEach(c => {
    const way = c.dataset.way, sec = c.parentElement; let P = [], mx = -1e4, my = 0, awake = 60;
    const lay = () => {
      const w = c.clientWidth, h = c.clientHeight, small = w < 860, r = small ? 19 : 31, q = rng(4), box = c.getBoundingClientRect(), g = document.createRange(); P = [];
      // The crowd starts where the words end: beside them on a computer, under them on a phone.
      let tx = 0, ty = 0; [...sec.children].forEach(e => { if (e === c) return; g.selectNodeContents(e); const b = g.getBoundingClientRect(); tx = Math.max(tx, b.right - box.left); ty = Math.max(ty, b.bottom - box.top); });
      const x0 = small ? 0 : Math.min(tx + 26, w * 0.8), y0 = small ? Math.min(ty + 26, h * 0.7) : way === "heap" ? 72 : 0;
      if (way === "wall") { for (let j = 0, y = h - r - 2; y > y0 + r; j++, y -= r * 1.76) for (let x = x0 + (j % 2 ? r : 0) + r; x < w + r; x += r * 2.03) P.push({ hx: x, hy: y, a: q() * 6 }); }
      else for (let i = 0; i < (small ? 46 : 80); i++) { let x, y, k = 0; do { x = x0 + r + (w - x0) * q(); y = y0 + r + (h - y0 - 2 * r - 8) * q(); } while (k++ < 60 && P.some(p => Math.hypot(p.hx - x, p.hy - y) < 2.05 * r)); if (k < 60) P.push({ hx: x, hy: y, a: q() * 6 }); }
      P.forEach(p => { p.x = p.hx; p.y = p.hy; p.vx = p.vy = 0; p.r = r; }); draw();
    };
    const draw = () => { const [g, w, h] = fit(c); g.clearRect(0, 0, w, h); P.forEach(p => { g.fillStyle = "#14161c2b"; g.beginPath(); g.arc(p.x + 3, p.y + 6, p.r * 0.95, 0, 7); g.fill(); g.save(); g.translate(p.x, p.y); g.drawImage(flat, -p.r, -p.r, 2 * p.r, 2 * p.r); g.rotate(p.a + (p.x - p.hx) / 40); g.strokeStyle = "#14161c4d"; g.lineWidth = p.r * 0.07; g.beginPath(); g.moveTo(-p.r * 0.55, 0); g.lineTo(p.r * 0.55, 0); g.stroke(); g.restore(); }); };
    const step = () => {
      P.forEach(p => { const dx = p.x - mx, dy = p.y - my, d = Math.hypot(dx, dy) || 1, R = p.r * 3.4; if (d < R) { const f = (1 - d / R) * 5; p.vx += dx / d * f; p.vy += dy / d * f; } p.vx = (p.vx + (p.hx - p.x) * 0.012) * 0.88; p.vy = (p.vy + (p.hy - p.y) * 0.012) * 0.88; p.x += p.vx; p.y += p.vy; });
      for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) { const a = P[i], b = P[j], dx = b.x - a.x, dy = b.y - a.y, m = 1.98 * a.r; if (Math.abs(dx) > m || Math.abs(dy) > m) continue; const d = Math.hypot(dx, dy) || 1; if (d < m) { const q = (m - d) / d / 2; a.x -= dx * q; a.y -= dy * q; b.x += dx * q; b.y += dy * q; } }
    };
    sec.addEventListener("pointermove", e => { [mx, my] = spot(c, e); awake = 200; }); sec.addEventListener("pointerleave", () => { mx = -1e4; awake = 200; });
    lay(); addEventListener("resize", lay); if (document.fonts) document.fonts.ready.then(lay); whileVisible(sec, () => { if (awake-- <= 0) return; step(); draw(); });
  });

  /* ---------- 1. guess the fake ---------- */
  {
    const tray = $("#tray"), out = $("#t-out"), coat = $("#t-coat"), again = $("#t-again"); let fake = 0, open = true, right = 0, tries = 0;
    const stamp = (b, img) => { const c = b.firstChild; c.width = c.height = 220; c.getContext("2d").drawImage(img, 0, 0); };
    function deal() {
      fake = pick(12); open = true; tray.className = "tray"; coat.hidden = again.hidden = true; out.textContent = tries ? `You’ve found the fake ${right} of ${tries} times. Guessing blindly works about 1 time in 12.` : "Eleven of these pills are real and one is fake. Tap the one you think is fake.";
      tray.innerHTML = Array.from({ length: 12 }, (_, i) => `<button aria-label="Tablet ${i + 1}" style="--d:${i * 35}ms;--r:${pick(40) - 20}deg"><canvas></canvas></button>`).join("");
      [...tray.children].forEach((b, i) => { stamp(b, plain); b.addEventListener("click", () => choose(i)); });
    }
    function choose(i) {
      if (!open) return; open = false; tries++; const ok = i === fake; if (ok) right++; tray.classList.add("done"); tray.children[i].classList.add("picked"); tray.children[fake].classList.add("fake"); [...tray.children].forEach(b => { b.disabled = true; });
      out.innerHTML = ok ? "<b>You got it, but only by luck.</b> All twelve pictures are identical, so there was nothing to see." : "<b>That one was real.</b> We circled the fake. All twelve pictures are identical, so there was nothing to see."; coat.hidden = again.hidden = false;
    }
    coat.addEventListener("click", () => { coat.hidden = true; tray.classList.add("coated"); [...tray.children].forEach((b, i) => { if (i !== fake) setTimeout(() => { stamp(b, sprite(220, { flakes: makeFlakes(pick(1e9), 190, 1.7), fall: 1, body: [0.8, 0.82, 0.84] })); b.classList.add("lit"); }, still ? 0 : 60 * i); }); out.innerHTML = "<b>Now the fake stands out.</b> Each real pill has its own pattern on record, and the fake has no pattern at all."; });
    again.addEventListener("click", deal); deal(); T.guess = { fake: () => fake };
  }

  /* ---------- 2. tip the bottle ---------- */
  {
    const c = $("#c-tip"), s = $("#b-tip"), out = $("#b-out"), N = 16, R = 15; let P, ang = 0, goal = 0, was = -1, asleep = false;
    const SEG = [[-72, 118, 72, 118], [-72, 118, -72, -62], [72, 118, 72, -62], [-72, -62, -46, -92], [72, -62, 46, -92], [-46, -92, -46, -128], [46, -92, 46, -128]];
    const size = () => { const h = 480, w = c.clientWidth / c.clientHeight * h; return [w, h, Math.max(135, w * 0.32), 190]; };
    function fill() { const [, , px, py] = size(); P = Array.from({ length: N }, (_, i) => { const x = px - 48 + (i % 4) * 32, y = py + 100 - Math.floor(i / 4) * 30; return { x, y, ox: x, oy: y, a: i, out: false }; }); }
    function step(dt) {
      const [W, H, px, py] = size(), co = Math.cos(ang), si = Math.sin(ang);
      P.forEach(p => { const vx = (p.x - p.ox) * 0.996, vy = (p.y - p.oy) * 0.996; p.ox = p.x; p.oy = p.y; p.x += clamp(vx, -9, 9); p.y += clamp(vy, -9, 9) + 1500 * dt * dt; });
      for (let k = 0; k < 3; k++) {
        for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) { const a = P[i], b = P[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1; if (d < 2 * R) { const q = (2 * R - d) / d / 2; a.x -= dx * q; a.y -= dy * q; b.x += dx * q; b.y += dy * q; } }
        P.forEach(p => {
          const lx = (p.x - px) * co + (p.y - py) * si, ly = -(p.x - px) * si + (p.y - py) * co; let ux = lx, uy = ly;
          const inside = Math.abs(lx) < 72 && ly > -62 && ly < 118;
          SEG.forEach(([x1, y1, x2, y2]) => { const vx = x2 - x1, vy = y2 - y1, t = clamp(((ux - x1) * vx + (uy - y1) * vy) / (vx * vx + vy * vy)), qx = ux - x1 - t * vx, qy = uy - y1 - t * vy, d = Math.hypot(qx, qy) || 1; if (d < R) { ux += qx / d * (R - d); uy += qy / d * (R - d); } });
          if (!p.out && inside) { ux = clamp(ux, -72 + R, 72 - R); uy = Math.min(uy, 118 - R); }
          p.x = px + ux * co - uy * si; p.y = py + ux * si + uy * co; if (ly < -135) p.out = true;
          if (p.y > H - 26 - R) { p.y = H - 26 - R; p.ox += (p.x - p.ox) * 0.12; } p.x = clamp(p.x, R, W - R);
        });
      }
    }
    function draw() {
      const [g, w, h] = fit(c), [W, H, px, py] = size(), u = h / H; g.clearRect(0, 0, w, h); g.save(); g.scale(u, u);
      g.fillStyle = INK; g.fillRect(0, H - 26, W, 3);
      const pill = p => { g.save(); g.translate(p.x, p.y); g.rotate(p.a + p.x / R); g.drawImage(flat, -R, -R, 2 * R, 2 * R); g.strokeStyle = "#14161c55"; g.lineWidth = 1; g.beginPath(); g.arc(0, 0, R - 0.5, 0, 7); g.moveTo(-8, 0); g.lineTo(8, 0); g.stroke(); g.restore(); };
      P.forEach(pill);
      g.translate(px, py); g.rotate(ang); g.beginPath(); g.moveTo(-46, -128); g.lineTo(-46, -92); g.lineTo(-72, -62); g.lineTo(-72, 106); g.quadraticCurveTo(-72, 118, -60, 118); g.lineTo(60, 118); g.quadraticCurveTo(72, 118, 72, 106); g.lineTo(72, -62); g.lineTo(46, -92); g.lineTo(46, -128); g.fillStyle = "#1b2be02e"; g.fill(); g.strokeStyle = INK; g.lineWidth = 4; g.lineJoin = g.lineCap = "round"; g.stroke();
      g.fillStyle = "#fffffff2"; g.fillRect(-70, -34, 140, 92); g.fillStyle = INK; [3, 1.5, 4, 1.5, 3, 2, 5, 1.5, 2, 4, 1.5, 3].reduce((x, v) => { g.fillRect(x, -20, v, 34); return x + v + 3; }, -58); g.font = "600 12px Onest"; g.fillText("No. 4471 0926", -58, 34);
      const f = g.createLinearGradient(24, -20, 58, 14); HUE.forEach((q, i) => f.addColorStop(i / 3, q)); g.fillStyle = f; g.beginPath(); g.arc(42, -2, 17, 0, 7); g.fill();
      if (ang < 0.12) { g.fillStyle = INK; g.beginPath(); g.roundRect(-54, -156, 108, 34, 6); g.fill(); g.fillStyle = RED; g.fillRect(-52, -122, 104, 8); }
      else { g.fillStyle = RED; g.fillRect(-50, -112, 100, 8); }
      g.restore();
    }
    function tell() { const n = P.filter(p => p.out).length; if (n === was) return; was = n; out.innerHTML = n ? `<b>${n} of ${N} pills have left the bottle.</b> The serial number, hologram and seal are still on it, so nothing protects the pills anymore.` : "This bottle has a serial number, a hologram and a seal. Drag the slider to pour the pills out."; }
    s.addEventListener("input", () => { goal = s.value * Math.PI / 180; asleep = false; if (goal === 0) { fill(); was = -1; ang = 0; } });
    let last = null; c.addEventListener("pointerdown", e => { last = e.clientX; c.setPointerCapture(e.pointerId); }); c.addEventListener("pointermove", e => { if (last === null) return; s.value = +s.value + (e.clientX - last) * 0.5; last = e.clientX; s.dispatchEvent(new Event("input")); }); ["pointerup", "pointercancel"].forEach(n => c.addEventListener(n, () => { last = null; }));
    fill(); draw(); if (document.fonts) document.fonts.load("600 12px Onest").then(draw); addEventListener("resize", () => { if (goal === 0) fill(); draw(); });
    const frame = () => { for (let k = 0; k < 4; k++) { ang += clamp(goal - ang, -0.012, 0.012); step(1 / 240); } }, tick = () => { if (asleep) return; frame(); draw(); tell(); if (Math.abs(goal - ang) < 1e-4 && P.every(p => Math.hypot(p.x - p.ox, p.y - p.oy) < 0.02)) asleep = true; };
    whileVisible(c, tick); T.tip = { run(deg, sec) { s.value = deg; s.dispatchEvent(new Event("input")); for (let i = 0; i < sec * 60; i++) frame(); draw(); tell(); return { out: was, lost: P.filter(p => !isFinite(p.x) || p.y > 480).length }; } };
  }

  /* ---------- 3. the label always says yes ---------- */
  {
    const shelf = $("#shelf"), out = $("#sc-out"), openB = $("#sc-open"), again = $("#sc-again"), beam = shelf.querySelector(".beam"); let bad, seen, opened;
    const bar = [3, 1, 4, 1, 3, 2, 5, 1, 2, 4, 1, 3, 1, 4];
    const art = () => { let x = 34; return `<svg viewBox="0 0 160 280" aria-hidden="true"><rect x="34" y="6" width="92" height="40" rx="8" fill="${INK}"/><path class="glass" d="M44 46h72v14c22 8 30 20 30 40v156a16 16 0 0 1-16 16H30a16 16 0 0 1-16-16V100c0-20 8-32 30-40z"/><g class="in">${Array.from({ length: 14 }, (_, i) => `<circle cx="${34 + (i % 4) * 30 + (Math.floor(i / 4) % 2) * 8}" cy="${252 - Math.floor(i / 4) * 27}" r="14"/>`).join("")}</g><g class="lab"><rect x="16" y="112" width="128" height="104" fill="#fff"/><rect x="16" y="112" width="128" height="9" fill="${BLUE}"/><rect x="16" y="207" width="128" height="9" fill="${BLUE}"/>${bar.map(v => { const q = `<rect x="${x}" y="132" width="${v}" height="44" fill="${INK}"/>`; x += v + 4; return q; }).join("")}</g></svg><b></b>`; };
    function fresh() { bad = pick(3); seen = new Set(); opened = false; openB.hidden = again.hidden = true; out.textContent = "Move the scanner over all three barcodes."; [...shelf.querySelectorAll("button")].forEach(b => b.remove()); for (let i = 0; i < 3; i++) { const b = document.createElement("button"); b.setAttribute("aria-label", `Scan bottle ${i + 1}`); b.innerHTML = art(); b.addEventListener("click", () => scan(i)); b.addEventListener("focus", () => scan(i)); shelf.append(b); } }
    function scan(i) { if (seen.has(i) || opened) return; seen.add(i); const b = shelf.querySelectorAll("button")[i]; b.classList.add("ok"); b.querySelector("b").textContent = "Genuine"; if (seen.size === 3) { out.innerHTML = "<b>All three barcodes came back genuine.</b> Open the bottles to see if that’s true."; openB.hidden = false; } }
    shelf.addEventListener("pointermove", e => { const r = shelf.getBoundingClientRect(); beam.style.transform = `translateX(${e.clientX - r.left}px)`; shelf.classList.add("on"); shelf.querySelectorAll("button").forEach((b, i) => { const q = b.getBoundingClientRect(); if (e.clientX > q.left + q.width * 0.3 && e.clientX < q.right - q.width * 0.3 && e.clientY > q.top && e.clientY < q.bottom) scan(i); }); });
    openB.addEventListener("click", () => { opened = true; openB.hidden = true; again.hidden = false; shelf.querySelectorAll("button").forEach((b, i) => { b.classList.add("open"); if (i === bad) { b.classList.add("bad"); b.querySelector("b").textContent = "Fakes"; } }); out.innerHTML = "<b>One bottle was full of fakes.</b> The barcode was right about the bottle, but it has no way to check the pills inside."; });
    again.addEventListener("click", fresh); fresh(); T.scan = { scan, bad: () => bad };
  }

  /* ---------- 4. the bedroom floor ---------- */
  {
    const c = $("#c-room"), out = $("#r-out"), show = $("#r-show"), mask = document.createElement("canvas"); let lamp = [0.6, 0.5], pill = [0.8, 0.7], found = false, grow = 0, seenAt = 0;
    const place = () => { const wide = c.clientWidth > 860; pill = wide ? [0.46 + Math.random() * 0.46, 0.2 + Math.random() * 0.62] : [0.12 + Math.random() * 0.76, 0.12 + Math.random() * 0.42]; };
    const shape = (g, x, y, a, k, f) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(k, k); f(); g.restore(); };
    function draw() {
      const [g, w, h] = fit(c), wide = w > 860, k = clamp(Math.min(w / 1300, h / 760), 0.62, 1.3), at = (x, y) => wide ? [w * x, h * y] : [w * (0.08 + (x - 0.42) * 1.5), h * (0.04 + y * 0.6)];
      g.fillStyle = "#8b7a68"; g.fillRect(0, 0, w, h); const bw = 92 * k; for (let i = 0; i * bw < h; i++) { g.fillStyle = i % 2 ? "#00000012" : "#ffffff0d"; g.fillRect(0, i * bw, w, bw - 2); g.fillStyle = "#0000003a"; g.fillRect(((i * 397) % 900) * k, i * bw, 2, bw); g.fillRect((((i * 397) % 900) + 760) * k, i * bw, 2, bw); }
      const [rx, ry] = at(0.7, 0.5); shape(g, rx, ry, -0.12, k, () => { g.fillStyle = "#39508f"; g.fillRect(-330, -230, 660, 460); g.fillStyle = "#d9dbe0"; for (let i = -300; i < 320; i += 60) { g.beginPath(); g.moveTo(i, -200); g.lineTo(i + 22, -178); g.lineTo(i, -156); g.lineTo(i - 22, -178); g.fill(); g.beginPath(); g.moveTo(i, 156); g.lineTo(i + 22, 178); g.lineTo(i, 200); g.lineTo(i - 22, 178); g.fill(); } g.strokeStyle = "#d9dbe0"; g.lineWidth = 3; g.strokeRect(-290, -130, 580, 260); });
      shape(g, ...at(0.56, 0.3), 0.5, k, () => { g.fillStyle = "#c8453c"; g.beginPath(); g.roundRect(-70, -95, 140, 190, 6); g.fill(); g.fillStyle = "#f4f1ea"; g.fillRect(-52, -70, 104, 10); g.fillRect(-52, -50, 70, 8); g.fillStyle = "#8d2a24"; g.fillRect(-70, -95, 14, 190); });
      const shoe = () => { g.fillStyle = "#f0f0ee"; g.beginPath(); g.moveTo(-34, 92); g.quadraticCurveTo(-46, 10, -30, -62); g.quadraticCurveTo(0, -120, 32, -62); g.quadraticCurveTo(50, 10, 34, 92); g.quadraticCurveTo(0, 116, -34, 92); g.fill(); g.fillStyle = "#2c2f38"; g.beginPath(); g.ellipse(0, 56, 23, 34, 0, 0, 7); g.fill(); g.strokeStyle = "#8a8d95"; g.lineWidth = 4; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-18, 8 - i * 14); g.lineTo(18, 2 - i * 14); g.stroke(); } };
      shape(g, ...at(0.88, 0.3), 0.7, k, shoe); shape(g, ...at(0.95, 0.42), 1.3, k, shoe);
      shape(g, ...at(0.62, 0.8), -0.5, k, () => { g.strokeStyle = "#e9e4d6"; g.lineWidth = 34; g.lineCap = g.lineJoin = "round"; g.beginPath(); g.moveTo(-70, 0); g.lineTo(20, 0); g.quadraticCurveTo(44, 4, 40, 44); g.stroke(); g.strokeStyle = "#1b2be0"; g.lineWidth = 8; g.lineCap = "butt"; g.beginPath(); g.moveTo(-68, -17); g.lineTo(-68, 17); g.moveTo(-54, -17); g.lineTo(-54, 17); g.stroke(); });
      g.strokeStyle = "#fafafa"; g.lineWidth = 5 * k; g.lineCap = "round"; const [ax, ay] = at(0.48, 0.62); g.beginPath(); g.moveTo(ax, ay); g.bezierCurveTo(ax + 160 * k, ay - 130 * k, ax + 220 * k, ay + 170 * k, ax + 380 * k, ay + 40 * k); g.stroke(); g.fillStyle = "#fafafa"; g.fillRect(ax - 22 * k, ay - 9 * k, 30 * k, 18 * k);
      [[0.8, 0.62, "#c08a3e"], [0.83, 0.68, "#b9bcc2"], [0.52, 0.86, "#b9bcc2"]].forEach(([x, y, q]) => { const [m, n] = at(x, y); g.fillStyle = "#00000040"; g.beginPath(); g.arc(m + 2, n + 3, 13 * k, 0, 7); g.fill(); g.fillStyle = q; g.beginPath(); g.arc(m, n, 13 * k, 0, 7); g.fill(); g.strokeStyle = "#ffffff60"; g.lineWidth = 1.5; g.beginPath(); g.arc(m, n, 9 * k, 0, 7); g.stroke(); });
      const X = pill[0] * w, Y = pill[1] * h, r = 11 * k; g.fillStyle = "#00000055"; g.beginPath(); g.arc(X + 2, Y + 3, r, 0, 7); g.fill(); g.drawImage(flat, X - r, Y - r, 2 * r, 2 * r);
      const d = c.width / w; mask.width = c.width; mask.height = c.height; const q = mask.getContext("2d"); q.scale(d, d); q.fillStyle = "#07080cf7"; q.fillRect(0, 0, w, h); q.globalCompositeOperation = "destination-out"; const lx = lamp[0] * w, ly = lamp[1] * h, L = 165 * k, m = q.createRadialGradient(lx, ly, 0, lx, ly, L); m.addColorStop(0, "#fff"); m.addColorStop(0.6, "#fffffff0"); m.addColorStop(1, "#fff0"); q.fillStyle = m; q.fillRect(0, 0, w, h); g.drawImage(mask, 0, 0, w, h);
      if (found) { const z = ease(clamp(grow)), S = (wide ? Math.min(w * 0.3, h * 0.62) : w * 0.66), cx = X + ((wide ? w * 0.7 : w * 0.5) - X) * z, cy = Y + ((wide ? h * 0.5 : h * 0.3) - Y) * z, s = 2 * r + (S - 2 * r) * z; g.fillStyle = `rgba(7,8,12,${0.8 * z})`; g.fillRect(0, 0, w, h); g.drawImage(big, cx - s / 2, cy - s / 2, s, s); g.fillStyle = "#00000088"; g.font = `800 ${s * 0.23}px Unbounded`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("M", cx, cy - s * 0.17); g.fillText("30", cx, cy + s * 0.17); g.strokeStyle = "#0000005a"; g.lineWidth = s * 0.012; g.beginPath(); g.moveTo(cx - s * 0.36, cy); g.lineTo(cx + s * 0.36, cy); g.stroke(); g.textAlign = "start"; g.textBaseline = "alphabetic"; }
    }
    const big = sprite(700, { rx: 0, ry: 0, scale: 0.93 });
    function hit() { if (found) return; found = true; lamp = [...pill]; c.style.cursor = "default"; out.innerHTML = '<b>The stamp says M 30, so if you look it up, it comes back as oxycodone.</b> Counterfeiters use the same stamp on fentanyl pills, and the <a href="https://www.dea.gov/counterfeit-pills">DEA</a> says you can’t tell them apart by looking.'; show.textContent = "Look in another room"; const t0 = performance.now(); if (still) { grow = 1; return draw(); } const f = t => { grow = (t - t0) / 700; draw(); if (grow < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); }
    c.addEventListener("pointermove", e => { if (found) return; const [x, y] = spot(c, e); lamp = [x / c.clientWidth, y / c.clientHeight]; seenAt = performance.now(); draw(); });
    c.addEventListener("click", e => { const [x, y] = spot(c, e); if (Math.hypot(x - pill[0] * c.clientWidth, y - pill[1] * c.clientHeight) < 34) hit(); });
    show.addEventListener("click", () => { if (!found) return hit(); found = false; grow = 0; place(); lamp = [0.6, 0.5]; c.style.cursor = ""; out.textContent = "There’s a pill somewhere on this bedroom floor. Move the flashlight to look for it, and tap it when you find it."; show.textContent = "Show me where it is"; draw(); });
    place(); draw(); addEventListener("resize", draw); whileVisible(c, t => { if (found || still || performance.now() - seenAt < 4000) return; lamp = [0.62 + 0.24 * Math.sin(t / 1900), 0.42 + 0.22 * Math.cos(t / 1300)]; draw(); });
    T.room = { hit, at: () => pill, found: () => found };
  }

  /* ---------- 5. test a spot, or crush it ---------- */
  {
    const c = $("#c-lab"), out = $("#l-out"), crush = $("#l-crush"), again = $("#l-again"), pct = $("#l-pct"), bar = $("#l-bar"), img = sprite(900, { rx: 0, ry: 0, scale: 0.93 }), TIP = 0.09; let hot, taps, dust = null, hits, id = 0;
    const geo = () => { const w = c.clientWidth, h = c.clientHeight; return [w / 2, h / 2, Math.min(w, h) * 0.44]; };
    function fresh() { cancelAnimationFrame(id); hot = Array.from({ length: 3 }, () => { const a = Math.random() * 6.28, q = 0.2 + 0.55 * Math.random(); return [q * Math.cos(a), q * Math.sin(a), 0.07 + 0.05 * Math.random()]; }); taps = []; hits = 0; dust = null; crush.hidden = false; again.hidden = true; out.textContent = "Fentanyl is hidden in parts of this pill. Tap anywhere to test that spot."; meter(0); draw(); }
    const meter = v => { pct.textContent = Math.round(v * 100) + "%"; bar.style.width = v * 100 + "%"; };
    // Share of the face that has been tested, counted on a grid so overlapping taps are not counted twice.
    const covered = () => { let n = 0, m = 0; for (let x = -1; x <= 1; x += 0.04) for (let y = -1; y <= 1; y += 0.04) if (x * x + y * y < 1) { n++; if (taps.some(t => Math.hypot(t[0] - x, t[1] - y) < TIP)) m++; } return m / n; };
    function draw() {
      const [g, w, h] = fit(c), [cx, cy, R] = geo(); g.clearRect(0, 0, w, h);
      if (dust) { dust.forEach(p => { g.fillStyle = p.c; g.globalAlpha = 0.95; g.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s); }); g.globalAlpha = 1; return; }
      g.fillStyle = "#14161c22"; g.beginPath(); g.ellipse(cx, cy + R * 0.09, R, R, 0, 0, 7); g.fill(); g.drawImage(img, cx - R, cy - R, 2 * R, 2 * R);
      taps.forEach(([x, y, yes]) => { g.lineWidth = 3; g.strokeStyle = yes ? RED : INK; g.fillStyle = yes ? RED : "#14161c1c"; g.beginPath(); g.arc(cx + x * R, cy + y * R, TIP * R, 0, 7); g.fill(); g.stroke(); });
    }
    function tap(x, y) {
      if (dust || Math.hypot(x, y) > 0.95) return; const yes = hot.some(p => Math.hypot(p[0] - x, p[1] - y) < p[2] + TIP * 0.4); taps.push([x, y, yes]); if (yes) hits++; const v = covered(); meter(v); draw();
      out.innerHTML = yes ? `<b>You found fentanyl on try ${taps.length}.</b> ${taps.length === 1 ? "That was a lucky first tap." : "If you had stopped sooner, you would have called this pill clean."}` : `<b>This spot is clean.</b> But ${Math.round((1 - v) * 100)}% of the surface is still untested, and so is everything inside.`;
    }
    c.addEventListener("click", e => { const [x, y] = spot(c, e), [cx, cy, R] = geo(); tap((x - cx) / R, (y - cy) / R); });
    crush.addEventListener("click", () => {
      const [cx, cy, R] = geo(), floor = c.clientHeight - 14, r = rng(pick(1e9)); dust = Array.from({ length: 5200 }, () => { const a = r() * 6.28, q = Math.sqrt(r()), x = q * Math.cos(a), y = q * Math.sin(a), red = hot.some(p => Math.hypot(p[0] - x, p[1] - y) < p[2]), v = 200 + 50 * r() | 0; return { x: cx + x * R, y: cy + y * R, vx: x * 2 + (r() - 0.5) * 3, vy: y * 2 - r() * 3, s: 2 + 3.4 * r(), c: red ? RED : `rgb(${v},${v + 2},${v + 5})`, rest: floor - Math.max(0, 1 - Math.abs(x) * 0.9) * R * 0.34 * r() }; });
      crush.hidden = true; again.hidden = false; meter(1); out.innerHTML = "<b>Now the whole pill has been tested.</b> The answer is certain, but nobody can take the pill anymore.";
      const move = () => { let busy = false; dust.forEach(p => { if (p.y >= p.rest) return; busy = true; p.vy += 0.42; p.vx *= 0.985; p.x += p.vx; p.y = Math.min(p.rest, p.y + p.vy); }); return busy; }; if (still) { while (move()); return draw(); } const f = () => { const b = move(); draw(); if (b) id = requestAnimationFrame(f); }; f();
    });
    again.addEventListener("click", fresh); fresh(); addEventListener("resize", () => { if (dust) fresh(); else draw(); }); T.lab = { tap, hot: () => hot, pct: () => pct.textContent };
  }

  /* ---------- 6. the recall: 18,000 dots, a thousand tablets each ---------- */
  {
    const c = $("#c-recall"), out = $("#w-out"), go = $("#w-go"), title = $("#w-title"), N = 18000; let mode = 0, t0 = 0, edge = -1, id = 0, sorted = 0; const r = rng(5), J = Array.from({ length: N }, () => [r(), r()]), fake = J.map(j => j[0] < 0.035);
    function draw(now) {
      const [g, w, h] = fit(c), p = Math.sqrt(w * h / N), cols = Math.ceil(w / p), s = p * 0.62, buf = [[], [], []]; g.clearRect(0, 0, w, h); let left = 0;
      for (let i = 0; i < N; i++) { let x = (i % cols) * p + p * 0.2, y = Math.floor(i / cols) * p + p * 0.2; if (y > h) continue; if (mode === 1) { const t = Math.max(0, now - t0 - J[i][1] * 900 - (1 - y / h) * 500) / 1000; y += 1500 * t * t; x += (J[i][0] - 0.5) * 120 * t; if (y > h) continue; left++; } buf[mode === 2 && x < edge ? (fake[i] ? 2 : 1) : 0].push(x, y); }
      ["#c9ced6", "#8fa3ff", RED].forEach((q, k) => { g.fillStyle = q; const b = buf[k], z = k === 2 ? s * 1.5 : s; for (let i = 0; i < b.length; i += 2) g.fillRect(b[i], b[i + 1], z, z); });
      return left;
    }
    const fall = t => { if (draw(t) && mode === 1) id = requestAnimationFrame(fall); };
    go.addEventListener("click", () => {
      cancelAnimationFrame(id);
      if (mode === 0) { mode = 1; t0 = performance.now(); title.textContent = "Everything in the recall was pulled."; out.innerHTML = "Real or fake, there was no quick way to sort them, so all of them had to go."; go.textContent = "What if each one had a record?"; if (still) draw(t0 + 9e3); else id = requestAnimationFrame(fall); }
      else if (mode === 1) { mode = 2; edge = 0; sorted = 0; title.textContent = "Now every tablet can be checked."; out.textContent = "Move across the dots to check each tablet against its record."; go.textContent = "Start over"; draw(0); }
      else { mode = 0; title.textContent = "18 million tablets were recalled because nobody could sort them."; out.textContent = "Each dot stands for a thousand tablets from the 2003 Lipitor recall. Some were fake, but nothing on them showed which."; go.textContent = "Recall them all"; draw(0); }
    });
    const sweep = x => { if (mode !== 2 || x <= edge) return; edge = x; draw(0); if (!sorted && x > c.clientWidth * 0.9) { sorted = 1; edge = c.clientWidth + 9; draw(0); title.textContent = "Only the fakes have to go."; out.textContent = "The red dots are the fakes. We placed them at random to show the idea, because the reports we read don’t say how many there really were."; } };
    $("#s-recall").addEventListener("pointermove", e => sweep(spot(c, e)[0])); draw(0); addEventListener("resize", () => draw(1e9)); T.recall = { sweep, mode: () => mode };
  }

  /* ---------- the numbers: the same 4,500 dots, three ways ---------- */
  {
    const c = $("#c-num"), N = 4500, b = $$("#numbers .picks button"), r = rng(31), P = Array.from({ length: N }, () => ({ x: 0, y: 0, r: 2, c: 0, m: r(), n: r() })), deadly = new Set(), order = Array.from({ length: 100 }, (_, i) => i); let k = -1, from = null, t0 = 0, id = 0, tags = [];
    order.sort(() => r() - 0.5).slice(0, 29).forEach(i => deadly.add(i));
    const COL = ["#14161c", RED, BLUE, "#aab1bb"], DEA = '<a href="https://www.dea.gov/press-releases/2025/12/04/dea-launches-fentanyl-free-america-initiative-combat-synthetic-drug">DEA, December 2025</a>', CDC = '<a href="https://www.cdc.gov/mmwr/volumes/72/wr/mm7235a3.htm">CDC, 2023</a>, deaths in 2021';
    const TXT = [["45 million+", "fentanyl pills seized by the DEA in 2025, as of early December. Each dot is 10,000 pills.", DEA], ["29 in 100", "of the fentanyl pills DEA labs tested in fiscal year 2025 held a potentially deadly dose. From the outside, the 100 look the same.", DEA], ["57 in 100", "people who died with signs of counterfeit pill use were under 35. For other overdose deaths it was 28 in 100.", CDC]];
    function aim(m, w, h) {
      tags = [];
      if (m === 0) { const p = Math.sqrt(w * h / N) * 0.97, cols = Math.floor(w / p); return P.map((_, i) => [(i % cols + 0.5) * p + (w - cols * p) / 2, (Math.floor(i / cols) + 0.5) * p, p * 0.3, 0]); }
      const groups = m === 1 ? 1 : 2, tall = w < 620 && groups === 2, gw = tall ? w : w / groups, gh = (tall ? h / 2 : h) - (m === 2 ? 44 : 0), cols = Math.max(5, Math.round(Math.sqrt(100 * gw / gh))), rows = Math.ceil(100 / cols), s = Math.min(gw * 0.94 / cols, gh / rows), per = N / 100 / groups;
      if (m === 2) tags = [["Signs of counterfeit pills", 0, 0], ["Other overdose deaths", tall ? 0 : gw, tall ? h / 2 : 0]].map(([t, x, y]) => [t, x + (gw - cols * s) / 2, y + 24]);
      return P.map((p, i) => { const q = Math.floor(i / per), G = Math.floor(q / 100), j = q % 100, a = p.m * 6.283, d = Math.sqrt(p.n) * s * 0.36, x = (tall ? 0 : G * gw) + (gw - cols * s) / 2 + (j % cols + 0.5) * s, y = (tall ? G * h / 2 : 0) + (m === 2 ? 40 : (gh - rows * s) / 2) + (Math.floor(j / cols) + 0.5) * s; return [x + d * Math.cos(a), y + d * Math.sin(a), Math.max(1.3, s * 0.055), m === 1 ? (deadly.has(j) ? 1 : 3) : j < (G ? 28 : 57) ? 2 : 3]; });
    }
    function draw(v) { const [g, w, h] = fit(c); g.clearRect(0, 0, w, h); const by = [[], [], [], []]; P.forEach(p => by[p.c].push(p)); by.forEach((l, i) => { g.fillStyle = COL[i]; g.beginPath(); l.forEach(p => { g.moveTo(p.x + p.r, p.y); g.arc(p.x, p.y, p.r, 0, 6.3); }); g.fill(); }); g.fillStyle = INK; g.globalAlpha = v; g.font = "600 17px Onest"; tags.forEach(([t, x, y]) => g.fillText(t, x, y)); g.globalAlpha = 1; }
    function show(m, now) {
      k = m; b.forEach((x, i) => x.setAttribute("aria-pressed", i === m)); $("#n-big").textContent = TXT[m][0]; $("#n-text").textContent = TXT[m][1]; $("#n-src").innerHTML = "Source: " + TXT[m][2];
      const to = aim(m, c.clientWidth, c.clientHeight); from = P.map(p => [p.x, p.y, p.r]); cancelAnimationFrame(id); t0 = 0;
      const set = v => P.forEach((p, i) => { const e = ease(clamp(v * 1.5 - p.m * 0.5)); p.x = from[i][0] + (to[i][0] - from[i][0]) * e; p.y = from[i][1] + (to[i][1] - from[i][1]) * e; p.r = from[i][2] + (to[i][2] - from[i][2]) * e; if (e > 0.5) p.c = to[i][3]; });
      if (still || now) { set(1); return draw(1); } const f = t => { t0 = t0 || t; const v = clamp((t - t0) / 1100); set(v); draw(v); if (v < 1) id = requestAnimationFrame(f); }; id = requestAnimationFrame(f);
    }
    b.forEach((x, i) => x.addEventListener("click", () => show(i))); show(0, true); addEventListener("resize", () => show(k, true)); T.num = { show, count: q => P.filter(p => p.c === q).length };
  }
})();
