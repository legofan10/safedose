// The opening: a mica crystal catches the light, splits into sheets, breaks into flakes, and the flakes land as the name.
// Every flake is a tiny mirror with its own lean. It flashes when it faces halfway between the light and you, like the real ones.
(function () {
  const sec = document.querySelector("#top.mica"); if (!sec) return;
  const { ui, rng, gauss } = window.SafeDose, { still, clamp } = ui, cv = sec.querySelector("canvas"), D = 6, END = 5.4;
  // The SafeDose lettering, drawn for us from the shape mica grows in: straight sides, 30 degree slopes, 120 degree corners.
  const ONE = ui.WORD, TWO = { d: "M84.0 41.2L84.0 24.2L42.0 0.0L0.0 24.2L0.0 52.0L57.0 87.9L57.0 92.2L42.0 100.8L27.0 92.2L27.0 77.2L0.0 92.8L0.0 107.8L42.0 132.0L84.0 107.8L84.0 80.0L27.0 44.1L27.0 39.8L42.0 31.2L57.0 39.8L57.0 56.8ZM97.0 24.2L139.0 0.0L181.0 24.2L181.0 132.0L154.0 132.0L154.0 98.0L124.0 98.0L124.0 132.0L97.0 132.0ZM124.0 39.8L124.0 74.0L154.0 74.0L154.0 39.8L139.0 31.2ZM194.0 0.0L272.0 0.0L256.4 27.0L221.0 27.0L221.0 52.0L260.0 52.0L244.4 79.0L221.0 79.0L221.0 116.4L194.0 132.0ZM283.0 0.0L361.0 0.0L345.4 27.0L310.0 27.0L310.0 52.0L349.0 52.0L333.4 79.0L310.0 79.0L310.0 105.0L345.4 105.0L361.0 132.0L283.0 132.0ZM0.0 148.0L38.0 148.0L84.0 174.2L84.0 253.8L38.0 280.0L0.0 280.0ZM27.0 175.0L27.0 253.0L32.0 253.0L57.0 241.2L57.0 186.8L32.0 175.0ZM97.0 172.2L139.0 148.0L181.0 172.2L181.0 255.8L139.0 280.0L97.0 255.8ZM124.0 187.8L124.0 240.2L139.0 248.8L154.0 240.2L154.0 187.8L139.0 179.2ZM278.0 189.2L278.0 172.2L236.0 148.0L194.0 172.2L194.0 200.0L251.0 235.9L251.0 240.2L236.0 248.8L221.0 240.2L221.0 225.2L194.0 240.8L194.0 255.8L236.0 280.0L278.0 255.8L278.0 228.0L221.0 192.1L221.0 187.8L236.0 179.2L251.0 187.8L251.0 204.8ZM291.0 148.0L369.0 148.0L353.4 175.0L318.0 175.0L318.0 200.0L357.0 200.0L341.4 227.0L318.0 227.0L318.0 253.0L353.4 253.0L369.0 280.0L291.0 280.0Z", w: 367, h: 280 };
  const gl = cv.getContext("webgl", { alpha: true, antialias: true, premultipliedAlpha: true }), done = () => { sec.classList.add("ready"); sec.classList.remove("again"); document.documentElement.classList.remove("opening"); };
  if (!gl) { sec.classList.add("flat"); return done(); }

  const VERT = `precision highp float;
    attribute vec3 aA,aB,aCol; attribute vec4 aR; attribute vec2 aO,aL; attribute float aK;
    uniform float T,uAsp,uCell,uSize,uCs,uPx,uGlow,uThick,uUp; uniform mat3 R; uniform vec3 uLight; uniform vec2 uPush;
    varying vec3 vCol; varying float vF,vE,vS,vD,vFog,vP;
    float ss(float a,float b,float x){ x=clamp((x-a)/(b-a),0.,1.); return x*x*(3.-2.*x); }
    vec3 spin(vec3 v,vec3 k,float a){ float c=cos(a),s=sin(a); return v*c+cross(k,v)*s+k*dot(k,v)*(1.-c); }
    void main(){
      float cl=ss(1.35,2.15,T), e=ss(0.,1.,(T-2.05-.75*aR.x-.25*(aB.x/uAsp+1.)*.5)/1.35);
      float tw=aA.z*cl*.55, c=cos(tw), s=sin(tw);
      vec3 q=vec3(aA.x*c-aA.y*s,aA.x*s+aA.y*c,aA.z*uThick*(1.+4.2*cl)); q.xy+=vec2(sin(aA.z*7.),cos(aA.z*9.))*.07*cl;
      vec3 p0=R*(q*uCs); p0.y+=uUp;
      vec3 out3=normalize(p0+vec3(aR.y-.5,aR.z-.5,aR.w-.2)*1.6);
      vec3 p=mix(p0,aB,e)+out3*vec3(1.25,.9,1.5)*(.35+1.1*aR.y)*sin(3.14159*e);
      vec3 n0=normalize(R*normalize(vec3((aR.yz-.5)*.05+vec2(sin(aA.z*21.),cos(aA.z*17.))*.035,1.)));
      vec2 away=aB.xy-uPush; float near=exp(-dot(away,away)/.09)*e;
      vec3 n1=normalize(vec3(aL+away*near*1.6,1.));
      vec3 u0=normalize(R*vec3(c,s,0.));
      vec3 k=normalize(vec3(aR.y-.5,aR.z-.5,.3*aR.w+.01)); float turn=6.28318*floor(1.+2.4*aR.w)*e;
      vec3 n=spin(normalize(mix(n0,n1,e)),k,turn), u=spin(normalize(mix(u0,vec3(1.,0.,0.),e)),k,turn);
      u=normalize(u-n*dot(u,n)); vec3 v=cross(n,u);
      float rad=mix(uCell*uCs*1.02,uSize*aK*(.72+.6*aR.w),e);
      vec3 w=p+(u*aO.x+v*aO.y)*rad; if(uGlow>.5) w=p;
      vec3 V=normalize(vec3(0.,0.,${D.toFixed(1)})-p), L=normalize(uLight-p), H=normalize(L+V); n*=sign(dot(n,V)+1e-4);
      float a=acos(clamp(dot(n,H),0.,1.)), wd=mix(.085,.115,e); vF=exp(-a*a/(2.*wd*wd)); vD=max(0.,dot(n,L)); vFog=1.-abs(dot(n,V));
      vCol=aCol; vP=aA.x*.26+aA.y*.16+aA.z*.8+.05*aR.y; vS=e; vE=length(aO); float z=${D.toFixed(1)}-w.z;
      gl_Position=vec4(w.x*${D.toFixed(1)}/uAsp,w.y*${D.toFixed(1)},(z-${(D/2).toFixed(1)})*.4*z/6.,z);
      if(uGlow>.5){ float g=pow(vF,3.)*mix(.16,1.,e); gl_PointSize=g<.12?0.:min(110.,uPx*uSize*(5.+15.*g)); vF=g; }
    }`;
  const FRAG = `precision highp float; varying vec3 vCol; varying float vF,vE,vS,vD,vFog,vP; uniform float uIn,uGlow,uAsp; uniform vec2 uRes; uniform sampler2D uMask;
    void main(){
      vec2 s=gl_FragCoord.xy/uRes; float m=texture2D(uMask,vec2(s.x,s.y)).a;
      if(uGlow>.5){ float d=length(gl_PointCoord-.5)*2., a=pow(max(0.,1.-d),2.4)*vF*.5*uIn; gl_FragColor=vec4(mix(vCol,vec3(1.),.35)*a,0.); return; }
      float a=mix(1.,m,smoothstep(.93,1.,vS))*uIn; if(a<.02) discard;
      vec3 film=.66+.34*cos(6.28318*(vec3(0.,.30,.58)+vP+vFog*.9));                        // thin sheets show rainbow colors
      vec3 crystal=mix(vec3(.80,.80,.84),film,.72)*(.40+.42*vD)+mix(film,vec3(1.),.5)*vF*.62;
      vec3 flake=mix(vec3(.60,.63,.70),vCol,.62)*(.20+.46*vD)+mix(vCol,vec3(1.),.72)*vF*1.25;
      vec3 c=mix(crystal,flake,vS)*(1.+mix(.16,-.22,vS)*smoothstep(.80,1.,vE));
      gl_FragColor=vec4(c*a,a);
    }`;
  const FLAT_V = "attribute vec2 p; void main(){ gl_Position=vec4(p,.9,1.); }", FLAT_F = "precision highp float; uniform vec2 uRes; uniform sampler2D uMask; uniform float uIn; void main(){ float a=texture2D(uMask,gl_FragCoord.xy/uRes).a*uIn; if(a<.02) discard; gl_FragColor=vec4(vec3(.21,.225,.26)*a,a); }";
  const build = (v, f) => { const p = gl.createProgram(); [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(([t, s]) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); }); gl.linkProgram(p); return p; };
  const main = build(VERT, FRAG), flat = build(FLAT_V, FLAT_F), at = (p, n) => gl.getAttribLocation(p, n), un = (p, n) => gl.getUniformLocation(p, n), U = {}; ["T", "uAsp", "uCell", "uSize", "uCs", "uPx", "uGlow", "uThick", "uUp", "R", "uLight", "uPush", "uIn", "uRes", "uMask"].forEach(n => { U[n] = un(main, n); });
  const bTri = gl.createBuffer(), bDot = gl.createBuffer(), bAll = gl.createBuffer(), tex = gl.createTexture(), LIST = [["aA", 3], ["aB", 3], ["aCol", 3], ["aR", 4], ["aO", 2], ["aL", 2], ["aK", 1]], ST = 18;
  gl.bindBuffer(gl.ARRAY_BUFFER, bAll); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const COL = [[0.95, 0.72, 0.30], [0.95, 0.44, 0.60], [0.25, 0.80, 0.72], [0.45, 0.60, 1.0], [0.86, 0.88, 0.93], [0.86, 0.88, 0.93]];
  let W = 0, Hh = 0, asp = 1, nTri = 0, nDot = 0, size = 0.02, cell = 0.05, cs = 0.6, up = 0, dpr = 1;

  // Puts the lettering where it goes on this screen, then scatters flakes over it. The same flakes make up the crystal.
  function lay() {
    dpr = Math.min(2, devicePixelRatio || 1); const cw = cv.clientWidth, ch = cv.clientHeight; if (!cw || !ch) return false; if (cw === W && ch === Hh) return true; W = cw; Hh = ch; cv.width = Math.round(W * dpr); cv.height = Math.round(Hh * dpr); asp = W / Hh;
    const small = W < 760, S = small ? TWO : ONE, k = Math.min(W * 0.86 / S.w, Hh * (small ? 0.46 : 0.5) / S.h), ox = (W - S.w * k) / 2, oy = Hh * (small ? 0.33 : 0.44) - S.h * k / 2;
    const m = document.createElement("canvas"); m.width = cv.width; m.height = cv.height; const g = m.getContext("2d", { willReadFrequently: true }); g.setTransform(dpr * k, 0, 0, dpr * k, dpr * ox, dpr * oy); g.fillStyle = "#fff"; g.fill(new Path2D(S.d), "evenodd");
    gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, m); [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach(([a, b]) => gl.texParameteri(gl.TEXTURE_2D, a, b));
    const px = g.getImageData(0, 0, m.width, m.height).data, r = rng(1906), step = Math.max(4.6, k * 5.4), B = [], ink = (x, y) => { const i = (Math.round(y * dpr) * m.width + Math.round(x * dpr)) * 4 + 3; return px[i] > 90; };
    for (let y = oy - step; y < oy + S.h * k + step; y += step * 0.87) for (let x = ox - step, j = Math.round((y - oy) / step); x < ox + S.w * k + step; x += step) { const X = x + (j % 2) * step / 2 + (r() - 0.5) * step * 0.8, Y = y + (r() - 0.5) * step * 0.8, q = step * 0.5; if (ink(X, Y) || ink(X + q, Y) || ink(X - q, Y) || ink(X, Y + q) || ink(X, Y - q)) B.push([X / Hh * 2 - asp, 1 - Y / Hh * 2]); }
    size = step * 1.02 / Hh * 2; cs = Math.min(0.5, asp * 0.62); up = 0.1;
    // Crystal: 20 stacked six-sided sheets, each cut into six-sided cells. Cell count = flake count.
    const N = B.length, LAY = 20, per = Math.ceil(N / LAY), rings = Math.ceil(Math.sqrt(per / 3)) + 3, cells = []; for (let q = -rings; q <= rings; q++) for (let s = Math.max(-rings, -q - rings); s <= Math.min(rings, -q + rings); s++) cells.push([q, s, Math.max(Math.abs(q), Math.abs(s), Math.abs(q + s))]);
    cell = 1 / (Math.sqrt(per / 3) * 1.732); const A = []; for (let l = 0; l < LAY; l++) { const a0 = r() * 6.28, ord = cells.map(c => [c, c[2] + 1.1 * Math.cos(Math.atan2(c[1], c[0]) - a0) + r() * 0.35]).sort((a, b) => a[1] - b[1]).slice(0, per); ord.forEach(([c]) => A.push([(c[0] + c[1] / 2) * 1.732 * cell, c[1] * 1.5 * cell, (l / (LAY - 1)) * 2 - 1])); }
    for (let i = A.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [A[i], A[j]] = [A[j], A[i]]; }
    const tri = new Float32Array(N * 18 * ST), dot = new Float32Array(N * ST); let o = 0;
    B.forEach((b, i) => {
      const a = A[i], c = COL[Math.floor(r() * 6)], R4 = [r(), r(), r(), r()], L2 = [Math.tan(gauss(r) * 0.17), Math.tan(gauss(r) * 0.17)], z = (r() - 0.5) * 0.02, ks = Array.from({ length: 6 }, () => 0.7 + 0.6 * r()), put = (arr, at2, kx, ky, kk) => arr.set([a[0], a[1], a[2], b[0], b[1], z, c[0], c[1], c[2], ...R4, kx, ky, L2[0], L2[1], kk], at2);
      for (let s = 0; s < 6; s++) { const p = s * Math.PI / 3 + Math.PI / 6, q = p + Math.PI / 3; put(tri, o, 0, 0, 1); o += ST; put(tri, o, Math.cos(p), Math.sin(p), ks[s]); o += ST; put(tri, o, Math.cos(q), Math.sin(q), ks[(s + 1) % 6]); o += ST; } put(dot, i * ST, 0, 0, 1);
    });
    gl.bindBuffer(gl.ARRAY_BUFFER, bTri); gl.bufferData(gl.ARRAY_BUFFER, tri, gl.STATIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, bDot); gl.bufferData(gl.ARRAY_BUFFER, dot, gl.STATIC_DRAW); nTri = N * 18; nDot = N; return true;
  }

  let T = 0, dir = 1, nose = [0, 0.7, 0.7], last = 0, light = [-2.6, 1.6, 2.2], aim = null, aimed = -1e9;
  const mul = (a, b) => { const o = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o.push(a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]); return o; };
  function draw() {
    if (!lay()) return; const C = Math.cos, S = Math.sin, ax = -0.86 + 0.12 * S(T * 0.9), ay = 0.5 + T * 0.34, az = 0.32, X = [1, 0, 0, 0, C(ax), -S(ax), 0, S(ax), C(ax)], Z = [C(ay), -S(ay), 0, S(ay), C(ay), 0, 0, 0, 1], Q = [C(az), -S(az), 0, S(az), C(az), 0, 0, 0, 1], M = mul(Q, mul(X, Z)), R = [M[0], M[3], M[6], M[1], M[4], M[7], M[2], M[5], M[8]]; nose = [M[2], M[5], M[8]];
    gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); for (let i = 0; i < 8; i++) gl.disableVertexAttribArray(i);
    const back = clamp((T - 3.7) / 0.9); if (back > 0) { gl.useProgram(flat); gl.disable(gl.DEPTH_TEST); gl.bindBuffer(gl.ARRAY_BUFFER, bAll); const l = at(flat, "p"); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0); gl.uniform2f(un(flat, "uRes"), cv.width, cv.height); gl.uniform1f(un(flat, "uIn"), back); gl.uniform1i(un(flat, "uMask"), 0); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disableVertexAttribArray(l); }
    gl.useProgram(main); gl.uniform1f(U.T, T); gl.uniform1f(U.uAsp, asp); gl.uniform1f(U.uCell, cell); gl.uniform1f(U.uSize, size); gl.uniform1f(U.uCs, cs); gl.uniform1f(U.uPx, cv.height / 2); gl.uniform1f(U.uThick, 0.17); gl.uniform1f(U.uUp, up); gl.uniformMatrix3fv(U.R, false, R); gl.uniform3fv(U.uLight, light); gl.uniform2f(U.uPush, aim ? aim[0] : 9, aim ? aim[1] : 9); gl.uniform1f(U.uIn, clamp(T / 0.5)); gl.uniform2f(U.uRes, cv.width, cv.height); gl.uniform1i(U.uMask, 0);
    const feed = b => { gl.bindBuffer(gl.ARRAY_BUFFER, b); let o = 0; LIST.forEach(([n, k]) => { const l = at(main, n); if (l >= 0) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, k, gl.FLOAT, false, ST * 4, o * 4); } o += k; }); };
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.uniform1f(U.uGlow, 0); feed(bTri); gl.drawArrays(gl.TRIANGLES, 0, nTri);
    gl.disable(gl.DEPTH_TEST); gl.uniform1f(U.uGlow, 1); feed(bDot); gl.drawArrays(gl.POINTS, 0, nDot);
  }
  // Where the light is: a glint crosses the crystal's face, the light sweeps across the finished name once, then follows the pointer.
  function lamp(ms) {
    const s = clamp((T - 3.5) / 1.5), w = asp * 1.5; const sw = (T - 0.75) * 3.4; let g = T < 2.2 ? [2 * nose[2] * nose[0] * 3 + sw, 2 * nose[2] * nose[1] * 3 + up, (2 * nose[2] * nose[2] - 1) * 3 + 0.2] : T < 3.5 ? [Math.sin(T * 1.7 - 1.2) * 2.6, 1.5 + 0.7 * Math.cos(T * 1.3), 2.4] : [-w + 2 * w * s, 0.9, 1.7]; if (T >= 5) { const t = ms / 1000; g = aim && ms - aimed < 4000 ? [aim[0], aim[1], 1.5] : [Math.sin(t * 0.5) * asp * 0.95, 0.25 + 0.55 * Math.cos(t * 0.7), 1.6]; }
    if (T >= 3.5 && asp < 1) g[2] *= 0.42; const k = T < 5 ? 0.35 : 0.09; light = light.map((v, i) => v + (g[i] - v) * k);
  }
  const seen = () => { try { return sessionStorage.getItem("safedose-intro"); } catch (e) { return 0; } }, note = () => { try { sessionStorage.setItem("safedose-intro", "1"); } catch (e) { /* private mode */ } };
  const settle = () => { T = END; dir = 1; done(); note(); };
  if (still || seen() || scrollY > innerHeight * 0.5) settle();
  ui.whileVisible(cv, ms => { const dt = Math.min(0.08, (ms - last) / 1000 || 0.016); last = ms; if (T < END || dir < 0) { T += dt * (dir < 0 ? -2.6 : 1); if (dir < 0 && T <= 1.2) { T = 1.2; dir = 1; } if (T >= 3.9 && dir > 0) { done(); note(); } if (T > END) T = END; } lamp(ms); if (still) light = aim ? [aim[0], aim[1], asp < 1 ? 0.6 : 1.5] : asp < 1 ? [-0.1, 0.6, 0.6] : [0.2, 0.5, 1.6]; draw(); });
  sec.addEventListener("pointermove", e => { const r = cv.getBoundingClientRect(); aim = [((e.clientX - r.left) / r.width * 2 - 1) * asp, 1 - (e.clientY - r.top) / r.height * 2]; aimed = performance.now(); });
  sec.addEventListener("pointerleave", () => { aim = null; });
  // A tap skips the opening. Once the name is there, a tap breaks it back into the crystal.
  cv.addEventListener("click", () => { if (T < END) { if (dir > 0) settle(); } else if (!still) { dir = -1; sec.classList.add("again"); } });
  ["keydown", "wheel", "touchmove"].forEach(n => addEventListener(n, () => { if (T < 3.9 && dir > 0) settle(); }, { passive: true, once: true }));
  addEventListener("deviceorientation", e => { if (e.gamma === null) return; aim = [clamp(e.gamma / 40, -1, 1) * asp, clamp((45 - e.beta) / 45, -1, 1)]; aimed = performance.now(); });
  addEventListener("resize", () => draw());
  window.SafeDose.intro = { at(t, l) { T = t; dir = 1; if (l) light = l; else for (let i = 0; i < 40; i++) lamp(0); if (t >= 3.9) done(); draw(); }, n: () => nDot, run: () => cv.click(), t: () => T };
})();
