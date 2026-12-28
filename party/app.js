// 共用畫面與流程：首頁、開房、選角色、大廳、戰績、連線。各遊戲用 Party.run({...}) 接上，寫法見 README.md
(function () {
  const $ = document.getElementById('app'), bar = document.getElementById('net'), { clean, cleanPlay, tally } = Core;
  const TITLES = { quiz: '算你厲害', undercover: '誰是臥底', werewolf: '狼人殺', banquet: '辦桌有內鬼', bluff: '講得跟真的一樣', taboo: '你剛剛說了' };
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem('hnct-' + k)) ?? d; } catch (e) { return d; } };
  const save = (k, v) => { try { localStorage.setItem('hnct-' + k, JSON.stringify(v)); } catch (e) {} };
  const h = (tag, a, ...kids) => {
    const [t, ...c] = tag.split('.'), e = document.createElement(t); if (c.length) e.className = c.join(' ');
    for (const k in a || {}) { const v = a[k]; if (v == null || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'value') e.value = v; else if (k === 'cls') e.className += ' ' + v; else e.setAttribute(k, v === true ? '' : v); }
    e.append(...kids.flat(3).filter(x => x != null && x !== false)); return e;
  };
  const day = t => new Date(t).toLocaleString('zh-TW', { month: 'numeric', day: 'numeric', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false });

  /* ---------- 戰績：每支手機各存一份，進房時互相補齊 ---------- */
  const Plays = {
    all: () => load('plays', []),
    add(list) {
      const a = this.all(), ids = new Set(a.map(g => g.id)), more = list.map(cleanPlay).filter(g => g && !ids.has(g.id));
      if (more.length) save('plays', [...a, ...more].sort((x, y) => y.at - x.at).slice(0, 500)); return more.length;
    }
  };

  function run(G) {
    let dev = load('id'); if (!dev) save('id', dev = [...crypto.getRandomValues(new Uint8Array(10))].map(b => (b % 36).toString(36)).join(''));
    const HK = 'host-' + G.id, RK = 'room-' + G.id;
    let role = load('role', ''), name = load('name', ''), mode = 'play', page = 'home', over = '', msg = '', curR = '';
    let code = '', net = null, pair = null, eng = null, hpk = '', joined = false, joinedAt = 0, links = 0, vn = 0, lastAt = 0;
    let V = null, X = null, acts = [], lastK = 0, roles = [], synced = false, savedPlay = '';
    const host = () => !!eng, playing = () => !eng || mode === 'play', me = () => (V && playing() && V.players.find(p => p.dev === dev)) || null;

    // 要傳圖片的遊戲載入 pics.js，並在規則裡提供 pics()：還在用的圖片代號
    const pics = window.Pics ? Pics({ game: G.id, dev, host, send: o => net && net.send(o), known: d => eng.s.players.some(p => p.dev === d) }) : null;
    if (pics) { const old = load(HK); if (!old || Date.now() - old.at >= 864e5) pics.sweep([], 36e5); }

    /* ---------- 連線 ---------- */
    function apply(v, x) {
      V = v; X = x; lastAt = Date.now(); V.t0 = performance.now() - v.el;
      const p = me(); if (p) acts = acts.filter(a => a.k > p.ack);
      if (v.play && v.play.id !== savedPlay) { savedPlay = v.play.id; Plays.add([v.play]); }
      draw();
    }
    let castT = 0; const boxes = {};
    async function box(p) { // 內容沒變就沿用上次加密的結果
      const o = eng.secret(p); if (o == null || !p.pk) return null;
      const k = p.pk + JSON.stringify(o); if (!boxes[p.id] || boxes[p.id].k !== k) boxes[p.id] = { k, b: await pair.seal(p.pk, o) }; return boxes[p.id].b;
    }
    function cast() { // 主持人：存檔、更新自己的畫面、廣播
      save(HK, { code, mode, s: eng.s, at: Date.now() });
      const mine = eng.s.players.find(p => p.dev === dev);
      apply(JSON.parse(JSON.stringify(eng.view(Date.now()))), playing() ? (mine ? eng.secret(mine) : null) : eng.screen ? eng.screen() : null);
      if (!castT) castT = setTimeout(async () => {
        castT = 0; if (!net) return;
        const v = eng.view(Date.now()), n = vn = Math.max(vn + 1, Date.now()), x = {};
        for (const p of [...eng.s.players]) if (p.dev !== dev) { try { const b = await box(p); if (b) x[p.dev] = b; } catch (e) {} }
        net.send({ n, v, x, pk: pair.pk });
      }, 120);
    }
    const chunk = (a, n) => a.length ? [a.slice(0, n), ...chunk(a.slice(n), n)] : [];
    async function toHost(m) {
      if (m.pic) return pics && pics.toHost(m);
      if (m.pl) return Plays.add(m.pl);
      if (m.ask) { // 剛進房：給角色名單，並互相補齊戰績
        const mine = Plays.all(), has = new Set(Array.isArray(m.has) ? m.has : []), ids = new Set(mine.map(g => g.id));
        net.send({ to: m.ask, roles: roleNames(), need: [...has].filter(i => !ids.has(i)) });
        return chunk(mine.filter(g => !has.has(g.id)), 40).forEach(pl => net.send({ to: m.ask, pl }));
      }
      if (m.box) { try { m.acts = await pair.open(m.pk, m.box); } catch (e) { return; } }
      if (eng.recv(m, Date.now())) cast();
    }
    async function toPlayer(m) {
      if (m.pic) return pics && pics.toPlayer(m);
      if (m.to) {
        if (m.to !== dev) return;
        if (m.roles) { synced = true; roles = m.roles.map(r => clean(r, 10)).filter(Boolean); if (patch) patch(); }
        if (m.need) chunk(Plays.all().filter(g => m.need.includes(g.id)), 40).forEach(pl => net.send({ pl }));
        if (m.pl) { Plays.add(m.pl); if (patch) patch(); }
        return;
      }
      if (!m.v || m.n <= vn) return;
      let x = null; if (m.x && m.x[dev]) try { x = await pair.open(m.pk, m.x[dev]); } catch (e) {}
      if (m.n <= vn) return;
      const first = !V; vn = m.n; hpk = m.pk; apply(m.v, x); if (first) sync();
    }
    async function sync() { // 玩家：送出目前狀態與還沒被收到的動作
      if (!playing() || !code || !net) return;
      if (!eng && !synced) net.send({ ask: dev, has: Plays.all().map(g => g.id) });
      if (!joined) return;
      const m = { dev, role, name, pk: pair.pk };
      if (eng) { if (eng.recv({ ...m, acts }, Date.now())) cast(); return; }
      if (acts.length && hpk) m.box = await pair.seal(hpk, acts);
      net.send(m);
    }
    // any：不管現在到哪個階段都算數（例如交詞）
    function act(a, any) { lastK = Math.max(lastK + 1, Date.now()); acts.push({ k: lastK, t: any ? null : V.t, a }); if (navigator.vibrate) navigator.vibrate(15); draw(); sync(); }
    const cmd = (c, arg) => { if (eng && eng.cmd(c, arg, Date.now())) cast(); };
    async function connect() {
      joinedAt = Date.now();
      pair = await Pair(() => load('key'), v => save('key', v));
      net = await Net(G.id, code, host() ? 'host' : 'player', m => { if (m) (host() ? toHost : toPlayer)(m); }, n => { const up = !links && n; links = n; if (up) host() ? cast() : sync(); });
      sync(); awake();
    }
    setInterval(() => { if (eng && eng.auto(Date.now())) cast(); }, 300);
    setInterval(() => { if (eng) cast(); }, 3000);
    let beat = 0;
    setInterval(() => { if (code && (acts.length || !me() || (!eng && !synced) || ++beat % 5 === 0)) sync(); status(); }, 1000);
    function status() {
      let t = '';
      if (code && net) {
        if (!links && Date.now() - joinedAt > 6000) t = '連線中斷，正在重連。若一直沒好，換用行動網路試試';
        else if (!host() && V && Date.now() - lastAt > 12000) t = '主持人暫時離線，回來就會繼續';
      }
      bar.hidden = !t; if (bar.textContent !== t) bar.textContent = t;
    }
    async function awake() { try { await navigator.wakeLock.request('screen'); } catch (e) {} }
    document.addEventListener('visibilitychange', () => { if (!document.hidden && code) { awake(); host() ? cast() : sync(); } });

    /* ---------- 進出房間 ---------- */
    const hold = () => navigator.locks ? new Promise(r => navigator.locks.request('hnct-' + HK, { ifAvailable: true }, l => { r(!!l); return l ? new Promise(() => {}) : null; })) : Promise.resolve(true);
    async function hostRoom(saved, cfg) {
      if (!await hold()) { msg = '這個瀏覽器的另一個分頁正在主持，請先關掉它'; return go('home'); }
      code = saved ? saved.code : String(crypto.getRandomValues(new Uint32Array(1))[0] % 900000 + 100000); if (saved) mode = saved.mode;
      eng = new G.Engine(saved && saved.s, cfg); if (pics) pics.sweep(eng.pics(), 36e5); history.replaceState(null, '', '#' + code); joined = playing() && !!role;
      await connect(); cast();
    }
    function joinRoom() {
      history.replaceState(null, '', '#' + code); const r = load(RK); joined = !!(role && r && r.code === code && r.in);
      go(joined ? 'wait' : 'name'); connect();
    }
    const keep = () => save(RK, { code, in: joined });
    async function leave() { if (net) net.close(); if (eng && pics) await pics.sweep([], 0); if (eng) localStorage.removeItem('hnct-' + HK); localStorage.removeItem('hnct-' + RK); location.replace(location.pathname); }

    /* ---------- 畫面 ---------- */
    let viewKey = '', patch = null;
    const go = p => { page = p; viewKey = ''; draw(); };
    const nav = p => { if (V) { over = p; viewKey = ''; draw(); } else go(p); };
    // key 相同只呼叫 patch 更新內容，不重建（避免打字、按住時中斷）
    function show(key, build) {
      if (key !== viewKey) {
        viewKey = key; patch = null; const r = build(), b = (r.bar || []).filter(Boolean);
        $.className = (b.length ? 'bar ' : '') + (V && !playing() ? 'tv' : '');
        $.replaceChildren(...r.body.flat(3).filter(Boolean), ...(b.length ? [h('div.hb', null, b)] : [])); patch = r.patch || null; scrollTo(0, 0);
      }
      if (patch) patch();
    }
    function seg(label, opts, get, set) {
      const bs = opts.map(([v, t]) => h('button', { type: 'button', 'aria-pressed': String(get() === v), onclick: () => { set(v); bs.forEach((b, i) => b.setAttribute('aria-pressed', String(opts[i][0] === v))); } }, t));
      return h('fieldset', null, h('legend', null, label), h('div.seg', null, bs));
    }
    const roleNames = () => [...new Set([...tally(Plays.all(), load('roster', [])).map(x => x.r), ...roles])];
    function ident() { // 角色固定、用來累積戰績；暱稱每場可換
      const box = h('ul.pick'), rl = h('input.in', { maxlength: 10, placeholder: '例如：小明', 'aria-label': '角色', autocomplete: 'off', value: role, oninput: () => mark() });
      const nm = h('input.in', { maxlength: 10, placeholder: '沒填就用角色名', 'aria-label': '這場的暱稱', autocomplete: 'off', value: name === role ? '' : name });
      const lab = h('p.hd'), busy = r => !!V && V.players.some(p => p.role === r && p.on && p.dev !== dev); let sig = null;
      const mark = () => box.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.r === clean(rl.value, 10))));
      const up = () => {
        const R = roleNames().sort((a, b) => a.localeCompare(b, 'zh-TW')), k = R.map(r => r + busy(r)).join('|'); if (k === sig) return; sig = k;
        lab.textContent = R.length ? '選你的角色，或輸入新的' : '建立你的角色';
        box.replaceChildren(...R.map(r => h('li', null, h('button', { type: 'button', 'data-r': r, disabled: busy(r), onclick: () => { rl.value = r; mark(); } }, r + (busy(r) ? '（已在場上）' : ''))))); mark();
      };
      up();
      return { up, el: h('div.qf', null, lab, box, rl, h('p.hd', { style: 'margin-top:8px' }, '這場的暱稱'), nm), busy: () => busy(clean(rl.value, 10)),
        ok() { const r = clean(rl.value, 10); if (!r) { rl.focus(); return false; } role = r; name = clean(nm.value, 10) || r; save('role', role); save('name', name); return true; } };
    }
    const C = { // 給各遊戲用的工具
      h, act, cmd, seg, load, save, pics, redraw: () => draw(), get V() { return V; }, get X() { return X; }, get me() { return me(); }, get host() { return host(); }, get playing() { return playing(); },
      name: id => (V.players.find(p => p.id === id) || {}).name || '？',
      pend: type => { const a = [...acts].reverse().find(a => a.a.type === type && (a.t == null || a.t === V.t)); return a ? a.a : null; }, // 已按下、還沒被主持人收到的動作
      stop() { let armed = 0; const b = h('button.btn.b2', { onclick: () => { if (!armed) { armed = 1; b.textContent = '確定結束？'; setTimeout(() => { armed = 0; b.textContent = '結束'; }, 2500); } else { eng.again(Date.now()); cast(); } } }, '結束'); return b; },
      endBar: () => host() ? [h('button.btn.b2', { onclick: leave }, '離開'), h('button.btn', { onclick: () => { eng.again(Date.now()); cast(); } }, '再玩一場')] : null,
      endLinks: () => h('div.ct', null, h('button.lnk', { onclick: () => nav('roles') }, '角色戰績'), !host() && h('button.lnk', { onclick: leave }, '離開房間')),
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
      if (joined && !host() && V && !me() && V.players.some(p => p.role === role && p.on)) { joined = false; keep(); msg = '「' + role + '」正在場上。如果是你自己換手機，等 20 秒再試'; page = 'name'; viewKey = ''; }
      if (host() && playing() && !joined) page = 'name';
      if (!V || (playing() && !joined)) return ({ home, create, name: askName, wait, roles: rolesView, role: roleView }[page])();
      if (!host() && V.kicked.includes(dev)) return show('kick', () => ({ body: [h('div.home', null, h('h1', null, '你已被移出房間'), h('button.btn', { onclick: leave }, '回首頁'))] }));
      if (playing() && !me()) return wait();
      if (V.phase !== 'lobby' && V.phase !== 'end') over = '';
      if (over) return ({ roles: rolesView, role: roleView })[over]();
      if (V.phase === 'lobby') return lobby();
      const s = G.screens[V.phase](C); show([V.phase, V.g, s.key].join(), s.build);
    }
    function home() {
      show('home', () => {
        const old = load(HK), can = old && Date.now() - old.at < 864e5;
        const c = h('input.in.code', { inputmode: 'numeric', maxlength: 6, placeholder: '輸入 6 位數房號', 'aria-label': '房號', autocomplete: 'off', oninput: () => { c.value = c.value.replace(/\D/g, ''); if (c.value.length === 6) { code = c.value; joinRoom(); } } });
        const m = msg; msg = '';
        return { body: [h('div.home.hero', null, h('h1.logo', null, G.logo[0], h('br'), h('b', null, G.logo[1]), G.sub && h('small', null, G.sub)), m && h('p.err', { role: 'alert' }, m), c,
          can && h('button.btn', { onclick: () => hostRoom(old) }, '繼續主持 ' + old.code), h('button.btn', { cls: can ? 'b2' : '', onclick: () => go('create') }, '開新房間'),
          roleNames().length > 0 && h('button.lnk', { onclick: () => go('roles') }, '角色戰績'))] };
      });
    }
    function create() {
      show('create', () => {
        const cfg = { ...G.cfg }, who = ident(), nb = h('div', { hidden: mode === 'tv' }, who.el);
        return { body: [h('h1', null, '開新房間'), seg('這台裝置', [['play', '我也要玩'], ['tv', '只當大螢幕']], () => mode, v => { mode = v; nb.hidden = v === 'tv'; }), nb, G.options ? G.options(C, cfg) : null,
          h('button.btn', { onclick: () => { if (mode === 'tv' || who.ok()) hostRoom(null, cfg); } }, '開房間'), h('button.lnk', { onclick: () => go('home') }, '返回')] };
      });
    }
    function askName() {
      show('name', () => {
        const who = ident(), er = h('p.err', { role: 'alert' }, msg), t0 = Date.now(), st = h('p.mut', { role: 'status' }); msg = '';
        const up = () => { who.up(); st.textContent = '房號 ' + code + (V ? '' : Date.now() - t0 > 9000 ? '，還沒找到。請確認房號，並請主持人保持畫面開著' : '，連線中…'); };
        const T = setInterval(() => viewKey === 'name' ? up() : clearInterval(T), 1000);
        return { patch: up, body: [h('form.home', { onsubmit: e => { e.preventDefault(); if (who.busy()) return er.textContent = '這個角色已經在場上，請選別的'; if (!who.ok()) return; joined = true; if (!host()) keep(); go('wait'); sync(); } }, st, h('h1', null, '你是誰？'), who.el, er, h('button.btn', null, V && me() ? '確定' : '加入'),
          !host() && h('button.lnk', { type: 'button', onclick: leave }, '換一個房號'))] };
      });
    }
    function wait() {
      show('wait', () => {
        const s = h('p.mut', { role: 'status' }, '正在加入房間 ' + code + '…');
        setTimeout(() => { if (!V) s.textContent = '還沒找到房間 ' + code + '。請確認房號，並請主持人保持畫面開著'; }, 9000);
        return { body: [h('div.home', null, h('h1', null, '嗨，' + name), s, h('button.lnk', { onclick: leave }, '取消'))] };
      });
    }
    const url = () => location.origin + location.pathname + '?openExternalBrowser=1#' + code; // 從 LINE 點開時改用手機的瀏覽器，角色和戰績才會留著
    function qr() {
      const q = qrcode(0, 'M'); q.addData(url()); q.make(); const n = q.getModuleCount(); let d = ''; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
      const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', `-1 -1 ${n + 2} ${n + 2}`); s.setAttribute('role', 'img'); s.setAttribute('aria-label', '加入房間的 QR Code'); s.setAttribute('shape-rendering', 'crispEdges'); s.innerHTML = `<path d="${d}" fill="#04201f"/>`; return s;
    }
    async function share(b) {
      const text = `來玩「${G.title}」，房號 ${code}`;
      try { if (navigator.share && matchMedia('(pointer:coarse)').matches) return await navigator.share({ text, url: url() }); await navigator.clipboard.writeText(text + '\n' + url()); b.textContent = '已複製連結'; setTimeout(() => b.textContent = '分享邀請連結', 1800); }
      catch (e) { if (e.name !== 'AbortError') prompt('複製這個連結給朋友', url()); }
    }
    const tag = p => p.role !== p.name ? h('small.mut', null, '（' + p.role + '）') : null;
    function lobby() {
      const g = G.lobby ? G.lobby(C) : { key: '', build: () => ({ body: [] }) };
      show(['lobby', V.g, g.key, joined].join(), () => {
        const r = g.build(), ul = h('ul.ppl'), hd = h('p.hd'), bt = h('button.btn', { onclick: () => cmd('start') }), sb = h('button.btn.b2', { onclick: () => share(sb) }, '分享邀請連結'); let sig = '';
        return { patch() {
          const ps = V.players; if (r.patch) r.patch(); hd.textContent = ps.length ? ps.length + ' 人加入' : '等朋友加入…';
          const k = ps.map(p => p.id + p.on + p.name + p.role + (G.ready ? G.ready(p) : '')).join(); if (k !== sig) { sig = k; ul.replaceChildren(...ps.map(p => h('li', { cls: (!G.ready || G.ready(p) ? 'rd' : '') + (G.ready ? ' tk' : '') + (p.on ? '' : ' off') }, p.name + (me() === p ? '（你）' : ''), tag(p), host() && me() !== p && h('button', { 'aria-label': '移除' + p.name, onclick: () => { eng.kick(p.id); cast(); } }, '×')))); }
          const [ok, t] = G.start(V); bt.disabled = !ok; bt.textContent = t;
        }, body: [host() && h('section.join', null, qr(), h('div', null, h('p', null, '房號'), h('div.rc.num', null, code.slice(0, 3) + ' ' + code.slice(3)), !playing() && h('p', null, location.host + location.pathname))),
          playing() && host() && sb, !host() && h('p.mut', null, '房號 ' + code), playing() && r.body, h('section.qf', null, hd, ul),
          h('div.ct', null, h('button.lnk', { onclick: () => nav('roles') }, '角色戰績'), playing() && h('button.lnk', { onclick: () => { joined = false; go('name'); } }, '換暱稱或角色'))], bar: host() && [bt] };
      });
    }
    const pct = o => o.n ? Math.round(o.w / o.n * 100) + '%' : '－', stats = () => tally(Plays.all(), load('roster', []));
    function rolesView() {
      show('roles', () => {
        const R = stats().filter(x => x.n);
        return { body: [h('h1', null, '角色戰績'), !R.length && h('p.mut', null, '還沒有紀錄'), h('ul.gl', null, R.map(x => h('li', null, h('button', { onclick: () => { curR = x.r; nav('role'); } }, h('b', null, x.r), h('span.mut', null, `贏 ${x.w} 場・共 ${x.n} 場`))))), h('button.lnk', { onclick: () => nav(V ? '' : 'home') }, '返回')] };
      });
    }
    function roleView() {
      show('role', () => {
        const x = stats().find(r => r.r === curR), last = Plays.all().filter(g => g.ps.some(p => p.r === curR)).slice(0, 8);
        return { body: [h('button.lnk.back', { onclick: () => nav('roles') }, '← 所有角色'), h('h1.logo.nm', null, curR),
          Object.entries(x ? x.games : {}).map(([g, y]) => h('section.qf', null, h('h2', null, TITLES[g] || g), h('div.stat', null, h('div', null, h('b.num', null, pct(y)), h('span', null, `勝率（${y.w}/${y.n} 場）`)),
            Object.entries(y.ks).filter(([k]) => k).map(([k, z]) => h('div', null, h('b.num', null, pct(z)), h('span', null, `${k}勝率（${z.w}/${z.n} 場）`)))))),
          last.length > 0 && h('h2', null, '最近幾場'), h('ul.rec', null, last.map(g => { const p = g.ps.find(p => p.r === curR); return h('li', null, h('b', null, TITLES[g.game] || g.game), h('b', null, p.w == null ? '－' : p.w ? '贏' : '輸'), h('span.mut.sm', null, day(g.at)), h('span.mut.sm', null, p.k)); }))] };
      });
    }

    /* ---------- 啟動 ---------- */
    (async () => {
      const m = location.hash.match(/^#(\d{6})$/), old = load(HK); if (!m) return home();
      if (old && old.code === m[1]) { const st = navigator.locks ? await navigator.locks.query() : { held: [] }; if (!st.held.some(l => l.name === 'hnct-' + HK)) return hostRoom(old); }
      code = m[1]; joinRoom();
    })();
    addEventListener('hashchange', () => { if (/^#\d{6}$/.test(location.hash) && location.hash.slice(1) !== code) location.reload(); });
  }
  window.Party = { run };
})();
