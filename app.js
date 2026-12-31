// The SafeDose app. The website runs it on a pill the browser draws. Opened from our reader (server.py, /check),
// the same screens take five real photos and send them to the reader on the computer.
(function () {
  const { Tablet, makeFlakes, rng, ui } = window.SafeDose, { still, clamp, wait, DARK, LIGHTS, pattern, read, compare, sample, WORD } = ui;
  const LOOK = { body: DARK, amb: 0.28, dim: 0.98 }, KEEP = "safedose-checks", COUNT = 170, PASS = { place: 0.35, flash: 0.45, swing: 0.35 };
  // Where the five marks sit on the little map: middle, right, left, far, near.
  const SPOT = [[50, 50], [84, 50], [16, 50], [50, 16], [50, 84]];
  const past = () => { try { return JSON.parse(localStorage.getItem(KEEP)) || []; } catch (e) { return []; } };
  const esc = s => String(s).replace(/[&<>"]/g, c => "&#" + c.charCodeAt(0) + ";");
  const ICON = {
    lens: '<svg viewBox="0 0 48 48"><rect x="12" y="3" width="24" height="42" rx="5"/><circle cx="24" cy="14" r="6"/><path d="M8 14h8M32 14h8"/></svg>',
    ramp: '<svg viewBox="0 0 48 48"><path d="M4 40h40V26z"/><ellipse cx="23" cy="25" rx="11" ry="5" transform="rotate(-19 23 25)"/></svg>',
    torch: '<svg viewBox="0 0 48 48"><path d="M28 8l12 12-7 5-10-10zM24 16L7 33l8 8 17-17"/><path d="M34 5l2-3M43 14l3-2M40 7l4-4"/></svg>',
    back: '<svg viewBox="0 0 24 24"><path d="M15 4l-8 8 8 8"/></svg>'
  };

  function mountApp(el, o = {}) {
    const live = o.live || "", $ = s => el.querySelector(s); let what = o.what || "same", shots = [], thumbs = [], last = null, cam = null, turn = 0, busy = false, now = "home";
    el.classList.add("app");
    const pic = (id, opt) => new Tablet($(id), { ...LOOK, flakes: [], ...opt });
    const bar = (title, back) => `<header>${back ? `<button class="a-back" data-go="${back}" aria-label="Back">${ICON.back}</button>` : ""}<b>${title}</b></header>`;
    const row = c => `<li class="${c.ok ? "y" : "n"}"><i></i><span><b>${c.ok ? "Match" : "No match"}</b>${esc(c.name)}</span><time>${esc(c.at)}</time></li>`;
    function under() { const own = sample.flakes(COUNT, 1.3); return what === "other" ? makeFlakes(sample.seed % 1e6 + 5000, COUNT, 1.3) : what === "worn" ? own.filter((f, i) => rng(sample.seed % 1e6 + i * 13)() > 0.34) : own; }

    const SCREENS = {
      home() {
        const h = past().slice(0, 2);
        el.innerHTML = `<div class="a-home"><header class="a-logo"><svg viewBox="0 0 ${WORD.w} ${WORD.h}" role="img" aria-label="SafeDose"><path d="${WORD.d}"/></svg></header><h2>Is this <br>pill real?</h2><canvas id="a-pill" aria-hidden="true"></canvas>${h.length ? `<div class="a-last"><p><b>Past checks</b><button data-go="past">See all</button></p><ul>${h.map(row).join("")}</ul></div>` : '<p class="a-sub">It takes five photos and about a minute.</p>'}<button class="a-main" data-go="setup">Check a pill</button></div>`;
        const t = pic("#a-pill", { flakes: sample.flakes(300, 1.2), rx: -0.62, ry: -0.3, scale: 0.92, light: [0.9, 1.5, 3] }); t.draw();
      },
      setup() {
        el.innerHTML = bar("Get set up", "home") + `<ol class="a-steps"><li>${ICON.lens}<span><b>Clip the lens on</b>Set your phone flat on the stand.</span></li><li>${ICON.ramp}<span><b>Put the pill on the ramp</b>Don’t touch it again until you’re done.</span></li><li>${ICON.torch}<span><b>Grab a flashlight</b>Keep your phone’s own flash off.</span></li></ol><button class="a-main" data-go="shoot">I’m ready</button>`;
      },
      shoot() {
        shots = []; thumbs = []; turn = 0;
        el.innerHTML = `<div class="a-dark">${bar("Photo 1 of 5", "setup")}<div class="a-view">${live ? '<img id="a-photo" alt="" hidden><p id="a-empty">Your photo shows up here</p>' : '<canvas id="a-cam" aria-label="The pill through the lens"></canvas>'}<i class="a-blink"></i></div>
          <div class="a-aim"><svg viewBox="0 0 100 100" aria-hidden="true">${SPOT.map(([x, y], i) => `<g class="a-mark" transform="translate(${x} ${y})"><circle r="11"/><text y="4.5" text-anchor="middle">${i + 1}</text></g>`).join("")}</svg><p aria-live="polite"><b id="a-say"></b><span id="a-hint"></span></p></div>
          <div class="a-strip">${"<i></i>".repeat(5)}</div>
          ${live ? '<label class="a-shut" aria-label="Take the photo"><input id="a-file" type="file" accept="image/*" capture="environment"></label><label class="a-pick">Choose all five from my photos<input id="a-many" type="file" accept="image/*" multiple></label>' : '<button class="a-shut" id="a-snap" aria-label="Take the photo"></button>'}</div>`;
        if (!live) { cam = pic("#a-cam", { flakes: under(), scale: 0.9, print: what === "print" ? 1 : 0, light: LIGHTS[0] }); cam.draw(); $("#a-snap").addEventListener("click", snap); }
        else { $("#a-file").addEventListener("change", e => take([...e.target.files].slice(0, 1))); $("#a-many").addEventListener("change", e => take([...e.target.files].slice(0, 5 - turn))); }
        aim();
      },
      reading() {
        el.innerHTML = `<div class="a-dark a-mid"><div class="a-view"><canvas id="a-cam"></canvas><canvas id="a-dots" aria-hidden="true"></canvas></div><h3 aria-live="polite">Reading the flakes</h3><p id="a-count">${live ? "This can take a few seconds" : ""}</p></div>`;
      },
      result() {
        const r = last, t = r.kind === "yes" ? "It’s a match." : r.kind === "no" ? "No match." : "Can’t tell yet.";
        el.innerHTML = `<div class="a-end ${r.kind}">${r.kind === "again" ? "" : '<canvas id="a-pill" aria-hidden="true"></canvas>'}<h2 aria-live="polite">${t}</h2><p class="a-why1">${esc(r.text)}</p>${r.facts ? `<dl>${r.facts.map(([a, b]) => `<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join("")}</dl>` : ""}<p class="a-care">${r.kind === "yes" ? "This checks the coat, not what’s inside. Follow your prescription." : r.kind === "no" ? "Don’t take it. Call your pharmacist." : "Don’t take it until you’ve had a clear answer."}</p>
          <button class="a-main" data-go="${r.kind === "again" ? "shoot" : "home"}">${r.kind === "again" ? "Take them again" : "Done"}</button>${r.bars ? '<button class="a-link" data-go="why">See why</button>' : ""}</div>`;
        if ($("#a-pill")) { if (live) { const c = $("#a-pill"), im = new Image(); im.onload = () => { const s = Math.min(im.width, im.height); c.width = c.height = 420; const g = c.getContext("2d"); g.beginPath(); g.arc(210, 210, 206, 0, 7); g.clip(); g.drawImage(im, (im.width - s) / 2, (im.height - s) / 2, s, s, 0, 0, 420, 420); }; if (shots[0]) im.src = shots[0]; } else { const t = pic("#a-pill", { flakes: under(), print: what === "print" ? 1 : 0, scale: 0.92, light: [0.5, 0.9, 3.2] }); t.draw(); } }
      },
      why() {
        el.innerHTML = bar("Why we said that", "result") + `<div class="a-bars">${last.bars.map(([n, v, need, say]) => `<div class="${v === null || need === null ? "" : v >= need ? "y" : "n"}"><p><b>${n}</b><span${v === null ? ' class="few"' : ""}>${v === null ? "Too few to tell" : Math.round(v * 100) + "%"}</span></p><i><u style="width:${(v || 0) * 100}%"></u>${need === null ? "" : `<s style="left:${need * 100}%"></s>`}</i><small>${say}</small></div>`).join("")}</div><button class="a-main" data-go="home">Done</button>`;
      },
      past() {
        const h = past(); el.innerHTML = bar("Past checks", "home") + (h.length ? `<ul class="a-list">${h.map(row).join("")}</ul>` : '<p class="a-sub">Nothing here yet.</p>') + '<button class="a-main" data-go="setup">Check a pill</button>';
      }
    };
    function go(name) { now = name; el.dataset.screen = name; SCREENS[name](); el.scrollTop = 0; if (o.onScreen) o.onScreen(name); }
    el.addEventListener("click", e => { const b = e.target.closest("[data-go]"); if (b && !busy) go(b.dataset.go); });

    function aim() {
      const n = Math.min(turn, 4); $("header b").textContent = `Photo ${n + 1} of 5`; el.querySelectorAll(".a-mark").forEach((m, i) => m.setAttribute("class", "a-mark" + (i === n ? " on" : i < n ? " did" : "")));
      $("#a-say").textContent = `Flashlight on mark ${n + 1}`; $("#a-hint").textContent = n ? "Move only the light" : "Hold it still, then tap"; if (cam && !live) { cam.light = LIGHTS[n]; cam.draw(); }
    }
    function thumb(src) { const s = el.querySelectorAll(".a-strip i")[turn]; s.style.backgroundImage = `url(${src})`; s.className = "did"; thumbs.push(src); const b = $(".a-blink"); b.classList.remove("go"); void b.offsetWidth; b.classList.add("go"); }
    function small(img, side) { const c = document.createElement("canvas"); c.width = c.height = side; const w = img.width, h = img.height, s = Math.min(w, h), g = c.getContext("2d"); g.fillStyle = "#c9cfd6"; g.fillRect(0, 0, side, side); g.drawImage(img, (w - s) / 2, (h - s) / 2, s, s, 0, 0, side, side); return c.toDataURL("image/jpeg", 0.8); }
    async function snap() { if (busy || turn > 4) return; busy = true; thumb(small($("#a-cam"), 96)); turn++; if (turn < 5) { await wait(still ? 0 : 240); aim(); busy = false; } else { await wait(still ? 0 : 420); await think(); } }

    // Demo: the same simple reader the rest of the site uses.
    async function think() {
      busy = true; go("reading"); const shown = under(), rec = sample.flakes(COUNT, 1.3).map(f => ({ ...f, pat: pattern(f) })), scan = read(shown, what === "print"), t = pic("#a-cam", { flakes: shown, scale: 0.9, print: what === "print" ? 1 : 0, light: [0.7, 0.9, 3.3] }), c = $("#a-dots"), d = 2; t.draw();
      c.width = c.clientWidth * d; c.height = c.clientHeight * d; const g = c.getContext("2d"); g.scale(d, d); g.strokeStyle = "#fff"; g.lineWidth = 1.4;
      for (let k = 0; k < 20; k++) { scan.slice(Math.round(scan.length * k / 20), Math.round(scan.length * (k + 1) / 20)).forEach(p => { const [x, y] = t.project(p); g.beginPath(); g.arc(x, y, c.clientWidth / 60, 0, 7); g.stroke(); }); $("#a-count").textContent = `${Math.round(scan.length * (k + 1) / 20)} found`; await wait(still ? 0 : 70); }
      const r = compare(rec, scan), P = r.place >= PASS.place, F = r.flash !== null && r.flash >= PASS.flash, S = r.swing === null || r.swing >= PASS.swing, ok = P && F && S; await wait(still ? 0 : 350);
      end({ kind: ok ? "yes" : "no", name: ok ? sample.name() : "Not on record", text: ok ? "The flakes on this pill line up with its record." : P && !S ? "The dots are right, but they barely change with the light. This looks like a picture." : P ? "The dots are right, but they flash the wrong way." : "These flakes don’t line up with the record.",
        facts: ok ? [["Record", sample.name()], ["Flakes read", scan.length]] : null,
        bars: [["Right place, right color", r.place, PASS.place, "Flakes that sit where the record says."], ["Flashing the right way", r.flash, PASS.flash, "Each flake should be bright and dark in the same photos."], ["Really flashing", r.swing, PASS.swing, "Ink barely changes when the light moves. Flakes do."]] });
      return r;
    }
    function end(r) { last = r; busy = false; if (r.kind !== "again") { const d = new Date(); try { localStorage.setItem(KEEP, JSON.stringify([{ ok: r.kind === "yes", name: r.name, at: d.toLocaleDateString([], { month: "short", day: "numeric" }) + ", " + d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) }, ...past()].slice(0, 20))); } catch (e) { /* private mode */ } } go("result"); if (o.onResult) o.onResult(r); }

    // Real photos: set the rotation tag to "upright" (the phone is fixed, so the picture must come out as the sensor saw it), then shrink to 3000 pixels.
    function upright(buf) {
      const b = new Uint8Array(buf); if (b[0] !== 0xFF || b[1] !== 0xD8) return b; let p = 2;
      while (p + 4 < b.length && b[p] === 0xFF) {
        const m = b[p + 1], len = (b[p + 2] << 8) | b[p + 3]; if (m === 0xDA) break;
        if (m === 0xE1 && b[p + 4] === 0x45 && b[p + 5] === 0x78) { const t = p + 10, le = b[t] === 0x49, r16 = q => le ? b[q] | (b[q + 1] << 8) : (b[q] << 8) | b[q + 1], r32 = q => (le ? r16(q) | (r16(q + 2) << 16) : (r16(q) << 16) | r16(q + 2)) >>> 0, ifd = t + r32(t + 4), n = ifd + 2 <= b.length ? r16(ifd) : 0; for (let k = 0; k < n; k++) { const e = ifd + 2 + 12 * k; if (e + 12 > b.length) break; if (r16(e) === 0x0112) { b[e + 8] = le ? 1 : 0; b[e + 9] = le ? 0 : 1; } } }
        p += 2 + len;
      }
      return b;
    }
    async function take(files) {
      if (busy || !files.length) return; busy = true;
      try {
        for (const f of files) { const im = await createImageBitmap(new Blob([upright(await f.arrayBuffer())], { type: f.type || "image/jpeg" })), s = Math.min(1, 3000 / Math.max(im.width, im.height)), c = document.createElement("canvas"); c.width = im.width * s; c.height = im.height * s; c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); const u = c.toDataURL("image/jpeg", 0.9); shots.push(u); $("#a-photo").src = u; $("#a-photo").hidden = false; $("#a-empty").hidden = true; thumb(small(c, 96)); turn++; if (turn < 5) aim(); }
        busy = false; if (turn === 5) await send(); else $("#a-file").value = "";
      } catch (e) { busy = false; if (now === "shoot") $("#a-hint").textContent = "That photo wouldn’t open. Try again."; }
    }
    async function send() {
      busy = true; go("reading"); const im = new Image(); im.onload = () => { const c = $("#a-cam"); if (!c) return; const s = Math.min(im.width, im.height); c.width = c.height = 600; c.getContext("2d").drawImage(im, (im.width - s) / 2, (im.height - s) / 2, s, s, 0, 0, 600, 600); }; im.src = shots[0]; let r;
      // Logged as "pilot", so checks made with this app never count as experiment scans.
      try { r = await (await fetch(`/api/verify?key=${encodeURIComponent(live)}`, { method: "POST", body: JSON.stringify({ id: "", photos: shots.map(s => s.split(",")[1]), phone: "check app", stage: "pilot", note: "check app" }) })).json(); }
      catch (e) { return end({ kind: "again", text: "We couldn’t reach the reader. Is it still running on the computer?" }); }
      const pct = v => v === null || v === undefined ? null : clamp(v), bars = r.score === null || r.score === undefined ? null : [["Right place, right color", pct(r.score), null, "Flakes that sit where the closest record says."], ["Flashing the right way", pct(r.tilt_agreement), null, "Each flake should be bright and dark in the same photos."], ["Really flashing", pct(r.flash_swing), null, "Ink barely changes when the light moves. Flakes do."]];
      if (r.result === "matched") return end({ kind: "yes", name: r.best_id, text: "The flakes on this pill line up with its record.", facts: [["Record", r.best_id], ["Flakes read", r.points]], bars });
      if (r.result === "no match found") return end({ kind: "no", name: "Not on record", text: /picture of a tablet/.test(r.message) ? "The dots barely change with the light. This looks like a picture." : /may be a copy/.test(r.message) ? "The dots are right, but they flash the wrong way." : "These flakes don’t line up with any record.", bars });
      end({ kind: "again", text: r.message || "The photos weren’t clear enough." });
    }
    go("home");
    const api = { go, set(k) { what = k; if (!busy) go("home"); }, reset() { if (!busy) go("home"); }, draw() { if (!busy && now !== "reading") { if (now === "shoot") { if (cam && !live) cam.draw(); } else go(now); } }, result: () => last, screen: () => now, take,
      async run(k) { what = k; go("shoot"); busy = false; for (let i = 0; i < 5; i++) { thumb(small($("#a-cam"), 96)); turn++; if (turn < 5) aim(); } return think(); } };
    return api;
  }
  window.SafeDose.mountApp = mountApp;
})();
