(function () {
  const { Tablet, makeFlakes, glint, rng, ui } = window.SafeDose, { $, $$, still, clamp, ease, DARK, whileVisible, drag, LIGHTS, pattern, read, compare } = ui;
  const HEX = ["#f2c063", "#e88f9f", "#6fd3c8", "#a5c3ff"], NAME = ["Gold", "Pink", "Teal", "Blue"], rad = d => d * Math.PI / 180;

  /* ---------- 3D explorer ---------- */
  {
    const t = new Tablet($("#c-ex"), { flakes: makeFlakes(21, 460, 0.85), body: DARK, amb: 0.28, dim: 0.98, showFilm: true }), txt = $("#ex-text"), light = $("#ex-light"), btn = $$(".views button");
    const V = { front: [0, 0, 0.62, 0, "Straight on, you see where every flake landed. That scatter is the fingerprint."],
      tilt: [-0.85, 0.35, 0.7, 0, "Tilt it and a different set of flakes lights up. The place stays put while the flash changes."],
      edge: [-1.42, 0.2, 0.74, 0, "From the side you can’t see the coat at all. It follows the curve of the tablet."],
      close: [-0.55, 0.12, 2.7, 0, "Up close, each flake is a small, flat plate with its own shape and its own slight lean."],
      layers: [-1.12, 0.3, 0.56, 1, "The clear under-layer, the flakes and the glaze. We’ve pulled them far apart here. Together they are about two hundredths of a millimeter thick."] };
    const now = { rx: -0.5, ry: -0.5, s: 0.7, a: 0 }; let goal = V.front, free = false;
    const set = k => { goal = V[k]; free = false; txt.textContent = goal[4]; btn.forEach(b => b.setAttribute("aria-pressed", b.dataset.v === k)); };
    btn.forEach(b => b.addEventListener("click", () => set(b.dataset.v))); set("front");
    drag($("#c-ex"), (x, y) => { free = true; btn.forEach(b => b.setAttribute("aria-pressed", false)); txt.textContent = "Keep turning it. Every angle lights a different set of flakes."; now.ry = clamp(now.ry + x / 150, -1.4, 1.4); now.rx = clamp(now.rx + y / 150, -1.5, 0.9); });
    whileVisible($("#explore"), () => {
      const k = still ? 1 : 0.09; if (!free) { now.rx += (goal[0] - now.rx) * k; now.ry += (goal[1] - now.ry) * k; } now.s += (goal[2] - now.s) * k; now.a += (goal[3] - now.a) * k;
      const wide = innerWidth > 860, v = light.value / 100; t.rx = now.rx; t.ry = now.ry; t.apart = now.a; t.scale = now.s * (wide ? 1 : 0.86); t.off = wide ? [0.36, 0.04 - now.a * 0.2] : [0, -0.12 - now.a * 0.12]; t.light = [v * 3, 1.5, 3]; t.draw();
    });
  }

  /* ---------- true-scale slice: everything in micrometers ---------- */
  {
    const c = $("#c-scale"), z = $("#zoom"), out = $("#zoom-out"), txt = $("#zoom-text"), W0 = 16000, W1 = 70, UNDER = 12, CARRY = 3, GLAZE = 2, R = 24850;   // planned sizes in micrometers: seal and dried droplets, the coat that carries the flakes, the glaze (about 17 in all)
    const rough = x => 1.1 * Math.sin(x / 23) + 0.7 * Math.sin(x / 9.1 + 1) + 0.3 * Math.sin(x / 3.7 + 2), dome = x => -x * x / (2 * R), surf = x => dome(x) + rough(x), bumps = x => 2.6 * Math.sin(x / 95) + 1.5 * Math.sin(x / 52) + 0.6 * Math.sin(x / 17), under = x => surf(x) + UNDER + bumps(x);
    const r = rng(12), fl = [{ x: 4, w: 240, c: 0 }]; for (let x = 520; x < 6000; x += 450 + r() * 700) [1, -1].forEach(s => fl.push({ x: s * (x + r() * 150), w: 200 + r() * 200, c: Math.floor(r() * 4) }));
    // Each flake lies on the bumps under it, so its lean is the slope of those bumps across its own width (about a degree or two).
    fl.forEach(f => { let a = 0, b = 0, m = 0; for (let u = -0.5; u <= 0.501; u += 0.05) m += under(f.x + u * f.w) / 21; for (let u = -0.5; u <= 0.501; u += 0.05) { a += u * f.w * (under(f.x + u * f.w) - m); b += u * u * f.w * f.w; } f.lean = Math.atan(a / b) * 180 / Math.PI; });
    fl.forEach(f => { let h = -1e9; for (let u = -0.5; u <= 0.5; u += 0.05) { const x = f.x + u * f.w; h = Math.max(h, under(x) - u * f.w * Math.tan(rad(f.lean))); } f.y = h + 0.3; });
    const flakeTop = x => { let m = -1e9; for (const f of fl) if (Math.abs(x - f.x) < f.w / 2) m = Math.max(m, f.y + (x - f.x) * Math.tan(rad(f.lean)) + 0.3); return m; };
    const topc = x => { let s = 0, n = 0; for (let k = -14; k <= 14; k++) { const q = x + k * 0.45, v = Math.exp(-k * k / 70); s += v * Math.max(under(q) + CARRY, flakeTop(q)); n += v; } return s / n + GLAZE; };
    function draw() {
      const d = Math.min(2, devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight; c.width = w * d; c.height = h * d; const g = c.getContext("2d"); g.scale(d, d);
      const p = z.value / 1000, W = W0 * (W1 / W0) ** p, k = w / W, cy = 9.5 - 2300 * (W / W0) ** 1.15, X = x => w / 2 + x * k, Y = y => h / 2 - (y - cy) * k, step = Math.max(W / w, 0.05), L = -W / 2, line = f => { for (let x = L; x <= -L + step; x += step) g.lineTo(X(x), Y(f(x))); };
      const half = 6500, side = x => Math.abs(x) <= half, bot = -5000;
      g.fillStyle = "#14161c"; g.fillRect(0, 0, w, h);
      if (W > 2600) { g.beginPath(); for (let x = -half; x <= half; x += 40) g.lineTo(X(x), Y(surf(x))); for (let x = half; x >= -half; x -= 40) g.lineTo(X(x), Y(bot - dome(x))); g.closePath(); } else { g.beginPath(); line(x => side(x) ? surf(x) : bot); g.lineTo(w + 9, h + 9); g.lineTo(-9, h + 9); g.closePath(); }
      g.fillStyle = "#8a959b"; g.fill();
      const a = clamp((0.99 - W / 900) * 2);                          // the layers are only drawn once they are wide enough to see
      const coat = () => { g.beginPath(); line(topc); for (let x = -L; x >= L - step; x -= step) g.lineTo(X(x), Y(surf(x))); g.closePath(); };
      if (W <= 2600) { coat(); g.fillStyle = "#8fa3ff66"; g.fill(); g.beginPath(); line(topc); g.strokeStyle = "#dfe5ff"; g.lineWidth = 1.5; g.stroke(); }
      if (a > 0) { g.globalAlpha = a; g.setLineDash([5, 5]); g.strokeStyle = "#ffffff90"; g.lineWidth = 1.2; g.beginPath(); line(under); g.stroke(); g.beginPath(); line(x => topc(x) - GLAZE); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; }
      fl.forEach(f => { if (Math.abs(f.x) - f.w > W / 2) return; const t = Math.tan(rad(f.lean)) * f.w / 2; g.beginPath(); g.moveTo(X(f.x - f.w / 2), Y(f.y - t)); g.lineTo(X(f.x + f.w / 2), Y(f.y + t)); g.strokeStyle = HEX[f.c]; g.lineWidth = Math.max(1.6, 0.6 * k); g.stroke(); });
      const round = (x, rr, name, col) => { const y = topc(x) + rr; if (rr * k < 4 || Math.abs(X(x) - w / 2) > w / 2 + rr * k) return; g.beginPath(); g.arc(X(x), Y(y), rr * k, 0, 7); g.fillStyle = col; g.fill(); g.fillStyle = "#fff"; g.font = "600 14px Onest"; g.textAlign = "center"; if (Y(y + rr) > 24) g.fillText(name, X(x), Y(y + rr) - 10); };
      round(120, 35, "A human hair, cut across", "#5a4a42"); round(-9, 3.8, "A red blood cell", "#e0332b");
      g.font = "600 14px Onest"; g.textAlign = "left";
      const lab = (s, x, y) => { g.fillStyle = "#14161cc0"; const m = g.measureText(s).width; x = Math.min(x, w - m - 14); g.fillRect(x - 8, y - 16, m + 16, 23); g.fillStyle = "#fff"; g.fillText(s, x, y); };
      if (W < 150) { const x = W * 0.3, at = X(x) - 30; lab("Glaze", at, Y(topc(x) - GLAZE / 2) + 5); lab(w < 520 ? "Flake coat" : "Coat that carries the flakes", at, Y((topc(x) - GLAZE + under(x)) / 2) + 5); lab(w < 520 ? "Dried droplets" : "Dried droplets and seal", at, Y((surf(x) + under(x)) / 2) + 5); lab("Tablet", at, Math.min(h - 40, Y(surf(x) - 3) + 5)); lab("Mica flake", X(-W * 0.3), Y(fl[0].y - W * 0.3 * Math.tan(rad(fl[0].lean))) + 26); }
      const nice = [5000, 2000, 1000, 500, 200, 100, 50, 20, 10, 5].find(n => n * k < w * 0.24) || 5; g.fillStyle = "#fff"; g.fillRect(24, h - 28, nice * k, 3); g.fillText(nice >= 1000 ? nice / 1000 + " mm" : nice + " µm", 24, h - 37);
      out.textContent = Math.round(W0 / W) + "×"; z.setAttribute("aria-valuetext", out.textContent);
      txt.textContent = W > 5000 ? "The whole tablet, about 13 mm across. The coat is already on its top face." : W > 900 ? "Still no coat to see. The flakes are starting to show as thin colored lines." : W > 300 ? "There it is, a thin skin over the top face. A human hair is about four times as thick." : W > 150 ? "The flakes are wide and very thin, so they lie almost flat. Almost is the useful part." : "Now you can see the layers. The flake rests on the bumps of dried droplets under it, so it leans a little, and the glaze covers it.";
    }
    z.addEventListener("input", draw); addEventListener("resize", draw); draw(); document.fonts && document.fonts.ready.then(draw); window.SafeDose.zoom = v => { z.value = v; draw(); };
  }

  /* ---------- flashlight, flake, camera ---------- */
  {
    const svg = $("#opt"), plot = $("#opt-plot"), Li = $("#o-light"), Le = $("#o-lean"), CAM = 24, S = 7, cx = 280, cy = 318, at = (a, r) => [cx + r * Math.sin(rad(a)), cy - r * Math.cos(rad(a))], B = (l, n) => Math.exp(-((n - (l + CAM) / 2) ** 2) / (2 * S * S));
    function go() {
      const l = +Li.value, n = +Le.value, b = B(l, n), out = 2 * n - l, [lx, ly] = at(l, 232), [kx, ky] = at(CAM, 232), [ex, ey] = at(clamp(out, -88, 88), 205), [mx, my] = at((l + CAM) / 2, 150), [nx, ny] = at(n, 105);
      svg.innerHTML = `<path d="M60 ${cy + 8}h440v60H60z" fill="#8a959b"/><path d="M60 ${cy - 8}h440v16H60z" fill="#8fa3ff" opacity=".35"/>
        <path d="M${cx} ${cy}L${mx} ${my}" stroke="#aab2b6" stroke-width="1.5" stroke-dasharray="4 5"/><text x="${mx}" y="${my - 9}" fill="#aab2b6" font-size="13" text-anchor="middle">halfway</text>
        <path d="M${lx} ${ly}L${cx} ${cy}" stroke="#ffe2a3" stroke-width="3"/><path d="M${cx} ${cy}L${ex} ${ey}" stroke="#ffe2a3" stroke-width="${2 + 4 * b}" opacity="${0.3 + 0.7 * b}"/>
        <path d="M${cx} ${cy}L${nx} ${ny}" stroke="#8fa3ff" stroke-width="2"/><g transform="translate(${cx} ${cy}) rotate(${n})"><rect x="-46" y="-4" width="92" height="8" rx="2" fill="${b > 0.5 ? "#fff" : "#6fd3c8"}"/><circle r="${46 * b}" fill="#fff" opacity="${0.35 * b}"/></g>
        <g transform="translate(${lx} ${ly}) rotate(${l + 180})"><rect x="-13" y="4" width="26" height="14" rx="3" fill="#ffd77f"/><rect x="-9" y="18" width="18" height="44" rx="4" fill="#dfe4e6"/></g>
        <g transform="translate(${kx} ${ky}) rotate(${CAM})"><rect x="-32" y="-44" width="64" height="40" rx="8" fill="#dfe4e6"/><rect x="-13" y="-6" width="26" height="14" rx="3" fill="#7d888d"/></g>
        <text x="${clamp(lx - 20, 30, 230)}" y="${ly > 150 ? ly - 62 : ly - 4 < 40 ? 24 : ly - 8}" fill="#fff" font-size="15" font-weight="600" text-anchor="${lx < 120 ? "start" : "end"}">Flashlight</text><text x="${kx + 48}" y="${ky - 22}" fill="#fff" font-size="15" font-weight="600">Camera</text>`;
      const x = a => 40 + (a + 70) / 64 * 380, y = v => 170 - v * 130; let d = ""; for (let a = -70; a <= -6; a++) d += (d ? "L" : "M") + x(a) + " " + y(B(a, n));
      plot.innerHTML = `<path d="M40 170H420" stroke="#ffffff40"/><path d="M40 ${y(0.4)}H420" stroke="#aab2b6" stroke-width="2"/><path d="${d}" fill="none" stroke="#8fa3ff" stroke-width="2.5"/><path d="M${x(l)} 30V170" stroke="#ffe2a3" stroke-dasharray="3 4"/>
        <circle cx="${x(l)}" cy="${y(b)}" r="7" fill="#8fa3ff" stroke="#14161c" stroke-width="2"/><circle cx="${x(l)}" cy="${y(0.4)}" r="5" fill="#aab2b6" stroke="#14161c" stroke-width="2"/>
        <text x="40" y="18" fill="#fff" font-size="14" font-weight="600">Brightness the camera sees</text><text x="${2 * n - CAM > -38 ? 42 : 418}" y="${y(0.4) - 9}" fill="#aab2b6" font-size="13" text-anchor="${2 * n - CAM > -38 ? "start" : "end"}">printed dot</text><text x="${clamp(x(2 * n - CAM), 78, 370)}" y="${y(1) - 7}" fill="#fff" font-size="13" text-anchor="middle">flake</text>
        <text x="40" y="192" fill="#aab2b6" font-size="13">light far to the side</text><text x="420" y="192" fill="#aab2b6" font-size="13" text-anchor="end">light nearly overhead</text>`;
      $("#o-light-v").textContent = Math.abs(l) + "°"; $("#o-lean-v").textContent = n + "°";
      $("#opt-text").textContent = b > 0.6 ? "Flash. The flake faces the halfway line, so its reflection goes straight into the lens." : b > 0.12 ? "Dim. The reflection just misses the lens." : "Dark. The reflection goes somewhere else, and the printed dot hasn’t changed.";
    }
    [Li, Le].forEach(e => e.addEventListener("input", go)); go();
  }

  /* ---------- inspect one flake ---------- */
  {
    const F = makeFlakes(77, 170, 1.2).map(f => ({ ...f, pat: pattern(f) })), c = $("#c-flake"), t = new Tablet(c, { flakes: F, scale: 0.86, body: DARK, amb: 0.28, dim: 0.98, light: LIGHTS[0] }), ring = $("#ring"), b = $$("#five button"); let cur = F.reduce((a, f) => Math.max(...f.pat) - Math.min(...f.pat) > Math.max(...a.pat) - Math.min(...a.pat) && Math.hypot(f.x, f.y) < 0.6 ? f : a), li = cur.pat.indexOf(Math.max(...cur.pat));
    function show() {
      t.light = LIGHTS[li]; t.draw(); const [x, y] = t.project(cur); ring.style.left = x + "px"; ring.style.top = y + "px"; b.forEach((e, i) => e.setAttribute("aria-pressed", i === li));
      const mm = v => Math.abs(v * 6.5).toFixed(1) + " mm"; $("#f-place").textContent = `${mm(cur.x)} ${cur.x < 0 ? "left" : "right"}, ${mm(cur.y)} ${cur.y < 0 ? "down" : "up"}`; $("#f-color").innerHTML = `<i style="background:${HEX[cur.c]}"></i>${NAME[cur.c]}`;
      const m = [2 * 0.13 * cur.x, 2 * 0.13 * cur.y, 1], l = Math.hypot(...m), dot = (m[0] * cur.n[0] + m[1] * cur.n[1] + cur.n[2]) / l; $("#f-lean").textContent = (Math.acos(Math.min(1, dot)) * 180 / Math.PI).toFixed(1) + "° from the surface";
      $("#fbars").innerHTML = cur.pat.map((v, i) => `<div class="${i === li ? "on" : ""}">${Math.round(v * 100)}%<u style="height:${v * 96}px"></u>Light ${i + 1}</div>`).join("");
    }
    b.forEach((e, i) => e.addEventListener("click", () => { li = i; show(); }));
    c.addEventListener("click", e => { const r = c.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; cur = F.reduce((a, f) => { const [p, q] = t.project(f), d = Math.hypot(p - x, q - y); return d < a[1] ? [f, d] : a; }, [cur, 1e9])[0]; show(); });
    addEventListener("resize", show); show();
  }

  /* ---------- twelve tablets, pick two ---------- */
  {
    const wall = $("#wall"), over = $("#c-over"); let T = [], pick = [0, 7], seed = 500;
    function dots(c, sets) { const d = Math.min(2, devicePixelRatio || 1), w = c.clientWidth; c.width = c.height = w * d; const g = c.getContext("2d"); g.scale(d, d); g.fillStyle = "#59646a"; g.beginPath(); g.arc(w / 2, w / 2, w * 0.44, 0, 7); g.fill(); sets.forEach(([f, fn]) => f.forEach((k, i) => fn(g, w / 2 + k.x * w * 0.44, w / 2 - k.y * w * 0.44, k, i, w))); }
    const fill = (g, x, y, k, i, w) => { g.fillStyle = HEX[k.c]; g.beginPath(); g.arc(x, y, Math.max(1.1, w / 95), 0, 7); g.fill(); };
    function show(same) {
      [...wall.children].forEach((b, i) => b.setAttribute("aria-pressed", same ? i === pick[0] : pick.includes(i)));
      const A = T[pick[0]], scan = read(same ? A : T[pick[1]]), r = compare(A, scan), n = r.hit.size;
      dots(over, [[A, fill], [scan, (g, x, y, k, i, w) => { g.strokeStyle = r.hit.has(i) ? "#fff" : "#ffffff40"; g.lineWidth = r.hit.has(i) ? 2 : 1; g.beginPath(); g.arc(x, y, w / 58, 0, 7); g.stroke(); }]]);
      const v = $("#u-text"); v.textContent = `${n} of ${A.length} flakes line up`; v.className = "verdict " + (r.place >= 0.35 ? "yes" : "no");
      $("#u-more").textContent = same ? "Same tablet, scanned twice. The camera missed a few flakes, and it’s still an easy match." : pick[0] === pick[1] ? "" : `Tablets ${pick[0] + 1} and ${pick[1] + 1}. ${n ? "A few flakes landed in the same spot by chance. That’s nowhere near a match." : "Not one flake landed in the same spot with the same color."}`;
      return r.place;
    }
    function coat() { T = Array.from({ length: 12 }, () => makeFlakes(seed++, 170).map(f => ({ ...f, pat: pattern(f) }))); wall.innerHTML = T.map((_, i) => `<button aria-label="Tablet ${i + 1}"><canvas></canvas></button>`).join(""); [...wall.children].forEach((b, i) => { dots(b.firstChild, [[T[i], fill]]); b.addEventListener("click", () => { if (pick.includes(i)) return; pick = [pick[1], i]; show(); }); }); show(); }
    $("#u-same").addEventListener("click", () => { pick = [pick[1], pick[0]]; show(true); }); $("#u-new").addEventListener("click", coat); addEventListener("resize", () => { [...wall.children].forEach((b, i) => dots(b.firstChild, [[T[i], fill]])); show(); }); coat();
    window.SafeDose.wall = { all: () => { const o = []; for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) { pick = [i, j]; o.push([i === j, show(i === j)]); } pick = [0, 7]; show(); return o; } };
  }

  /* ---------- the real simulation results (outputs/31_uniqueness.csv, 200 flakes, place + color) ---------- */
  {
    const D = [1336, 8748, 13762, 9519, 4771, 1361, 265, 34, 3, 1], S = { 67: 1, 70: 1, 72: 1, 75: 3, 76: 1, 78: 3, 80: 3, 82: 2, 83: 3, 84: 5, 85: 7, 86: 2, 87: 6, 88: 5, 89: 14, 90: 9, 91: 14, 92: 16, 93: 27, 94: 28, 95: 24, 96: 15, 97: 8, 98: 2 };
    const x = v => 50 + v * 8.7, y = p => 290 - p * 6.4, svg = $("#hist"), tip = $("#tip"), bars = [];
    D.forEach((n, i) => bars.push([i, n, 39800, "Different tablets", "#7d888d"])); Object.entries(S).forEach(([i, n]) => bars.push([+i, n, 200, "Same tablet twice", "#1b2be0"]));
    svg.innerHTML = [0, 10, 20, 30].map(p => `<path d="M50 ${y(p)}H920" stroke="#dde1e3"/><text x="42" y="${y(p) + 5}" font-size="14" fill="#5b6469" text-anchor="end">${p}%</text>`).join("") + [0, 20, 40, 60, 80, 100].map(v => `<text x="${x(v)}" y="312" font-size="14" fill="#5b6469" text-anchor="middle">${v}%</text>`).join("")
      + bars.map(([i, n, t, , c]) => { const p = n / t * 100, h = Math.max(1.5, 290 - y(p) - 0), r = Math.min(3, h); return `<path d="M${x(i) + 0.8} 290v${-(h - r)}q0 ${-r} ${r} ${-r}h${7.1 - 2 * r}q${r} 0 ${r} ${r}v${h - r}z" fill="${c}"/>`; }).join("")
      + `<path d="M${x(35)} 60V290" stroke="#14161c" stroke-width="2" stroke-dasharray="5 5"/><text x="${x(35)}" y="48" font-size="15" font-weight="600" fill="#14161c" text-anchor="middle">Pass line, 35%</text><text x="${x(12)}" y="120" font-size="16" font-weight="600" fill="#14161c">Different tablets</text><text x="${x(88)}" y="176" font-size="16" font-weight="600" fill="#14161c" text-anchor="end">Same tablet, scanned twice</text><text x="485" y="334" font-size="14" fill="#5b6469" text-anchor="middle">Flakes that matched</text>`
      + bars.map((b, i) => `<rect data-i="${i}" x="${x(b[0])}" y="60" width="8.7" height="230" fill="transparent"/>`).join("");
    svg.addEventListener("pointermove", e => { const b = bars[e.target.dataset && e.target.dataset.i]; tip.hidden = !b; if (!b) return; const r = svg.getBoundingClientRect(), k = r.width / 960; tip.innerHTML = `<b>${b[3]}</b><br>${b[0]}–${b[0] + 1}% matched: ${b[1].toLocaleString()} of ${b[2].toLocaleString()}`; tip.style.left = clamp((x(b[0]) + 4) * k, 110, r.width - 110) + "px"; tip.style.top = y(Math.min(34, b[1] / b[2] * 100)) * k + "px"; });
    svg.addEventListener("pointerleave", () => { tip.hidden = true; });
  }
})();
