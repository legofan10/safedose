// Draws a coated tablet in 3D. Each flake has its own place, color and lean, and it flashes only when
// the light, the flake and the camera line up. The light is a separate flashlight, never the camera.
(function () {
  const D = 4.6;                                   // camera distance (tablet radius = 1)
  const COLORS = [[0.96, 0.75, 0.38], [0.93, 0.58, 0.66], [0.42, 0.84, 0.80], [0.66, 0.78, 1.0]];
  const EDGE = 0.2, DOME = 0.13;
  const rad = d => d * Math.PI / 180;

  function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const gauss = r => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
  const norm = v => { const l = Math.hypot(...v); return v.map(x => x / l); };

  function makeFlakes(seed, count, size = 1, lean = 8) {
    const r = rng(seed), out = [];
    for (let i = 0; i < count; i++) {
      const q = 0.9 * Math.sqrt(r()), a = 2 * Math.PI * r(), x = q * Math.cos(a), y = q * Math.sin(a);
      const n = norm([2 * DOME * x + Math.tan(rad(gauss(r) * lean)), 2 * DOME * y + Math.tan(rad(gauss(r) * lean)), 1]);
      const sides = 5 + Math.floor(r() * 3), s = (0.012 + 0.017 * r() ** 1.6) * size, turn = r() * 6.28, shape = [];
      for (let k = 0; k < sides; k++) { const b = turn + 2 * Math.PI * (k + 0.55 * r()) / sides, m = s * (0.65 + 0.5 * r()); shape.push([m * Math.cos(b), m * Math.sin(b)]); }
      out.push({ x, y, z: EDGE + DOME * (1 - x * x - y * y) + 0.006, n, c: Math.floor(r() * 4), s, shape, delay: r() });
    }
    return out;
  }

  // How brightly one flake flashes (0 to 1) for a tablet lying square to the camera.
  function glint(f, light, width = 4.5) {
    const L = norm([light[0] - f.x, light[1] - f.y, light[2] - f.z]), V = norm([-f.x, -f.y, D - f.z]);
    const H = norm([L[0] + V[0], L[1] + V[1], L[2] + V[2]]);
    const c = Math.min(1, H[0] * f.n[0] + H[1] * f.n[1] + H[2] * f.n[2]), a = Math.acos(c) / rad(width);
    return Math.exp(-a * a / 2);
  }

  const HEAD = `precision highp float;
    uniform mat3 uRot; uniform float uAsp, uF; uniform vec2 uOff; uniform vec3 uLight, uRef;
    vec4 clip(vec3 p){ float w=${D.toFixed(1)}-p.z; return vec4(uF*p.x/uAsp+uOff.x*w, uF*p.y+uOff.y*w, 1.2222*w-2.2222, w); }
    float flash(vec3 p, vec3 n, vec3 light){ vec3 h=normalize(normalize(light-p)+normalize(vec3(0.,0.,${D.toFixed(1)})-p));
      float a=acos(clamp(dot(h,n),-1.,1.))/0.0785; return exp(-a*a*.5); }`;
  const BODY_V = HEAD + `attribute vec3 aP,aN; uniform float uLift,uGrow; varying vec3 vP,vN,vO;
    void main(){ vO=aP; vec3 p=uRot*(aP*vec3(uGrow,uGrow,1.)+vec3(0.,0.,uLift)); vP=p; vN=uRot*aN; gl_Position=clip(p); }`;
  const BODY_F = `precision highp float; varying vec3 vP,vN,vO; uniform vec3 uLight,uBody; uniform float uFilm,uAmb,uSpec;
    float h(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
    void main(){ vec3 n=normalize(vN), l=normalize(uLight-vP), v=normalize(vec3(0.,0.,${D.toFixed(1)})-vP), hv=normalize(l+v);
      float dif=max(0.,dot(n,l)), spec=pow(max(0.,dot(n,hv)),38.), fr=pow(1.-max(0.,dot(n,v)),3.);
      if(uFilm>0.){ float a=uFilm*(.055+.95*fr+uSpec*spec); gl_FragColor=vec4(vec3(.80,.95,.96)*a,a*.6); return; }
      float g=h(floor(vO*170.))-.5;
      vec3 c=uBody*(uAmb+(1.-uAmb)*pow(dif,1.25))*(1.+.055*g)+vec3(.10)*spec+uBody*fr*.10;
      gl_FragColor=vec4(c,1.); }`;
  const FLAKE_V = HEAD + `attribute vec3 aC,aN,aCol; attribute vec2 aS; attribute float aD; uniform float uFall,uPrint,uUp,uDrop; varying vec3 vCol; varying float vG,vA;
    void main(){ float t=clamp((uFall*1.6-aD*.6),0.,1.); float up=(1.-t)*(1.-t)*2.1*uDrop; vA=smoothstep(0.,.12,t);
      vec3 u=normalize(cross(vec3(0.,1.,0.),aN)), w=cross(aN,u); vec3 c=uRot*(aC+vec3(0.,0.,up+uUp));
      float sp=up*5.; vec3 off=u*aS.x*cos(sp)+w*aS.y; vec3 p=c+uRot*off;
      vG=mix(flash(c,uRot*aN,uLight),flash(aC,aN,uRef),uPrint); vCol=aCol; gl_Position=clip(p); }`;
  const FLAKE_F = `precision highp float; varying vec3 vCol; varying float vG,vA; uniform float uPrint,uDim;
    void main(){ vec3 lit=mix(vCol*uDim, mix(vCol,vec3(1.),.65)*1.25, vG), ink=mix(vCol*.62,mix(vCol,vec3(1.),.25)*.86,vG);
      float a=vA*mix(.42+.58*vG,.8,uPrint); gl_FragColor=vec4(mix(lit,ink,uPrint)*a,a); }`;
  const GLOW_V = HEAD + `attribute vec3 aC,aN,aCol; attribute float aSize,aD; uniform float uFall,uPx,uUp,uDrop; varying vec3 vCol; varying float vG;
    void main(){ float t=clamp((uFall*1.6-aD*.6),0.,1.); vec3 c=uRot*(aC+vec3(0.,0.,(1.-t)*(1.-t)*2.1*uDrop+uUp));
      vG=flash(c,uRot*aN,uLight)*smoothstep(0.,.12,t); vCol=aCol; gl_Position=clip(c); gl_PointSize=vG<.03?0.:min(90.,aSize*uPx*(3.+9.*vG)); }`;
  const GLOW_F = `precision highp float; varying vec3 vCol; varying float vG;
    void main(){ float d=length(gl_PointCoord-.5)*2.; float a=pow(max(0.,1.-d),2.6)*vG*.75; gl_FragColor=vec4(vCol*a,0.); }`;

  function lathe(rings, seg) {
    const v = [], idx = [];
    rings.forEach(([r, z, nr, nz]) => { for (let i = 0; i <= seg; i++) { const a = 2 * Math.PI * i / seg, c = Math.cos(a), s = Math.sin(a); v.push(r * c, r * s, z, nr * c, nr * s, nz); } });
    for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < seg; i++) { const a = k * (seg + 1) + i, b = a + seg + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    return { v: new Float32Array(v), i: new Uint16Array(idx) };
  }
  function domeRings(n) { const o = []; for (let k = 0; k <= n; k++) { const r = 0.93 * k / n, m = Math.hypot(2 * DOME * r, 1); o.push([r, EDGE + DOME * (1 - r * r), 2 * DOME * r / m, 1 / m]); } return o; }
  const ROUND = [[0.965, 0.198, 0.5, 0.866], [0.988, 0.172, 0.8, 0.6], [1, 0.13, 1, 0], [1, 0, 1, 0]];

  // One hidden 3D canvas draws every tablet and copies the picture out, because phones allow only a few 3D canvases per page.
  let S = null;
  function shared() {
    if (S) return S.gl; const c = document.createElement("canvas"); S = { c, all: [], gl: c.getContext("webgl", { alpha: true, antialias: true, premultipliedAlpha: true }) };
    if (!S.gl) return null; setup();
    c.addEventListener("webglcontextlost", e => { e.preventDefault(); S.lost = true; });          // the last picture stays on the page
    c.addEventListener("webglcontextrestored", () => { S.lost = false; setup(); S.all.forEach(t => { t.bFlake = t.bGlow = null; t.setFlakes(t.flakes); t.draw(); }); });
    return S.gl;
  }
  function setup() {
    const gl = S.gl, prog = (v, f) => {
        const p = gl.createProgram();
        [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(([t, src]) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); });
        gl.linkProgram(p); const u = {}, a = {};
        for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); }
        for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES); i++) { const n = gl.getActiveAttrib(p, i).name; a[n] = gl.getAttribLocation(p, n); }
        return { p, u, a };
      };
      S.pBody = prog(BODY_V, BODY_F); S.pFlake = prog(FLAKE_V, FLAKE_F); S.pGlow = prog(GLOW_V, GLOW_F);
      const buf = (t, d) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, d, gl.STATIC_DRAW); return b; };
      const mesh = rings => { const m = lathe(rings, 128); return { v: buf(gl.ARRAY_BUFFER, m.v), i: buf(gl.ELEMENT_ARRAY_BUFFER, m.i), n: m.i.length }; };
      const top = domeRings(14).concat(ROUND);
      S.solid = mesh(top.concat(top.slice(0, -1).reverse().map(([r, z, a, b]) => [r, -z, a, -b])));
      S.film = mesh(domeRings(14).concat(ROUND.slice(0, 2)));
      
    }

  class Tablet {
    constructor(canvas, o = {}) {
      this.canvas = canvas;
      Object.assign(this, { light: [0.6, 0.9, 3.4], rx: 0, ry: 0, scale: 0.8, off: [0, 0], body: [0.93, 0.94, 0.95], amb: 0.3, dim: 0.62, print: 0, apart: 0, fall: 1, coat1: 1, coat2: 1, showFilm: false, drop: 0, mist: false }, o);   // fall 0..1 brings the flakes in: they appear where they land, or with drop (a height, 1 = 2.1 units) they come down from above; draw the droplets that carry them over the top. mist: the clear films settle in place
      if (!shared()) { this.dead = true; canvas.classList.add("no-webgl"); return; }
      this.gl = S.gl; this.ctx = canvas.getContext("2d"); this.setFlakes(o.flakes || makeFlakes(7, 260)); S.all.push(this);
    }
    setFlakes(f) {
      this.flakes = f; if (this.dead || S.lost) return;
      const gl = this.gl, a = [], g = []; this.bFlake = this.bFlake || gl.createBuffer(); this.bGlow = this.bGlow || gl.createBuffer();
      f.forEach(k => {
        const col = COLORS[k.c], push = s => a.push(k.x, k.y, k.z, ...k.n, ...col, s[0], s[1], k.delay);
        k.shape.forEach((s, i) => { push([0, 0]); push(s); push(k.shape[(i + 1) % k.shape.length]); });
        g.push(k.x, k.y, k.z, ...k.n, ...col, k.s, k.delay);
      });
      gl.bindBuffer(gl.ARRAY_BUFFER, this.bFlake); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(a), gl.STATIC_DRAW); this.nFlake = a.length / 12;
      gl.bindBuffer(gl.ARRAY_BUFFER, this.bGlow); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(g), gl.STATIC_DRAW); this.nGlow = f.length;
    }
    resize() {
      const c = this.canvas, d = Math.min(2, window.devicePixelRatio || 1), w = this.px || Math.round(c.clientWidth * d), h = this.px || Math.round(c.clientHeight * d);
      if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
      this.asp = w / Math.max(1, h);
    }
    focal() { return this.scale * D * Math.min(1, this.asp); }
    // Where a flake lands on the canvas, in CSS pixels, for a tablet lying square to the camera.
    project(f) { const w = D - f.z, F = this.focal(), c = this.canvas; return [(F * f.x / this.asp / w + this.off[0] + 1) / 2 * c.clientWidth, (1 - F * f.y / w - this.off[1]) / 2 * c.clientHeight]; }
    // Where a point of the tablet (in tablet units, z up out of the coated face) lands on the canvas, in canvas pixels, at the current turn.
    screen(x, y, z) { const cx = Math.cos(this.rx), sx = Math.sin(this.rx), cy = Math.cos(this.ry), sy = Math.sin(this.ry), px = cy * x + sy * z, py = sx * sy * x + cx * y - sx * cy * z, w = D - (-cx * sy * x + sx * y + cx * cy * z), F = this.focal(); return [(F * px / this.asp / w + this.off[0] + 1) / 2 * this.canvas.width, (1 - F * py / w - this.off[1]) / 2 * this.canvas.height]; }
    draw() {
      if (this.dead || S.lost) return; this.resize(); const W = this.canvas.width, Hh = this.canvas.height; if (!W || !Hh) return;
      if (S.c.width < W || S.c.height < Hh) { S.c.width = Math.max(S.c.width, W); S.c.height = Math.max(S.c.height, Hh); }
      const gl = this.gl, F = this.focal(), cx = Math.cos(this.rx), sx = Math.sin(this.rx), cy = Math.cos(this.ry), sy = Math.sin(this.ry);
      const R = [cy, sx * sy, -cx * sy, 0, cx, sx, sy, -sx * cy, cx * cy];
      gl.viewport(0, 0, W, Hh); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, W, Hh); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const use = P => { gl.useProgram(P.p); const u = P.u; u.uRot && gl.uniformMatrix3fv(u.uRot, false, R); gl.uniform1f(u.uAsp, this.asp); gl.uniform1f(u.uF, F); gl.uniform2fv(u.uOff, this.off); u.uLight && gl.uniform3fv(u.uLight, this.light); u.uRef && gl.uniform3fv(u.uRef, [0.5, 0.7, 3.4]); return u; };
      const attrs = (P, list, stride) => { for (let i = 0; i < 8; i++) gl.disableVertexAttribArray(i); let o = 0; list.forEach(([n, k]) => { const l = P.a[n]; if (l !== undefined && l >= 0) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, k, gl.FLOAT, false, stride * 4, o * 4); } o += k; }); };
      const shape = (m, lift, film, grow) => { const u = use(S.pBody); gl.uniform1f(u.uLift, lift); gl.uniform1f(u.uGrow, grow); gl.uniform1f(u.uFilm, film); gl.uniform1f(u.uSpec, Math.min(0.6, 0.12 + lift)); gl.uniform1f(u.uAmb, this.amb); gl.uniform3fv(u.uBody, this.body); gl.bindBuffer(gl.ARRAY_BUFFER, m.v); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.i); attrs(S.pBody, [["aP", 3], ["aN", 3]], 6); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0); };
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.BLEND); shape(S.solid, 0, 0, 1);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
      if (this.showFilm && this.coat1 > 0) shape(S.film, 0.004 + (1 - this.coat1) * (this.mist ? 0 : 1.1) + this.apart * 0.42, Math.min(1, this.coat1 * 2), 1.004);
      if (this.fall > 0) {
        let u = use(S.pFlake); gl.uniform1f(u.uDrop, +this.drop || 0); gl.uniform1f(u.uFall, this.fall); gl.uniform1f(u.uPrint, this.print); gl.uniform1f(u.uDim, this.dim); gl.uniform1f(u.uUp, this.apart * 0.86);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.bFlake); attrs(S.pFlake, [["aC", 3], ["aN", 3], ["aCol", 3], ["aS", 2], ["aD", 1]], 12); gl.drawArrays(gl.TRIANGLES, 0, this.nFlake);
        if (!this.print) { gl.disable(gl.DEPTH_TEST); u = use(S.pGlow); gl.uniform1f(u.uDrop, +this.drop || 0); gl.uniform1f(u.uFall, this.fall); gl.uniform1f(u.uUp, this.apart * 0.86); gl.uniform1f(u.uPx, F / D * this.canvas.height / 2); gl.bindBuffer(gl.ARRAY_BUFFER, this.bGlow); attrs(S.pGlow, [["aC", 3], ["aN", 3], ["aCol", 3], ["aSize", 1], ["aD", 1]], 11); gl.drawArrays(gl.POINTS, 0, this.nGlow); gl.enable(gl.DEPTH_TEST); }
      }
      if (this.showFilm && this.coat2 > 0) shape(S.film, 0.012 + (1 - this.coat2) * (this.mist ? 0 : 1.1) + this.apart * 1.3, Math.min(1, this.coat2 * 2), 1.01);
      gl.depthMask(true);
      this.ctx.clearRect(0, 0, W, Hh); this.ctx.drawImage(S.c, 0, S.c.height - Hh, W, Hh, 0, 0, W, Hh);
    }
  }
  window.SafeDose = { Tablet, makeFlakes, glint, rng, gauss, COLORS };
})();
