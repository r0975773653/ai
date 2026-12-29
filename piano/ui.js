// 停不下手：畫面。piano() 是點一塊彈一個音的鋼琴曲，pop() 是跟著 YouTube 原唱的節奏
(function () {
  const $ = document.getElementById('app'), cv = document.getElementById('cv'), g = cv.getContext('2d'), tv = document.getElementById('tv'), { TUNES, POP, chart, beatmap, lane, Clock } = Piano;
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem('hnct-piano-' + k)) ?? d; } catch (e) { return d; } }, save = (k, v) => { try { localStorage.setItem('hnct-piano-' + k, JSON.stringify(v)); } catch (e) {} };
  const h = (tag, a, ...kids) => { const [t, ...c] = tag.split('.'), e = document.createElement(t); if (c.length) e.className = c.join(' '); for (const k in a || {}) k.startsWith('on') ? e.addEventListener(k.slice(2), a[k]) : e.setAttribute(k, a[k]); e.append(...kids.flat(2).filter(x => x != null && x !== false)); return e; };
  const Y = '#ffd23f', DK = '#04201f', GR = '#43dd9b', RED = '#ff7a66', INK = '#f3fbf8', FONT = '900 {}px -apple-system,"PingFang TC","Noto Sans TC","Microsoft JhengHei",system-ui,sans-serif';
  let W = 0, H = 0, game = null, sparks = [], raf = 0;

  function screen(key, kids, bar) { $.hidden = false; $.className = bar ? 'bar' : ''; $.replaceChildren(...kids, ...(bar ? [h('div.hb', null, bar)] : [])); scrollTo(0, 0); Back.up(); if (window.Fx) Fx.show($, key); }
  function stop() { cancelAnimationFrame(raf); if (game && game.off) game.off(); game = null; cv.hidden = true; tv.className = ''; }
  function home() {
    stop(); const best = load('best', {}), row = (s, go, r) => h('li', null, h('button', { type: 'button', onclick: go }, h('b', null, s.t, s.a && h('small', null, s.a)), r != null && h('span.num', null, r)));
    screen('home', [h('h1.logo.menu', null, '停不', h('b', null, '下手'), h('small', null, '鋼琴塊')),
      h('h2', null, '原唱'), h('ul.tunes', null, POP.map(s => row(s, () => pop(s), best[s.id] && best[s.id] + '%'))),
      h('h2', null, '鋼琴'), h('ul.tunes', null, TUNES.map(s => row(s, () => piano(s), best[s.id])))]);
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

  // 每個人點擊的習慣早晚不同，用最近的誤差慢慢校正
  const Bias = (k = '', max = .12) => { let b = load('bias' + k, 0); return { of: t => t - b, learn(e) { b = Math.max(-max, Math.min(max, b + e * .1)); }, save() { save('bias' + k, b); } }; };

  /* ---------- 鋼琴曲：聲音事先排好在準確的時間，黑塊到線上剛好出聲；漏掉的音會被收掉，錯三次結束 ---------- */
  function piano(s) {
    Sound.on(); const { notes, beats } = chart(s); Sound.prepare([...new Set(notes.flatMap(n => n.n))]);
    const q = [], ck = new Clock(), bias = Bias(), A = s.bpm / 60, C = .16 / beats, time = b => Math.log(1 + C * b) / (A * C), beat = t => (Math.exp(A * C * t) - 1) / C; // 越彈越快
    let lap = 0, k = 0, last = -1, T0 = 0, on = false, score = 0, life = 3, dead = 0, red = null, glow = 0, t = 0, errs = [];
    const WIN = .2, line = () => H * .78, unit = () => H * .24;
    const more = () => { const n = notes[k], b = n.b + lap * beats; last = lane(last); q.push({ ...n, b, l: last, t: time(b) }); if (++k === notes.length) { k = 0; lap++; } };
    const cut = n => { if (n.v) n.v.forEach(f => f()); n.v = null; };
    const slip = l => { life--; red = { l, t: .3 }; if (navigator.vibrate) navigator.vibrate(60); if (life <= 0) { dead = .8; q.forEach(n => { if (!n.hit) cut(n); }); Sound.bad(); } };
    const good = (n, e) => { n.hit = 1; score++; glow = 1; errs.push(e); spark(n.l, line(), n.soft ? GR : Y); if (navigator.vibrate) navigator.vibrate(8); };
    more();
    start({
      off() { q.forEach(cut); bias.save(); }, get next() { return q.find(n => !n.hit && !n.miss); }, get score() { return score; }, get life() { return life; }, get errs() { return errs; }, get t() { return t; }, get notes() { return q; },
      tap(l, e) {
        if (dead) return;
        if (!on) { const n = q[0]; if (l !== n.l) return; on = true; T0 = Sound.now; n.v = n.n.map((p, i) => Sound.play(p, i ? .4 : 1)); return good(n, 0); }
        if (!ck.ready()) return; const at = bias.of(ck.at(when(e)) - T0 - Sound.lag), near = q.filter(n => !n.hit && !n.miss && Math.abs(n.t - at) < WIN), n = near.find(n => n.l === l);
        if (n) { bias.learn(at - n.t); return good(n, at - n.t); }
        if (near.length) { near[0].miss = 1; cut(near[0]); slip(l); }
      },
      frame(dt, now) {
        const u = unit(), Lt = line(); ck.see(Sound.now, now); t = on ? Math.max(0, ck.at(now) - T0 - Sound.lag) : 0; const pos = beat(t);
        while (q[q.length - 1].b < pos + 6) more(); while (q[0].b < pos - 2) q.shift();
        if (on && !dead) for (const n of q) { if (n.v === undefined && T0 + n.t < Sound.now + .25) n.v = n.n.map((p, i) => Sound.play(p, i ? .4 : n.soft ? .55 : 1, T0 + n.t)); if (!n.hit && !n.miss && bias.of(t) - n.t > WIN) { n.miss = 1; cut(n); slip(n.l); if (dead) break; } }
        lanes(); if (red && (red.t -= dt) > 0) tile(red.l, 0, H, RED, red.t);
        glow = Math.max(0, glow - dt * 5); g.fillStyle = Y; g.globalAlpha = .35 + glow * .6; g.fillRect(0, Lt - 2 - glow * 2, W, 4 + glow * 4); g.globalAlpha = 1;
        const ht = u * .46; for (const n of q) { const y = Lt - (n.b - pos) * u; if (y < -ht) break; if (n.hit && on) continue; tile(n.l, y - ht / 2, ht, n.miss ? RED : n.soft ? GR : Y, n.miss ? .35 : 1); if (!on && n === q[0]) text('開始', (n.l + .5) * W / 4, y, Math.min(28, W / 15), DK); }
        if (on) { text(score, W / 2, 46, 48, INK); for (let i = 0; i < 3; i++) { g.globalAlpha = i < life ? 1 : .2; g.fillStyle = RED; g.beginPath(); g.arc(W - 24 - i * 24, 34, 8, 0, 7); g.fill(); } g.globalAlpha = 1; }
        if (dead && (dead -= dt) <= 0) end(s, String(score), null, () => piano(s));
      }
    });
  }

  /* ---------- 原唱：拍子事先量好（game.js 的 POP），一開始播就有黑塊 ---------- */
  let ready = null, yt = null, onErr = null;
  const boot = () => ready = ready || new Promise((ok, no) => {
    window.onYouTubeIframeAPIReady = () => { yt = new YT.Player('yt', { width: '100%', height: '100%', playerVars: { playsinline: 1, controls: 0, disablekb: 1, rel: 0, fs: 0, iv_load_policy: 3, origin: location.origin }, events: { onReady: () => ok(), onError: () => onErr && onErr() } }); };
    const x = document.createElement('script'); x.src = 'https://www.youtube.com/iframe_api'; x.onerror = () => { ready = null; no(); }; document.head.append(x);
  });
  function pop(s) {
    const ck = new Clock(), bias = Bias('-pop', .25), notes = beatmap(s), q = []; let k = 0, last = -1, hits = 0, all = 0, combo = 0, sum = 0, run = false, msg = '', done = false, wait = 0, glow = 0, t = 0;
    tv.className = 'on'; onErr = () => msg = '影片打不開';
    const WIN = .2, line = () => H * .8, V = () => H * .42; // 每秒落下的距離
    const miss = n => { n.miss = 1; all++; combo = 0; };
    const finish = () => { if (done) return; done = true; end(s, (all ? Math.round(hits / all * 100) : 0) + '%', hits ? h('p.mut.ct', null, '平均差 ' + Math.round(sum / hits * 1000) + ' 毫秒') : null, () => pop(s)); };
    const me = {
      off() { onErr = null; bias.save(); if (yt && yt.pauseVideo) yt.pauseVideo(); }, get stats() { return { hits, all, avg: hits ? sum / hits : null }; }, get next() { return q.find(n => !n.hit && !n.miss); }, get t() { return t; },
      tap(l, e) {
        if (!run || !ck.ready()) return; const at = bias.of(ck.at(when(e))), near = q.filter(n => !n.hit && !n.miss && Math.abs(n.t - at) < WIN), n = near.find(n => n.l === l);
        if (!n) { if (near.length) miss(near[0]); return; }
        const d = at - n.t; bias.learn(d); n.hit = 1; hits++; all++; combo++; sum += Math.abs(d); glow = 1; spark(l, line(), Math.abs(d) < .06 ? Y : GR); if (navigator.vibrate) navigator.vibrate(8);
      },
      frame(dt, now) {
        const st = yt && yt.getPlayerState ? yt.getPlayerState() : -1, was = run; lanes();
        run = st === 1 && Math.abs(yt.getDuration() - s.d) < 3; // 長度不對＝還在播廣告
        if (run) { ck.see(yt.getCurrentTime(), now); wait = 0; } else { wait += dt; if (was) ck.reset(); }
        if (st === 0 && k) return finish();
        if (msg || !run || !ck.ready()) return text(msg || (st === 2 || st !== 3 && st !== 1 && wait > 2.5 ? '點影片播放' : ''), W / 2, H / 2, 26, INK);
        t = ck.at(now); while (k < notes.length && notes[k].t < t + 3) { const n = notes[k++]; last = lane(last); if (n.t > t + .5) q.push({ ...n, l: last }); }
        glow = Math.max(0, glow - dt * 5); g.fillStyle = Y; g.globalAlpha = .35 + glow * .6; g.fillRect(0, line() - 2 - glow * 2, W, 4 + glow * 4); g.globalAlpha = 1; const ht = Math.min(H * .15, s.p / 2 * V() * .9);
        for (const n of q) { if (!n.hit && !n.miss && bias.of(t) - n.t > WIN) miss(n); const y = line() + (t - n.t) * V(); if (y < -ht) break; if (!n.hit) tile(n.l, y - ht / 2, ht, n.miss ? RED : Y, n.miss ? .3 : 1); }
        while (q.length && t - q[0].t > 1) q.shift();
        if (combo > 2) text(combo, W / 2, 40, 44, INK);
      }
    };
    start(me); boot().then(() => { if (game === me) yt.loadVideoById(s.v); }, () => { msg = '連不上 YouTube'; });
  }
  window.PianoTest = { get game() { return game; } };
  home();
})();
