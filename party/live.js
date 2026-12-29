// 會動的首頁主視覺：同一張 hero.webp，用 WebGL 讓圖裡的東西各自動起來（像皮影），再加景深和發光。
// fx.js 進首頁時呼叫 Live.on(.hero)。手機跟不上就降解析度，再不行就停在靜止的圖。
(function () {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const S = Math.sin; let id = location.pathname.split('/').filter(Boolean).pop() || '';
  // 每一塊：[中心x, 中心y, 半徑x, 半徑y, 軸心x, 軸心y, t => [移動x, 移動y, 轉動, 橫向拉長]]，座標是圖的 0～1、左上為原點
  const bob = (a, s, o, r = 0) => t => [0, a * S(t * s + o), r * S(t * s * .8 + o + 1), 0], turn = (r, s, o) => t => [0, 0, r * S(t * s + o), 0], push = (a, s, o) => t => [a * Math.pow(Math.max(0, S(t * s + o)), 3), 0, 0, 0];
  const PARTS = {
    quiz: [[.27, .31, .155, .145, .27, .31, bob(.016, 1.5, 0, .12)], [.185, .54, .155, .145, .185, .54, bob(.018, 1.3, 2, -.12)], [.755, .31, .155, .145, .755, .31, bob(.017, 1.4, 4, .12)], [.8, .67, .155, .145, .8, .67, bob(.018, 1.6, 1, -.12)],
      [.5, .4, .15, .15, .5, .53, turn(.05, 1.7, 0)], [.7, .52, .13, .19, .64, .66, turn(.045, 1.7, 1)], [.48, .72, .14, .11, .5, .78, t => [0, .016 * Math.pow(Math.max(0, S(t * 3.4)), 2), 0, 0]]],
    song: [[.51, .56, .19, .42, .52, .85, turn(.035, 2.6, 0)], [.36, .33, .11, .13, .43, .42, turn(.13, 2.6, .8)], [.13, .77, .17, .12, .13, .9, bob(.016, 5.2, 0)], [.87, .77, .17, .12, .87, .9, bob(.016, 5.2, 1.6)], [.5, .16, .13, .13, .5, .02, turn(.05, 1.3, 0)], [.2, .5, .08, .14, .2, .5, bob(.02, 1.8, 0, .1)], [.76, .5, .07, .14, .76, .5, bob(.02, 1.6, 2, .1)]],
    year: [[.555, .37, .13, .17, .57, .53, turn(.05, 2.4, 0)], [.77, .225, .085, .11, .77, .225, bob(.012, 1.6, 0, .1)], [.25, .32, .11, .1, .25, .32, bob(.014, 1.4, 2, .1)], [.43, .21, .08, .08, .43, .21, bob(.014, 1.7, 4, .12)], [.23, .5, .11, .13, .22, .63, turn(.06, 2.4, 1)]],
    undercover: [[.54, .35, .09, .1, .6, .43, t => [.012 * S(t * 1.3), .008 * S(t * 1.3 + 1), .09 * S(t * 1.3), 0]], [.14, .52, .12, .22, .14, .75, turn(.05, 2, 0)], [.31, .52, .11, .22, .31, .75, turn(.045, 2, 1.2)], [.685, .52, .11, .22, .685, .75, turn(.045, 2, 2.4)], [.86, .52, .12, .22, .86, .75, turn(.05, 2, 3.6)], [.5, .59, .1, .08, .5, .6, bob(.007, 2.6, 0, .05)]],
    werewolf: [[.52, .33, .2, .2, .52, .5, turn(.055, 1.3, 0)], [.28, .72, .15, .13, .41, .7, turn(.2, 3.2, 0)], [.23, .23, .17, .07, .23, .23, t => [.03 * S(t * .5), 0, 0, 0]], [.75, .22, .17, .07, .75, .22, t => [.03 * S(t * .43 + 2), 0, 0, 0]], [.6, .47, .07, .09, .62, .56, turn(.07, 2.6, 1)], [.2, .4, .05, .12, .2, .5, t => [.01 * S(t * 1.7), 0, .06 * S(t * 1.4), 0]], [.81, .4, .05, .12, .81, .5, t => [.01 * S(t * 1.6 + 1), 0, .06 * S(t * 1.5), 0]]],
    banquet: [[.5, .32, .14, .2, .5, .48, turn(.05, 1.6, 0)], [.17, .27, .13, .13, .17, .14, turn(.1, 1.5, 0)], [.85, .27, .13, .13, .85, .14, turn(.1, 1.4, 1.5)], [.45, .54, .09, .08, .42, .5, t => [.008 * S(t * 11) * (S(t * 1.2) > 0 ? 1 : 0), .006 * S(t * 13) * (S(t * 1.2) > 0 ? 1 : 0), .05 * S(t * 1.2), 0]], [.62, .5, .07, .12, .6, .62, t => [.014 * S(t * 1.9), -.006 * S(t * 1.1), .12 * S(t * 1.5), 0]], [.74, .54, .06, .1, .74, .63, t => [.012 * S(t * 1.7 + 2), 0, .12 * S(t * 1.6 + 2), 0]], [.4, .8, .15, .07, .4, .8, turn(.03, 2.4, 0)]],
    bluff: [[.22, .36, .11, .1, .22, .36, t => [.022 * S(t * 1.2), .012 * S(t * 1.9), .12 * S(t * 2.4), 0]], [.38, .17, .12, .12, .38, .17, bob(.022, 1.9, 0, .1)], [.42, .42, .09, .11, .42, .5, t => [-.014 * S(t * .8), 0, .06 * S(t * 1.6), 0]], [.5, .345, .13, .06, .585, .37, t => [0, 0, .02 * S(t * 1.3), .16 * (.5 + .5 * S(t * 1.3))]], [.22, .2, .08, .08, .22, .2, bob(.018, 1.4, 1, .2)], [.77, .28, .08, .08, .77, .28, bob(.018, 1.5, 3, .2)], [.82, .47, .08, .08, .82, .47, bob(.018, 1.3, 5, .2)], [.3, .65, .2, .17, .33, .78, turn(.025, 1.4, 0)]],
    taboo: [[.42, .18, .1, .13, .5, .27, t => [-.014 * Math.abs(S(t * 1.8)), 0, -.05 * Math.abs(S(t * 1.8)), 0]], [.59, .18, .1, .13, .5, .27, t => [.014 * Math.abs(S(t * 1.8)), 0, .05 * Math.abs(S(t * 1.8)), 0]], [.15, .4, .17, .09, 0, .36, push(.03, 2.6, 0)], [.14, .58, .17, .08, 0, .6, push(.03, 2.6, 2.1)], [.15, .74, .17, .09, 0, .82, push(.03, 2.6, 4.2)], [.86, .4, .16, .09, 1, .36, push(-.03, 2.6, 1)], [.87, .57, .16, .08, 1, .6, push(-.03, 2.6, 3.1)], [.87, .74, .16, .09, 1, .82, push(-.03, 2.6, 5.2)], [.5, .47, .16, .2, .5, .75, t => [.0025 * S(t * 31), 0, .025 * S(t * 1.8), 0]]]
  };
  let TILES = tiles();
  function tiles() { return id === 'play' ? ['undercover', 'werewolf', 'banquet', 'taboo'].map((g, i) => ({ g, x: i % 2 / 2, y: (i >> 1) / 2, w: .5, h: .5 })) : PARTS[id] ? [{ g: id, x: 0, y: 0, w: 1, h: 1 }] : []; }
  const N = 9, FS = `precision highp float;varying vec2 v;uniform sampler2D s;uniform vec2 fit,eye;uniform float t;uniform vec4 c[${N}],m[${N}];uniform vec2 o[${N}];
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){vec2 p=(v-.5)*fit+.5,q=p;
for(int i=0;i<${N};i++){vec2 d=(p-c[i].xy)/c[i].zw;float w=1.-smoothstep(.66,1.,length(d));if(w<=0.)continue;vec2 r=p-m[i].xy-o[i];float a=-m[i].z,k=cos(a),n=sin(a);r=vec2(k*r.x-n*r.y,n*r.x+k*r.y);r.x/=1.+m[i].w;q+=(r+o[i]-p)*w;}
float near=1.-smoothstep(.1,.62,length((p-vec2(.5,.62))*vec2(1.25,.9)));q+=eye*(.35-near)*.03;q=.5+(q-.5)*.965;
vec3 x=texture2D(s,q).rgb;float y=smoothstep(.22,.6,min(x.r,x.g)-x.b)*smoothstep(.55,.95,x.r);
x+=x*y*(.16+.22*sin(t*2.1+2.*sin(p.x*7.)+2.*cos(p.y*6.)));
for(int i=0;i<10;i++){float f=float(i),k=h(vec2(f,1.7)),z=fract(k*9.+t*(.05+.05*k));vec2 e=vec2(h(vec2(f,5.))+.03*sin(t*.9+f*2.),1.02-z),d=abs(p-e);float u=.012+.012*k,st=max(0.,1.-(d.x+d.y)/u)+max(0.,1.-(sqrt(d.x)+sqrt(d.y))/sqrt(u*2.2));x+=vec3(1.,.88,.5)*st*sin(z*3.14)*(.35+.4*sin(t*3.+f*1.9));}
gl_FragColor=vec4(x,1.);}`;
  let c = null, gl = null, u = {}, box = null, on = 0, dead = 0, q = 1.25, eye = [0, 0], aim = [0, 0], aimAt = -1e4, ro = null, prev = 0, drawn = 0, sum = 0, cnt = 0;
  function init() {
    c = document.createElement('canvas'); c.className = 'livehero'; c.setAttribute('aria-hidden', 'true'); gl = c.getContext('webgl', { alpha: false, antialias: false, depth: false }); if (!gl) return false;
    const hp = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT); if (!hp || !hp.precision) return false;
    const pr = gl.createProgram(), sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(pr, x); };
    sh(gl.VERTEX_SHADER, 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x,1.-p.y);gl_Position=vec4(p*2.-1.,0.,1.);}'); sh(gl.FRAGMENT_SHADER, FS); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return false; gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); const lp = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(lp); gl.vertexAttribPointer(lp, 2, gl.FLOAT, false, 0, 0);
    for (const k of ['fit', 'eye', 't', 'c', 'm', 'o']) u[k] = gl.getUniformLocation(pr, k);
    gl.enable(gl.SCISSOR_TEST); c.addEventListener('webglcontextlost', () => off(1));
    for (const T of TILES) { const im = new Image(); im.onload = () => { try { T.tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, T.tx); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); go(); } catch (e) { off(1); } }; im.src = '../' + T.g + '/hero.webp'; }
    return true;
  }
  const off = d => { if (d) dead = 1; if (box) box.classList.remove('live'); if (c && dead) c.remove(); };
  function place() { // 蓋在原本主視覺的同一塊
    if (!box) return; const s = getComputedStyle(box, '::before'), h = parseFloat(s.height), w = box.clientWidth + 36; if (!(h > 0)) return;
    c.style.cssText = `top:${s.marginTop};height:${h}px`; const W = Math.round(Math.min(1100, w * q)), H = Math.round(W * h / w); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
  }
  const go = () => { if (!on && !dead && box && TILES.every(T => T.tx)) { on = 1; prev = 0; requestAnimationFrame(frame); } };
  function frame(now) {
    on = 0; if (dead || !box || !box.isConnected || document.hidden) { prev = 0; return; } on = 1; requestAnimationFrame(frame);
    if (prev) { sum += Math.min(now - prev, 250); if (++cnt === 50) { if (sum / 50 > 38) { if (q <= .7) return dead = 1; q = q > 1 ? 1 : .7; place(); } sum = cnt = 0; } } prev = now; if (now - drawn < 31) return; drawn = now;
    const t = now / 1000 % 3600, W = c.width, H = c.height, own = now - aimAt < 2500; eye = eye.map((v, i) => v + ((own ? aim[i] : [S(t * .5), .7 * S(t * .37 + 1)][i]) - v) * .08);
    for (const T of TILES) {
      const x = Math.round(T.x * W), y = Math.round((1 - T.y - T.h) * H), w = Math.round(T.w * W), h = Math.round(T.h * H), P = PARTS[T.g], cc = [], mm = [], oo = [];
      for (let i = 0; i < N; i++) { const b = P[i]; if (!b) { cc.push(9, 9, .01, .01); mm.push(0, 0, 0, 0); oo.push(0, 0); continue; } cc.push(b[0], b[1], b[2], b[3]); oo.push(b[4], b[5]); mm.push(...b[6](t)); }
      gl.viewport(x, y, w, h); gl.scissor(x, y, w, h); gl.bindTexture(gl.TEXTURE_2D, T.tx); gl.uniform2f(u.fit, Math.min(1, w / h), Math.min(1, h / w)); gl.uniform2f(u.eye, eye[0], eye[1]); gl.uniform1f(u.t, t); gl.uniform4fv(u.c, cc); gl.uniform4fv(u.m, mm); gl.uniform2fv(u.o, oo); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    box.classList.add('live');
  }
  const look = (x, y) => { aim = [Math.max(-1, Math.min(1, x)), Math.max(-1, Math.min(1, y))]; aimAt = performance.now(); };
  addEventListener('pointermove', e => look(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1), { passive: true });
  addEventListener('deviceorientation', e => { if (e.gamma != null && box) look(e.gamma / 25, (e.beta - 45) / 25); });
  document.addEventListener('visibilitychange', go);
  window.Live = { game(g) { id = g === 'hall' ? 'play' : g; if (c) c.remove(); c = gl = box = null; TILES = tiles(); }, on(el) {
    if (!TILES.length || dead || box === el) return; if (!c && !init()) { dead = 1; return; }
    box = el; if (!el) { if (ro) ro.disconnect(); return; } el.prepend(c); if (ro) ro.disconnect(); if (window.ResizeObserver) { ro = new ResizeObserver(place); ro.observe(el); } place(); go();
  } };
})();
