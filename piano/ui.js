// 停不下手：畫面。piano() 是點一塊彈一個音的鋼琴曲，pop() 是跟著 YouTube 原唱的節奏
(function () {
  const $ = document.getElementById('app'), cv = document.getElementById('cv'), g = cv.getContext('2d'), tv = document.getElementById('tv'), { TUNES, POP, chart, lane, Clock, Grid } = Piano;
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem('hnct-piano-' + k)) ?? d; } catch (e) { return d; } }, save = (k, v) => { try { localStorage.setItem('hnct-piano-' + k, JSON.stringify(v)); } catch (e) {} };
  const h = (tag, a, ...kids) => { const [t, ...c] = tag.split('.'), e = document.createElement(t); if (c.length) e.className = c.join(' '); for (const k in a || {}) k.startsWith('on') ? e.addEventListener(k.slice(2), a[k]) : e.setAttribute(k, a[k]); e.append(...kids.flat(2).filter(x => x != null && x !== false)); return e; };
  const Y = '#ffd23f', DK = '#04201f', GR = '#43dd9b', RED = '#ff7a66', INK = '#f3fbf8', FONT = '900 {}px -apple-system,"PingFang TC","Noto Sans TC","Microsoft JhengHei",system-ui,sans-serif';
  let W = 0, H = 0, game = null, sparks = [], raf = 0;

  function screen(key, kids, bar) { $.hidden = false; $.className = bar ? 'bar' : ''; $.replaceChildren(...kids, ...(bar ? [h('div.hb', null, bar)] : [])); scrollTo(0, 0); Back.up(); if (window.Fx) Fx.show($, key); }
  function stop() { cancelAnimationFrame(raf); if (game && game.off) game.off(); game = null; cv.hidden = true; tv.className = ''; }
  function home() {
    stop(); const best = load('best', {}), row = (s, go, r) => h('li', null, h('button', { type: 'button', onclick: go }, h('b', null, s.t, s.a && h('small', null, s.a)), r != null && h('span.num', null, r)));
    screen('home', [h('h1.logo.menu', null, '停不', h('b', null, '下手'), h('small', null, '鋼琴塊')),
      h('h2', null, '鋼琴'), h('ul.tunes', null, TUNES.map(s => row(s, () => piano(s), best[s.id]))),
      h('h2', null, '原唱'), h('ul.tunes', null, POP.map(s => row(s, () => pop(s), best[s.id] && best[s.id] + '%')))]);
  }
  Back.on(() => game || $.dataset.at === 'end' ? { go: () => { $.dataset.at = ''; home(); } } : { go: Back.home }, () => '');

  /* ---------- 畫布 ---------- */
  function size() {
    const top = tv.className ? tv.offsetHeight : 0, d = Math.min(devicePixelRatio || 1, 2); W = Math.min(innerWidth, 520); H = innerHeight - top;
    Object.assign(cv.style, { width: W + 'px', height: H + 'px', top: top + 'px' }); cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0);
  }
  addEventListener('resize', () => game && size());
  const text = (s, x, y, px, c) => { g.font = FONT.replace('{}', px); g.fillStyle = c; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y); };
  function tile(l, y, ht, c, a = 1) { const w = W / 4; g.globalAlpha = a; g.fillStyle = c; g.beginPath(); if (g.roundRect) g.roundRect(l * w + 3, y + 2, w - 6, ht - 4, 14); else g.rect(l * w + 3, y + 2, w - 6, ht - 4); g.fill(); g.globalAlpha = 1; }
  function lanes(now) { g.clearRect(0, 0, W, H); for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#0a3338' : '#0c3b40'; g.fillRect(i * W / 4, 0, W / 4, H); } }
  const spark = (l, y, c) => { for (let i = 0; i < 9; i++) { const a = Math.random() * 6.3, v = 90 + Math.random() * 230; sparks.push({ x: (l + .5) * W / 4, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, t: 0, c }); } sparks.push({ ring: 1, x: (l + .5) * W / 4, y, t: 0, c }); if (sparks.length > 160) sparks.splice(0, sparks.length - 160); };
  function drawSparks(dt) {
    sparks = sparks.filter(s => (s.t += dt) < .45);
    for (const s of sparks) { const k = s.t / .45; g.globalAlpha = 1 - k; if (s.ring) { g.strokeStyle = s.c; g.lineWidth = 6 * (1 - k); g.beginPath(); g.arc(s.x, s.y, 20 + k * 60, 0, 7); g.stroke(); } else { s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 500 * dt; g.fillStyle = s.c; g.beginPath(); g.arc(s.x, s.y, 5 * (1 - k), 0, 7); g.fill(); } } g.globalAlpha = 1;
  }
  function start(o) {
    game = o; $.hidden = true; $.dataset.at = ''; sparks = []; cv.hidden = false; size(); Back.up(); let last = 0;
    const loop = t => { if (game !== o) return; const dt = last ? Math.min((t - last) / 1000, .05) : 0; last = t; o.frame(dt, performance.now() / 1000); drawSparks(dt); if (game === o) raf = requestAnimationFrame(loop); }; raf = requestAnimationFrame(loop);
  }
  cv.addEventListener('pointerdown', e => { e.preventDefault(); if (game) { const r = cv.getBoundingClientRect(); game.tap(Math.max(0, Math.min(3, Math.floor((e.clientX - r.left) / r.width * 4))), e); } });
  cv.addEventListener('contextmenu', e => e.preventDefault()); cv.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
  addEventListener('keydown', e => { const l = 'dfjk'.indexOf(e.key.toLowerCase()); if (game && l >= 0 && e.key && !e.repeat) game.tap(l, e); });
  // 手指碰到螢幕的時間，不是程式處理到的時間；有些瀏覽器的時間戳基準不同，差太多就不用
  const when = e => { const n = performance.now(), t = e.timeStamp; return (t > 0 && t <= n && n - t < 200 ? t : n) / 1000; };

  function end(s, big, lines, again) {
    const best = load('best', {}), v = parseInt(big), old = best[s.id] || 0, rec = v > old; if (rec) { best[s.id] = v; save('best', best); }
    stop(); $.dataset.at = 'end';
    screen('end', [h('div.home', null, h('div.win', null, h('p.mut', null, s.t), h('div.nm.num', null, big), h('p.' + (rec ? 'rec1' : 'mut'), null, rec ? '新紀錄' : '最高 ' + old + (/%/.test(big) ? '%' : ''))), lines)], [h('button.btn.b2', { type: 'button', onclick: home }, '換歌'), h('button.btn', { type: 'button', onclick: again }, '再來一次')]);
  }

  /* ---------- 鋼琴曲：音是玩家點出來的，所以一定對得上 ---------- */
  function piano(s) {
    Sound.on(); const { notes, beats } = chart(s); Sound.prepare([...new Set(notes.flatMap(n => n.n))]);
    const q = []; let lap = 0, k = 0, last = -1, pos = 0, on = false, score = 0, dead = 0, hitL = -1, hitT = 0, wrong = -1;
    const more = () => { const n = notes[k]; last = lane(last); q.push({ ...n, b: n.b + lap * beats, l: last }); if (++k === notes.length) { k = 0; lap++; } };
    const unit = () => H * .23, Yb = n => H * .76 - (n.b - pos) * unit();
    function die(n) { dead = .8; Sound.bad(); if (navigator.vibrate) navigator.vibrate([60, 40, 90]); if (n) n.bad = 1; }
    start({
      get next() { return q.find(n => !n.hit); }, get score() { return score; }, get seen() { const n = q.find(x => !x.hit); return !!n && Yb(n) > H * .15; },
      tap(l, e) {
        if (dead) return; const n = q.find(x => !x.hit), t = when(e); if (!n || Yb(n) < 0) return; // 還沒出現的不算
        if (l !== n.l) { if (!on || l === hitL && t - hitT < .12) return; wrong = l; return die(); }
        n.n.forEach((p, i) => Sound.play(p, i ? .38 : n.soft ? .5 : 1)); on = true; n.hit = 1; hitL = l; hitT = t; score++; spark(l, Math.min(Yb(n), H) - n.len * unit() / 2, n.soft ? GR : Y); if (navigator.vibrate) navigator.vibrate(8);
      },
      frame(dt) {
        const u = unit(); if (on && !dead) pos += dt * s.bpm / 60 * (1 + .16 * pos / beats);
        while (!q.length || q[q.length - 1].b < pos + 6) more(); while (q[0].hit && Yb(q[0]) - u * 2 > H) q.shift();
        lanes(); if (wrong >= 0) tile(wrong, 0, H, RED, .45);
        for (const n of q) { const y = Yb(n), ht = n.len * u; if (y < 0) break; tile(n.l, y - ht, ht, n.bad ? RED : n.soft ? GR : Y, n.hit ? .13 : 1); if (!on && n === q[0]) text('開始', (n.l + .5) * W / 4, y - ht / 2, Math.min(28, W / 15), DK); }
        if (on) text(score, W / 2, 46, 48, INK);
        const n = q.find(x => !x.hit); if (on && !dead && n && Yb(n) - n.len * u > H) { pos -= n.len * .9; die(n); }
        if (dead && (dead -= dt) <= 0) { end(s, String(score), null, () => piano(s)); }
      }
    });
  }

  /* ---------- 原唱：先跟著拍子點，對上以後黑塊才落下 ---------- */
  let ready = null, yt = null, onErr = null;
  const boot = () => ready = ready || new Promise((ok, no) => {
    window.onYouTubeIframeAPIReady = () => { yt = new YT.Player('yt', { width: '100%', height: '100%', playerVars: { playsinline: 1, controls: 0, disablekb: 1, rel: 0, fs: 0, iv_load_policy: 3, origin: location.origin }, events: { onReady: () => ok(), onError: () => onErr && onErr() } }); };
    const x = document.createElement('script'); x.src = 'https://www.youtube.com/iframe_api'; x.onerror = () => { ready = null; no(); }; document.head.append(x);
  });
  function pop(s) {
    const key = 'grid-' + s.id, old = load(key, null), ck = new Clock(), gr = new Grid(old), q = []; const seen = []; let vi = 0, i0 = 0, last = -1, live = !!old, hits = 0, all = 0, combo = 0, sum = 0, run = false, msg = '', pulse = 0, done = false, t0 = performance.now(), gone = 0;
    tv.className = 'on'; onErr = () => { if (++vi < s.v.length) yt.loadVideoById(s.v[vi]); else msg = '影片打不開'; };
    // 最近 16 塊大多沒中：拍子對錯了（換影片、換喇叭），重新跟一次
    const mark = ok => { all++; seen.push(ok); if (seen.length > 16) seen.shift(); if (seen.length === 16 && seen.filter(Boolean).length < 6) { live = false; seen.length = q.length = 0; i0 = 0; gr.x = []; } };
    const err = [], finish = () => {
      if (done) return; done = true; if (gr.p && all > 20) save(key, { p: gr.p, o: gr.o, i: Math.max(0, first) }); const d = err.length ? Math.round(sum / err.length * 1000) : 0;
      end(s, (all ? Math.round(hits / all * 100) : 0) + '%', h('div.stat', null, h('div', null, h('b.num', null, d), h('span', null, '平均差（毫秒）')), h('div', null, h('b.num', null, Math.round(60 / (gr.p || 1))), h('span', null, '每分鐘拍數'))), () => pop(s));
    };
    let first = old ? old.i : 0; const line = () => H * .8, V = () => H * .42; // 每秒落下的距離
    const me = {
      off() { onErr = null; if (yt && yt.pauseVideo) yt.pauseVideo(); }, get grid() { return gr; }, get clock() { return ck; }, get live() { return live; }, get stats() { return { hits, all, avg: err.length ? sum / err.length : null, last: err.slice(-40) }; }, get next() { return q.find(n => !n.hit && !n.miss); },
      tap(l, e) {
        if (!run || !ck.ready()) return; const t = ck.at(when(e)); pulse = 1;
        if (!live) { gr.tap(t); if (gr.locked()) { live = true; first = gr.x[0][0]; i0 = Math.ceil((t + 1.4 - gr.o) / gr.p); } return; }
        const win = Math.min(.2, gr.p * .42), n = q.find(x => !x.hit && !x.miss && Math.abs(gr.time(x.i) - t) < win); if (!n) return;
        if (n.l !== l) { n.miss = 1; combo = 0; return mark(0); }
        const d = t - gr.time(n.i); n.hit = 1; hits++; mark(1); combo++; sum += Math.abs(d); err.push(d); gr.hit(n.i, t); spark(l, line(), Math.abs(d) < .06 ? Y : GR); if (navigator.vibrate) navigator.vibrate(8);
      },
      frame(dt, now) {
        lanes(); const st = yt && yt.getPlayerState ? yt.getPlayerState() : -1, was = run; run = st === 1;
        if (run) { ck.see(yt.getCurrentTime(), now); } else if (was) ck.reset();
        if (run && live && !i0 && ck.ready()) i0 = Math.max(first, Math.ceil((ck.at(now) + 1.4 - gr.o) / gr.p));
        if (st === 0 && now * 1000 - t0 > 5000) return finish();
        if (msg || !run || !ck.ready()) return text(msg || (st === 2 || now * 1000 - t0 > 6000 ? '點影片播放' : '載入中'), W / 2, H / 2, 26, INK);
        const t = ck.at(now); pulse = Math.max(0, pulse - dt * 5);
        if (!live) {
          const n = Math.min(16, gr.x.length); g.fillStyle = Y; g.globalAlpha = .12 + pulse * .4; g.beginPath(); g.arc(W / 2, H * .5, Math.min(W, H) * (.3 + pulse * .05), 0, 7); g.fill(); g.globalAlpha = 1;
          g.strokeStyle = Y; g.lineWidth = 10; g.lineCap = 'round'; g.beginPath(); g.arc(W / 2, H * .5, Math.min(W, H) * .34, -1.57, -1.57 + 6.283 * n / 16); if (n) g.stroke(); return text('跟著拍子點', W / 2, H * .5, 28, INK);
        }
        while (!q.length || gr.time(q[q.length - 1].i) < t + 3) { last = lane(last); q.push({ i: i0++, l: last }); }
        g.fillStyle = INK; g.globalAlpha = .5; g.fillRect(0, line() - 2, W, 4); g.globalAlpha = 1; const ht = Math.min(H * .16, gr.p * V() * .86);
        for (const n of q) { const y = line() + (t - gr.time(n.i)) * V(); if (!n.hit && !n.miss && t - gr.time(n.i) > Math.min(.2, gr.p * .42)) { n.miss = 1; combo = 0; mark(0); if (!live) return; } if (y < -ht) break; if (!n.hit) tile(n.l, y - ht / 2, ht, n.miss ? RED : Y, n.miss ? .3 : 1); }
        while (q.length && line() + (t - gr.time(q[0].i)) * V() - ht > H) q.shift();
        if (combo > 2) text(combo, W / 2, 40, 44, INK);
      }
    };
    start(me); boot().then(() => { if (game === me) yt.loadVideoById(s.v[0]); }, () => { msg = '連不上 YouTube'; });
  }
  window.PianoTest = { get game() { return game; } };
  home();
})();
