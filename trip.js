// The flashlight rig you can move (how.html), and the trip from the factory to a kitchen plus the app (journey.html).
(function () {
  const { Tablet, rng, ui } = window.SafeDose, { $, $$, still, clamp, ease, wait, DARK, whileVisible, onScroll, drag, sample, HUE } = ui;
  const LOOK = { body: DARK, amb: 0.28, dim: 0.98 }, INK = "#14161c", BLUE = "#1b2be0", rad = Math.PI / 180;
  const fit = c => { const d = Math.min(2, devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight; if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); } const g = c.getContext("2d"); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); return [g, w, h, d]; };

  /* ---------- the flashlight: the phone stays put, only the light moves ----------
     Units are pill radii. The pill lies on a ramp (14 degrees), the lens looks straight down, and the flashlight rides a dome around the pill.
     A flake is drawn bright when it faces halfway between the flashlight and the lens. */
  if ($("#c-rig")) {
    const c = $("#c-rig"), see = $("#c-see"), out = $("#rig-n"), say = $("#rig-say"), go = $("#rig-go"), marks = $$("#rig-marks button"), RAMP = 14 * rad, LENS = [0, 0, 4.6], FAR = 5.3;
    const AT = [[0, 28], [15, 28], [-15, 28], [0, 43], [0, 14]], t = new Tablet(see, { ...LOOK, flakes: [], scale: 0.9, rx: -RAMP }); let F = [], pos = [...AT[0]], held = false, run = 0, took = [];
    const tilt = ([x, y, z]) => [x, Math.cos(RAMP) * y + Math.sin(RAMP) * z, -Math.sin(RAMP) * y + Math.cos(RAMP) * z], add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = a => { const l = Math.hypot(...a); return a.map(v => v / l); };
    const lamp = ([ax, ay]) => unit([Math.tan(ax * rad), Math.tan(ay * rad), 1]).map(v => v * FAR);
    // The phone covers this patch at lens height; light coming through it never reaches the pill.
    const blocked = p => { const L = lamp(p), k = LENS[2] / L[2], x = L[0] * k, y = L[1] * k; return Math.abs(x) < 1.75 && y < 0.62; };
    const glow = (f, L) => { const h = unit(add(unit(add(L, f.p, -1)), unit(add(LENS, f.p, -1)))), a = Math.acos(Math.min(1, dot(h, f.m))) / 0.0785; return Math.exp(-a * a / 2); };
    const load = () => { F = sample.flakes(300, 1.15).map(f => ({ ...f, p: tilt([f.x, f.y, f.z]), m: tilt(f.n) })); t.setFlakes(sample.flakes(300, 1.15)); took = []; strip(); draw(); };
    const VA = -9 * rad, VP = 27 * rad, RT = [-Math.sin(VA), Math.cos(VA), 0], UP = [-Math.cos(VA) * Math.sin(VP), -Math.sin(VA) * Math.sin(VP), Math.cos(VP)];
    function hull(p) { p = [...p].sort((a, b) => a[0] - b[0] || a[1] - b[1]); const half = q => { const o = []; q.forEach(v => { while (o.length > 1) { const [a, b] = [o[o.length - 2], o[o.length - 1]]; if ((b[0] - a[0]) * (v[1] - a[1]) - (b[1] - a[1]) * (v[0] - a[0]) <= 0) o.pop(); else break; } o.push(v); }); o.pop(); return o; }; return half(p).concat(half(p.reverse())); }
    function draw() {
      const L = lamp(pos), off = blocked(pos), lit = off ? [] : F.filter(f => glow(f, L) > 0.5);
      t.light = off ? [0, -40, -12] : L; t.amb = off ? 0.16 : 0.28; t.draw();
      const [g, w, h, d] = fit(c), S = Math.min(w / 11, h / 9.2), ox = w * 0.5 + 0.35 * S, oy = h * 0.8, P = v => [ox + S * dot(v, RT), oy - S * dot(v, UP)];
      const poly = (pts, fill, line, lw = 2) => { g.beginPath(); pts.forEach(v => g.lineTo(...P(v))); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.strokeStyle = line; g.lineWidth = lw; g.stroke(); } };
      const line = (a, b, col, lw) => { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.moveTo(...P(a)); g.lineTo(...P(b)); g.stroke(); }, ring = z => Array.from({ length: 48 }, (_, i) => tilt([Math.cos(i / 48 * 6.2832), Math.sin(i / 48 * 6.2832), z])), text = (s, v, dx, dy, al = "left") => { const [x, y] = P(v); g.fillStyle = "#c3c8d2"; g.font = `600 ${w < 500 ? 13 : 15}px Onest`; g.textAlign = al; g.fillText(s, x + dx, y + dy); };
      g.lineJoin = g.lineCap = "round";
      // table, stand, ramp and pill
      poly([[-3, -5.3, -1.2], [3, -5.3, -1.2], [3, 4.6, -1.2], [-3, 4.6, -1.2]], "#20242e");
      [[-1.5, -4.6], [1.5, -4.6]].forEach(([x, y]) => line([x, y, -1.2], [x, y, 4.6], "#5c6374", 5));
      const B = [[-1.45, -1.45], [1.45, -1.45], [1.45, 1.45], [-1.45, 1.45]].map(([x, y]) => tilt([x, y, -0.2])), D = B.map(v => [v[0], v[1], -1.2]); poly([B[1], B[2], D[2], D[1]], "#8d95a3"); poly([B[0], B[1], D[1], D[0]], "#a9b0bc"); poly(B, "#d5d9e0");
      // the beam
      if (!off) { const [x1, y1] = P(L), [x2, y2] = P([0, 0, 0.2]), a = Math.atan2(y2 - y1, x2 - x1) + Math.PI / 2, q = g.createLinearGradient(x1, y1, x2, y2); q.addColorStop(0, "#ffe9a8cc"); q.addColorStop(1, "#ffe9a838"); g.fillStyle = q; g.beginPath(); g.moveTo(x1 + Math.cos(a) * S * 0.2, y1 + Math.sin(a) * S * 0.2); g.lineTo(x1 - Math.cos(a) * S * 0.2, y1 - Math.sin(a) * S * 0.2); g.lineTo(x2 - Math.cos(a) * S * 0.98, y2 - Math.sin(a) * S * 0.98); g.lineTo(x2 + Math.cos(a) * S * 0.98, y2 + Math.sin(a) * S * 0.98); g.fill(); }
      const H = hull(ring(-0.16).concat(ring(0.2)).map(P)); g.fillStyle = "#07080b"; g.beginPath(); H.forEach(q => g.lineTo(...q)); g.fill(); poly(ring(0.2), off ? "#14161c" : "#2a2e39");
      F.forEach(f => { const v = off ? 0 : glow(f, L), [x, y] = P(f.p); g.globalAlpha = off ? 0.25 : 0.45 + 0.55 * v; g.fillStyle = v > 0.5 ? "#fff" : HUE[f.c]; g.beginPath(); g.arc(x, y, S * (0.022 + 0.05 * v), 0, 7); g.fill(); }); g.globalAlpha = 1;
      // where the light goes next: most of it misses the lens
      if (!off) F.forEach((f, i) => { const v = glow(f, L); if (v <= 0.5 && i % 11) return; if (v > 0.5) { g.globalAlpha = 0.35 + 0.65 * v; line(f.p, LENS, HUE[f.c], 2.2); g.globalAlpha = 1; return; } const l = unit(add(L, f.p, -1)), k = 2 * dot(l, f.m), r = l.map((q, j) => k * f.m[j] - q); line(f.p, add(f.p, r, 3.1), "#ffffff24", 1.3); });
      // clip-on lens and phone
      const lens = z => Array.from({ length: 28 }, (_, i) => [0.42 * Math.cos(i / 28 * 6.2832), 0.42 * Math.sin(i / 28 * 6.2832), z]), hl = hull(lens(4.18).concat(lens(4.62)).map(P)); g.fillStyle = "#79829a"; g.beginPath(); hl.forEach(q => g.lineTo(...q)); g.fill();
      const slab = z => [[-1.75, -5, z], [1.75, -5, z], [1.75, 0.62, z], [-1.75, 0.62, z]], sl = hull(slab(4.6).concat(slab(4.86)).map(P)); g.fillStyle = "#0a0b0f"; g.strokeStyle = "#6d7588"; g.lineWidth = 2.5; g.beginPath(); sl.forEach(q => g.lineTo(...q)); g.closePath(); g.fill(); g.stroke();
      // its screen shows what the lens sees
      { const z = 4.87, o = P([-1.5, -0.6, z]), e = P([1.5, -0.6, z]), n = P([-1.5, -3.6, z]); poly([[-1.55, -4.75, z], [1.55, -4.75, z], [1.55, 0.35, z], [-1.55, 0.35, z]], "#262b38"); g.save(); g.transform(e[0] - o[0], e[1] - o[1], n[0] - o[0], n[1] - o[1], o[0], o[1]); g.fillStyle = "#c9cfd6"; g.fillRect(0, 0, 1, 1); if (see.width && !t.dead) g.drawImage(see, 0, 0, 1, 1); g.restore(); g.setTransform(d, 0, 0, d, 0, 0); }
      // the five marks and the flashlight itself
      AT.forEach((a, i) => { const [x, y] = P(lamp(a).map(v => v * 1.0)), done = took[i]; g.fillStyle = done ? "#ffd23f" : "#14161c"; g.strokeStyle = "#ffd23f"; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 11, 0, 7); g.fill(); g.stroke(); g.fillStyle = done ? INK : "#ffd23f"; g.font = "700 12px Onest"; g.textAlign = "center"; g.fillText(i + 1, x, y + 4); });
      { const [x1, y1] = P(L), [x2, y2] = P(L.map(v => v * 1.36)), a = Math.atan2(y2 - y1, x2 - x1), n = Math.max(S * 0.75, Math.hypot(x2 - x1, y2 - y1)); g.save(); g.translate(x1, y1); g.rotate(a); g.fillStyle = "#fff6d8"; g.beginPath(); g.ellipse(0, 0, S * 0.1, S * 0.36, 0, 0, 7); g.fill(); g.fillStyle = "#e9ecf1"; g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -S * 0.36); g.lineTo(S * 0.42, -S * 0.23); g.lineTo(n, -S * 0.23); g.lineTo(n, S * 0.23); g.lineTo(S * 0.42, S * 0.23); g.lineTo(0, S * 0.36); g.closePath(); g.fill(); g.stroke(); g.fillStyle = BLUE; g.fillRect(S * 0.55, -S * 0.23, S * 0.16, S * 0.46); g.restore(); const right = x2 > w - 110; text("Flashlight", L.map(v => v * 1.36), right ? -10 : 12, right ? -26 : 2, right ? "right" : "left"); }
      text("Phone and clip-on lens", [-1.75, -5, 4.9], 0, -14); text("Pill on a small ramp", w < 500 ? [1.45, -1.45, -1.2] : [1.45, 1.45, -1.2], w < 500 ? -4 : 16, w < 500 ? 22 : -6);
      out.textContent = lit.length; const deg = Math.round(Math.acos(L[2] / FAR) / rad); say.textContent = off ? "The phone is in the way here, so no light gets to the pill." : `${lit.length === 1 ? "flake is" : "flakes are"} sending light into the lens, with the flashlight ${deg}° off to the side.`; c.setAttribute("aria-valuetext", say.textContent);
      marks.forEach((b, i) => b.setAttribute("aria-pressed", Math.hypot(pos[0] - AT[i][0], pos[1] - AT[i][1]) < 1.5));
    }
    const thumbs = $$("#rig-strip canvas"), strip = () => { thumbs.forEach((q, i) => { q.parentElement.classList.toggle("did", !!took[i]); }); const n = took.filter(Boolean).length; $("#rig-done").textContent = n < 5 ? "" : `The same pill gave five different patterns, with ${took.map(v => v - 1).join(", ").replace(/, (\d+)$/, " and $1")} flakes lit. All five photos together become the record for that pill.`; go.textContent = n < 5 ? "Take all five photos" : "Take them again"; };
    function shoot(i) { draw(); const q = thumbs[i], g = q.getContext("2d"); q.width = q.height = 220; g.fillStyle = "#c9cfd6"; g.fillRect(0, 0, 220, 220); if (!t.dead) g.drawImage(see, 0, 0, 220, 220); took[i] = +out.textContent + 1; see.classList.remove("snap"); void see.offsetWidth; see.classList.add("snap"); strip(); draw(); }
    async function move(to, ms) { const me = ++run, a = [...pos], t0 = performance.now(); if (still) { pos = [...to]; draw(); return true; } for (let k = 0; k < 1 && me === run;) { k = clamp((performance.now() - t0) / ms); const e = ease(k); pos = a.map((v, j) => v + (to[j] - v) * e); draw(); await new Promise(requestAnimationFrame); } return me === run; }
    marks.forEach((b, i) => b.addEventListener("click", async () => { held = true; if (await move(AT[i], 420)) shoot(i); }));
    go.addEventListener("click", async () => { held = true; took = []; strip(); for (let i = 0; i < 5; i++) { if (!await move(AT[i], 520)) return; shoot(i); await wait(still ? 0 : 380); } });
    drag(c, (dx, dy) => { held = true; run++; const k = 520 / Math.max(300, c.clientWidth) * 0.16; pos = [clamp(pos[0] + dy * k * 1.3, -44, 44), clamp(pos[1] + dx * k, -20, 60)]; draw(); });
    sample.listen.push(load); load(); addEventListener("resize", draw); if (document.fonts) document.fonts.ready.then(draw);
    let t0 = 0; whileVisible(c, ms => { if (held || still) return; t0 = t0 || ms; const s = (ms - t0) / 1000; pos = [16 * Math.sin(s * 0.7), 29 - 13 * Math.sin(s * 0.45)]; draw(); });
    window.SafeDose.rig = { at: p => { held = true; run++; pos = p; draw(); return [+out.textContent, blocked(p)]; }, shoot: () => go.click(), took: () => took.map(v => v - 1) };
  }

  /* ---------- from the factory to a kitchen. Scrolling moves it. ---------- */
  if ($("#c-trip")) {
    const sec = $("#trip"), c = $("#c-trip"), says = $$("#trip article"), dots = $$("#trip-dots button"), off = document.createElement("canvas"), t = new Tablet(off, { ...LOOK, px: 300, flakes: sample.flakes(300, 1.35), rx: -0.78, ry: 0.1, scale: 0.9, light: [-0.8, 1.6, 3], fall: 0 });
    const stamp = o => { const q = document.createElement("canvas"), s = new Tablet(q, { ...LOOK, px: 120, rx: -0.78, ry: 0.1, scale: 0.9, light: [-0.8, 1.6, 3], flakes: [], ...o }); s.draw(); return q; };
    const bare = stamp({ fall: 0 }), kin = [1, 2, 3].map(i => stamp({ flakes: window.SafeDose.makeFlakes(900 + i, 170, 1.9) })), X = 1000;
    const seg = (v, a, b) => clamp((v - a) / (b - a)), mix = (a, b, k) => a + (b - a) * k, path = (P, k) => { for (let i = 1; i < P.length; i++) if (k <= P[i][0]) { const [a, x, y, r] = P[i - 1], [b, x2, y2, r2] = P[i], e = ease(seg(k, a, b)); return [mix(x, x2, e), mix(y, y2, e) - (P[i][4] || 0) * Math.sin(Math.PI * e), mix(r, r2, e)]; } return P[P.length - 1].slice(1, 4); };
    // Floor is y = 0 and up is negative. Time v runs 0 to 5, one unit for each stop.
    // The spray line: the flake spray at SPRAY, warm air at WARM, the glaze spray at GLAZE. The pill stops under each in turn.
    const SPRAY = -170, WARM = -20, GLAZE = 130;
    function hero(v) {
      return path([[0, -420, -200, 34], [0.1, -300, -86, 34], [0.16, SPRAY, -86, 34], [0.42, SPRAY, -86, 34], [0.48, WARM, -86, 34], [0.58, WARM, -86, 34], [0.64, GLAZE, -86, 34], [0.76, GLAZE, -86, 34], [0.88, 190, -86, 34], [1.1, X, -104, 62], [1.76, X, -104, 62], [1.98, 2 * X - 150, -78, 30], [2.12, 2 * X - 20, -118, 26, 90], [2.4, 2 * X - 20, -118, 26], [2.95, 3 * X - 480, -118, 26], [3.1, 3 * X - 480, -118, 26], [3.24, 3 * X - 30, -232, 42, 130], [3.6, 3 * X - 30, -232, 42], [3.74, 3 * X + 190, -196, 22, 90], [4.12, 4 * X - 190, -176, 22, 110], [4.3, 4 * X - 40, -212, 42, 90], [5, 4 * X - 40, -212, 42]], v);
    }
    let v = 0;
    function draw(ms = 0) {
      const [g, w, h] = fit(c), small = w < 860, u = small ? Math.min(h / 700, w / 560) : Math.min(h / 720, w / 1080), T = still ? 0 : ms / 1000, p = hero(v), at = v < 0.9 ? 0 : v < 1.8 ? mix(0, X, ease(seg(v, 0.86, 1.1))) : 0;
      let eye = v < 1.76 ? at : v < 2.12 ? mix(X, 2 * X, ease(seg(v, 1.78, 2.06))) : v < 3.1 ? 2 * X + (v < 2.4 ? 0 : mix(0, X, ease(seg(v, 2.4, 3.05)))) : v < 3.8 ? 3 * X : mix(3 * X, 4 * X, ease(seg(v, 3.76, 4.1)));
      const fy = h * (small ? 0.86 : 0.9); g.save(); g.translate(w / 2 - (eye - (small ? -70 * seg(v, 3, 3.2) : 125)) * u, fy); g.scale(u, u); g.lineJoin = g.lineCap = "round"; g.lineWidth = 4;
      const box = (x, y, a, b, r = 4, f = "#fff", s = INK) => { g.beginPath(); g.roundRect(x, y, a, b, r); if (f) { g.fillStyle = f; g.fill(); } if (s) { g.strokeStyle = s; g.stroke(); } }, disc = (x, y, r, f, s = INK) => { g.beginPath(); g.arc(x, y, r, 0, 7); if (f) { g.fillStyle = f; g.fill(); } if (s) { g.strokeStyle = s; g.stroke(); } }, ln = (q, s = INK, lw = 4) => { g.strokeStyle = s; g.lineWidth = lw; g.beginPath(); q.forEach(k => g.lineTo(...k)); g.stroke(); g.lineWidth = 4; }, blob = (q, f = "#fff", s = INK) => { g.beginPath(); q.forEach(k => g.lineTo(...k)); g.closePath(); g.fillStyle = f; g.fill(); if (s) { g.strokeStyle = s; g.stroke(); } };
      const tag = (s, x, y, f = INK, z = 17, al = "center") => { g.fillStyle = f; g.font = `600 ${z}px Onest`; g.textAlign = al; g.fillText(s, x, y); }, img = (q, x, y, r, a = 1) => { g.globalAlpha = a; g.drawImage(q, x - r / 0.9, y - r / 0.9, 2 * r / 0.9, 2 * r / 0.9); g.globalAlpha = 1; };
      const torch = (x, y, a) => { g.save(); g.translate(x, y); g.rotate(a); blob([[0, -17], [22, -11], [72, -11], [72, 11], [22, 11], [0, 17]], "#fff"); g.fillStyle = BLUE; g.fillRect(30, -9, 10, 18); g.restore(); }, beam = (x, y, tx, ty, r) => { const a = Math.atan2(ty - y, tx - x) + Math.PI / 2, q = g.createLinearGradient(x, y, tx, ty); q.addColorStop(0, "#ffd23fcc"); q.addColorStop(1, "#ffd23f30"); g.fillStyle = q; g.beginPath(); g.moveTo(x + Math.cos(a) * 14, y + Math.sin(a) * 14); g.lineTo(x - Math.cos(a) * 14, y - Math.sin(a) * 14); g.lineTo(tx - Math.cos(a) * r, ty - Math.sin(a) * r); g.lineTo(tx + Math.cos(a) * r, ty + Math.sin(a) * r); g.fill(); };
      const bottle = (x, y, k, n, amber) => { const f = amber ? "#f2a33a66" : "#1b2be026"; g.save(); g.translate(x, y); g.scale(k, k); box(-40, -104, 80, 104, 14, f); for (let i = 0; i < n; i++) img(kin[i % 3], -24 + (i % 4) * 16, -14 - Math.floor(i / 4) * 15, 11); g.fillStyle = "#fff"; g.fillRect(-38, -74, 76, 34); ln([[-26, -62], [amber ? 22 : 6, -62]], INK, 4); ln([[-26, -51], [10, -51]], "#14161c66", 3); g.restore(); }, cap = (x, y, k, f) => { g.save(); g.translate(x, y); g.scale(k, k); box(-46, -124, 92, 24, 5, f); g.restore(); };
      const person = (x, y, coat, hair, look) => { blob([[x - 74, y], [x - 66, y - 96], [x - 30, y - 124], [x + 30, y - 124], [x + 66, y - 96], [x + 74, y]], coat); disc(x, y - 172, 44, "#e8b48c"); g.beginPath(); g.arc(x, y - 178, 45, Math.PI * 1.02, Math.PI * 1.98); g.closePath(); g.fillStyle = hair; g.fill(); g.fillStyle = INK; [-14, 14].forEach(k => { g.beginPath(); g.arc(x + k + look, y - 164, 4, 0, 7); g.fill(); }); };
      const rig = (x, y, on, ok) => { // the same rig at the pharmacy and at home: ramp, phone on a stand, flashlight beside it
        if (on) beam(x + 128, y - 165, x, y - 52, 38); blob([[x - 62, y], [x + 62, y], [x + 62, y - 8], [x - 62, y - 34]], "#aab1bb"); ln([[x - 96, y], [x - 96, y - 186]], INK, 6); box(x - 112, y - 200, 128, 15, 6, INK); box(x - 10, y - 186, 20, 16, 3, "#79829a"); torch(x + 128, y - 165, -0.78); if (ok) { box(x - 126, y - 270, 118, 54, 12, BLUE, null); blob([[x - 78, y - 218], [x - 56, y - 218], [x - 67, y - 204]], BLUE, null); g.fillStyle = "#fff"; g.font = '800 25px Unbounded'; g.textAlign = "center"; g.fillText("Match", x - 67, y - 234); } };

      ln([[-3000, 0], [7000, 0]], INK, 5);
      /* 1. the spray line: a clear coat carrying the flakes, warm air, then a clear glaze, all on the face that is up */
      if (eye < 900) {
        const a1 = seg(v, 0.16, 0.2) * (1 - seg(v, 0.4, 0.43)), aw = seg(v, 0.46, 0.49) * (1 - seg(v, 0.57, 0.6)), a2 = seg(v, 0.62, 0.65) * (1 - seg(v, 0.74, 0.77));
        ln([[-640, -178], [-440, -178], [-330, -62]], INK, 6); for (let i = 0; i < 4; i++) img(bare, -640 + i * 52 + 40 * Math.min(1, v / 0.1), -200, 22);
        ln([[-330, 0], [-330, -300], [230, -300], [230, 0]], INK, 6); box(-420, -62, 580, 14, 7, INK, null); for (let x = -360; x < 150; x += 90) { disc(x, -34, 14, "#fff"); ln([[x, -34], [x + 14 * Math.cos(v * 20 + T), -34 + 14 * Math.sin(v * 20 + T)]], INK, 3); }
        [[SPRAY, a1, true], [GLAZE, a2, false]].forEach(([x, on, flakes]) => {
          box(x - 11, -300, 22, 44, 3, "#79829a"); box(x - 5, -256, 10, 10, 2, BLUE, null); if (on <= 0) return;
          g.globalAlpha = on; const q = g.createLinearGradient(0, -246, 0, -96); q.addColorStop(0, "#1b2be066"); q.addColorStop(1, "#1b2be00a"); blob([[x - 5, -246], [x + 5, -246], [x + 56, -96], [x - 56, -96]], q, null);
          for (let i = 0; i < (flakes ? 34 : 60); i++) { const k = (r1(i) + T * 0.7 + v * 14) % 1, px = x + (r1(i + 99) - 0.5) * 100 * (0.12 + k), py = -244 + k * 140; if (!flakes) { disc(px, py, 2.2, "#6f86ff", null); continue; } disc(px, py, i % 2 ? 4 : 8, "#8fa3ff", null); if (i % 2 === 0) { g.fillStyle = HUE[(i / 2) % 4]; g.save(); g.translate(px, py); g.rotate(i + k * 6); g.fillRect(-4.5, -2.5, 9, 5); g.restore(); } }
          g.globalAlpha = 1;
        });
        ln([[WARM - 34, -300], [WARM - 34, -262]], INK, 4); ln([[WARM + 34, -300], [WARM + 34, -262]], INK, 4); box(WARM - 52, -262, 104, 22, 6, "#f2a33a");
        for (let i = 0; i < 5; i++) { const x = WARM - 40 + i * 20, k = (r1(i + 7) + T * 0.5 + v * 9) % 1; g.globalAlpha = (0.25 + 0.75 * aw) * Math.sin(k * Math.PI); ln(Array.from({ length: 9 }, (_, n) => [x + Math.sin(n * 0.9 + i) * 5, -232 + k * 70 + n * 7]), "#f2a33a", 4); } g.globalAlpha = 1;
        const now = a1 > 0 ? ["Clear coat with flakes", SPRAY] : aw > 0 ? ["Warm air", WARM] : a2 > 0 ? ["Clear glaze", GLAZE] : 0;
        if (now && !small) tag(now[0], now[1], -322, INK, 22);
      }
      /* belt from the drum to the truck */
      if (eye > -200 && eye < 2300) { box(150, -62, 1760, 14, 7, INK, null); for (let x = 180; x < 1900; x += 90) { disc(x, -34, 14, "#fff"); ln([[x, -34], [x + 14 * Math.cos(v * 20 + T), -34 + 14 * Math.sin(v * 20 + T)]], INK, 3); } for (let x = 260; x < 1850; x += 150) if (Math.abs(x - X) > 100 && Math.abs(x - p[0]) > 70) img(kin[(x / 150 | 0) % 3], x, -80, 24); }
      /* 2. camera */
      const k5 = clamp(Math.floor((v - 1.12) / 0.1), 0, 4), snap = v > 1.12 && v < 1.62;
      if (eye > 100 && eye < 1900) {
        const x = X, ang = [-52, -36, -68, -20, -84][k5] * rad, fx = x + 235 * Math.cos(ang), fyy = -104 + 235 * Math.sin(ang);
        ln([[x - 190, 0], [x - 190, -376], [x, -376]], INK, 8); box(x - 44, -386, 88, 54, 8, INK); box(x - 20, -332, 40, 26, 4, "#79829a"); g.setLineDash([3, 10]); g.strokeStyle = "#14161c66"; g.beginPath(); g.arc(x, -104, 235, -86 * rad, -16 * rad); g.stroke(); g.setLineDash([]); if (snap) beam(fx, fyy, p[0], p[1], 52); torch(fx, fyy, ang);
        if (snap) { g.strokeStyle = "#1b2be0"; g.setLineDash([8, 9]); g.lineWidth = 3; g.beginPath(); g.moveTo(x - 12, -306); g.lineTo(p[0] - 30, p[1] - 40); g.moveTo(x + 12, -306); g.lineTo(p[0] + 30, p[1] - 40); g.stroke(); g.setLineDash([]); g.lineWidth = 4; }
        const sx = small ? x - 270 : x - 480, sy = small ? -300 : -350, sw = small ? 150 : 236, n = v < 1.12 ? 0 : v > 1.62 ? 5 : k5 + 1; box(sx, sy, sw, sw * 0.98, 14, INK); g.save(); g.translate(sx + sw / 2, sy + sw * 0.42); const R = sw * 0.32; g.fillStyle = "#262b38"; g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill(); own.slice(0, Math.round(own.length * n / 5)).forEach(f => { g.fillStyle = HUE[f.c]; g.beginPath(); g.arc(f.x * R, -f.y * R, sw / 85, 0, 7); g.fill(); }); g.restore(); g.fillStyle = "#fff"; g.font = `800 ${sw / 11}px Unbounded`; g.textAlign = "center"; g.fillText(n === 5 ? sample.name() : `Photo ${n || 1} of 5`, sx + sw / 2, sy + sw * 0.9); ln([[sx + sw, sy + sw * 0.5], [x - 190, sy + sw * 0.5]], INK, 4);
      }
      /* 3. bottle and truck */
      if (eye > 1200 && eye < 3300) {
        const go2 = ease(seg(v, 2.4, 2.95)), x = 2 * X + go2 * (X - 460), jig = go2 > 0 && go2 < 1 ? Math.sin(v * 160) * 2 : 0, bx = x - 20;
        const out2 = v > 3.08; g.save(); g.translate(0, jig); box(x - 150, -66, 320, 16, 4, INK, null); blob([[x + 74, -66], [x + 74, -196], [x + 134, -196], [x + 176, -128], [x + 206, -120], [x + 206, -50], [x + 74, -50]]); blob([[x + 96, -176], [x + 126, -176], [x + 152, -130], [x + 96, -130]], "#1b2be026"); ln([[x - 146, -66], [x - 146, -110], [x + 74, -110]], INK, 4); if (!out2) { bottle(bx, -68, 1.05, 11); const cp = seg(v, 2.14, 2.3); if (cp > 0) cap(bx, -68 - (1 - ease(cp)) * 150, 1.05, INK); } g.restore(); [x - 90, x + 140].forEach(q => { disc(q, -28, 28, INK); disc(q, -28, 10, "#fff"); });
        if (go2 > 0.05 && go2 < 0.95) for (let i = 0; i < 4; i++) ln([[x - 190 - i * 22, -60 - i * 34], [x - 260 - i * 30, -60 - i * 34]], "#14161c55", 4); if (v > 2.3 && v < 3) { g.fillStyle = BLUE; const y = -300; box(bx - 84, y, 168, 54, 12, BLUE, null); blob([[bx - 12, y + 52], [bx + 12, y + 52], [bx, y + 68]], BLUE, null); g.fillStyle = "#fff"; g.font = "800 21px Unbounded"; g.textAlign = "center"; g.fillText(sample.name(), bx, y + 35); }
      }
      /* 4. pharmacy */
      if (eye > 2300 && eye < 3900) {
        const x = 3 * X, ok = v > 3.42; for (let j = 0; j < 2; j++) { ln([[x + 60, -300 - j * 96], [x + 470, -300 - j * 96]], INK, 6); for (let i = 0; i < 6; i++) { box(x + 86 + i * 62, -346 - j * 96, 38, 43, 6, (i + j) % 3 ? "#fff" : "#1b2be033"); box(x + 90 + i * 62, -358 - j * 96, 30, 12, 3, INK); } }
        person(x + 250, -150, "#fff", "#3a2a22", -8); ln([[x + 250, -272], [x + 250, -152]], "#14161c55", 3); g.fillStyle = BLUE; g.fillRect(x + 276, -232, 20, 7); g.fillRect(x + 282.5, -238.5, 7, 20); box(x - 250, -160, 740, 160, 6, "#fff"); box(x - 268, -178, 776, 22, 6, INK, null); g.fillStyle = BLUE; g.fillRect(x + 100, -108, 84, 26); g.fillRect(x + 129, -137, 26, 84);
        if (v > 3.08) { const e = ease(seg(v, 3.08, 3.2)), bx = mix(x - 480, x - 200, e), by = mix(-68, -178, e) - 130 * Math.sin(Math.PI * e); bottle(bx, by, 1.05, 11); if (v < 3.2) cap(bx, by, 1.05, INK); } rig(x - 30, -178, v > 3.24 && v < 3.62, ok && v < 3.72);
        if (v < 3.98) { const e = seg(v, 3.74, 4.1); if (v < 3.74) bottle(x + 190, -178, 0.8, 5, 1); }
      }
      /* 5. kitchen */
      const vx = path([[3.74, 3 * X + 190, -178, 1], [4.1, 4 * X - 190, -158, 1, 110], [5, 4 * X - 190, -158, 1]], Math.max(3.74, v));
      if (eye > 3100) {
        const x = 4 * X, ok = v > 4.52; box(x + 190, -470, 250, 190, 6, "#1b2be01c"); ln([[x + 315, -470], [x + 315, -280]]); ln([[x + 190, -375], [x + 440, -375]]); person(x + 300, -140, "#ffd23f", INK, -8); box(x - 330, -158, 800, 20, 6, INK, null); ln([[x - 280, -140], [x - 280, 0]], INK, 10); ln([[x + 420, -140], [x + 420, 0]], INK, 10); box(x + 150, -212, 48, 54, 8, "#fff"); g.beginPath(); g.arc(x + 200, -186, 15, -1.4, 1.4); g.stroke(); rig(x - 40, -158, v > 4.3 && v < 4.95, ok);
      }
      if (v >= 3.74) { bottle(vx[0], vx[1], 0.8, 5, 1); if (v < 4.12) cap(vx[0], vx[1], 0.8, "#fff"); }
      /* the pill we follow, ringed so it is easy to see */
      const lit = snap ? k5 : v > 3.24 && v < 3.62 ? Math.floor((v - 3.24) / 0.076) % 5 : v > 4.3 && v < 4.95 ? Math.floor((v - 4.3) / 0.13) % 5 : -1, G = lit < 0 ? [-0.8, 1.6, 3] : [[0.4, 1.6, 3], [2, 1.5, 2.8], [-1.6, 1.5, 2.8], [0.3, 3, 2.4], [0.3, 0.5, 3.3]][lit], key = [seg(v, 0.18, 0.42).toFixed(2), lit].join(); if (key !== was) { was = key; t.fall = seg(v, 0.18, 0.42); t.light = G; t.draw(); }
      const hid = v > 2.12 && v < 3.1 || v > 3.72 && v < 4.12; if (!hid) { img(t.dead ? kin[0] : off, p[0], p[1], p[2]); g.strokeStyle = BLUE; g.lineWidth = 4; g.beginPath(); g.ellipse(p[0], p[1], p[2] + 10, p[2] + 10, 0, 0, 7); g.stroke(); }
      g.restore();
    }
    let was = "", own = []; const r1 = i => { const q = Math.sin(i * 127.1) * 43758.5; return q - Math.floor(q); }, load = () => { own = sample.flakes(170, 1); t.setFlakes(sample.flakes(300, 1.35)); was = ""; draw(); };
    const scroll = () => { const r = sec.getBoundingClientRect(), g = clamp(-r.top / (r.height - innerHeight)) * 5; goal = Math.min(4.999, g); if (still) { v = goal; draw(); } const n = Math.min(4, Math.floor(goal + 0.1)); says.forEach((a, i) => a.classList.toggle("on", i === n)); dots.forEach((d, i) => { if (i === n) d.setAttribute("aria-current", "true"); else d.removeAttribute("aria-current"); }); };
    let goal = 0; dots.forEach((d, i) => d.addEventListener("click", () => { const r = sec.getBoundingClientRect(); scrollTo({ top: scrollY + r.top + (i + [0.3, 0.3, 0.3, 0.5, 0.7][i]) / 5 * (r.height - innerHeight), behavior: still ? "auto" : "smooth" }); }));
    sample.listen.push(load); load(); onScroll(scroll); if (document.fonts) document.fonts.ready.then(() => draw()); addEventListener("resize", () => draw());
    whileVisible(c, ms => { if (still) return; v += (goal - v) * 0.12; draw(ms); });
    window.SafeDose.trip = { to(x) { goal = v = x; draw(); } };
  }

  /* ---------- the app, inside a phone ---------- */
  if ($("#pick")) {
    const radios = $$("#pick input"), app = window.SafeDose.mountApp($("#app"), {}); let w = innerWidth;
    radios.forEach(r => r.addEventListener("change", () => app.set(r.value))); sample.listen.push(() => { radios[0].checked = true; app.set("same"); }); addEventListener("resize", () => { if (innerWidth !== w) { w = innerWidth; app.draw(); } });
    window.SafeDose.app = app;
  }
})();
