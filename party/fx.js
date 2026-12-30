// 共用特效：舞台燈光（WebGL，墊在畫面後面）和粒子（canvas，蓋在上面、不擋點擊）。
// 各遊戲重畫畫面後呼叫 Fx.show(容器, key)，依畫面上的 class 決定演什麼；沒有這個檔案遊戲照樣能玩。
// 規則：特效不可洩漏祕密。祕密牌、夜晚、投票時，每支手機看起來都要一樣。
(function () {
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, noop = () => {};
  if (calm) { window.Fx = { show: noop, boom: noop, shake: noop, flash: noop, game: noop, curtain: noop }; return; }
  const root = document.documentElement, W = () => innerWidth, H = () => innerHeight, R = (a, b) => a + Math.random() * (b - a), one = a => a[Math.random() * a.length | 0];
  const Y = '#ffd23f', RED = '#ff7a66', GR = '#43dd9b', BL = '#6cc3ff', WH = '#fff6d8', PARTY = [Y, RED, GR, BL, WH];
  root.classList.add('fx');
  const el = (id, tag) => { const e = document.createElement(tag || 'div'); e.id = id; e.setAttribute('aria-hidden', 'true'); return e; };

  /* ---------- 粒子：有東西才跑，跑完就停 ---------- */
  const cv = el('fxp', 'canvas'), g = cv.getContext('2d'); let P = [], run = 0, last = 0, q = (navigator.hardwareConcurrency || 4) < 4 ? .6 : 1, slow = 0, dpr = 1;
  function size() { dpr = Math.min(1.5, devicePixelRatio || 1); cv.width = W() * dpr; cv.height = H() * dpr; }
  const memo = {}, puff = c => memo[c] = memo[c] || (() => { const e = document.createElement('canvas'), x = e.getContext('2d'); e.width = e.height = 128; const f = x.createRadialGradient(64, 64, 0, 64, 64, 64); f.addColorStop(0, c); f.addColorStop(.35, c + '88'); f.addColorStop(1, c + '00'); x.fillStyle = f; x.fillRect(0, 0, 128, 128); return e; })();
  const add = p => { if (P.length < 520 * q) { p.l = p.m = p.life; P.push(p); } if (!run) { run = 1; last = 0; size(); cv.style.display = 'block'; requestAnimationFrame(frame); } };
  function frame(now) {
    const raw = last ? now - last : 16, dt = Math.min(raw, 50) / 1000; last = now;
    if (raw > 30 && raw < 400) { if (++slow > 12) { q = Math.max(.3, q * .7); slow = 0; } } else if (slow > 0) slow -= .25; // 手機跟不上就少放一點
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W(), H()); let n = 0;
    for (let i = 0; i < P.length; i++) {
      const p = P[i]; if (p.wait > 0) { p.wait -= dt; P[n++] = p; continue; }
      if ((p.l -= dt) <= 0 || p.y > H() + 40) continue; P[n++] = p; const a = p.l / p.m, dr = Math.pow(p.dr || 1, dt * 60);
      if (p.vx != null) { p.vx *= dr; p.vy = p.vy * dr + (p.gv || 0) * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
      g.globalAlpha = Math.min(1, a * (p.fade || 2.5)); g.fillStyle = g.strokeStyle = p.c;
      if (p.k === 'spark') { g.globalCompositeOperation = 'lighter'; g.lineWidth = p.s * (.4 + a * .6); g.lineCap = 'round'; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * .035, p.y - p.vy * .035); g.stroke(); }
      else if (p.k === 'ring') { const t = 1 - a, o = 1 - Math.pow(1 - t, 3); g.globalCompositeOperation = 'lighter'; g.globalAlpha = a; g.lineWidth = Math.max(.5, p.w * a); g.beginPath(); g.arc(p.x, p.y, p.s * o, 0, 7); g.stroke(); }
      else if (p.k === 'glow') { g.globalCompositeOperation = 'lighter'; const r = p.s * (1.1 - a * .4); g.globalAlpha = a * a * .8; g.drawImage(puff(p.c), p.x - r, p.y - r, r * 2, r * 2); }
      else if (p.k === 'smoke') { const r = p.s * (1.6 - a); g.globalCompositeOperation = 'source-over'; g.globalAlpha = a * .4; g.drawImage(puff(p.c), p.x - r, p.y - r, r * 2, r * 2); }
      else if (p.k === 'note') { p.f += p.vf * dt; g.globalCompositeOperation = 'source-over'; g.save(); g.translate(p.x + Math.sin(p.f) * 14, p.y); g.rotate(Math.sin(p.f) * .35); g.font = `900 ${p.s}px system-ui,sans-serif`; g.textAlign = 'center'; g.fillText(p.ch, 0, 0); g.restore(); }
      else { // 彩帶和碎片：轉動時一面亮一面暗
        p.r += p.vr * dt; p.f += p.vf * dt; const f = Math.cos(p.f); g.globalCompositeOperation = 'source-over'; if (p.k === 'conf') p.x += Math.sin(p.f * .6) * 30 * dt;
        g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.scale(1, f || .01); g.beginPath();
        if (p.k === 'shard') { g.moveTo(-p.s, p.s * .5); g.lineTo(p.s * .9, p.s * .3); g.lineTo(-p.s * .1, -p.s); } else g.rect(-p.s / 2, -p.s * p.z / 2, p.s, p.s * p.z);
        g.fill(); g.globalAlpha *= .35; g.fillStyle = f > 0 ? '#fff' : '#000'; g.fill(); g.restore();
      }
    }
    P.length = n; g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    if (n && !document.hidden) requestAnimationFrame(frame); else { P = []; run = 0; cv.style.display = 'none'; }
  }
  const at = o => { if (!o) return { x: W() / 2, y: H() * .4, w: 200 }; if (!o.getBoundingClientRect) return { w: 0, ...o }; const r = o.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width }; };
  const times = (n, f) => { for (let i = Math.max(1, Math.round(n * q)); i--;) f(i); };
  const sparks = (o, n, v, cs, wait = 0) => times(n, () => { const a = R(0, 6.28), s = v * R(.25, 1); add({ k: 'spark', x: o.x + R(-.5, .5) * o.w * .5, y: o.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, dr: .94, gv: 260, s: R(1.5, 3.5), c: one(cs), life: R(.35, .9), wait }); });
  const ring = (o, s, c, w = 14, wait = 0) => add({ k: 'ring', x: o.x, y: o.y, s, w, c, life: .6, wait });
  const glow = (o, s, c, wait = 0) => add({ k: 'glow', x: o.x, y: o.y, s, c, life: .5, wait });
  const conf = (x, y, a, v, cs = PARTY) => add({ k: 'conf', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, dr: .965, gv: 420, r: R(0, 6), vr: R(-5, 5), f: R(0, 6), vf: R(5, 13), s: R(7, 13), z: R(.4, .8), c: one(cs), life: R(2.2, 4), fade: 4 });
  // 兩側禮炮
  const cannon = n => times(n, i => { const l = i % 2; conf(l ? -10 : W() + 10, H() * .85, l ? R(-1.45, -.85) : R(-2.3, -1.7), R(.9, 1.9) * Math.min(1100, H() * 1.15)); });
  const fire = (x, y, c, wait) => { const o = { x, y, w: 0 }; glow(o, 150, c, wait); ring(o, 110, c, 5, wait); times(38, i => { const a = i / (38 * q) * 6.28, s = R(230, 330) * Math.min(1.5, W() / 420 + .3); add({ k: 'spark', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, dr: .955, gv: 130, s: 3, c: i % 3 ? c : '#ffffff', life: R(.8, 1.4), wait }); }); };
  const KIND = {
    tap: o => sparks(o, 9, 260, [Y, WH]),
    join: o => { ring(o, 70, GR, 6); sparks(o, 14, 300, [GR, Y, WH]); },
    slam: o => { ring(o, Math.max(150, o.w * .7), WH, 12); sparks(o, 26, 620, [Y, WH]); },
    good: o => { glow(o, 260, GR); ring(o, Math.max(190, o.w * .8), GR, 18); ring(o, Math.max(120, o.w * .5), WH, 8); sparks(o, 44, 800, [GR, Y, WH]); times(34, () => conf(o.x + R(-.4, .4) * o.w, o.y, R(-2.6, -.5), R(260, 760))); },
    bad: o => { ring(o, Math.max(150, o.w * .6), RED, 14); times(26, () => { const a = R(0, 6.28), s = R(120, 520); add({ k: 'shard', x: o.x + R(-.4, .4) * o.w, y: o.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 160, dr: .98, gv: 1100, r: R(0, 6), vr: R(-9, 9), f: R(0, 6), vf: R(4, 11), s: R(6, 15), c: one([RED, '#b8432f', '#1d5f66', '#13494f']), life: R(.8, 1.5) }); }); },
    blast: o => { glow(o, 420, RED); ring(o, Math.max(W(), 420), RED, 34); ring(o, Math.max(W() * .6, 260), Y, 16); sparks(o, 60, 1200, [RED, Y, WH]); KIND.bad(o); },
    steam: o => times(16, () => add({ k: 'smoke', x: o.x + R(-.35, .35) * o.w, y: o.y + R(-20, 50), vx: R(-40, 40), vy: R(-190, -70), dr: .98, s: R(40, 80), c: '#e6f4f0', life: R(.9, 1.8) })),
    gold: o => { glow(o, 360, Y); ring(o, Math.max(W() * .7, 300), Y, 26); sparks(o, 60, 1000, [Y, WH, '#ffb020']); },
    buzz: o => { ring(o, Math.max(W(), 420), RED, 40); ring(o, 260, WH, 18, .06); sparks(o, 50, 1200, [RED, Y, WH]); }
  };
  const notes = (o, n) => times(n, () => { const a = R(-2.7, -.45), v = R(260, 760); add({ k: 'note', ch: one(['♪', '♫', '♬']), x: o.x, y: o.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, dr: .965, gv: 150, s: R(24, 46), f: R(0, 6), vf: R(3, 7), c: one([Y, '#ff6fa8', BL, WH]), life: R(1.1, 1.9) }); });
  function boom(o, kind = 'slam') { const p = at(o); if (p.y > -80 && p.y < H() + 80) (KIND[kind] || KIND.slam)(p); }

  /* ---------- 整個畫面 ---------- */
  const fl = el('fxf'), hot = el('fxhot');
  const flash = (c = '#fff', a = .5) => { if (fl.animate) { fl.style.background = c; fl.animate([{ opacity: a }, { opacity: 0 }], { duration: 420, easing: 'ease-out' }); } };
  const shake = (n = 9) => { try { wobble(n); } catch (e) {} }; // 舊瀏覽器不支援疊加動畫就不晃
  const wobble = n => { const m = document.getElementById('app'); if (!m || !m.animate || m.contains(document.activeElement) && /^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName)) return;
    m.querySelectorAll(':scope>:not(.hb):not(.hit)').forEach(e => e.animate([0, 1, -.8, .55, -.35, .15, 0].map((v, i) => ({ transform: `translate(${v * n}px,${(i % 2 ? -1 : 1) * v * n * .5}px)` })), { duration: 420, easing: 'ease-out', composite: 'add' })); };
  function opening() { // 開場：兩道斜切色塊掃過，遊戲名稱砸下來。不擋操作
    const o = el('fxcut'), t = document.title.split('｜')[0], w = document.createElement('b'); w.textContent = t; w.style.fontSize = `min(${Math.floor(86 / t.length)}vw,150px)`;
    o.append(document.createElement('i'), document.createElement('i'), w); document.body.append(o);
    setTimeout(() => { flash('#fff', .3); boom(null, 'gold'); }, 330); setTimeout(() => o.remove(), 1500);
  }
  function count(e, wait) { // 分數滾上去；中途被別人改了就放手
    const n = e && [...e.childNodes].find(x => x.nodeType === 3 && /\d/.test(x.data)); if (!n) return; const full = n.data, m = full.match(/^(\D*)(\d+)(.*)$/s); if (!m || +m[2] < 2) return;
    let mine = n.data = m[1] + 0 + m[3]; const t0 = performance.now() + wait, end = setTimeout(() => { if (n.data === mine) n.data = full; }, wait + 1000);
    requestAnimationFrame(function f(now) { if (n.data !== mine) return clearTimeout(end); const k = Math.min(1, Math.max(0, (now - t0) / 750)); n.data = mine = k < 1 ? m[1] + Math.round(m[2] * (1 - Math.pow(1 - k, 3))) + m[3] : full; if (k < 1 && e.isConnected) requestAnimationFrame(f); else { n.data = full; clearTimeout(end); } });
  }

  /* ---------- 重要時刻：整個畫面讓給答案，約 1.7 秒，字永遠在特效上面。碰一下就跳過 ---------- */
  let act = null;
  const mk = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  function cut() { if (act) { const a = act; act = null; root.classList.remove('fxst'); a.T.forEach(clearTimeout); a.el.forEach(e => { e.classList.add('out'); setTimeout(() => e.remove(), 240); }); } }
  // rows：[{ a 先出現的字, b 砸下來的字, good, n 分數 }]；scene：這款遊戲的背景
  function stage(scene, rows, roll) {
    cut(); const o = mk('div'), u = mk('div'), T = [], me = act = { el: [o, u], T }, wait = (t, f) => T.push(setTimeout(() => { try { f(); } catch (e) {} }, t)), good = rows.some(r => r.good), step = rows.length > 1 ? 480 : 0, hit0 = 560;
    const cls = 'fxv s-' + scene + (good ? ' good' : ' bad') + (rows.length > 1 ? ' many' : ''); o.className = cls + ' under'; u.className = cls + ' over'; o.setAttribute('aria-hidden', 'true'); u.setAttribute('aria-hidden', 'true'); // under 在粒子下面，over 是字，在粒子上面
    o.append(mk('i', 'bg'), mk('i', 'x1'), mk('i', 'x2'), mk('i', 'x3')); if (/dawn/.test(scene)) o.append(mk('i', 'orb')); const box = mk('div', 'bx'); u.append(box); if (scene === 'stamp') u.append(mk('i', 'st1')); if (scene === 'plate') u.append(mk('i', 'lid'));
    rows.forEach((w, i) => {
      const q = mk('div', 'rw ' + (w.good ? 'good' : w.flat ? 'flat' : 'bad')), at = hit0 + i * step; q.style.setProperty('--h', at + 'ms'); if (w.a) q.append(mk('p', 'fa', w.a)); let b;
      if (roll) { b = mk('b', 'fb roll'); [...w.b].forEach((c, k) => { const s = mk('span'), r = mk('i'); r.append(...Array.from({ length: 11 }, (_, z) => mk('em', '', (+c + z) % 10)), mk('em', '', c)); r.style.setProperty('--k', 380 + k * 170 + 'ms'); s.append(r); b.append(s); }); }
      else b = mk('b', 'fb', w.b);
      b.style.setProperty('--n', Math.max(2, Math.ceil([...w.b].reduce((n, c) => n + (c.charCodeAt(0) > 255 ? 1 : .6), 0)))); q.append(b); if (w.n) q.append(mk('b', 'fn', w.n)); box.append(q);
      const land = roll ? 380 + 170 * (w.b.length - 1) + 420 : at + 130;
      wait(land, () => {
        const c = at2(b); o.classList.add('hit'); u.classList.add('hit'); if (box.animate) box.animate([0, 1, -.8, .5, -.25, 0].map((v, k) => ({ transform: `translate(${v * 12}px,${(k % 2 ? -1 : 1) * v * 7}px)` })), { duration: 380, easing: 'ease-out' }); flash(w.good ? '#fff' : w.flat ? '#fff' : RED, w.good ? .32 : .22); if (navigator.vibrate) navigator.vibrate(w.good ? [30, 40, 60] : 70);
        if (w.flat) return ring(c, 260, WH, 14); if (w.good) { glow(c, 420, scene === 'song' || scene === 'year' ? '#ff6fa8' : Y); sparks(c, 70, 1250, [Y, WH, GR]); if (scene === 'song' || scene === 'year') notes(c, 22); else times(40, () => conf(c.x + R(-.4, .4) * c.w, c.y, R(-2.7, -.4), R(320, 900))); }
        else { ring(c, Math.max(W(), 420), RED, 26); KIND.bad(c); if (scene === 'plate') times(26, () => add({ k: 'smoke', x: c.x + R(-120, 120), y: c.y + R(-40, 80), vx: R(-60, 60), vy: R(-260, -80), dr: .98, s: R(50, 110), c: '#6b2f28', life: R(.8, 1.5) })); }
      }); me.end = land + 950;
    });
    wait(me.end, cut); document.body.append(o, u); root.classList.add('fxst'); return me.end;
  }
  /* ---------- 短過場：都不擋操作，1 秒內結束 ---------- */
  const clear = () => { const a = document.querySelectorAll('.fxs,.fxk,.fxg'); a.forEach(e => e.remove()); return a.length; };
  const gone = (e, t) => { document.body.append(e); setTimeout(() => e.remove(), t); return e; };
  function slash(t, c) { // 一道斜帶帶著字掃過：開始投票、換你說話
    const o = mk('div', 'fxs'), b = mk('b', '', t); o.setAttribute('aria-hidden', 'true'); if (c) o.style.setProperty('--c', c); b.style.fontSize = `min(${Math.floor(80 / Math.max(3, t.length))}vw,96px)`; o.append(mk('i'), b); gone(o, 1000);
    setTimeout(() => { const p = { x: W() / 2, y: H() * .42, w: W() }; sparks(p, 30, 900, [Y, WH]); }, 170);
  }
  function ghost(t, hot) { const o = mk('div', 'fxg' + (hot ? ' hot' : ''), t); o.setAttribute('aria-hidden', 'true'); gone(o, 900); } // 內容後面的大字：第幾題、最後三秒
  function sky(k) { // 狼人殺：入夜月亮升起，天亮太陽推開夜色
    const o = mk('div', 'fxk ' + k); o.setAttribute('aria-hidden', 'true'); o.append(mk('i', 'orb'), mk('i', 'hill')); gone(o, 1500);
    if (k === 'day') setTimeout(() => { const p = { x: W() / 2, y: H() * .5, w: 60 }; glow(p, 420, Y); sparks(p, 34, 760, [Y, WH, '#ff9d3f']); }, 520);
  }
  const at2 = e => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width }; };
  // 換遊戲：遊戲名稱蓋住畫面，下一款準備好就掃開
  let veil = null, veilAt = 0;
  function curtain(t) { if (veil) veil.remove(); cut(); veil = el('fxcut'); veil.className = 'hold'; const w = mk('b', '', t); w.style.fontSize = `min(${Math.floor(82 / t.length)}vw,150px)`; veil.append(mk('i'), mk('i'), w); document.body.append(veil); veilAt = performance.now(); const v = veil; setTimeout(() => { if (veil === v) lift(); }, 6000); }
  function lift() { const v = veil; if (!v) return; veil = null; setTimeout(() => { v.classList.add('go'); setTimeout(() => v.remove(), 420); }, Math.max(0, 620 - (performance.now() - veilAt))); }

  /* ---------- 舞台燈光：低解析度、每秒最多 30 格，跟不上就關掉 ---------- */
  let id = location.pathname.split('/').filter(Boolean).pop() || ''; const rgb = c => [1, 3, 5].map(i => parseInt(c.substr(i, 2), 16) / 255);
  // a、b 兩種燈色；beam 光束、star 星星、bok 燈籠光點、ray 放射光、eq 跳動的音量條、fly 漂浮物的濃度、kind 漂浮物（0 牌、1 金幣、2 星芒、3 爆炸星）
  const MOOD = { quiz: { a: Y, b: BL }, song: { a: Y, b: '#ff6fa8', beam: 1.25, kind: 1 }, year: { a: Y, b: '#ff6fa8', beam: 1.1, kind: 1 }, undercover: { a: Y, b: GR }, stare: { a: BL, b: '#ff6fa8', beam: .7, bok: .5, fly: 0 }, piano: { a: BL, b: '#ff6fa8', kind: 1 }, werewolf: { a: Y, b: BL, kind: 2 }, banquet: { a: '#ff9d3f', b: RED, bok: 1, beam: .6, fly: .4, kind: 2 }, bluff: { a: BL, b: GR, bok: .7 }, taboo: { a: RED, b: BL, kind: 3 }, play: { a: Y, b: BL, kind: 2 } };
  const mood = g => ({ a: Y, b: BL, beam: 1, star: 0, bok: 0, ray: 0, eq: 0, fly: 1, kind: 0, ...MOOD[g] }); let base = mood(id), want = base, light = null;
  const game = g => { id = g === 'hall' ? 'play' : g; base = mood(id); was = big = ''; names = null; }; // 換遊戲沒換頁
  function lights() {
    const c = el('fxl', 'canvas'), gl = c.getContext('webgl', { alpha: true, antialias: false, depth: false, powerPreference: 'low-power' }); if (!gl) return null;
    const hp = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT); if (!hp || !hp.precision) return null;
    const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(pr, x); }, pr = gl.createProgram();
    sh(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}');
    sh(gl.FRAGMENT_SHADER, `precision highp float;uniform vec2 r;uniform float t,beam,star,bok,ray,eq,fly,kind;uniform vec3 a,b;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float lamp(vec2 p,vec2 o,float g,float w){vec2 d=p-o;float x=atan(d.x,-d.y)-g,l=length(d);return (exp(-x*x/w)+.35*exp(-x*x/(w*.12)))*exp(-l*1.05);}
void main(){float s=min(r.x,r.y*.75);vec2 p=(gl_FragCoord.xy-vec2(r.x*.5,0.))/s;float T=r.y/s,X=r.x/s*.5;vec3 c=vec3(0.);
float z=.62+.6*n(p*3.+vec2(t*.12,-t*.2));
c+=beam*z*(a*lamp(p,vec2(-X-.05,T+.12),.55+.22*sin(t*.5),.012)+b*lamp(p,vec2(X+.05,T+.12),-.55+.22*sin(t*.43+2.),.012)+mix(a,b,.5)*.6*lamp(p,vec2(0.,T+.2),.3*sin(t*.31+1.),.02));
if(star>.01){vec2 g=p*13.,i=floor(g);float k=h(i);vec2 o=vec2(h(i+3.),h(i+7.))*.6+.2;c+=star*step(.72,k)*vec3(.8,.88,1.)*smoothstep(.13,0.,length(fract(g)-o))*(.45+.55*sin(t*(1.+k*2.)+k*40.));c+=star*.35*vec3(.35,.45,1.)*n(vec2(p.x*2.+t*.08,p.y*4.))*smoothstep(.7,0.,p.y);}
if(bok>.01)for(int j=0;j<9;j++){float f=float(j),k=h(vec2(f,f*3.1)),y=fract(k*7.+t*(.018+.02*k));vec2 o=vec2((h(vec2(f,2.))-.5)*2.*X+.06*sin(t*.4+f),y*(T+.3)-.15);float d=length(p-o),w=.035+.06*k;c+=bok*mix(a,b,k)*(.34*smoothstep(w,w*.8,d)+.22*exp(-d*d/(w*w*3.)))*sin(y*3.14);}
if(ray>.01){vec2 d=p-vec2(0.,T*.8);float g=atan(d.y,d.x),l=length(d);c+=ray*mix(a,b,.5+.5*sin(g*3.+t*.3))*(pow(.5+.5*cos(g*14.+t*.55),2.5)*exp(-l*.95)+.5*exp(-l*l*7.));}
if(star>.01){float k=floor(t/5.),q=fract(t/5.)*4.;vec2 o=vec2((h(vec2(k,1.))-.3)*X,T*(.75+.2*h(vec2(k,2.)))),d=p-o-vec2(-.7,-.32)*q*.9;vec2 e=normalize(vec2(.7,.32));float l=dot(d,e),w=abs(dot(d,vec2(-e.y,e.x)));c+=star*step(q,1.)*vec3(1.,.95,.8)*1.5*smoothstep(.007,0.,w)*step(0.,l)*exp(-l*8.);}
if(fly>.01)for(int j=0;j<9;j++){float f=float(j),k=h(vec2(f,f*1.7+2.)),y=fract(k*5.+t*(.022+.022*k)),z=.032+.045*h(vec2(f,8.));vec2 d=p-vec2((h(vec2(f,4.))-.5)*2.1*X+.05*sin(t*.6+f*2.),y*(T+.3)-.15);float a1=t*(k-.5)*1.4+f,s1=sin(a1),c1=cos(a1);d=vec2(c1*d.x-s1*d.y,s1*d.x+c1*d.y);float g=1.,flip=.25+.75*abs(cos(t*(.8+k)+f));
if(kind<.5)g=max(abs(d.x)/flip-z,abs(d.y)-z*.68);else if(kind<1.5)g=length(vec2(d.x/flip,d.y))-z*.8;else if(kind<2.5)g=(sqrt(abs(d.x))+sqrt(abs(d.y)))*sqrt(z)-z;else g=length(d)-z*(.72+.28*cos(atan(d.y,d.x)*9.));
c+=fly*mix(a,b,step(.5,fract(k*13.)))*sin(y*3.14)*(.34*smoothstep(.02,-.03,g)+.1*smoothstep(.012,0.,abs(g)));}
if(eq>.01){float n1=22.,q=(p.x/X*.5+.5)*n1,i=floor(q),e=(.06+.2*n(vec2(i*1.7,t*3.2)))*(.55+.45*sin(i*.9+t*1.5));c+=eq*mix(a,b,i/n1)*.75*smoothstep(.1,.2,fract(q))*smoothstep(.9,.8,fract(q))*smoothstep(e,e-.02,p.y)*(.35+p.y*3.);}
c*=.46;c+=(h(gl_FragCoord.xy+fract(t))-.5)/170.;c=max(c,0.);gl_FragColor=vec4(c,clamp(max(c.r,max(c.g,c.b)),0.,1.));}`);
    gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null; gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'p'); const lp = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(lp); gl.vertexAttribPointer(lp, 2, gl.FLOAT, false, 0, 0);
    const u = {}; ['r', 't', 'beam', 'star', 'bok', 'ray', 'eq', 'fly', 'kind', 'a', 'b'].forEach(k => u[k] = gl.getUniformLocation(pr, k));
    let sc = .45, off = 0, prev = 0, drawn = 0, sum = 0, cnt = 0, on = 0; const cur = { beam: 0, star: 0, bok: 0, ray: 0, eq: 0, fly: 0, a: rgb(base.a), b: rgb(base.b) };
    const fit = () => { c.width = Math.max(1, Math.min(620, W() * sc)); c.height = Math.max(1, c.width * H() / W()); gl.viewport(0, 0, c.width, c.height); };
    const stop = () => { off = 1; c.remove(); };
    function f(now) {
      on = 0; if (off) return; if (document.hidden) { prev = 0; return; } on = 1; requestAnimationFrame(f); if (act) { prev = 0; return; } // 看不到的時候不畫
      if (prev && !run) { sum += Math.min(now - prev, 250); if (++cnt === 60) { if (sum / 60 > 40) { if (sc < .3) return stop(); sc *= .5; fit(); } sum = cnt = 0; } } prev = now;
      if (now - drawn < (want.slow || now - fresh > 15000 ? 62 : 31)) return; const k = Math.min(1, (now - drawn) / 700); drawn = now;
      for (const x of ['beam', 'star', 'bok', 'ray', 'eq', 'fly']) { cur[x] += (want[x] - cur[x]) * k; gl.uniform1f(u[x], cur[x]); }
      for (const x of ['a', 'b']) { const w = rgb(want[x]); cur[x] = cur[x].map((v, i) => v + (w[i] - v) * k); gl.uniform3fv(u[x], cur[x]); }
      gl.uniform1f(u.kind, base.kind); gl.uniform2f(u.r, c.width, c.height); gl.uniform1f(u.t, now / 1000 % 3600); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    const go = () => { if (!on && !off) { on = 1; prev = 0; requestAnimationFrame(f); } };
    addEventListener('resize', fit); document.addEventListener('visibilitychange', go); c.addEventListener('webglcontextlost', stop); fit(); go(); return c;
  }

  /* ---------- 換畫面時演什麼 ---------- */
  let fresh = 0; // 上次換畫面的時間；停久了燈光就放慢，省電
  let was = '', big = '', timers = [], names = null, ob = null;
  const later = (t, f) => timers.push(setTimeout(() => { try { f(); } catch (e) { console.warn('fx', e); } }, t));
  function people(ul) { // 有人進房：名字冒出火花
    const read = () => [...ul.children].map(li => li.textContent.replace('（你）', '')), look = first => {
      const now = read(), old = names; names = new Set(now); if (first && !old) return; let n = 0;
      [...ul.children].forEach((li, i) => { if (old && !old.has(now[i]) && n++ < 4 && li.animate) { li.animate([{ transform: 'scale(.3)', opacity: 0 }, { transform: 'scale(1.18)', opacity: 1, offset: .6 }, { transform: 'none' }], { duration: 460, easing: 'ease-out' }); boom(li, 'join'); } });
    };
    ob = new MutationObserver(() => look()); ob.observe(ul, { childList: true }); look(true);
  }
  function show(m, key) {
    try {
      const ph = (String(key).match(/^[a-z]+/) || [''])[0], $ = s => m.querySelector(s), $$ = s => [...m.querySelectorAll(s)], from = was; was = ph;
      fresh = performance.now(); timers.forEach(clearTimeout); timers = []; cut(); clear(); if (veil && ph !== 'wait') lift(); if (ob) { ob.disconnect(); ob = null; } if (ph !== 'lobby') names = null;
      m.classList.toggle('fxwin', !!$('.win'));
      const night = document.body.dataset.ph === 'night', win = $('.win'), lost = win && /你輸了/.test(win.textContent);
      want = win ? { ...base, beam: lost ? .5 : 1, bok: 0, ray: lost ? .35 : 1.25, fly: .5, a: lost ? BL : Y, b: lost ? BL : base.b === BL ? RED : base.b } : night ? { ...base, a: '#7f8cff', b: '#5b6bff', beam: .45, star: 1, fly: 0 } : ph === 'shoot' ? { ...base, a: RED, b: RED } : (id === 'song' || id === 'year') && /^(play|buzz|sing|me|name)/.test(ph) ? { ...base, eq: 1, fly: .5 } : $('.hero') ? { ...base, slow: 1 } : base; // 首頁燈光大半被主視覺蓋住，省著畫
      if (window.Live) Live.on($('.hero')); idle(m, win && !lost);
      const opened = from === 'lobby' && /^(see|night|role|talk|play|load|q|check|pick)$/.test(ph), first = key !== big;
      if (ph === 'night' && from !== 'night') sky('night'); else if (id === 'werewolf' && ph === 'day' && from === 'night' && !$('.res')) sky('day');
      if (ph === 'vote' && from !== 'vote' && from) { const t = ($('h1') || {}).textContent || ''; slash(t && t.length < 9 ? t : '投票'); }
      if (id === 'banquet' && from === 'vote' && (ph === 'cook' || ph === 'pick')) stage('gate', [{ b: ph === 'cook' ? '通過' : '否決', good: ph === 'cook' }]);
      if ($('div.now.me')) { if (first && !opened) slash('換你', Y); if (navigator.vibrate) navigator.vibrate([25, 40, 25]); }
      const nth = $('.top') && $('.top').textContent.match(/第 (\d+) [\/首題]/); if (nth && /^(q|load)$/.test(ph)) ghost(nth[1]);
      watch($, ph);
      if (from === 'lobby' && /^(see|night|role|talk|play|load)$/.test(ph)) opening();
      const ul = ph === 'lobby' && $('.ppl'); if (ul) people(ul);
      const again = key === big; if (win || $('.res,.plate,.who .real')) big = key; m.classList.toggle('fxold', again); if (again) return; // 看完戰績回來不重播
      if (win) return finale(win, lost, $$('.rk>li,.rank>li'));
      // 揭曉：先停一拍，再砸下答案
      const say = $$('.res').filter(r => r.querySelectorAll(':scope>b').length > 1), plate = $('.plate'), real = $('.who .real'), top = $('.res');
      const words = r => [...r.querySelectorAll(':scope>b')].map(x => x.textContent);
      if (say.length) stage(id === 'werewolf' && from === 'night' ? 'claw dawn' : SCENE[id] || 'spot', say.map(r => { const [a, b] = words(r); return { a, b, good: r.classList.contains('good'), flat: b === '平手' }; }));
      else if (top) {
        const good = top.classList.contains('good'), n = top.querySelector('.num'), yr = top.querySelector('.big'), b = top.querySelector('b'); if (!b) return;
        if (yr) stage('year', [{ a: b.textContent, b: yr.textContent, good }], /^\d+$/.test(yr.textContent));
        else if (n || good) { const end = stage(SCENE[id] || 'spot', [{ b: b.textContent, good, n: n && /[1-9]/.test(n.textContent) ? n.textContent : '' }]); if (good && n) count(n, end - 100); } else later(200, () => { boom(top, 'slam'); });
      }
      if (id === 'stare' && ph === 'score') { const f = $('.stat .num'); if (f) { big = key; const n = +f.textContent, ok = $('.stat .yes .num'); count(f, stage('eye', [{ a: '定力', b: f.textContent, good: n >= 60, n: ok ? '總和 ' + ok.textContent : '' }]) - 100); } }
      if (plate) { const ok = plate.classList.contains('ok'), d = $$('.dishes .ok,.dishes .ko').pop(), [w, n] = [...plate.children].map(x => x.textContent); if (d) d.classList.add('fxlate'); m.style.setProperty('--end', stage('plate', [{ b: w, n: /\d/.test(n) ? n : '', good: ok }]) + 'ms'); if (ok) later(700, () => boom(null, 'steam')); }
      if (real) count($('.gain .num'), stage('stamp', [{ a: '說真話的是', b: real.querySelector('b').textContent, good: 1 }]));
      const hit = $('ol.rank'); if (hit && !win) $$('ol.rank .num').forEach((e, i) => { if (i < 12) count(e, 200 + i * 60); });
    } catch (e) { console.warn('fx', e); }
  }
  // 畫面停著的時候也有東西在動：輪到的人冒火花、贏了持續飄彩帶、好菜冒煙。切走或換畫面就停
  let eyeOb = null;
  function watch($, ph) { // 數字變了就跳一下：幾個人投了、最後三秒
    if (eyeOb) { eyeOb.disconnect(); eyeOb = null; } const st = $('.st'), ck = $('.clk'); if (!st && !ck || !/^(vote|q|see|play|name|night)$/.test(ph)) return; let s0 = st && st.textContent, c0 = '';
    eyeOb = new MutationObserver(() => {
      if (st && st.textContent !== s0) { s0 = st.textContent; if (st.animate) st.animate([{ transform: 'scale(1.14)', color: Y }, { transform: 'none' }], { duration: 320, easing: 'ease-out' }); }
      if (ck && ph === 'q' && ck.textContent !== c0) { c0 = ck.textContent; if (/^[123]$/.test(c0)) ghost(c0, 1); }
    }); if (st) eyeOb.observe(st, { childList: true, characterData: true, subtree: true }); if (ck) eyeOb.observe(ck, { childList: true, characterData: true, subtree: true });
  }
  const SCENE = { undercover: 'spot', werewolf: 'claw', quiz: 'rays', song: 'song', year: 'year' };
  let still = 0;
  function idle(m, won) {
    clearInterval(still); let n = 0;
    if (won || m.querySelector('.plate.ok,div.now')) still = setInterval(() => {
      if (document.hidden) return; if (++n > 90) return clearInterval(still);
      if (won) return n > 3 && times(7, () => { const x = R(0, W()); add({ k: 'conf', x, y: -12, vx: R(-30, 30), vy: R(40, 110), dr: .99, gv: 60, r: R(0, 6), vr: R(-3, 3), f: R(0, 6), vf: R(3, 8), s: R(6, 11), z: R(.4, .8), c: one(PARTY), life: R(5, 8), fade: 4 }); });
      const p = m.querySelector('.plate.ok'), me = m.querySelector('div.now.me'); if (p && n > 1 && n < 14) { const o = at(p); times(3, () => add({ k: 'smoke', x: o.x + R(-.3, .3) * o.w, y: o.y - o.w * .3, vx: R(-14, 14), vy: R(-80, -40), dr: .99, s: R(26, 46), c: '#e6f4f0', life: R(1.2, 2) })); }
      if (me) { const r = me.getBoundingClientRect(); times(5, () => add({ k: 'spark', x: r.left + R(0, 1) * r.width, y: r.top + 4, vx: R(-30, 30), vy: R(-190, -80), dr: .98, gv: 60, s: R(1.5, 3), c: one([Y, WH]), life: R(.6, 1.1) })); }
    }, 1000);
  }
  function finale(win, lost, rows) { // 先整個畫面宣布誰贏，再回到結果頁放煙火，名次由後往前出場
    const nm = win.querySelector('.nm') || win.querySelector('h1'), p = win.querySelector('p'), num = win.querySelector('.num'); if (!nm) return;
    const end = stage('rays', [{ a: p && p !== num && p.compareDocumentPosition(nm) & 4 ? p.textContent : '', b: nm.textContent, n: num ? num.textContent : '', good: !lost }]);
    rows.forEach((r, i) => r.style.setProperty('--d', Math.min(end + (rows.length - 1 - i) * 90, end + 1400) + 'ms')); count(num, end); if (lost) return;
    later(700, () => { cannon(90); if (navigator.vibrate) navigator.vibrate([40, 40, 90]); }); later(end + 60, () => { boom(nm, 'gold'); cannon(90); });
    [350, 800, 1200, 1850, 2350, 2950].forEach((t, i) => later(end + t, () => fire(W() * (i % 2 ? R(.6, .88) : R(.12, .4)), H() * R(.3, .62), PARTY[i % 4], 0)));
    later(end + 1600, () => cannon(60));
  }
  let skip = 0; addEventListener('pointerdown', () => { if (act) { cut(); skip = performance.now(); } else if (document.querySelector('.fxk')) { clear(); skip = performance.now(); } }, { capture: true, passive: true });
  addEventListener('click', e => { if (e.isTrusted && performance.now() - skip < 350) { skip = 0; e.stopPropagation(); e.preventDefault(); } }, true); // 跳過的那一下不能誤按到底下的按鈕
  addEventListener('pointerdown', e => { const b = e.target.closest && e.target.closest('button'); if (b && !b.disabled && !b.matches('.peek,.buzz,.lnk')) boom({ x: e.clientX, y: e.clientY }, 'tap'); }, { passive: true });
  addEventListener('pointerdown', e => { const b = e.target.closest && e.target.closest('.peek'); if (b) { const o = at(b); ring(o, o.w * .62, WH, 5); if (navigator.vibrate) navigator.vibrate(12); } }, { passive: true }); // 看牌：每個人看起來都一樣
  addEventListener('resize', () => { if (run) size(); });
  try { light = lights(); } catch (e) {} if (light) document.body.prepend(light); document.body.append(hot, fl, cv);
  window.Fx = { show, game, curtain, boom: (o, k) => { try { boom(o, k); } catch (e) {} }, shake, flash };
})();
