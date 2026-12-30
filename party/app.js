// 共用畫面與流程：首頁、開房、取名字、大廳、連線。各遊戲用 Party.run({...}) 接上，寫法見 README.md
(function () {
  const $ = document.getElementById('app'), bar = document.getElementById('net'), { clean, cleanPlay } = Core;
  // min：至少幾人，要和各遊戲 game.js 的 MIN 一樣；bots：可以加電腦玩家；own：有自己的程式和房間，換過去要換頁，房號沿用、大家一起跟
  const GAMES = { undercover: { t: '誰是臥底', min: 3, bots: 1 }, werewolf: { t: '狼人殺', min: 6, bots: 1 }, banquet: { t: '辦桌有內鬼', sub: '阿瓦隆', min: 5, bots: 1 }, bluff: { t: '講得跟真的一樣', sub: '瞎掰王', min: 5, bots: 1 }, taboo: { t: '你剛剛說了', sub: '害你在心口難開', min: 3 },
    year: { t: '這首哪一年', sub: '金曲猜歌王', min: 2 }, piano: { t: '停不下手', sub: '鋼琴塊', min: 1 }, stare: { t: '定力大考驗', min: 2 },
    quiz: { t: '算你厲害', sub: 'Kahoot', min: 2, own: ['host', 'room'] }, song: { t: '百萬大歌星', min: 2, own: ['sing-host', 'sing-room'] } };
  const HALL = 'hall';
  const place = (g, code) => '../' + (g === HALL ? 'play' : g) + '/#' + code, known = g => g === HALL || !!GAMES[g] && !GAMES[g].own, own = g => GAMES[g] && GAMES[g].own;
  // 換頁：剛好沒網路就先等，不然手機會停在瀏覽器的錯誤頁
  const jump = u => {
    const to = () => { const t = new URL(u, location.href); if (t.pathname === location.pathname) { history.replaceState(null, '', t.href); location.reload(); } else location.replace(t.href); }; // 網址已經換好時，只差 # 不會重新載入
    if (navigator.onLine === false) addEventListener('online', to, { once: true }); else to();
  };
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem('hnct-' + k)) ?? d; } catch (e) { return d; } };
  const save = (k, v) => { try { localStorage.setItem('hnct-' + k, JSON.stringify(v)); } catch (e) {} };
  const h = (tag, a, ...kids) => {
    const [t, ...c] = tag.split('.'), e = document.createElement(t); if (c.length) e.className = c.join(' ');
    for (const k in a || {}) { const v = a[k]; if (v == null || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'value') e.value = v; else if (k === 'cls') e.className += ' ' + v; else e.setAttribute(k, v === true ? '' : v); }
    e.append(...kids.flat(3).filter(x => x != null && x !== false)); return e;
  };

  /* ---------- 戰績：每支手機各存一份，進房時互相補齊 ---------- */
  const Plays = {
    all: () => load('plays', []),
    add(list) {
      const a = this.all(), ids = new Set(a.map(g => g.id)), more = list.map(cleanPlay).filter(g => g && !ids.has(g.id));
      if (more.length) save('plays', [...a, ...more].sort((x, y) => y.at - x.at).slice(0, 500)); return more.length;
    }
  };

  // 瀏覽器內建的中文語音。iPhone 要先碰過畫面才准出聲，所以主持人第一次點擊時先念一句沒聲音的
  const Voice = {
    ready: 0,
    wake() { if (this.ready || !window.speechSynthesis) return; this.ready = 1; try { const u = new SpeechSynthesisUtterance('。'); u.volume = 0; speechSynthesis.speak(u); } catch (e) {} },
    say(text, id) { // 每位電腦的音高、快慢不同，聽得出換人
      if (!window.speechSynthesis || window.Sfx && Sfx.muted) return; const n = +String(id).replace(/\D/g, '') || 0;
      try { const u = this.u = new SpeechSynthesisUtterance(text), v = speechSynthesis.getVoices().filter(x => /zh[-_](TW|Hant)/i.test(x.lang)); u.lang = 'zh-TW'; if (v.length) u.voice = v[n % v.length]; u.pitch = [1, 1.35, .7, 1.15, .85][n % 5]; u.rate = [1, 1.05, .95][n % 3]; speechSynthesis.speak(u); } catch (e) {}
    },
    stop() { clearTimeout(this.T); try { speechSynthesis.cancel(); } catch (e) {} },
    tell(text) { // 旁白：等音效演完再念
      if (!window.speechSynthesis) return; this.stop(); if (window.Sfx && Sfx.muted) return;
      this.T = setTimeout(() => { if (window.Sfx && Sfx.muted) return; try { const u = this.u = new SpeechSynthesisUtterance(text); u.lang = 'zh-TW'; u.rate = .95; speechSynthesis.speak(u); } catch (e) {} }, window.Sfx ? Sfx.wait : 0);
    }
  };

  /* ---------- 換遊戲不換頁：連線留著，只換程式和樣式。做不到的就照舊換頁 ---------- */
  const Swap = {
    G: {}, wait: null, docs: {}, vars: s => (s.match(/party\/(app|core|net|link|direct|fx|sfx|live|back|style)\.\w+\?v=\d+/g) || []).sort().join(),
    // stare 有自己的安全規則和鏡頭。year、piano 的播放器一頁只能開一次，主持人第二次去就換頁，其他手機不受影響
    can: (from, to, host) => from !== to && from !== 'stare' && to !== 'stare' && !!Swap.docs[to] && !(host && window.YT && (to === 'year' || to === 'piano')), kept: {},
    dir: g => new URL('../' + (g === HALL ? 'play' : g) + '/', Swap.base).href, base: location.href,
    async load(g) { // 先抓好放著，換的時候就不用等
      if (this.docs[g] || this.docs[g] === 0) return; this.docs[g] = 0;
      try {
        const t = await (await fetch(this.dir(g), { cache: 'no-cache' })).text(); if (this.vars(t) !== this.vars(document.documentElement.innerHTML)) return; // 剛更新過版本，要整頁重來
        const d = new DOMParser().parseFromString(t, 'text/html'), abs = s => new URL(s.getAttribute('src'), this.dir(g)).href, have = () => [...document.scripts].map(s => s.src);
        const js = [...d.querySelectorAll('script[src]')].map(abs).filter(u => !have().includes(u) && !/\/quiz\/lib\//.test(u));
        js.forEach(u => fetch(u).catch(() => {})); if (g !== HALL) new Image().src = this.dir(g) + 'hero.webp';
        this.docs[g] = { js, css: [...d.querySelectorAll('head style')].map(x => x.textContent.replace(/url\((?!data:|["']?https?:)["']?([^)"']+)["']?\)/g, (_, u) => `url("${new URL(u, this.dir(g)).href}")`)), title: d.title, run: [...d.querySelectorAll('body script:not([src])')].map(x => x.textContent), more: [...d.body.children].filter(x => !x.matches('#net,#app,script,noscript')) };
      } catch (e) { delete this.docs[g]; }
    },
    warm(from) { if (this.on || from === 'stare') return; this.on = 1; (async () => { for (const g of [HALL, ...Object.keys(GAMES).filter(k => known(k) && k !== 'stare')]) if (g !== from) await this.load(g); await this.load(from); for (const g in GAMES) if (own(g)) await this.peek(g); })(); },
    async peek(g) { // 要換頁的也先抓進快取
      try { const d = new DOMParser().parseFromString(await (await fetch(this.dir(g))).text(), 'text/html'); for (const s of d.querySelectorAll('script[src]')) fetch(new URL(s.getAttribute('src'), this.dir(g)).href).catch(() => {}); new Image().src = this.dir(g) + 'hero.webp'; } catch (e) {}
    },
    async to(g, code, keep, from) {
      const D = this.docs[g], late = setTimeout(() => jump(place(g, code)), 6000), tv = document.getElementById('tv');
      try {
        if (this.G[from].quit) this.G[from].quit(); if (tv) { this.kept[from] = tv; tv.remove(); } if (this.kept[g]) $.before(this.kept[g]); // 播放器的外框跟著遊戲走
        document.querySelectorAll('head style').forEach(x => x.remove()); for (const t of D.css) { const e = document.createElement('style'); e.textContent = t; document.head.append(e); }
        document.title = D.title; delete document.body.dataset.ph; const path = new URL(this.dir(g)).pathname; Back.at(path); history.replaceState(history.state, '', path + '#' + code); if (window.Fx && Fx.game) Fx.game(g); if (window.Live && Live.game) Live.game(g);
        if (!this.G[g]) {
          D.more.forEach(x => $.before(document.importNode(x, true)));
          const got = new Promise(r => { this.wait = r; });
          for (const u of D.js) await new Promise((ok, no) => { const e = document.createElement('script'); e.src = u; e.onload = ok; e.onerror = no; document.body.append(e); });
          for (const t of D.run) { const e = document.createElement('script'); e.textContent = t; document.body.append(e); }
          await got; this.wait = null;
        }
        clearTimeout(late); start(this.G[g], keep);
      } catch (e) { clearTimeout(late); jump(place(g, code)); }
    }
  };
  function run(G) { Swap.G[G.id] = G; if (Swap.wait) Swap.wait(); else start(G); }

  function start(G, keep0) {
    const off = [], every = (f, ms) => { const T = setInterval(f, ms); off.push(() => clearInterval(T)); }, on = (t, ev, f) => { t.addEventListener(ev, f); off.push(() => t.removeEventListener(ev, f)); };
    let dev = load('id'); if (!dev) save('id', dev = [...crypto.getRandomValues(new Uint8Array(10))].map(b => (b % 36).toString(36)).join(''));
    const HK = 'party-host', RK = 'party-room'; // 所有遊戲共用一間房，換遊戲時才接得起來
    let name = load('name', '') || load('role', ''), mode = 'play', page = 'home', over = '', msg = '';
    let code = '', net = null, pair = null, eng = null, hpk = '', joined = false, joinedAt = 0, links = 0, vn = 0, lastAt = 0;
    let V = null, X = null, acts = [], lastK = 0, synced = false, away = false, savedPlay = '', gone = false, wl = null;
    const host = () => !!eng, playing = () => !eng || mode === 'play', me = () => (V && playing() && V.players.find(p => p.dev === dev)) || null;

    // 要傳圖片的遊戲載入 pics.js，並在規則裡提供 pics()：還在用的圖片代號
    const pics = window.Pics && G.Engine.prototype.pics ? Pics({ game: G.id, dev, host, send: o => net && net.send(o), known: d => eng.s.players.some(p => p.dev === d) }) : null;
    if (pics) { const old = load(HK); if (!old || !old.code || Date.now() - old.at >= 864e5) pics.sweep([], 36e5); }

    /* ---------- 連線 ---------- */
    function apply(v, x) {
      V = v; X = x; lastAt = Date.now(); V.t0 = performance.now() - v.el;
      if (voice.t !== v.g + '.' + v.t) { voice.t = v.g + '.' + v.t; if (voice.on) Voice.stop(); voice.on = 0; }
      const p = me(); if (p) acts = acts.filter(a => a.k > p.ack);
      if (v.play && v.play.id !== savedPlay) { savedPlay = v.play.id; Plays.add([v.play]); }
      if (host() && window.Sfx) Sfx.on(G.id, V); draw(); talk();
    }
    // 電腦說的話只由主持人的裝置念，免得好幾支手機同時出聲
    const voice = { k: -1, t: '', on: 0 };
    function talk() {
      const a = V.said || [], top = a.length ? a[a.length - 1].k : 0; if (voice.k < 0 || top < voice.k) voice.k = V.el < 1500 && a.length ? top - 1 : top;
      if (host()) for (const m of a) if (m.k > voice.k) { voice.on = 1; const n = (V.players.find(p => p.id === m.id) || {}).name || ''; Voice.say(`我是${n.replace('電腦', '')}。${m.x}`, m.id); }
      voice.k = Math.max(voice.k, top);
    }
    let told = ''; let castT = 0, castAt = 0; const boxes = {};
    async function box(p) { // 內容沒變就沿用上次加密的結果
      const o = eng.secret(p); if (o == null || !p.pk) return null;
      const k = p.pk + JSON.stringify(o); if (!boxes[p.id] || boxes[p.id].k !== k) boxes[p.id] = { k, b: await pair.seal(p.pk, o) }; return boxes[p.id].b;
    }
    function cast() { // 主持人：存檔、更新自己的畫面、廣播
      if (gone) return;
      save(HK, { game: G.id, code, mode, s: eng.s, at: Date.now() });
      const mine = eng.s.players.find(p => p.dev === dev);
      apply(JSON.parse(JSON.stringify(eng.view(Date.now()))), playing() ? (mine ? eng.secret(mine) : null) : eng.screen ? eng.screen() : null);
      if (!castT) castT = setTimeout(async () => {
        castT = 0; castAt = Date.now(); if (gone || !net) return;
        const v = eng.view(Date.now()), n = vn = Math.max(vn + 1, Date.now()), x = {};
        for (const p of [...eng.s.players]) if (p.dev !== dev) { try { const b = await box(p); if (b) x[p.dev] = b; } catch (e) {} }
        if (!gone) net.send({ game: G.id, n, v, x, pk: pair.pk });
      }, Math.max(0, castAt + 120 - Date.now())); // 平常立刻送；連續變動時最多 0.12 秒一次
    }
    const chunk = (a, n) => a.length ? [a.slice(0, n), ...chunk(a.slice(n), n)] : [];
    async function toHost(m) {
      if (m.pic) return pics && pics.toHost(m);
      if (m.rt) return m.game === G.id && G.rt && G.rt(m.rt, C);
      if (m.pl) return Plays.add(m.pl);
      if (m.hi) return cast(); // 剛接回來的手機，馬上給它現況
      if (m.ask) { // 剛進房：互相補齊戰績
        const mine = Plays.all(), has = new Set(Array.isArray(m.has) ? m.has : []), ids = new Set(mine.map(g => g.id));
        net.send({ to: m.ask, need: [...has].filter(i => !ids.has(i)) });
        cast(); // 剛到的人馬上看到畫面，不用等下一次廣播
        return chunk(mine.filter(g => !has.has(g.id)), 40).forEach(pl => net.send({ to: m.ask, pl }));
      }
      if (m.game !== G.id) m.box = m.acts = null; // 還停在上一款遊戲的手機：只算在場，動作不算
      if (m.box) { try { m.acts = await pair.open(m.pk, m.box); } catch (e) { return; } }
      if (eng.recv(m, Date.now())) cast();
    }
    async function toPlayer(m) {
      if (m.pic) return pics && pics.toPlayer(m);
      if (m.rt) return m.game === G.id && G.rt && G.rt(m.rt, C);
      if (m.to) {
        if (m.to !== dev) return;
        if (m.need) synced = true, chunk(Plays.all().filter(g => m.need.includes(g.id)), 40).forEach(pl => net.send({ pl }));
        if (m.pl) Plays.add(m.pl);
        return;
      }
      if (m.go) return m.n > vn && (known(m.go) || own(m.go)) && m.go !== G.id && follow(m.go, m.n + 1);
      if (m.away) { away = true; return status(); }
      if (!m.v || m.n <= vn) return;
      if (m.game !== G.id) return known(m.game) && follow(m.game, m.n);
      let x = null; if (m.x && m.x[dev]) try { x = await pair.open(m.pk, m.x[dev]); } catch (e) {}
      if (m.n <= vn) return;
      const first = !V; vn = m.n; away = false; hpk = m.pk; apply(m.v, x); if (first) sync();
    }
    async function sync() { // 玩家：送出目前狀態與還沒被收到的動作
      if (!playing() || !code || !net) return;
      if (!eng && !synced) net.send({ ask: dev, has: Plays.all().map(g => g.id) });
      if (!joined) return;
      const m = { game: G.id, dev, role: name, name, pk: pair.pk };
      if (eng) { if (eng.recv({ ...m, acts }, Date.now())) cast(); return; }
      if (acts.length && hpk) m.box = await pair.seal(hpk, acts);
      net.send(m);
    }
    // any：不管現在到哪個階段都算數（例如交詞）
    function act(a, any) { lastK = Math.max(lastK + 1, Date.now()); acts.push({ k: lastK, t: any ? null : V.t, a }); if (navigator.vibrate) navigator.vibrate(15); draw(); sync(); }
    const cmd = (c, arg) => { if (eng && eng.cmd(c, arg, Date.now())) cast(); };
    async function connect() {
      setTimeout(() => { if (!gone) Swap.warm(G.id); }, 1500);
      joinedAt = Date.now();
      const onMsg = m => { if (m && !gone) (host() ? toHost : toPlayer)(m); }, onLink = (n, fresh) => { links = n; if (!fresh || gone) return; if (host()) return cast(); if (net && V) net.send({ hi: dev }); sync(); };
      if (keep0) { pair = keep0.pair; net = keep0.net; wl = keep0.wl; synced = keep0.synced; net.use(onMsg, onLink); if (!host()) net.send({ hi: dev }); return sync(); }
      pair = await Pair(() => load('key'), v => save('key', v));
      net = await Net(HALL, code, host() ? 'host' : 'player', onMsg, onLink);
      sync(); awake();
    }
    every(() => { if (eng && eng.tick(Date.now())) cast(); }, 300);
    every(() => { if (eng) cast(); }, 3000);
    let beat = 0;
    every(() => { if (gone) return; if (code && (acts.length || !me() || (!eng && !synced) || ++beat % 5 === 0)) sync(); status(); }, 1000);
    function status() {
      let t = '';
      if (code && net) {
        if (!links && Date.now() - joinedAt > 6000) t = '連線中斷，正在重連。若一直沒好，換用行動網路試試';
        else if (!host() && V && (away || Date.now() - lastAt > 8000)) t = '主持人暫時離線，回來就會繼續';
      }
      bar.hidden = !t; if (bar.textContent !== t) bar.textContent = t;
    }
    async function awake() { try { wl = await navigator.wakeLock.request('screen'); } catch (e) {} }
    on(document, 'click', () => { if (host()) Voice.wake(); });
    on(document, 'pointerdown', () => { if (code && (!wl || wl.released)) awake(); }); // 換頁後有些手機要碰一下才准保持亮著
    on(window, 'pageshow', e => { if (e.persisted) location.reload(); });
    on(document, 'visibilitychange', () => { if (gone || !code) return; if (document.hidden) { if (host() && net) net.send({ away: 1 }); } else { awake(); if (host()) cast(); else { if (net) net.send({ hi: dev }); sync(); } } });

    /* ---------- 進出房間 ---------- */
    let unhold = () => {};
    const hold = () => navigator.locks ? new Promise(r => navigator.locks.request('hnct-' + HK, { ifAvailable: true }, l => { r(!!l); return l ? new Promise(f => { unhold = f; }) : null; })) : Promise.resolve(true);
    // 換遊戲：主持人把房間打包給下一頁，其他手機收到新遊戲的廣播就跟過去
    function travel(g) {
      gone = true; Voice.stop(); clearTimeout(castT); off.forEach(f => f()); bar.hidden = true;
      if (net && Swap.can(G.id, g, host())) { net.pause(); if (window.Fx && Fx.curtain) Fx.curtain((GAMES[g] || { t: '選遊戲' }).t); return Swap.to(g, code, { net, pair, wl, synced, unhold, host: host(), vn }, G.id); }
      if (window.Fx && Fx.curtain) Fx.curtain((GAMES[g] || { t: '選遊戲' }).t);
      if (net) { const n = net; net = null; setTimeout(() => n.close(), host() ? 240 : 0); } unhold(); setTimeout(() => jump(place(g, code)), host() ? 250 : 0); // 主持人等「換遊戲」的通知送出去再走
    }
    function change(g) {
      if (gone) return; const n = vn = Math.max(vn + 1, Date.now()), o = own(g); if (net) { net.send({ go: g, n }); if (o) net.keep({ go: g, n }); } // 留一張字條在中繼站，晚到的手機也會跟過去
      eng.again(Date.now()); if (o) { save(o[0], { code, mode, hop: 1, at: Date.now() }); if (joined) save(o[1], { code, in: true, hop: 1 }); }
      save(HK, { game: o ? HALL : g, code, mode, move: 1, s: Core.pack(eng.s, G.id), at: Date.now() }); travel(g); }
    function follow(g, n) { if (gone) return; if (own(g)) save(own(g)[1], { code, in: joined, hop: 1 }); try { sessionStorage.setItem('hnct-hop', JSON.stringify([code, n - 1])); } catch (e) {} travel(g); }
    async function hostRoom(saved, cfg) {
      if (saved && saved.game !== G.id) return location.replace(place(saved.game, saved.code));
      if (keep0) { unhold = keep0.unhold; vn = keep0.vn; } else if (!await hold()) { msg = '這個瀏覽器的另一個分頁正在主持，請先關掉它'; return go('home'); }
      code = saved ? saved.code : String(crypto.getRandomValues(new Uint32Array(1))[0] % 900000 + 100000); if (saved) mode = saved.mode;
      eng = saved && saved.move ? Core.unpack(G.Engine, saved.s, G.id, { ...G.cfg }) : new G.Engine(saved && saved.s, cfg); if (pics) pics.sweep(eng.pics(), 36e5); history.replaceState(null, '', '#' + code); joined = playing() && !!name;
      await connect(); cast();
    }
    function joinRoom() {
      try { const [c, n] = JSON.parse(sessionStorage.getItem('hnct-hop')); if (c === code) vn = n; } catch (e) {} // 不理會上一款遲到的廣播
      history.replaceState(null, '', '#' + code); const r = load(RK); joined = !!(name && r && r.code === code && r.in);
      go(joined ? 'wait' : 'name'); connect();
    }
    const keep = () => save(RK, { code, in: joined, at: Date.now() });
    async function leave() { gone = true; if (net) net.close(); if (eng && pics) await pics.sweep([], 0); if (eng) localStorage.removeItem('hnct-' + HK); localStorage.removeItem('hnct-' + RK); Back.home(); }
    function pause() { Voice.stop(); if (eng) cast(); gone = true; if (net) net.close(); net = null; unhold(); Back.home(); } // 先離開，房間和位子都留著，主畫面可以回來

    /* ---------- 返回：主持人帶全場回主畫面，玩家只離開自己 ---------- */
    function rejoin() { joined = true; go('wait'); sync(); }
    function backTo() {
      if (gone) return null;
      if (!V || (playing() && !joined)) {
        if (page === 'home') return G.id === HALL ? null : { go: Back.home };
        if (page === 'create') return { go: () => go('home') };
        return { go: V && me() ? rejoin : leave };
      }
      if (!host() && V.kicked.includes(dev) || playing() && !me()) return { go: leave };
      const rest = V.phase === 'lobby' || V.phase === 'end';
      if (rest && over) return { go: () => nav('') };
      if (!host()) return { ask: '離開房間？', note: rest ? '房間還在，隨時可以回來' : '大家會繼續玩，你隨時可以回來', yes: '離開', go: pause };
      if (G.id === HALL) return { ask: '離開房間？', note: '大家會先暫停，回來就能繼續', yes: '離開', go: pause };
      return rest ? { go: () => change(HALL) } : { ask: '結束這場？', note: '大家會一起回到選遊戲', yes: '結束', go: () => change(HALL) };
    }

    /* ---------- 畫面 ---------- */
    let viewKey = '', patch = null;
    const go = p => { page = p; viewKey = ''; draw(); };
    const nav = p => { if (V) { over = p; viewKey = ''; draw(); } else go(p); };
    // key 相同只呼叫 patch 更新內容，不重建（避免打字、按住時中斷）
    function show(key, build) {
      if (key !== viewKey) {
        viewKey = key; patch = null; const r = build(), b = (r.bar || []).filter(Boolean);
        $.className = (b.length ? 'bar ' : '') + (V && !playing() ? 'tv' : '');
        $.replaceChildren(...r.body.flat(3).filter(Boolean), ...(b.length ? [h('div.hb', null, b)] : [])); patch = r.patch || null; scrollTo(0, 0); if (patch) patch(); Back.up(); if (window.Sfx) Sfx.up(host()); if (window.Fx) Fx.show($, key); return;
      }
      if (patch) patch();
    }
    function seg(label, opts, get, set) {
      const bs = opts.map(([v, t]) => h('button', { type: 'button', 'aria-pressed': String(get() === v), onclick: () => { set(v); bs.forEach((b, i) => b.setAttribute('aria-pressed', String(opts[i][0] === v))); } }, t));
      return h('fieldset', null, h('legend', null, label), h('div.seg', null, bs));
    }
    function ident() { // 只有名字；同一場不能重複，換手機時也靠它接回原本的位子
      const nm = h('input.in', { maxlength: 10, placeholder: '你的名字', 'aria-label': '名字', autocomplete: 'off', value: name }), val = () => clean(nm.value, 10);
      return { el: nm, busy: () => !!V && V.players.some(p => p.role === val() && p.on && p.dev !== dev),
        ok() { if (!val()) { nm.focus(); return false; } name = val(); save('name', name); return true; } };
    }
    const C = { // 給各遊戲用的工具
      rt: o => { if (net && !gone) net.send({ rt: o, game: G.id }); }, // 不存檔、掉了也沒關係的即時訊息：玩家送給主持人，主持人送給全場；由 Party.run 的 rt(內容, C) 收
      h, act, cmd, seg, load, save, pics, redraw: () => draw(), get V() { return V; }, get X() { return X; }, get me() { return me(); }, get host() { return host(); }, get playing() { return playing(); },
      name: id => (V.players.find(p => p.id === id) || {}).name || '？',
      pend: type => { const a = [...acts].reverse().find(a => a.a.type === type && (a.t == null || a.t === V.t)); return a ? a.a : null; }, // 已按下、還沒被主持人收到的動作
      tell(text) { const k = V.g + '.' + V.t; if (!host() || told === k) return; told = k; Voice.tell(text); }, // 主持人的裝置念旁白，每個階段一次，大家就知道該看手機了
      stop() { let armed = 0; const b = h('button.btn.b2', { onclick: () => { if (!armed) { armed = 1; b.textContent = '確定結束？'; setTimeout(() => { armed = 0; b.textContent = '結束'; }, 2500); } else { eng.again(Date.now()); cast(); } } }, '結束'); return b; },
      endBar: () => host() ? [h('button.btn.b2', { onclick: () => nav('games') }, '換遊戲'), h('button.btn', { onclick: () => { eng.again(Date.now()); cast(); } }, '再玩一場')] : null,
      // 電腦說過的話。回傳 { el, up }
      chat() { const el = h('ul.say'); let k = ''; return { el, up() { const a = V.said || [], n = a.map(m => m.k).join(); el.hidden = !a.length; if (n === k) return; k = n; el.replaceChildren(...[...a].reverse().map(m => h('li', null, h('b', null, C.name(m.id)), h('span', null, m.x)))); } }; },
      // 按住才顯示，避免被旁邊的人看到。content() 回傳要顯示的內容，onSeen 在第一次放開時呼叫
      peek(label, content, onSeen) {
        const face = h('span', null, label), b = h('button.peek', { type: 'button' }, face); let on = 0;
        const set = v => { if (on === v) return; on = v; b.classList.toggle('on', !!v); face.replaceChildren(...(v ? [content()].flat() : [label])); if (!v && onSeen) onSeen(); };
        b.addEventListener('pointerdown', e => { try { b.setPointerCapture(e.pointerId); } catch (x) {} set(1); });
        for (const t of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) b.addEventListener(t, () => set(0));
        b.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); set(1); } }); b.addEventListener('keyup', () => set(0));
        b.addEventListener('contextmenu', e => e.preventDefault()); return b;
      },
      // 投票畫面。vote：伺服器給的 { c, v, done }；mine：我已投給誰。先選人再按下方按鈕確認
      ballot({ verb = '投給', vote, mine, onVote, force }) {
        let sel = ''; const can = me() && vote().v.includes(me().id) && !(vote().c.length === 1 && vote().c[0] === me().id), st = h('p.st', { role: 'status' });
        const rows = vote().c.map(id => { const tick = h('small'), b = h(can ? 'button' : 'div', can && { type: 'button', onclick: () => { sel = id; up(); } }, h('span', null, C.name(id)), tick); return { id, b, tick }; });
        const ok = h('button.btn', { onclick: () => { if (now()) return force && host() ? force() : null; if (sel) { onVote(sel); up(); } } });
        const fb = host() && force ? h('button.btn.b2', { onclick: force }, '直接開票') : null, now = () => mine();
        const up = () => {
          const v = vote(); if (!v) return; const m = now(), pick = m || sel;
          rows.forEach(r => { r.b.classList.toggle('sel', r.id === pick); r.b.classList.toggle('dim', !!m && r.id !== m); r.tick.textContent = v.done.includes(r.id) ? '已投' : ''; if (can) { r.b.disabled = !!m || r.id === me().id; r.b.setAttribute('aria-pressed', String(r.id === pick)); } });
          st.textContent = `${v.done.length} / ${v.v.length} 人已投`;
          if (fb) fb.hidden = !can || !!m;
          ok.hidden = !can && !fb; ok.disabled = can && !m && !sel || !!m && !fb; ok.textContent = m || !can ? (fb ? '直接開票' : '已投 ' + (m ? C.name(m) : '')) : sel ? verb + ' ' + C.name(sel) : '選一個人';
          if (!can && fb) ok.onclick = force;
        };
        return { body: [st, h('div.vote', { cls: rows.length > 8 ? 'many' : '' }, rows.map(r => r.b))], bar: can || fb ? [fb, ok] : null, patch: up };
      }
    };
    function draw() {
      if (joined && !host() && V && !me() && V.players.some(p => p.role === name && p.on)) { joined = false; keep(); msg = '「' + name + '」有人用了，換一個。如果是你自己換手機，等 20 秒再試'; page = 'name'; viewKey = ''; }
      if (host() && playing() && !joined) page = 'name';
      if (!V || (playing() && !joined)) return ({ home, create, name: askName, wait }[page])();
      if (!host() && V.kicked.includes(dev)) return show('kick', () => ({ body: [h('div.home', null, h('h1', null, '你已被移出房間'), h('button.btn', { onclick: leave }, '回首頁'))] }));
      if (playing() && !me()) return wait();
      if (V.phase !== 'lobby' && V.phase !== 'end') over = '';
      if (over) return gamesView();
      if (V.phase === 'lobby') return lobby();
      const s = G.screens[V.phase](C); show([V.phase, V.g, s.key].join(), s.build);
    }
    const again = () => { // 回到還在的房間
      const r = Back.room(), l = G.id === HALL && Back.last(), t = l && GAMES[l.game];
      return [r && h('button.btn', { onclick: () => { if (r.host) return hostRoom(load(HK)); code = r.code; joinRoom(); } }, (r.host ? '繼續主持 ' : '回到房間 ') + r.code), t && t.own && h('button.btn', { cls: r ? 'b2' : '', onclick: () => location.replace(place(l.game, l.code)) }, `回到「${t.t}」`)].filter(Boolean);
    };
    const face = (k, g) => [h('img', { src: '../' + k + '/hero.webp', alt: '' }), h('b', null, g.t), h('small', null, [g.sub, g.sub && h('br'), g.min + ' 人以上', g.bots && [h('br'), '可加電腦']])];
    const tiles = () => h('ul.games', null, Object.entries(GAMES).filter(([k]) => k !== G.id).map(([k, g]) => h('li', null, h('button', { type: 'button', onclick: () => change(k) }, face(k, g)))));
    function menu() { // 總入口：先選遊戲，點一款才開房
      show('home', () => { const m = msg; msg = '';
        return { body: [h('h1.logo.menu', null, G.logo[0], h('b', null, G.logo[1])), m && h('p.err', { role: 'alert' }, m), again(), h('ul.games', null, Object.entries(GAMES).map(([k, g]) => h('li', null, h('a', { href: '../' + k + '/' }, face(k, g)))))] }; });
    }
    function home() {
      if (G.id === HALL) return menu();
      show('home', () => {
        const re = again(), can = re.length > 0;
        const c = h('input.in.code', { inputmode: 'numeric', maxlength: 6, placeholder: '輸入 6 位數房號', 'aria-label': '房號', autocomplete: 'off', oninput: () => { c.value = c.value.replace(/\D/g, ''); if (c.value.length === 6) { code = c.value; joinRoom(); } } });
        const m = msg; msg = '';
        return { body: [h('div.home.hero', null, h('h1.logo', null, G.logo[0], h('br'), h('b', null, G.logo[1]), G.sub && h('small', null, G.sub)), m && h('p.err', { role: 'alert' }, m), c,
          re, h('button.btn', { cls: can ? 'b2' : '', onclick: () => go('create') }, '開新房間'))] };
      });
    }
    function create() {
      show('create', () => {
        const who = ident(), nb = h('div', { hidden: mode === 'tv' }, who.el);
        return { body: [h('h1', null, '開新房間'), seg('這台裝置', [['play', '我也要玩'], ['tv', '只當大螢幕']], () => mode, v => { mode = v; nb.hidden = v === 'tv'; }), nb,
          h('button.btn', { onclick: () => { if (mode === 'tv' || who.ok()) hostRoom(null, { ...G.cfg }); } }, '開房間')] };
      });
    }
    function askName() {
      show('name', () => {
        const who = ident(), er = h('p.err', { role: 'alert' }, msg), t0 = Date.now(), st = h('p.mut', { role: 'status' }); msg = '';
        const up = () => { st.textContent = '房號 ' + code + (V ? '' : Date.now() - t0 > 9000 ? '，還沒找到。請確認房號，並請主持人保持畫面開著' : '，連線中…'); };
        const T = setInterval(() => viewKey === 'name' ? up() : clearInterval(T), 1000);
        return { patch: up, body: [h('form.home', { onsubmit: e => { e.preventDefault(); if (who.busy()) return er.textContent = '這個名字有人用了，換一個'; if (!who.ok()) return; joined = true; if (!host()) keep(); go('wait'); sync(); } }, st, h('h1', null, '你是誰？'), who.el, er, h('button.btn', null, V && me() ? '確定' : '加入'))] };
      });
    }
    function wait() {
      show('wait', () => {
        const s = h('p.mut', { role: 'status' }, '正在加入房間 ' + code + '…');
        setTimeout(() => { if (!V) s.textContent = '還沒找到房間 ' + code + '。請確認房號，並請主持人保持畫面開著'; }, 9000);
        return { body: [h('div.home', null, h('h1', null, '嗨，' + name), s)] };
      });
    }
    const url = () => location.origin + location.pathname + '?openExternalBrowser=1#' + code; // 從 LINE 點開時改用手機的瀏覽器，名字和戰績才會留著
    function qr() {
      const q = qrcode(0, 'M'); q.addData(url()); q.make(); const n = q.getModuleCount(); let d = ''; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
      const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', `-1 -1 ${n + 2} ${n + 2}`); s.setAttribute('role', 'img'); s.setAttribute('aria-label', '加入房間的 QR Code'); s.setAttribute('shape-rendering', 'crispEdges'); s.innerHTML = `<path d="${d}" fill="#04201f"/>`; return s;
    }
    async function share(b) {
      const text = (G.id === HALL ? '一起玩遊戲' : `來玩「${G.title}」`) + `，房號 ${code}`;
      try { if (navigator.share && matchMedia('(pointer:coarse)').matches) return await navigator.share({ text, url: url() }); await navigator.clipboard.writeText(text + '\n' + url()); b.textContent = '已複製連結'; setTimeout(() => b.textContent = '分享邀請連結', 1800); }
      catch (e) { if (e.name !== 'AbortError') prompt('複製這個連結給朋友', url()); }
    }
    function lobby() {
      const g = G.lobby ? G.lobby(C) : { key: '', build: () => ({ body: [] }) };
      show(['lobby', V.g, g.key, joined].join(), () => {
        const r = g.build(), ul = h('ul.ppl'), hd = h('p.hd'), bt = G.start ? h('button.btn', { onclick: () => cmd('start') }) : null, sb = h('button.btn.b2', { onclick: () => share(sb) }, '分享邀請連結'); let sig = '';
        const can = host() && G.Engine.bots, lack = () => (G.least ? G.least(V.cfg) : GAMES[G.id].min) - V.players.length, more = can && h('button.btn.b2', { onclick: () => { let n = Math.max(1, lack()); while (n-- && eng.addBot()); cast(); } });
        const sec = can && seg('電腦每次講', [[5, '5 秒'], [10, '10 秒'], [15, '15 秒']], () => V.sec, v => { eng.s.sec = v; cast(); });
        return { patch() {
          const ps = V.players, ok1 = p => p.bot || !G.ready || G.ready(p); if (r.patch) r.patch(); const nb = ps.filter(p => p.bot).length; hd.textContent = ps.length ? ps.length + ' 人加入' + (nb ? `，含 ${nb} 位電腦` : '') : '等朋友加入…'; if (can) { const n = lack(); more.textContent = n > 1 ? `加 ${n} 位電腦，湊滿 ${n + ps.length} 人` : '加 1 位電腦'; sec.hidden = !nb; }
          const k = ps.map(p => p.id + p.on + p.name + (G.ready ? ok1(p) : '')).join(); if (k !== sig) { sig = k; ul.replaceChildren(...ps.map(p => h('li', { cls: (ok1(p) ? 'rd' : '') + (G.ready ? ' tk' : '') + (p.on ? '' : ' off') }, p.name + (me() === p ? '（你）' : ''), host() && me() !== p && h('button', { 'aria-label': '移除' + p.name, onclick: () => { eng.kick(p.id); cast(); } }, '×')))); }
          if (!G.start) return; const [ok, t] = G.start(V); bt.disabled = !ok; bt.textContent = t;
        }, body: [host() && h('section.join', null, qr(), h('div', null, h('p', null, '房號'), h('div.rc.num', null, code.slice(0, 3) + ' ' + code.slice(3)), !playing() && h('p', null, location.host + location.pathname))),
          playing() && host() && sb, !host() && h('p.mut', null, '房號 ' + code), playing() && r.body, host() && G.id === HALL && tiles(), host() && G.options && h('div', { onclick: () => cast() }, G.options(C, eng.s.cfg)), h('section.qf', null, hd, ul, more), sec,
          playing() && h('div.ct', null, h('button.lnk', { onclick: () => { joined = false; go('name'); } }, '改名字'))], bar: host() && G.start && [h('button.btn.b2', { onclick: () => nav('games') }, '換遊戲'), bt] };
      });
    }
    function gamesView() {
      show('games', () => {
        return { body: [h('h1', null, '選遊戲'), tiles()] };
      });
    }
    /* ---------- 啟動 ---------- */
    Back.on(backTo, () => code);
    (async () => {
      if (keep0) { if (keep0.host) return hostRoom(load(HK)); code = keep0.net.code; return joinRoom(); }
      const m = location.hash.match(/^#(\d{6})$/), old = load(HK); if (!m) return home();
      if (old && old.code === m[1]) for (let k = 0; k < (old.move ? 10 : 1); k++) { // 剛換過來時，上一頁可能還沒完全放手
        const st = navigator.locks ? await navigator.locks.query() : { held: [] }; if (!st.held.some(l => l.name === 'hnct-' + HK)) return hostRoom(old); await new Promise(r => setTimeout(r, 200));
      }
      code = m[1]; joinRoom();
    })();
    on(window, 'hashchange', () => { if (/^#\d{6}$/.test(location.hash) && location.hash.slice(1) !== code) location.reload(); });
  }
  window.Party = { run };
})();
