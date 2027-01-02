(function () {
  const { rng, ui } = window.SafeDose, { $, $$, still, clamp, whileVisible, onScroll } = ui;

  /* ---------- the line: the picture follows the step you are reading ---------- */
  {
    const a = $$(".lsteps article"), im = $$(".lpics img"), bar = $("#lbar"), pics = $(".lpics > div");
    onScroll(() => { const mid = innerWidth > 860 ? innerHeight / 2 : pics.getBoundingClientRect().bottom + innerHeight * 0.22; let i = 0; a.forEach((x, k) => { if (x.getBoundingClientRect().top <= mid) i = k; }); im.forEach((x, k) => { x.classList.toggle("on", k === i); if (k === i + 1) x.loading = "eager"; }); bar.style.width = (i + 1) / a.length * 100 + "%"; });
  }

  /* ---------- spraying the coat: a small model of one tablet face, seen from the side ---------- */
  {
    // Heights are in units of the target coat (1 = the coat is as thick as planned). Everything is drawn much taller than life.
    const c = $("#c-spray"), M = 64, HALF = 0.8, Y0 = -0.45, DOME = 0.035, HS = 0.25, TILT = 0.34, KR = 6, HUES = ["#ffd08a", "#a9dcff", "#ffb7d6", "#c9f5bd"], ctl = ["pass", "air"].map(k => $("#s-" + k));
    let dry = [], wet = [], drops = [], bits = [], xn = 0, dir = 1, rest = 0, done = false, lost = 0, sprayed = 0, pooled = 0, tick = 0, last = "";
    const words = [["Very light", "Light", "Medium", "Heavy", "Soaking"], ["Off", "Gentle", "Medium", "Strong", "Very strong"]], word = (i, v) => words[i][Math.min(4, Math.floor(v / 20.01))];
    const cell = x => Math.max(0, Math.min(M - 1, Math.floor((x + HALF) / (2 * HALF) * M))), mid = i => -HALF + (i + 0.5) * 2 * HALF / M, base = x => Y0 + DOME * (1 - x * x / HALF / HALF), mean = a => a.reduce((t, v) => t + v, 0) / M;
    function reset() { dry = Array(M).fill(0); wet = Array(M).fill(0); drops = []; bits = []; xn = -1.02; dir = 1; rest = 0; done = false; lost = sprayed = pooled = 0; }
    function land(d, i) {
      const v = d.vol * M; wet[i] += v * 0.5; wet[Math.max(0, i - 1)] += v * 0.25; wet[Math.min(M - 1, i + 1)] += v * 0.25;
      if (d.flake) { const a = (0.35 + 0.65 * Math.random()) * (Math.random() < 0.5 ? -1 : 1); bits.push({ x: Math.max(-HALF + 0.08, Math.min(HALF - 0.08, d.x)), i, h: dry[i] + wet[i] * 0.4, a0: a, a, set: false, hue: d.hue }); }
    }
    function step(dt) {
      const [pw, air] = ctl.map(e => e.value / 100), on = mean(dry) + mean(wet); tick += dt;
      if (!done && on >= 1) done = true;
      // The nozzle crosses the face, waits a moment at the end, and comes back. Each crossing is one pass.
      if (done) xn += (dir * 1.02 - xn) * Math.min(1, dt * 4);
      else if (rest > 0) rest -= dt;
      else {
        xn += dir * dt * 1.9; if (Math.abs(xn) > 1.02) { xn = dir * 1.02; dir = -dir; rest = 0.5; }
        if (Math.abs(xn) < HALF + 0.03) {
          const per = 0.05 + 0.32 * pw * pw, n = 12 + 90 * pw, vol = per / n, gone = Math.pow(clamp((air - 0.55) / 0.45), 1.5) * (1 - 0.9 * pw) * 0.7;
          for (let k = n * 1.9 / (2 * HALF) * dt; k > 0; k--) if (k >= 1 || Math.random() < k) drops.push({ x: xn + (Math.random() - 0.5) * 0.14, y: 0.36, vx: (Math.random() - 0.5) * 0.25, vy: -1.5 - Math.random() * 0.4, vol, flake: on > 0.15 && Math.random() < 18 * vol / 0.85, dies: Math.random() < gone ? -0.12 + Math.random() * 0.36 : -9, fade: 1, hue: HUES[Math.floor(Math.random() * 4)] });
        }
      }
      drops = drops.filter(d => {
        d.x += d.vx * dt; d.y += d.vy * dt;
        if (d.y < d.dies) { d.fade -= dt * 6; d.vy *= 0.9; d.vx += air * dt * 5; if (d.fade > 0) return true; lost++; sprayed++; return false; }   // it dried in the air and blows away
        if (Math.abs(d.x) > HALF) { if (d.y > -1.6) return true; sprayed++; return false; }
        const i = cell(d.x); if (d.y > base(d.x) + (dry[i] + wet[i]) * HS) return true;
        sprayed++; land(d, i); return false;
      });
      // Warm air dries the wet coat where it lies. Deep wet coat runs level first.
      const rd = (0.03 + 0.5 * air) * dt; for (let i = 0; i < M; i++) { const q = Math.min(wet[i], rd); wet[i] -= q; dry[i] += q; }
      for (let i = 0; i < M - 1; i++) { const a = dry[i] + wet[i], b = dry[i + 1] + wet[i + 1], from = a > b ? i : i + 1, f = Math.min(wet[from], Math.abs(a - b) * 0.5) * Math.min(1, wet[from] / 0.3) * Math.min(1, dt * 12); wet[from] -= f; wet[from === i ? i + 1 : i] += f; }
      // A flake in wet coat slowly settles flat. Once the coat around it is dry it is held, unless it gets flooded again.
      bits.forEach(b => { const w = wet[b.i]; if (b.set && w > 0.45) b.set = false; if (b.set) return; b.a *= Math.exp(-KR * w * dt); b.h = Math.max(b.h, dry[b.i]); if (w < 0.02) b.set = true; });
      pooled = pooled * 0.97 + 0.03 * wet.filter(v => v > 0.12).length / M;
    }
    function stats() { const all = bits.length, was = bits.reduce((t, b) => t + Math.abs(b.a0), 0); return { coat: mean(dry) + mean(wet), wetNow: mean(wet), kept: all ? bits.reduce((t, b) => t + Math.abs(b.a), 0) / was : 0, all, lost: sprayed > 20 ? lost / sprayed : 0, pooled }; }
    function draw() {
      const d = Math.min(2, devicePixelRatio || 1), w = c.clientWidth; if (!w) return; if (c.width !== Math.round(w * d)) c.width = c.height = Math.round(w * d);
      const g = c.getContext("2d"), R = w * 0.43, k = w / 480, X = x => w / 2 + x * R, Y = y => w * 0.328 - y * R, air = ctl[1].value / 100; g.setTransform(d, 0, 0, d, 0, 0); g.fillStyle = "#14161c"; g.fillRect(0, 0, w, w); g.lineCap = "round"; g.lineJoin = "round";
      // warm air: an outlet at the left and streaks that drift across the face
      g.fillStyle = "#3a3f4b"; g.fillRect(X(-1.1), Y(0.2), 0.06 * R, 0.62 * R); g.fillStyle = `rgba(242,163,58,${0.25 + 0.75 * air})`; g.fillRect(X(-1.04) - 3 * k, Y(0.18), 3 * k, 0.58 * R);
      g.lineWidth = 2 * k; for (let n = 0; n < 6; n++) { const y = -0.13 + n * 0.075, ph = (tick * (0.5 + air) * 0.9 + n * 0.37) % 1, x0 = -1 + ph * 1.5; g.strokeStyle = `rgba(242,163,58,${air * 0.8 * Math.sin(ph * Math.PI)})`; g.beginPath(); for (let u = 0; u <= 1.001; u += 0.1) { const x = x0 + u * 0.42, yy = y + Math.sin(u * 6.3 + n) * 0.012; u ? g.lineTo(X(x), Y(yy)) : g.moveTo(X(x), Y(yy)); } g.stroke(); }
      g.fillStyle = "#aab2b6"; g.font = `600 ${Math.max(11, Math.round(13 * k))}px Onest, sans-serif`; g.textAlign = "left"; g.fillText("Warm air", X(-1.1), Y(0.25));
      // the tablet, cut through
      g.beginPath(); g.moveTo(X(-HALF), Y(base(-HALF))); for (let i = 0; i < M; i++) g.lineTo(X(mid(i)), Y(base(mid(i)))); g.lineTo(X(HALF), Y(base(HALF))); g.lineTo(X(HALF), Y(-1.15)); g.quadraticCurveTo(X(HALF), Y(-1.27), X(HALF - 0.12), Y(-1.27)); g.lineTo(X(-HALF + 0.12), Y(-1.27)); g.quadraticCurveTo(X(-HALF), Y(-1.27), X(-HALF), Y(-1.15)); g.closePath(); g.fillStyle = "#c5cccf"; g.fill();
      g.fillStyle = "#5b6469"; g.textAlign = "center"; g.fillText("Tablet", X(0), Y(-0.9));
      // the coat: dried (blue) and still wet (pale, on top)
      const layer = (lo, hi, fill) => { g.beginPath(); g.moveTo(X(-HALF), Y(base(-HALF) + lo(0) * HS)); for (let i = 0; i < M; i++) g.lineTo(X(mid(i)), Y(base(mid(i)) + lo(i) * HS)); g.lineTo(X(HALF), Y(base(HALF) + lo(M - 1) * HS)); g.lineTo(X(HALF), Y(base(HALF) + hi(M - 1) * HS)); for (let i = M - 1; i >= 0; i--) g.lineTo(X(mid(i)), Y(base(mid(i)) + hi(i) * HS)); g.lineTo(X(-HALF), Y(base(-HALF) + hi(0) * HS)); g.closePath(); g.fillStyle = fill; g.fill(); };
      layer(() => 0, i => dry[i], "#5468e8"); layer(i => dry[i], i => dry[i] + wet[i], "#dfe5ff");
      g.setLineDash([4 * k, 5 * k]); g.strokeStyle = "#ffffff70"; g.lineWidth = 1.5 * k; g.beginPath(); g.moveTo(X(-HALF), Y(base(-HALF) + HS)); for (let i = 0; i < M; i++) g.lineTo(X(mid(i)), Y(base(mid(i)) + HS)); g.lineTo(X(HALF), Y(base(HALF) + HS)); g.stroke(); g.setLineDash([]);
      g.fillStyle = "#aab2b6"; g.textAlign = "right"; g.fillText("Target", X(1.08), Y(base(HALF) + HS - 0.015));
      // the flakes, each at its own lean
      g.lineWidth = 3.2 * k; bits.forEach(b => { const x = X(b.x), y = Y(base(b.x) + b.h * HS + 0.012), ux = Math.cos(b.a * TILT) * 0.07 * R, uy = Math.sin(b.a * TILT) * 0.07 * R; g.strokeStyle = b.hue; g.beginPath(); g.moveTo(x - ux, y + uy); g.lineTo(x + ux, y - uy); g.stroke(); });
      // droplets on their way down; some carry a flake
      drops.forEach(q => { g.globalAlpha = clamp(q.fade); g.fillStyle = "#dfe5ff"; g.beginPath(); g.arc(X(q.x), Y(q.y), (q.flake ? 4.6 : 2.6) * k, 0, 7); g.fill(); if (q.flake) { g.strokeStyle = q.hue; g.lineWidth = 2.4 * k; g.beginPath(); g.moveTo(X(q.x) - 3 * k, Y(q.y) + 1.5 * k); g.lineTo(X(q.x) + 3 * k, Y(q.y) - 1.5 * k); g.stroke(); } }); g.globalAlpha = 1;
      // the nozzle on its rail
      g.strokeStyle = "#7d888d"; g.lineWidth = 4 * k; g.beginPath(); g.moveTo(X(-1.1), Y(0.62)); g.lineTo(X(1.1), Y(0.62)); g.stroke(); g.fillStyle = "#c5cccf"; g.fillRect(X(xn) - 0.055 * R, Y(0.62), 0.11 * R, 0.19 * R); g.fillStyle = "#8fa3ff"; g.fillRect(X(xn) - 0.022 * R, Y(0.43), 0.044 * R, 0.06 * R);
    }
    function report() {
      const s = stats(), v = ctl.map(e => +e.value); ["pass", "air"].forEach((key, i) => { $("#s-" + key + "-v").textContent = word(i, v[i]); });
      $("#s-lean").textContent = s.all ? Math.round(s.kept * 100) + "%" : "No flakes yet"; $("#s-lean-b").style.width = s.kept * 100 + "%"; $("#s-coat").textContent = Math.round(Math.min(1, s.coat) * 100) + "%"; $("#s-coat-b").style.width = Math.min(1, s.coat) * 100 + "%";
      const m = done && s.wetNow < 0.01 ? (s.kept >= 0.6 ? ["Good coat. The flakes kept their lean", "yes"] : ["Enough coat, but it went on too wet. The flakes lost their lean", "no"]) : done ? ["Enough coat is on. It is drying", ""] : s.pooled > 0.5 || (s.all >= 4 && s.kept < 0.55) ? ["Too wet. The flakes are settling flat", "no"] : s.lost > 0.35 ? ["Too dry. The spray dries before it lands", "no"] : v[0] < 1 && v[1] < 1 && s.coat < 0.02 ? ["Spraying", ""] : s.coat < 0.15 ? ["The first light passes", ""] : ["Spraying the coat that carries the flakes", ""];
      if (m[0] !== last) { last = m[0]; $("#s-say").textContent = m[0]; $("#s-say").className = "verdict " + m[1]; }
    }
    reset(); draw(); report(); $("#s-reset").addEventListener("click", () => { reset(); draw(); report(); }); ctl.forEach(e => e.addEventListener("input", report)); let n = 0;
    whileVisible(c, () => { step(1 / 60); draw(); if (++n % 8 === 0) report(); });
    // For testing: sets both sliders, sprays a fresh tablet for up to sec seconds, and says what came out.
    window.SafeDose.spray = { run(pw, air, sec) { ctl[0].value = pw; ctl[1].value = air; reset(); let t = 0; while (t < sec && !(done && mean(wet) < 0.01)) { step(1 / 60); t += 1 / 60; } report(); draw(); const s = stats(); return [pw, air, "sec " + t.toFixed(0), "coat " + s.coat.toFixed(2), "wet " + s.wetNow.toFixed(2), "flakes " + s.all, "kept " + s.kept.toFixed(2), "lost " + s.lost.toFixed(2), "pooled " + s.pooled.toFixed(2), "bad " + dry.concat(wet).filter(v => !isFinite(v) || v < 0).length, last].join(" | "); } };
  }

  /* ---------- thickness against time, for a coat on one face: about 2.9 seconds per micrometer if the coat blocks water until it is gone (the slowest published wash rate), under half of that if it leaks ---------- */
  {
    const svg = $("#thick"), s = $("#t-um"), TOP = 30, PLAN = 10, X = u => 60 + u / TOP * 760, Y = t => 300 - t / 90 * 250, A = 37.2, BL = u => 2.85 * u, LK = u => u * (0.85 + 0.035 * u);
    function go() {
      const u = +s.value, line = f => { let d = ""; for (let k = 0; k <= TOP; k += 0.5) d += (d ? "L" : "M") + X(k) + " " + Y(f(k)); return d; }, b = BL(u), l = LK(u);
      svg.innerHTML = [0, 20, 40, 60, 80].map(t => `<path d="M60 ${Y(t)}H820" stroke="#d3d9db"/><text x="50" y="${Y(t) + 5}" text-anchor="end" font-size="15" fill="#5b6469">${t} s</text>`).join("") + [0, 10, 20, 30].map(k => `<text x="${X(k)}" y="326" text-anchor="middle" font-size="15" fill="#5b6469">${k} µm</text>`).join("")
        + `<path d="M60 ${Y(A)}H820" stroke="#e0332b" stroke-width="2" stroke-dasharray="6 5"/><text x="66" y="${Y(A) - 9}" font-size="15" font-weight="600" fill="#14161c">Our limit, ${Math.round(A)} seconds</text><path d="${line(BL)}" fill="none" stroke="#14161c" stroke-width="2.5"/><path d="${line(LK)}" fill="none" stroke="#1b2be0" stroke-width="2.5"/><text x="828" y="${Y(BL(TOP)) + 5}" font-size="15" font-weight="600" fill="#14161c">Coat blocks water</text><text x="828" y="${Y(LK(TOP)) + 5}" font-size="15" font-weight="600" fill="#14161c">Coat leaks</text>
        <path d="M${X(u)} 40V300" stroke="#5b6469" stroke-dasharray="3 4"/><circle cx="${X(u)}" cy="${Y(b)}" r="7" fill="#14161c" stroke="#f3f5f5" stroke-width="2"/><circle cx="${X(u)}" cy="${Y(l)}" r="7" fill="#1b2be0" stroke="#f3f5f5" stroke-width="2"/><text x="440" y="352" text-anchor="middle" font-size="15" fill="#5b6469">Total coat thickness</text>`;
      $("#t-um-v").textContent = u + " µm"; $("#t-text").textContent = `About ${Math.round(b)} seconds late if the coat blocks water, or about ${Math.round(l)} if it leaks. ${b <= A ? (u === PLAN ? "This is the coat we have planned. It is inside the limit, with about a quarter to spare even if the coat blocks water." : "Inside the limit.") : l <= A ? "That is over the limit if the coat blocks water, and inside it if the coat leaks." : "That is over the limit either way."}`;
    }
    s.addEventListener("input", go); go();
  }
})();
