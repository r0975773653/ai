// 停不下手：畫面。聲音只從主持人的裝置出，其他手機和它對時後各自畫黑塊、各自判斷，分數每秒回報一次
(function () {
  const { TUNES, POP, BY, MIN, track, Clock, Peer, Engine } = Piano, tv = document.getElementById('tv'), sec = () => performance.now() / 1000;
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem('hnct-piano-' + k)) ?? d; } catch (e) { return d; } }, save = (k, v) => { try { localStorage.setItem('hnct-piano-' + k, JSON.stringify(v)); } catch (e) {} };
  const Y = '#ffd23f', DK = '#04201f', RED = '#ff7a66', INK = '#f3fbf8', HOT = [[0, Y], [20, '#43dd9b'], [50, '#6cc3ff'], [100, '#ff6fa8']], // 連擊越多，換一個顏色
    FONT = '900 {}px -apple-system,"PingFang TC","Noto Sans TC","Microsoft JhengHei",system-ui,sans-serif';
  // 三顆星看點中幾成；自己的最高分只存在這支手機
  const STAR = [.6, .85, .97], stars = q => STAR.filter(x => q >= x).length, fill = q => { let a = 0; for (let i = 0; i < 3; i++) { if (q <= STAR[i]) return (i + (q - a) / (STAR[i] - a)) / 3; a = STAR[i]; } return 1; };
  const bk = (id, cfg) => id + (BY.get(id).v && !cfg.short ? '+' : ''), best = (id, cfg) => load('best', {})[bk(id, cfg)] || { p: 0, s: 0 };
  function keep(V, x) { // 記下這一場，回傳上一次的最高分；重新整理也不會重複算
    const all = load('best', {}), k = bk(V.song, V.cfg), o = all[k] || { p: 0, s: 0 }; if (o.sd === V.sd) return o.was; const n = stars(x.h / (x.a || 1)); all[k] = { p: Math.max(o.p, x.p), s: Math.max(o.s, n), sd: V.sd, was: o.p }; save('best', all); return o.p;
  }
  const live = { rank: [], sc: {} }, peer = new Peer(); let far = null; // far：主持人最近一次說「我的時鐘幾點時，歌播到第幾秒」

  /* ---------- 對時和即時分數 ---------- */
  function rt(m, C) {
    if (C.host) {
      if (m.ping) C.rt({ pong: [m.ping[0], m.ping[1], sec()] });
      if (m.sc && C.V && C.V.players.some(p => p.id === m.sc[0]) && m.sc[3] === C.V.t) score(C, m.sc);
      return;
    }
    if (m.pong && C.me && m.pong[0] === C.me.dev) peer.pong(m.pong[1], m.pong[2], sec());
    if (m.tl) { const [t, at, on, k] = m.tl, b = at - t; far = { k, on, b: far && far.on && on && far.k === k && Math.abs(b - far.b) < .1 ? far.b + (b - far.b) * .3 : b }; live.rank = m.rk || []; }
  }
  const score = (C, [id, p, h]) => { live.sc[id] = p; C.cmd('live', { id, p, h }); };
  let ctx = null, beat = 0; setInterval(() => { if (ctx && !ctx.host && ctx.me && (++beat % 5 === 0 || !peer.ready())) ctx.rt({ ping: [ctx.me.dev, sec()] }); }, 500);

  /* ---------- 主持人：放歌，並告訴大家現在播到哪 ---------- */
  let yt = null, ready = null, onErr = null;
  const boot = () => ready = ready || new Promise((ok, no) => {
    window.onYouTubeIframeAPIReady = () => { yt = new YT.Player('yt', { width: '100%', height: '100%', playerVars: { playsinline: 1, controls: 0, disablekb: 1, rel: 0, fs: 0, iv_load_policy: 3, origin: location.origin }, events: { onReady: () => ok(), onError: () => onErr && onErr() } }); };
    const x = document.createElement('script'); x.src = 'https://www.youtube.com/iframe_api'; x.onerror = () => { ready = null; no(); }; document.head.append(x);
  });
  document.addEventListener('pointerdown', () => { if (Show.cut) Sound.on(); }, true); // 重新整理後要碰一下才准出聲
  const Show = {
    key: '', on: false, msg: '', off: null,
    start(C, T) {
      const V = C.V, key = V.g + '.' + V.t; if (this.key === key) return; this.stop(); this.key = key; live.sc = {}; live.rank = []; const ck = new Clock(), s = T.s; let wait = 0, seen = 0, told = 0, over = 0;
      this.at = () => ck.off == null ? null : ck.at(sec()) - (this.zero || 0); let step;
      if (s.v) {
        tv.className = 'on'; onErr = () => { this.msg = '影片打不開'; }; boot().then(() => { if (this.key === key) yt.loadVideoById({ videoId: s.v, startSeconds: T.from }); }, () => { this.msg = '連不上 YouTube'; this.key = ''; });
        step = () => {
          const st = yt && yt.getPlayerState ? yt.getPlayerState() : -1, run = st === 1 && Math.abs(yt.getDuration() - s.d) < 3; // 長度不對＝還在播廣告
          if (run) { ck.see(yt.getCurrentTime(), sec()); wait = 0; seen = 1; this.msg = ''; } else { wait++; if (this.on) ck.reset(); if (!/打不開/.test(this.msg)) this.msg = st === 2 || st !== 3 && st !== 1 && wait > 25 ? '點影片播放' : ''; }
          this.on = run && ck.ready(); if (seen && st === 0) over = 1;
        };
      } else {
        Sound.on(); Sound.prepare([...new Set(T.snd.flatMap(n => n.n))]); const cuts = []; let i = 0, T0 = null; this.cut = () => cuts.forEach(f => f());
        step = () => {
          if (!Sound.ok) { this.msg = '點一下繼續'; this.on = false; return; } this.msg = ''; ck.see(Sound.now, sec()); if (!ck.ready()) return;
          if (T0 == null) T0 = Sound.now + 3.2; this.zero = T0 + Sound.lag; this.on = true;
          for (; i < T.snd.length && T0 + T.snd[i].t < Sound.now + .4; i++) { const n = T.snd[i]; n.n.forEach((p, j) => cuts.push(Sound.play(p, j ? .4 : n.soft ? .55 : 1, T0 + n.t))); }
        };
      }
      let was = false;
      this.T = setInterval(() => {
        step(); const at = this.on ? this.at() : 0, now = sec(); if (this.on && at > T.end + .6) over = 1; if (over) C.cmd('over');
        if (now - told > 1 || was !== this.on) { told = now; was = this.on; live.rank = Object.entries(live.sc).sort((a, b) => b[1] - a[1]); C.rt({ tl: [now, at, this.on ? 1 : 0, key], rk: live.rank }); if (this.paint) this.paint(); }
      }, 100);
    },
    stop() { if (!this.key && !this.T) return; clearInterval(this.T); this.T = 0; this.key = ''; this.on = false; this.zero = 0; this.msg = ''; this.paint = null; if (this.cut) this.cut(); this.cut = null; onErr = null; tv.className = ''; if (yt && yt.pauseVideo) yt.pauseVideo(); }
  };

  /* ---------- 彈奏的畫面 ---------- */
  // 手指碰到螢幕的時間，不是程式處理到的時間；有些瀏覽器的時間戳基準不同，差太多就不用
  const when = e => { const n = performance.now(), t = e.timeStamp; return (t > 0 && t <= n && n - t < 200 ? t : n) / 1000; };
  let stage = null;
  function play(C, T) {
    const V = C.V, key = V.g + '.' + V.t, id = C.me.id, cv = C.h('canvas.cv'), g = cv.getContext('2d'), notes = T.notes.map(n => ({ ...n, late: Math.min(.3, n.len * .9) })), EARLY = Math.min(.2, T.gap * .8), who = C.host ? 'host' : 'phone', calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
    let W = 0, H = 0, lo = 0, pts = 0, hits = 0, combo = 0, sum = 0, good = 0, last = 0, sent = 0, done = false, sparks = [], t = null, bias = load('bias-' + who, 0), shake = 0, pulse = 0, rank = 0, pass = null, say = [], perf = 0, sees = 0, bar = 0, beat = 0; const top1 = best(V.song, V.cfg).p, FIN = T.end - 15; // FIN：最後 15 秒分數兩倍
    const lit = [0, 0, 0, 0], bad = [0, 0, 0, 0], held = new Map(); // lit：按到的欄位亮一下，不管有沒有點中，手指馬上有回應
    try { const o = JSON.parse(sessionStorage.getItem('hnct-piano')); if (o && o.k === V.sd) [pts, hits] = [o.p, o.h]; } catch (e) {} // 彈到一半重新整理
    const off = () => { if (C.host) return Show.on && Show.at() != null ? Show.at() - sec() : null; return far && far.on && far.k === key && peer.ready() ? far.b + peer.off : null; }; // 歌的秒數減掉這支手機的時鐘
    const size = () => { const top = tv.className ? tv.offsetHeight : 0, d = Math.min(devicePixelRatio || 1, 2); W = Math.min(innerWidth, 520); H = innerHeight - top; Object.assign(cv.style, { width: W + 'px', height: H + 'px', top: top + 'px' }); cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); };
    const text = (s, x, y, px, c, a = 1, edge = 0) => { g.font = FONT.replace('{}', Math.round(px)); const w = g.measureText(s).width; if (w > W - 40) g.font = FONT.replace('{}', Math.floor(px * (W - 40) / w)); g.globalAlpha = a; g.fillStyle = c; g.textAlign = 'center'; g.textBaseline = 'middle'; if (edge) { g.lineJoin = 'round'; g.lineWidth = 8; g.strokeStyle = DK; g.strokeText(s, x, y); } g.fillText(s, x, y); g.globalAlpha = 1; };
    const box = (l, y, ht, c, a, k = 1) => { const w = W / 4, bw = (w - 6) * k, bh = Math.max(2, (ht - 5) * k), r = Math.min(12, bh / 2); g.globalAlpha = a; g.fillStyle = c; g.beginPath(); if (g.roundRect) g.roundRect((l + .5) * w - bw / 2, y + ht / 2 - bh / 2, bw, bh, r); else g.rect((l + .5) * w - bw / 2, y + ht / 2 - bh / 2, bw, bh); g.fill(); g.globalAlpha = 1; };
    const spark = (l, y, c, n) => { const x = (l + .5) * W / 4; for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, v = 90 + Math.random() * 260; sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, t: 0, c }); } sparks.push({ ring: 1, x, y, t: 0, c }); if (n > 9) sparks.push({ beam: 1, x: l * W / 4, y, t: 0, c }); if (sparks.length > 160) sparks.splice(0, sparks.length - 160); };
    const line = () => H * .82, hot = () => HOT.reduce((c, x) => combo >= x[0] ? x[1] : c, Y), buzz = n => navigator.vibrate && navigator.vibrate(n);
    const slip = l => { if (combo > 9) shake = .3; combo = perf = 0; bad[l] = 1; };
    const add = (n, k) => { const was = pts; pts += Math.round(k * (n.t >= FIN ? 2 : 1)); if (top1 && was <= top1 && pts > top1) { pass = { x: '新紀錄', t: 0, c: Y }; for (let i = 0; i < 4; i++) spark(i, line(), Y, 14); buzz(40); } };
    function tap(l, e, pid) {
      const o = off(); lit[l] = 1; if (o == null || done) return; const at = when(e) + o - bias, near = []; for (let i = lo; i < notes.length && notes[i].t < at + EARLY; i++) { const n = notes[i]; if (!n.hit && !n.miss && at - n.t < n.late) near.push(n); }
      const n = near.find(n => n.l === l); if (!n) { if (near.length) slip(l); return; } // 點錯欄：斷連擊，塊還在，可以馬上補
      const d = at - n.t, top = Math.abs(d) < .06, was = hot(); if (Math.abs(d) < .2) bias = Math.max(-.25, Math.min(.25, bias + d * .1)); n.hit = 1; n.gone = 0; hits++; combo++; good += top; add(n, (top ? 100 : 60) + Math.min(50, combo)); perf = top ? perf + 1 : 0; beat = 1; sum += Math.abs(d); pulse = 1; buzz(8);
      const c = hot(); spark(l, line(), c, top ? 12 : 5); say = [{ x: top ? (perf > 2 ? '完美 ×' + perf : '完美') : d < 0 ? '早了點' : '晚了點', l, t: 0, c: top ? c : INK }]; if (c !== was && !calm) { shake = .2; pass = { x: combo + ' 連擊', t: 0, c }; for (let i = 0; i < 4; i++) spark(i, line(), c, 10); }
      if (n.hold) { n.on = pid == null ? 'k' + l : pid; n.got = 0; held.set(n.on, n); }
    }
    function lift(pid) { const n = held.get(pid); if (n) { n.on = null; held.delete(pid); } }
    function report(now) { sent = now; if (C.host) score(C, [id, pts, hits]); else C.rt({ sc: [id, pts, hits, V.t] }); try { sessionStorage.setItem('hnct-piano', JSON.stringify({ k: V.sd, p: pts, h: hits })); } catch (e) {} }
    function place() { // 名次；超過人的時候說出來
      const r = live.rank.findIndex(x => x[0] === id); if (live.rank.length < 2 || r < 0) return 0; const n = live.rank.findIndex(x => x[1] === live.rank[r][1]) + 1;
      if (rank && n < rank && live.rank[r + 1]) pass = { x: '超過 ' + C.name(live.rank[r + 1][0]), t: 0 }; rank = n; return n;
    }
    function frame(ms) {
      if (!cv.isConnected) { if (stage === me) stage = null; removeEventListener('resize', size); removeEventListener('keydown', keys); removeEventListener('keyup', keyup); save('bias-' + who, bias); return; } requestAnimationFrame(frame);
      const dt = last ? Math.min((ms - last) / 1000, .05) : 0, now = sec(), o = off(); last = ms; if (H !== innerHeight - (tv.className ? tv.offsetHeight : 0)) size();
      const c = hot(), Lt = line(); g.save(); shake = Math.max(0, shake - dt); if (shake && !calm) g.translate(Math.sin(ms / 14) * shake * 22, 0); pulse = Math.max(0, pulse - dt * 4);
      for (let i = 0; i < 4; i++) {
        g.fillStyle = i % 2 ? '#0a3338' : '#0c3b40'; g.fillRect(i * W / 4 - 8, 0, W / 4 + 16, H); 
        lit[i] = Math.max(0, lit[i] - dt * 5); bad[i] = Math.max(0, bad[i] - dt * 3.5); const q = Math.max(lit[i], bad[i]); if (q) { const f = g.createLinearGradient(0, H, 0, H * .25); f.addColorStop(0, bad[i] ? RED : c); f.addColorStop(1, 'transparent'); g.globalAlpha = q * .55; g.fillStyle = f; g.fillRect(i * W / 4, H * .25, W / 4, H * .75); g.globalAlpha = 1; }
      }
      if (combo >= 20) { g.globalAlpha = .07 + pulse * .07; g.fillStyle = c; g.fillRect(-8, 0, W + 16, H); g.globalAlpha = 1; }
      if (combo >= 10 && !calm) { g.fillStyle = c; const m = Math.min(18, combo / 4 + 3 | 0); for (let i = 0; i < m; i++) { const z = (i * .618) % 1, ln = 50 + z * 110; g.globalAlpha = .1 + z * .16; g.fillRect((i * .382 % 1) * W, (ms / 1000 * (260 + z * 520) + i * 173) % (H + ln) - ln, 2 + z * 2, ln); } g.globalAlpha = 1; } // 連擊後的流星
      if (now - sent > 1.2) report(now);
      if (o == null) { t = null; g.restore(); return text(C.host && Show.msg || T.s.t, W / 2, H * .45, 40, C.host && Show.msg ? INK : Y); }
      t = now + o; const Vy = H * (.4 + .2 * Math.max(0, Math.min(1, (t - T.from) / (T.end - T.from)))); // 越後面落得越快
      g.fillStyle = c; g.globalAlpha = .35 + pulse * .6; g.fillRect(0, Lt - 2 - pulse * 2, W, 4 + pulse * 4); g.globalAlpha = 1;
      if (t > FIN && !sees) { sees = 1; pass = { x: '分數 ×2', t: 0, c: Y }; if (!calm) shake = .2; }
      for (let i = lo; i < notes.length; i++) {
        const n = notes[i], y = Lt + (t - n.t) * Vy, ht = n.len * Vy; if (y < 0) break; if (!n.hit && !n.miss && t - bias - n.t > n.late) { n.miss = 1; slip(n.l); }
        if (y - ht > H) { if (n.on != null) lift(n.on); if (i === lo) lo++; continue; }
        if (n.hit && n.hold) { // 按住：亮起來的部分越長，分數越多
          const top = y - ht, f = Math.min(1, Math.max(0, (t - n.t) / n.len)); if (n.on != null) { if (f > n.got) { add(n, (f - n.got) * 100); n.got = f; if (Math.random() < .3) spark(n.l, Lt, c, 1); } if (f >= 1) { spark(n.l, Lt, c, 16); pulse = 1; buzz(20); lift(n.on); n.full = 1; } }
          if (n.full || f >= 1) continue; box(n.l, top, Math.max(6, Lt - top), c, n.on != null ? 1 : .25); if (n.on != null) { g.fillStyle = INK; g.beginPath(); g.arc((n.l + .5) * W / 4, Lt, 15 + 5 * Math.sin(ms / 60), 0, 7); g.fill(); } continue;
        }
        if (n.hit) { n.gone += dt; const k = n.gone / .16; if (k < 1) box(n.l, y - ht, ht, INK, 1 - k, 1 - k * .3); continue; } // 點中：變白、縮小、不見
        box(n.l, y - ht, ht, n.miss ? RED : c, n.miss ? .3 : 1); if (!n.miss) { g.globalAlpha = .4; g.fillStyle = '#fff'; g.fillRect(n.l * W / 4 + 14, y - 13, W / 4 - 28, 4); g.globalAlpha = 1; } if (n.hold && !n.miss) { g.fillStyle = DK; g.globalAlpha = .28; g.fillRect((n.l + .5) * W / 4 - 3, y - ht + 16, 6, Math.max(0, ht - 50)); g.beginPath(); g.arc((n.l + .5) * W / 4, y - 24, 11, 0, 7); g.fill(); g.globalAlpha = 1; }
      }
      sparks = sparks.filter(s => (s.t += dt) < .45); for (const s of sparks) { const k = s.t / .45; g.globalAlpha = 1 - k; if (s.beam) { const f = g.createLinearGradient(0, s.y, 0, s.y - H * .7); f.addColorStop(0, s.c); f.addColorStop(1, 'transparent'); g.globalAlpha = (1 - k) * .6; g.fillStyle = f; const w = W / 4 * (1 - k * .75); g.fillRect(s.x + (W / 4 - w) / 2, s.y - H * .7, w, H * .7); } else if (s.ring) { g.strokeStyle = s.c; g.lineWidth = 6 * (1 - k); g.beginPath(); g.arc(s.x, s.y, 20 + k * 60, 0, 7); g.stroke(); } else { s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 600 * dt; g.fillStyle = s.c; g.beginPath(); g.arc(s.x, s.y, 5 * (1 - k), 0, 7); g.fill(); } } g.globalAlpha = 1;
      say = say.filter(s => (s.t += dt) < .4); for (const s of say) text(s.x, (s.l + .5) * W / 4, Lt - 44 - s.t * 60, 19, s.c, 1 - s.t / .4, 1);
      g.restore(); const r = place();
      if (t < T.notes[0].t - .8) text(T.s.t, W / 2, H * .45, 40, Y);
      else { const f = g.createLinearGradient(0, 0, 0, 110); f.addColorStop(0, '#062a2ee6'); f.addColorStop(.6, '#062a2e99'); f.addColorStop(1, '#062a2e00'); g.fillStyle = f; g.fillRect(0, 0, W, 110); beat = Math.max(0, beat - dt * 7); text(pts, W / 2, 34, 36 + beat * 5, t > FIN ? Y : INK); const gap = top1 - pts;
        if (r) text(`第 ${r} 名`, W / 2, 64, 18, Y); else if (gap > 0) text(t > FIN ? `差 ${gap} 破紀錄` : `最高 ${top1}`, W / 2, 64, 18, t > FIN ? Y : '#9fc4c0');
        const x0 = 28, bw = W - 56, q = fill(hits / notes.length), was = bar; bar += (q - bar) * Math.min(1, dt * 8); g.fillStyle = '#ffffff26'; g.fillRect(x0, 88, bw, 5); g.fillStyle = c; g.fillRect(x0, 88, bw * bar, 5); // 進度條：滿一段得一顆星
        for (let i = 1; i < 4; i++) { const got = bar >= i / 3 - .002; if (got && was < i / 3 - .002 && was) { pass = pass || { x: '★'.repeat(i), t: 0, c: Y }; buzz(20); } text('★', x0 + bw * i / 3, 90, got ? 26 : 20, got ? Y : '#4d7a7b'); }
        if (combo > 4) text(combo, W / 2, H * .34, 60 + pulse * 14, c, .5); }
      if (pass) { pass.t += dt; if (pass.t > 1.3) pass = null; else text(pass.x, W / 2, H * .24, 38 * Math.min(1, .5 + pass.t * 4), pass.c || INK, Math.min(1, (1.3 - pass.t) * 3), 1); }
      if (!done && t > T.end + .3) { done = true; C.act({ type: 'res', p: pts, h: hits }); }
    }
    const lk = e => 'dfjk'.indexOf((e.key || '-').toLowerCase()), keys = e => { const l = lk(e); if (l >= 0 && !e.repeat) tap(l, e); }, keyup = e => { const l = lk(e); if (l >= 0) lift('k' + l); };
    cv.addEventListener('pointerdown', e => { e.preventDefault(); const r = cv.getBoundingClientRect(); tap(Math.max(0, Math.min(3, Math.floor((e.clientX - r.left) / r.width * 4))), e, e.pointerId); });
    for (const x of ['pointerup', 'pointercancel']) cv.addEventListener(x, e => lift(e.pointerId));
    cv.addEventListener('contextmenu', e => e.preventDefault()); cv.addEventListener('touchstart', e => e.preventDefault(), { passive: false }); addEventListener('resize', size); addEventListener('keydown', keys); addEventListener('keyup', keyup);
    const me = stage = { tap, lift, cv, notes, get t() { return t; }, get stats() { return { pts, hits, all: notes.length, top: good, miss: notes.filter(n => n.miss).length, avg: hits ? sum / hits : null, bias, combo }; } };
    setTimeout(() => { size(); requestAnimationFrame(frame); }); return cv;
  }
  window.PianoTest = { get stage() { return stage; }, peer, live, Show };

  /* ---------- 流程 ---------- */
  const rows = (C, plus) => { const R = C.V.rank; return C.h('ol.rank', null, R.map(x => C.h('li', { cls: C.me && x.id === C.me.id ? 'me' : '' }, C.h('span.num', null, R.findIndex(y => y.p === x.p) + 1), C.h('div', null, C.h('b', null, C.name(x.id)), C.h('small', null, Math.round(x.h / (x.a || 1) * 100) + '%')), C.h('b.num', null, plus ? '+' + x.p : x.p)))); };
  Party.run({
    id: 'piano', quit: () => { Show.stop(); ctx = null; }, title: '停不下手', logo: ['停不', '下手'], sub: '鋼琴塊', Engine, cfg: { short: 1 }, rt,
    options: (C, cfg) => C.seg('原唱長度', [[1, '90 秒'], [0, '整首']], () => cfg.short, v => { cfg.short = v; }),
    start: V => V.players.length < MIN ? [false, `至少要 ${MIN} 人`] : [true, '開始'],
    lobby: C => { ctx = C; if (C.host) { Show.stop(); boot().catch(() => {}); } return { key: '', build: () => ({ body: [] }) }; },
    screens: {
      pick: C => { ctx = C; if (C.host) Show.stop(); return { key: C.V.t, build() {
        const { h } = C, V = C.V, go = id => { Sound.on(); C.cmd('song', id); }, list = a => h('ul.tunes', null, a.map(s => h('li', null, h('button', { type: 'button', cls: V.used.includes(s.id) ? 'old' : '', onclick: () => go(s.id) }, h('b', null, s.t), h('small', null, s.a, best(s.id, V.cfg).s ? h('i', { 'aria-label': best(s.id, V.cfg).s + ' 顆星' }, ' ' + '★'.repeat(best(s.id, V.cfg).s)) : '')))));
        if (!C.host) return { body: [h('div.home', null, h('h1', null, '等主持人選歌'))] };
        return { body: [h('h1', null, '選一首'), h('h2', null, '原唱'), list(POP), h('h2', null, '鋼琴'), list(TUNES)], bar: [V.n ? h('button.btn.b2', { onclick: () => C.cmd('end') }, '看結果') : C.stop(), h('button.btn', { onclick: () => go('') }, '隨機')] };
      } }; },
      play: C => { ctx = C; const V = C.V, T = C.host || C.playing ? (play.T && play.k === V.sd ? play.T : (play.k = V.sd, play.T = track(V.song, V.cfg.short, V.sd))) : null; if (C.host) Show.start(C, T); return { key: V.t, build() {
        const { h } = C, skip = C.host && h('button.skip', { type: 'button', onclick: () => C.cmd('pick') }, '換一首');
        if (C.me) return { body: [play(C, T), skip] };
        const ol = h('ol.rank.race'), st = h('p.st', { role: 'status' }); Show.paint = () => { st.textContent = Show.msg; const top = (live.rank[0] || [0, 1])[1] || 1; ol.replaceChildren(...live.rank.map(([id, p], i) => h('li', null, h('span.num', null, i + 1), h('div', null, h('b', null, C.name(id)), h('div.tb', null, h('i', { style: `transform:scaleX(${p / top})` }))), h('b.num', null, p)))); };
        return { body: [h('h1', null, T.s.t), st, ol], bar: [C.stop(), h('button.btn.b2', { onclick: () => C.cmd('pick') }, '換一首')] };
      } }; },
      score: C => { ctx = C; if (C.host) Show.stop(); return { key: C.V.t, build() {
        const { h } = C, V = C.V, x = C.me && V.rank.find(x => x.id === C.me.id); let mine = null;
        if (x) { // 自己的成績：星星、分數跳上去、離下一個目標多近
          const was = keep(V, x), n = stars(x.h / (x.a || 1)), gap = was - x.p, need = n < 3 ? Math.ceil(STAR[n] * x.a) - x.h : 0, num = h('div.pt.num', null, x.p), rec = was && x.p > was;
          const say = rec ? '新紀錄' : gap >= 0 && was && gap <= was * .15 ? `差 ${gap + 1} 分破紀錄` : need > 0 && need <= x.a * .12 ? `差 ${need} 塊拿 ${n + 1} 顆星` : '';
          mine = h('div.mine', null, h('div.stars', { role: 'img', 'aria-label': n + ' 顆星' }, [0, 1, 2].map(i => h('i', { cls: i < n ? 'on' : '', style: `--i:${i}` }, '★'))), num, say && h('p', { cls: rec ? 'rec' : '' }, say));
          if (!matchMedia('(prefers-reduced-motion:reduce)').matches) { const t0 = performance.now(), up = now => { const k = Math.min(1, Math.max(0, now - t0) / 1100); num.textContent = Math.round(x.p * (1 - (1 - k) ** 3)); if (k < 1 && num.isConnected) requestAnimationFrame(up); else if (rec && window.Fx) Fx.boom('good', num); }; setTimeout(() => requestAnimationFrame(up)); }
        }
        return { body: [h('h1', null, BY.get(V.song).t), mine, (!x || V.rank.length > 1) && rows(C, 1)], bar: C.host && [h('button.btn.b2', { onclick: () => C.cmd('pick') }, '下一首'), h('button.btn', { onclick: () => { Sound.on(); C.cmd('song', V.song); } }, '再來一次')] };
      } }; },
      end: C => { ctx = C; if (C.host) Show.stop(); return { key: '', build() {
        const { h } = C, R = C.V.rank, top = R.filter(x => x.p === R[0].p); return { body: [h('div.win', null, h('p', null, `${C.V.n} 首總分`), h('div.nm', null, top.map(x => C.name(x.id)).join('、') || '沒有人')), rows(C)], bar: C.endBar() };
      } }; }
    }
  });
})();
