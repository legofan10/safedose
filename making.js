(function () {
  const { rng, ui } = window.SafeDose, { $, $$, still, clamp, whileVisible, onScroll } = ui;

  /* ---------- the line: the picture follows the step you are reading ---------- */
  {
    const a = $$(".lsteps article"), im = $$(".lpics img"), bar = $("#lbar"), pics = $(".lpics > div");
    onScroll(() => { const mid = innerWidth > 860 ? innerHeight / 2 : pics.getBoundingClientRect().bottom + innerHeight * 0.22; let i = 0; a.forEach((x, k) => { if (x.getBoundingClientRect().top <= mid) i = k; }); im.forEach((x, k) => { x.classList.toggle("on", k === i); if (k === i + 1) x.loading = "eager"; }); bar.style.width = (i + 1) / a.length * 100 + "%"; });
  }

  /* ---------- the coating drum: a small physics model ---------- */
  {
    const c = $("#c-drum"), N = 50, RAD = 0.085, r0 = rng(4), ctl = ["speed", "spray", "heat"].map(k => $("#d-" + k)); let P = [], drops = [], ang = 0, done = false, lost = 0, sprayed = 0, soaked = 0, wettest = 0, last = "";
    const words = [["Very slow", "Slow", "Medium", "Fast", "Very fast"], ["Trickle", "Light", "Medium", "Heavy", "Soaking"], ["Cool", "Warm", "Medium", "Hot", "Very hot"]], word = (i, v) => words[i][Math.min(4, Math.floor(v / 20.01))];
    function reset() { P = Array.from({ length: N }, (_, i) => { const x = ((i % 10) - 4.5) * 0.165, y = -0.75 + Math.floor(i / 10) * 0.165; return { x: x + r0() * 0.01, y, px: x, py: y, coat: 0, wet: 0, a: r0() * 6 }; }); drops = []; done = false; lost = sprayed = soaked = wettest = 0; for (let i = 0; i < 90; i++) step(1 / 60, true); }
    function step(dt, settle) {
      const [sp, sy, he] = ctl.map(e => e.value / 100), w = settle ? 0 : 0.05 + sp * 2.1, h = dt / 2; ang -= w * dt;
      for (let s = 0; s < 2; s++) {
        P.forEach(p => { const vx = (p.x - p.px) * 0.996, vy = (p.y - p.py) * 0.996; p.px = p.x; p.py = p.y; p.x += vx; p.y += vy - 6 * h * h; });
        for (let k = 0; k < 4; k++) {
          for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) { const a = P[i], b = P[j], dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy; if (d2 > 4 * RAD * RAD || d2 < 1e-9) continue; const d = Math.sqrt(d2), m = (2 * RAD - d) / d / 2; a.x -= dx * m; a.y -= dy * m; b.x += dx * m; b.y += dy * m; const tx = -dy / d, ty = dx / d, rel = ((b.x - b.px) - (a.x - a.px)) * tx + ((b.y - b.py) - (a.y - a.py)) * ty, q = rel * 0.06; a.x += tx * q; a.y += ty * q; b.x -= tx * q; b.y -= ty * q; }
          P.forEach(p => { const d = Math.hypot(p.x, p.y), lim = 1 - RAD; if (d <= lim) return; const nx = p.x / d, ny = p.y / d; p.x = nx * lim; p.y = ny * lim; const tx = ny, ty = -nx, slip = -w * h * -1 * lim - ((p.x - p.px) * tx + (p.y - p.py) * ty); p.x += tx * slip * 0.32; p.y += ty * slip * 0.32; });
        }
      }
      P.forEach(p => { p.a += (p.x - p.px) * 9; });
      if (settle || done) return;
      const make = sy * 7 * dt * 60 / 4; for (let i = 0; i < make || (i < 1 && Math.random() < make); i++) drops.push({ x: 0.1 + (Math.random() - 0.5) * 0.06, y: 0.62, vx: (Math.random() - 0.5) * 1.9 - 0.45, vy: -1.7 - Math.random() * 0.4, life: 1 });
      drops = drops.filter(d => { d.x += d.vx * dt; d.y += d.vy * dt; d.life -= dt * he * he * Math.max(0, 1.05 - sy) * 3 * (0.4 + 1.2 * Math.random()); if (d.life <= 0) { lost++; sprayed++; return false; } if (Math.hypot(d.x, d.y) > 1) { sprayed++; return false; } for (const p of P) if (Math.hypot(p.x - d.x, p.y - d.y) < RAD) { p.wet += 0.0085; sprayed++; return false; } return true; });
      const dry = (0.012 + he * 0.11) * dt; P.forEach(p => { const q = Math.min(p.wet, dry * (1 + p.wet * 6)); p.wet -= q; p.coat += q; if (sp > 0.78) p.coat = Math.max(0, p.coat - (sp - 0.78) * 0.011 * dt * 60 * 0.1); });
      soaked = soaked * 0.98 + 0.02 * P.filter(p => p.wet > 0.05).length / N; wettest = Math.max(wettest, soaked);
      if (stats().avg >= 1) done = true;
    }
    const TARGET = 0.34, NEAR = 0.45;
    function stats() { const a = P.reduce((s, p) => s + p.coat, 0) / N; return { avg: a / TARGET, even: a > 0.002 ? P.filter(p => Math.abs(p.coat - a) < NEAR * a).length / N : 0, lost: sprayed ? lost / sprayed : 0, soaked }; }
    function draw() {
      const d = Math.min(2, devicePixelRatio || 1), w = c.clientWidth; if (c.width !== Math.round(w * d)) c.width = c.height = Math.round(w * d); const g = c.getContext("2d"), R = w * 0.44; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, w); g.translate(w / 2, w / 2);
      g.beginPath(); g.arc(0, 0, R, 0, 7); g.fillStyle = "#14161c"; g.fill(); g.lineWidth = w * 0.022; g.strokeStyle = "#7d888d"; g.stroke(); g.fillStyle = "#14161c"; for (let i = 0; i < 48; i++) { const a = -ang + i * Math.PI / 24; g.beginPath(); g.arc(Math.cos(a) * R, Math.sin(a) * R, w * 0.0055, 0, 7); g.fill(); }
      g.fillStyle = "#c5cccf"; g.fillRect(0.1 * R - 7, -0.94 * R, 14, 0.26 * R); g.fillStyle = "#8fa3ff"; g.fillRect(0.1 * R - 4, -0.68 * R, 8, 0.05 * R);
      g.fillStyle = "#dfe5ff"; drops.forEach(q => { g.globalAlpha = clamp(q.life); g.fillRect(q.x * R - 1.2, -q.y * R - 1.2, 2.4, 2.4); }); g.globalAlpha = 1;
      P.forEach(p => { const k = clamp(p.coat / TARGET), m = (a, b) => Math.round(a + (b - a) * k); g.beginPath(); g.arc(p.x * R, -p.y * R, RAD * R * 0.97, 0, 7); g.fillStyle = `rgb(${m(196, 60)},${m(203, 178)},${m(206, 166)})`; g.fill(); if (p.wet > 0.012) { g.strokeStyle = p.wet > 0.05 ? "#ff8d80" : "#ffffffb0"; g.lineWidth = 2; g.stroke(); } g.beginPath(); g.moveTo(p.x * R - Math.cos(p.a) * RAD * R * 0.45, -p.y * R - Math.sin(p.a) * RAD * R * 0.45); g.lineTo(p.x * R + Math.cos(p.a) * RAD * R * 0.45, -p.y * R + Math.sin(p.a) * RAD * R * 0.45); g.strokeStyle = "#00000038"; g.lineWidth = 2; g.stroke(); });
    }
    function report() {
      const s = stats(), [sp, sy, he] = ctl.map(e => +e.value); ["speed", "spray", "heat"].forEach((k, i) => { $("#d-" + k + "-v").textContent = word(i, [sp, sy, he][i]); });
      $("#d-avg").textContent = Math.round(Math.min(1, s.avg) * 100) + "%"; $("#d-avg-b").style.width = Math.min(1, s.avg) * 100 + "%"; $("#d-even").textContent = Math.round(s.even * 100) + "%"; $("#d-even-b").style.width = s.even * 100 + "%";
      const m = done ? wettest > 0.16 ? ["Right weight, but it got too wet and tablets stuck", "no"] : (s.even > 0.65 ? ["Good batch. Time for the flakes", "yes"] : ["Right weight, but too uneven. Some would be rejected", "no"]) : s.soaked > 0.16 ? ["Too wet. Tablets are sticking together", "no"] : sp > 78 ? ["Too fast. The coat is getting knocked off", "no"] : s.lost > 0.3 ? ["Too dry. Spray turns to dust before it lands", "no"] : sp < 16 ? ["Too slow. The same tablets keep getting sprayed", "no"] : sy < 6 ? ["Almost nothing is being sprayed", ""] : s.avg > 0.3 && s.even < 0.5 ? ["Uneven so far. Some tablets are being missed", ""] : ["Coating", ""];
      if (m[0] !== last) { last = m[0]; $("#d-say").textContent = m[0]; $("#d-say").className = "verdict " + m[1]; }
    }
    reset(); draw(); report(); $("#d-reset").addEventListener("click", () => { reset(); draw(); report(); }); ctl.forEach(e => e.addEventListener("input", report)); let n = 0;
    whileVisible(c, () => { step(1 / 60); draw(); if (++n % 8 === 0) report(); });
    window.SafeDose.drum = { run(sp, sy, he, sec) { ctl.forEach((e, i) => { e.value = [sp, sy, he][i]; }); reset(); let t = 0; while (t < sec && !done) { step(1 / 60); t += 1 / 60; } report(); draw(); const s = stats(), out = P.filter(p => Math.hypot(p.x, p.y) > 1.02 || !isFinite(p.x)).length; return [sp, sy, he, "wettest " + wettest.toFixed(2), "sec " + t.toFixed(0), "avg " + s.avg.toFixed(2), "even " + s.even.toFixed(2), "lost " + s.lost.toFixed(2), "soak " + s.soaked.toFixed(2), "escaped " + out, "top " + Math.max(...P.map(p => p.y)).toFixed(2), last].join(" | "); } };
  }

  /* ---------- thickness against time (from outputs/27_release_two_models.csv) ---------- */
  {
    const svg = $("#thick"), s = $("#t-um"), X = u => 60 + u / 20 * 760, Y = t => 300 - t / 70 * 250, A = 37, BL = u => 3 * u, PTS = [[0,0],[1.0,0.4],[2.0,1.2],[3.0,2.1],[5.0,4.7],[8.0,9.4],[10.0,13.1],[15.0,23.2],[20.0,34.4]], LK = u => { const i = Math.max(1, PTS.findIndex(p => p[0] >= u)), [a, b] = [PTS[i - 1], PTS[i]]; return a[1] + (b[1] - a[1]) * (u - a[0]) / (b[0] - a[0]); };
    function go() {
      const u = +s.value, line = f => { let d = ""; for (let k = 0; k <= 20; k += 0.5) d += (d ? "L" : "M") + X(k) + " " + Y(f(k)); return d; }, b = BL(u), l = LK(u);
      svg.innerHTML = [0, 20, 40, 60].map(t => `<path d="M60 ${Y(t)}H820" stroke="#d3d9db"/><text x="50" y="${Y(t) + 5}" text-anchor="end" font-size="15" fill="#5b6469">${t} s</text>`).join("") + [0, 5, 10, 15, 20].map(k => `<text x="${X(k)}" y="326" text-anchor="middle" font-size="15" fill="#5b6469">${k} µm</text>`).join("")
        + `<path d="M60 ${Y(A)}H820" stroke="#e0332b" stroke-width="2" stroke-dasharray="6 5"/><text x="66" y="${Y(A) - 9}" font-size="15" font-weight="600" fill="#14161c">Our limit, ${A} seconds</text><path d="${line(BL)}" fill="none" stroke="#14161c" stroke-width="2.5"/><path d="${line(LK)}" fill="none" stroke="#1b2be0" stroke-width="2.5"/><text x="828" y="${Y(BL(20)) + 5}" font-size="15" font-weight="600" fill="#14161c">Coat blocks water</text><text x="828" y="${Y(LK(20)) + 5}" font-size="15" font-weight="600" fill="#14161c">Coat leaks</text>
        <path d="M${X(u)} 40V300" stroke="#5b6469" stroke-dasharray="3 4"/><circle cx="${X(u)}" cy="${Y(b)}" r="7" fill="#14161c" stroke="#f3f5f5" stroke-width="2"/><circle cx="${X(u)}" cy="${Y(l)}" r="7" fill="#1b2be0" stroke="#f3f5f5" stroke-width="2"/><text x="440" y="352" text-anchor="middle" font-size="15" fill="#5b6469">Total coat thickness</text>`;
      $("#t-um-v").textContent = u + " µm"; $("#t-text").textContent = `About ${Math.round(b)} seconds late if the coat blocks water, or about ${Math.round(l)} if it leaks. ${b <= A ? (+u === 4.5 ? "This is the coat we have planned, well inside the limit." : "Inside the limit.") : "That could be over the limit."}`;
    }
    s.addEventListener("input", go); go();
  }
})();
