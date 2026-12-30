(function () {
  const $ = document.getElementById('app'), bar = document.getElementById('net'), bgEl = document.getElementById('bg');
  const { Engine, clean, norm, range, decade, BUZZ, SING } = Sing;
  // hnct-name 和其他遊戲共用
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem('hnct-' + k)) ?? d; } catch (e) { return d; } };
  const save = (k, v) => { try { localStorage.setItem('hnct-' + k, JSON.stringify(v)); } catch (e) {} };
  const rid = () => [...crypto.getRandomValues(new Uint8Array(10))].map(b => (b % 36).toString(36)).join('');
  const h = (tag, a, ...kids) => {
    const [t, ...c] = tag.split('.'), e = document.createElement(t); if (c.length) e.className = c.join(' ');
    for (const k in a || {}) { const v = a[k]; if (v == null || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'value') e.value = v; else if (k === 'cls') e.className += ' ' + v; else e.setAttribute(k, v === true ? '' : v); }
    e.append(...kids.flat().filter(x => x != null && x !== false)); return e;
  };
  // 每個分頁各自一個編號：同一個瀏覽器開兩個分頁時，才不會被當成同一人、兩邊一起唱
  let id = ''; try { id = sessionStorage.getItem('hnct-tab') || ''; if (!id) sessionStorage.setItem('hnct-tab', id = rid()); } catch (e) { id = id || rid(); }
  let name = load('name', '') || load('role', ''), joined = false, code = '', net = null, eng = null, mode = 'play', V = null, vn = 0, lastAt = 0, links = 0, joinedAt = 0;
  let act = {}, deadline = 0, tKey = '', viewKey = '', patch = null, msg = '', page = 'home';
  let hop = null; // 從總入口換過來的房間：房號沿用，大家自動跟著來，結束後一起回去
  const hall = () => (load(eng || hop ? 'party-host' : 'party-room') || {}).code === code;
  const host = () => !!eng, playing = () => !eng || mode === 'play', me = () => V && V.players.find(p => p.id === id), my = () => ({ g: V.g, i: V.i, k: V.k });
  const nameOf = x => (V.players.find(p => p.id === x) || {}).name || '？';

  /* ---------- 連線 ---------- */
  function apply(v) {
    V = v; lastAt = Date.now(); const k = [v.g, v.i, v.k, v.phase].join(), d = performance.now() + v.left;
    if (k !== tKey) { tKey = k; deadline = d; act = {}; } else deadline = d > deadline + 1500 ? d : Math.min(deadline, d);
    draw(); skill();
  }
  let castT = 0, castAt = 0, away = false, was = '';
  function cast() { // 主持人：存檔、更新自己的畫面、廣播
    if (eng.s.phase === 'end') record();
    save('sing-host', { code, mode, s: eng.s, at: Date.now() }); apply(eng.view(Date.now()));
    if (!castT) castT = setTimeout(() => { castT = 0; castAt = Date.now(); if (net && eng) net.send({ n: vn = Math.max(vn + 1, Date.now()), v: eng.view(Date.now()) }); }, Math.max(0, castAt + 60 - Date.now()));
    const k = eng.s.phase + eng.s.k; if (k !== was) { was = k; stage(eng.s.phase); }
  }
  function sync() { // 玩家：送出目前的完整狀態
    if (!playing() || !code) return;
    if (!eng && net && !V) net.send({ id, ask: 1 }); // 剛到的人馬上看到畫面
    if (!joined) return;
    const m = { id, role: name, name, ...act };
    if (eng) { if (eng.recv(m, Date.now())) cast(); } else if (net) net.send(m);
  }
  async function connect() {
    joinedAt = Date.now(); try { const [c, n] = JSON.parse(sessionStorage.getItem('hnct-hop')); if (c === code) vn = Math.max(vn, n); } catch (e) {}
    net = await Net('song:' + code, host() || hop ? 'host' : 'player',
      m => { if (hop && !eng) return; if (!host() && m && m.go === 'hall') { if (m.n > vn) follow(m.n); return; } if (host()) { if (m && m.ask) cast(); else if (eng.recv(m, Date.now())) cast(); } else if (m && m.away) { away = true; status(); } else if (m && m.v && m.n > vn) { away = false; const first = !V; vn = m.n; apply(m.v); if (first) sync(); } },
      (n, fresh) => { links = n; if (!fresh || hop && !eng) return; if (host()) cast(); else { if (net && V) net.send({ id, ask: 1 }); sync(); } });
    awake();
  }
  setInterval(() => { if (eng && eng.tick(Date.now())) cast(); }, 100);
  setInterval(() => { if (eng) cast(); }, 3000);
  let beat = 0;
  setInterval(() => { if (code && (act.bz || act.an || ++beat % 10 === 0 || (beat % 2 === 0 && (!V || !me())))) sync(); status(); }, 500);
  function status() {
    let t = '';
    if (code && net) {
      if (!links && Date.now() - joinedAt > 6000) t = '連線中斷，正在重連。若一直沒好，換用行動網路試試';
      else if (!host() && V && (away || Date.now() - lastAt > 8000)) t = '主持人暫時離線，回來就會繼續';
    }
    bar.hidden = !t; if (bar.textContent !== t) bar.textContent = t;
  }
  let lock; async function awake() { try { lock = await navigator.wakeLock.request('screen'); } catch (e) {} }
  document.addEventListener('visibilitychange', () => { if (!code) return; if (hop && !eng) return; if (document.hidden) { if (host() && net) net.send({ away: 1 }); } else { awake(); if (host()) cast(); else { if (net) net.send({ id, ask: 1 }); sync(); } } });

  /* ---------- 主持人的音樂 ---------- */
  let ready = null, trouble = '', slow = 0;
  function stage(p) {
    clearTimeout(slow); trouble = '';
    if (p === 'load') { Media.show(true); nextSong(); }
    else if (p === 'r') { if (ready && ready === eng.s.q) { Media.show(true); const say = n => { if (eng && eng.s.k === k && eng.sound(n)) cast(); }, k = eng.s.k; Media.run(ready.stop - .3, ready.end, () => say(1), () => { say(2); Media.show(false); }); } else Media.show(false); }
    else if (p !== 'play') { Media.cancel(); Media.show(false); }
    else if (ready !== eng.s.q) { eng.s.phase = 'load'; eng.s.k++; cast(); } // 重新整理過，這首重來
  }
  async function nextSong() {
    const all = range(Songs, eng.s.cfg), k = eng.s.k, t0 = Date.now(); let bad = load('sing-bad', {}), miss = 0;
    const note = t => { trouble = t; if (patch) patch(); };
    slow = setTimeout(() => note('如果影片沒有自己播，點一下影片'), 8000);
    for (;;) {
      const ok = all.filter(s => !(Date.now() - bad[s.v[0]] < 2592e5)); if (!ok.length) { clearTimeout(slow); save('sing-bad', {}); return note('現在沒有能播的歌，請稍後再試'); }
      let used = load('sing-used', []), pool = ok.filter(s => !used.includes(s.v[0])); if (!pool.length) { save('sing-used', used = used.filter(v => !ok.some(s => s.v[0] === v))); pool = ok; }
      const song = pool[Math.floor(Math.random() * pool.length)]; let q;
      try { q = await Media.prepare(song, eng.s.used); } catch (e) { if (eng.s.k !== k) return; if (++miss > 2) { clearTimeout(slow); return note('連不上歌曲服務，請檢查網路後換一首'); } await Media.wait(1500); continue; }
      if (q === undefined || !eng || eng.s.k !== k || eng.s.phase !== 'load') return;
      if (!q) { bad[song.v[0]] = Date.now(); save('sing-bad', bad); continue; }
      clearTimeout(slow); save('sing-used', [...used, song.v[0]]); eng.play(q); ready = eng.s.q; cast();
      Media.run(q.at - .4, q.stop - .12, t => { let n = 0; q.lead.forEach((l, i) => { if (t >= l.t - .15) n = i; }); if (eng.step(n)) cast(); }, () => { if (eng.open(Date.now())) cast(); });
      return;
    }
  }
  function record() { // 一場結束就記到這台裝置，不存歌詞
    const s = eng.s; if (s.saved || !s.log.length) return; s.saved = 1;
    const ps = ranked(s.players).map(p => ({ role: p.role, name: p.name, score: p.score, right: p.right, n: p.n, rk: p.rk }));
    save('sing-games', [{ id: rid(), at: Date.now(), ps, qs: s.log.filter(Boolean) }, ...load('sing-games', [])].slice(0, 100));
  }

  /* ---------- 進出房間 ---------- */
  const hold = () => navigator.locks ? new Promise(r => navigator.locks.request('hnct-sing-host', { ifAvailable: true }, l => { r(!!l); return l ? new Promise(() => {}) : null; })) : Promise.resolve(true);
  function toHall() { // 主持人：帶全場回去選遊戲
    const n = Math.max(vn + 1, Date.now()), N = net; localStorage.removeItem('hnct-sing-host'); localStorage.removeItem('hnct-sing-room'); Back.forget(); if (N) { N.send({ go: 'hall', n }); N.keep({ go: 'hall', n }); }
    if (eng) Media.cancel(); eng = net = null; code = ''; if (window.Fx) Fx.curtain('選遊戲'); const to = '../play/#' + (load('party-host') || {}).code; setTimeout(() => { if (N) N.close(); location.replace(to); }, N ? 300 : 0);
  }
  function follow(n) {
    try { sessionStorage.setItem('hnct-hop', JSON.stringify([code, n])); } catch (e) {} save('party-room', { code, in: joined, at: Date.now() }); localStorage.removeItem('hnct-sing-room'); const to = '../play/#' + code; net.close(); net = null; code = ''; if (window.Fx) Fx.curtain('選遊戲');
    if (navigator.onLine === false) addEventListener('online', () => location.replace(to), { once: true }); else location.replace(to);
  }
  const more = () => hall() && h('button.btn.b2', { onclick: toHall }, '換遊戲');
  async function hostRoom(saved, cfg) {
    if (!await hold()) { msg = '這個瀏覽器的另一個分頁正在主持，請先關掉它'; return go('home'); }
    code = saved ? saved.code : String(crypto.getRandomValues(new Uint32Array(1))[0] % 900000 + 100000); if (saved) mode = saved.mode;
    eng = new Engine(saved && saved.s, cfg); if (hop) { eng.s.g = Date.now(); hop = null; } history.replaceState(null, '', '#' + code); joined = playing() && !!name; if (joined && saved && saved.s) { const p = eng.s.players.find(p => p.role === name); if (p && p.id !== id) eng.rekey(p, id); } Media.boot().catch(() => {});
    sync(); cast(); if (!net) connect();
  }
  function joinRoom() { history.replaceState(null, '', location.pathname + '#' + code); const r = load('sing-room'); joined = !!(name && r && r.code === code && r.in); go(joined ? 'wait' : 'name'); connect(); if (joined && Ear.again()) Ear.open(); }
  function leave() { if (net) net.close(); localStorage.removeItem('hnct-sing-host'); localStorage.removeItem('hnct-sing-room'); Back.forget(); Back.home(); }
  function pause() { if (V.phase === 'end') return leave(); if (eng) cast(); if (net) net.close(); Back.keep('song', code); Back.home(); } // 先離開，房間留著，主畫面可以回來
  function backTo() {
    if (hop && !eng) return { go: toHall };
    if (!V || (playing() && !joined)) return { go: page === 'home' ? Back.hub : page === 'create' ? () => go('home') : V && me() ? () => { joined = true; go('wait'); sync(); } : leave };
    if (!host() && V.kicked.includes(id)) return { go: leave };
    if (host() && hall()) return V.phase === 'lobby' || V.phase === 'end' ? { go: toHall } : { ask: '結束這場？', note: '大家會一起回到選遊戲', yes: '結束', go: toHall };
    return { ask: '離開房間？', note: V.phase === 'end' ? '' : host() ? '大家會先暫停，回來就能繼續' : '大家會繼續玩，你隨時可以回來', yes: '離開', go: pause };
  }

  /* ---------- 畫面 ---------- */
  function go(p) { page = p; viewKey = ''; draw(); }
  function show(key, build, cls) { // key 相同只更新內容，不重建（避免打字中斷）
    if (key !== viewKey) { viewKey = key; patch = null; stopEar(); $.className = (cls || '') + (host() && !playing() ? ' tv' : ''); bgEl.className = /^(end|lobby)/.test(key) ? 'on' : ''; $.replaceChildren(...build().filter(Boolean)); scrollTo(0, 0); if (patch) patch(); Back.up(); if (window.Fx) Fx.show($, key); return; }
    if (patch) patch();
  }
  function seg(label, opts, get, set) {
    const bs = opts.map(([v, t]) => h('button', { type: 'button', 'aria-pressed': String(get() === v), onclick: () => { set(v); bs.forEach((b, i) => b.setAttribute('aria-pressed', String(opts[i][0] === v))); } }, t));
    return h('fieldset', null, h('legend', null, label), h('div.seg', null, bs));
  }
  function ident() { // 只有名字；同一場不能重複，換手機時也靠它接回原本的位子
    const nm = h('input.in', { maxlength: 10, placeholder: '你的名字', 'aria-label': '名字', autocomplete: 'off', value: name }), val = () => clean(nm.value, 10);
    return { el: nm, busy: () => !!V && V.players.some(p => p.role === val() && p.on && p.id !== id),
      ok() { if (!val()) { nm.focus(); return false; } name = val(); save('name', name); return true; } };
  }
  function draw() {
    if (joined && !host() && V && !me() && V.players.some(p => p.role === name && p.on)) { joined = false; msg = '「' + name + '」有人用了，換一個。如果是你自己換手機，等 20 秒再試'; page = 'name'; viewKey = ''; }
    if (!V || (playing() && !joined)) return ({ home, create, name: askName, wait })[page]();
    if (!host() && V.kicked.includes(id)) return show('kick', () => [h('div.mid', null, h('h1', null, '你已被移出房間'), h('button.btn', { onclick: leave }, '回首頁'))]);
    ({ lobby, load: song, play: song, buzz: song, sing: song, r: reveal, end })[V.phase]();
  }
  function home() {
    show('home', () => {
      const old = load('sing-host'), can = old && old.s && Date.now() - old.at < 864e5 && old.s.phase !== 'end', m = msg; msg = '';
      const c = h('input.in.code', { inputmode: 'numeric', maxlength: 6, placeholder: '輸入 6 位數房號', 'aria-label': '房號', autocomplete: 'off', oninput: () => { c.value = c.value.replace(/\D/g, ''); if (c.value.length === 6) { code = c.value; joinRoom(); } } });
      return [h('div.mid.hero', null, h('h1.logo', null, '百萬', h('br'), h('b', null, '大歌星')), m && h('p.err', { role: 'alert' }, m), c,
        can && h('button.btn', { onclick: () => { if (old.mode !== 'tv') Ear.open(); hostRoom(old); } }, '繼續主持 ' + old.code), h('button.btn', { cls: can ? 'b2' : '', onclick: () => go('create') }, '開新房間'))];
    });
  }
  function create() {
    const cfg = { n: 10, y: [], g: [], a: [] };
    show('create', () => { const who = ident(), nb = h('div', { hidden: !!hop || mode === 'tv' }, who.el), go1 = h('button.btn', { onclick: () => { if (hop || mode === 'tv' || who.ok()) { if (mode !== 'tv') Ear.open(); hostRoom(hop, { ...cfg, n: Math.min(cfg.n, range(Songs, cfg).length) }); } } });
      const by = {}; Songs.forEach(s => by[s.a] = (by[s.a] || 0) + 1); const stars = Object.keys(by).filter(a => by[a] > 4).sort((a, b) => by[b] - by[a]), sum = h('summary');
      const chips = (label, key, opts) => { const bs = opts.map(([v, t]) => h('button', { type: 'button', 'aria-pressed': 'false', onclick: () => { const l = cfg[key], i = l.indexOf(v); i < 0 ? l.push(v) : l.splice(i, 1); up(); } }, t)); return { bs, key, opts, el: h('div.pick', { role: 'group', 'aria-label': label }, bs) }; };
      const Y = chips('年代', 'y', [[1980, '80 年代以前'], [1990, '90 年代'], [2000, '2000 年代'], [2010, '2010 年代'], [2020, '2020 年代']].filter(([v]) => Songs.some(s => decade(s.y) === v))), G = chips('歌手類型', 'g', [['m', '男歌手'], ['f', '女歌手'], ['b', '團體']]), A = chips('指定歌手', 'a', stars.map(a => [a, a]));
      const up = () => { const n = range(Songs, cfg).length; for (const c of [Y, G, A]) c.bs.forEach((b, i) => b.setAttribute('aria-pressed', String(cfg[c.key].includes(c.opts[i][0])))); G.el.hidden = cfg.a.length > 0; sum.textContent = cfg.a.length ? '指定歌手：' + cfg.a.join('、') : '指定歌手'; go1.disabled = !n; go1.textContent = n ? `${hop ? '選好了' : '開房間'}（${n} 首可抽）` : '這個範圍沒有歌'; }; up();
      return [h('h1', null, hop ? '百萬大歌星' : '開新房間'), !hop && seg('這台裝置（音樂從這裡播）', [['play', '我也要玩'], ['tv', '只當大螢幕']], () => mode, v => { mode = v; nb.hidden = v === 'tv'; }), nb,
        seg('幾首歌', [[5, '5 首'], [10, '10 首'], [20, '20 首']], () => cfg.n, v => cfg.n = v), h('div.col', null, h('h2', null, '範圍'), Y.el, G.el, h('details', null, sum, A.el)),
        go1]; });
  }
  function askName() {
    show('name', () => {
      const who = ident(), er = h('p.err', { role: 'alert' }, msg), t0 = Date.now(), st = h('p.mut', { role: 'status' }); msg = '';
      const T = setInterval(() => viewKey === 'name' ? patch() : clearInterval(T), 1000);
      patch = () => { st.textContent = '房號 ' + code + (V ? '' : Date.now() - t0 > 9000 ? '，還沒找到。請確認房號，並請主持人保持畫面開著' : '，連線中…'); };
      return [h('form.mid', { onsubmit: e => { e.preventDefault(); if (who.busy()) return er.textContent = '這個名字有人用了，換一個'; if (!who.ok()) return; Ear.open(); joined = true; save('sing-room', { code, in: 1 }); go('wait'); sync(); } }, st, h('h1', null, '你是誰？'), who.el, er, h('button.btn', null, '加入'))];
    });
  }
  function wait() {
    show('wait', () => {
      const with1 = (load('sing-room') || {}).hop, s = h('p.mut', null, with1 ? '等主持人選歌' : '正在加入房間 ' + code + '…'); setTimeout(() => { if (!V && !with1) s.textContent = '還沒找到房間 ' + code + '。請確認房號，並請主持人保持畫面開著'; }, 9000);
      return [h('div.mid', null, h('h1', null, '嗨，' + name), s)];
    });
  }
  // LINE 內建瀏覽器不能用麥克風辨識，這個參數讓 LINE 改用手機的瀏覽器開
  const url = () => location.origin + location.pathname + '?openExternalBrowser=1#' + code;
  function qr() { const q = qrcode(0, 'M'); q.addData(url()); q.make(); const n = q.getModuleCount(); let d = ''; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', `-1 -1 ${n + 2} ${n + 2}`); s.setAttribute('role', 'img'); s.setAttribute('aria-label', '加入房間的 QR Code'); s.setAttribute('shape-rendering', 'crispEdges'); s.innerHTML = `<path d="${d}" fill="#04201f"/>`; return s; }
  async function share(b) {
    const text = '來玩「百萬大歌星」，房號 ' + code;
    try { if (navigator.share && matchMedia('(pointer:coarse)').matches) return await navigator.share({ text, url: url() }); await navigator.clipboard.writeText(text + '\n' + url()); b.textContent = '已複製連結'; setTimeout(() => b.textContent = '邀請朋友', 1800); }
    catch (e) { if (e.name !== 'AbortError') prompt('複製這個連結給朋友', url()); }
  }
  // 麥克風還沒開才出現；允許之後自己消失
  function micBar() {
    const b = h('button.btn.mc', { type: 'button', onclick: () => Ear.press() }), e = h('p.mut'), el = h('div.col', null, b, e); let own = null;
    return { el, up() {
      const m = Ear.mic(), to = Ear.hop(); el.hidden = !playing() || m === 'ok'; if (!own && (own = Ear.element())) { own.className = 'mc'; el.append(own); }
      b.hidden = !!own || m === 'nomic'; b.textContent = to ? '用 ' + to + ' 開啟' : '開啟麥克風'; e.textContent = m === 'nomic' ? '找不到麥克風' : !own && Ear.stuck() ? Ear.where() : ''; e.hidden = !e.textContent;
    } };
  }
  Ear.watch(() => { if (patch) patch(); });
  function lobby() {
    if (playing()) Ear.warm();
    show('lobby' + V.g, () => {
      const ul = h('ul.ppl'), bt = h('button.btn', { onclick: () => { if (eng.start()) cast(); } }), sb = h('button.btn.b2', { onclick: () => share(sb) }, '邀請朋友'), hd = h('h2'), mb = micBar(); let sig = '';
      patch = () => { mb.up(); const ps = V.players, k = ps.map(p => p.id + p.on + p.name).join(); hd.textContent = ps.length ? ps.length + ' 人' : '等朋友加入…'; bt.disabled = !ps.length; bt.textContent = `開始 ${V.n} 首`;
        if (k !== sig) { sig = k; ul.replaceChildren(...ps.map(p => h('li', { cls: p.on ? '' : 'off' }, p.name + (p.id === id && playing() ? '（你）' : ''), host() && p.id !== id && h('button', { 'aria-label': '移除' + p.name, onclick: () => { eng.kick(p.id); cast(); } }, '×')))); } };
      return [host() ? h('section.join', null, qr(), h('div', null, h('p', null, '房號'), h('div.rc.num', null, code.slice(0, 3) + ' ' + code.slice(3)))) : h('p.mut', null, '房號 ' + code),
        mb.el, host() && playing() && sb, hd, ul, !host() && h('p.mut', null, '等主持人開始'), playing() && h('div.row', null, h('button.lnk', { onclick: () => { joined = false; go('name'); } }, '改名字')), host() && h('div.hb', null, more(), bt)];
    }, host() ? 'bar' : '');
  }

  /* ---------- 一首歌 ---------- */
  const head = () => h('div.top', null, h('span', null, `第 ${V.i + 1} / ${V.n} 首`), h('b.num', null, V.worth + ' 萬'));
  const boxes = (s, fill) => h('p.blank', { cls: fill ? 'fill' : '', role: 'img', 'aria-label': fill ? s : `${norm(s).length || s.replace(/\s/g, '').length} 個字` }, s.split(/\s+/).map(w => h('span.wd', null, [...w].map(c => h('i', null, fill ? c : '')))));
  function hostBar(label, fn) { let armed = 0; const b = h('button.btn.b2', { onclick: () => { if (!armed) { armed = 1; b.textContent = '確定結束？'; setTimeout(() => { armed = 0; b.textContent = '結束'; }, 2500); } else { eng.finish(); cast(); } } }, '結束'); return host() && h('div.hb', null, b, label && h('button.btn', { cls: V.phase === 'r' ? '' : 'b2 wide', onclick: () => { fn(); cast(); } }, label)); }
  function clock(max) { // 倒數條
    const i = h('i'), key = viewKey, T = setInterval(() => { if (viewKey !== key) return clearInterval(T); const l = Math.max(0, deadline - performance.now()); i.style.transform = `scaleX(${l / max})`; i.classList.toggle('hot', l < 6000); if (!l && c.end) { const f = c.end; c.end = null; f(); } }, 100), c = { el: h('div.tb', null, i), end: null }; return c;
  }
  function song() {
    const p = V.phase, mine = playing() && V.turn && V.turn.id === id, bar = host() ? 'bar' : '';
    if (p === 'load') return show('load' + V.k, () => {
      const st = h('p.mut', { role: 'status' }); patch = () => st.textContent = (host() && trouble) || '找歌中…';
      return [head(), h('div.mid', null, h('div.disc', { 'aria-hidden': 'true' }), st), hostBar('換一首', () => eng.reload())];
    }, bar);
    if (p === 'sing') return mine ? singMe() : show('sing' + V.k, () => {
      const c = clock(SING), x = h('p.live'), st = h('p.mut'); patch = () => { if (V.turn) { st.textContent = V.turn.b ? '辨識中' : '正在唱'; x.textContent = V.turn.x; } };
      return [head(), c.el, title(), lines(), boxes(V.q.len), h('div.mic', null, h('h2', null, V.turn && nameOf(V.turn.id)), st, x), hostBar('換人搶', () => eng.judge('', Date.now()))];
    }, bar);
    show(p + V.k, () => {
      const open = p === 'buzz', out = V.tried.includes(id), last = V.tries[V.tries.length - 1], ls = lines(), c = open && clock(BUZZ), t0 = performance.now();
      const b = playing() && h('button.buzz', { disabled: !open || out, onclick: () => { if (act.bz) return; act.bz = { ...my(), ms: Math.round(performance.now() - t0) }; if (navigator.vibrate) navigator.vibrate(30); b.classList.add('hit'); if (window.Fx) { Fx.boom(b, 'buzz'); Fx.shake(8); } sync(); } }, out ? '唱過了' : '搶');
      patch = () => { const n = lines(); if (n.childNodes.length !== ls.childNodes.length) ls.replaceChildren(...n.childNodes); };
      return [head(), c && c.el, title(), ls, boxes(V.q.len), open && last && h('p.miss', null, h('b', null, last.name), last.x ? `「${last.x}」` : '沒唱出來', h('span', null, '不對')), b,
        hostBar(open ? '公布答案' : '換一首', () => open ? eng.reveal() : eng.reload())];
    }, bar);
  }
  const title = () => h('h1.song', null, V.q.t, h('small', null, V.q.a));
  const lines = () => h('div.lead', null, V.q.lead.map((l, i, a) => h('p', { cls: i === a.length - 1 ? 'now' : '' }, l)));

  /* ---------- 唱歌：先錄音、轉成文字，再改字送出 ---------- */
  let ear = null; function stopEar() { if (ear) { ear.cancel(); ear = null; } }
  const WHY = { deny: '麥克風沒開', nomic: '找不到麥克風', silent: '沒有收到聲音', empty: '沒聽清楚', fail: '辨識失敗' };
  function singMe() {
    show('me' + V.k, () => {
      const len = V.q.len.replace(/\s/g, '').length, c = clock(SING), box = h('div.stage'); let ta = null, lvT = 0, busy = 0, step = '';
      const tell = x => { if (V.phase === 'sing' && !act.an) { act.lv = { ...my(), x, b: busy }; sync(); } }, live = x => { clearTimeout(lvT); lvT = setTimeout(() => tell(x), 250); };
      const send = () => { const x = ta ? clean(ta.value, 40) : ''; if (act.an || !x) return; act.an = { ...my(), x }; box.querySelectorAll('button,input').forEach(e => e.disabled = true); box.querySelector('.btn').textContent = '送出中…'; sync(); };
      const put = (s, ...x) => { step = s; ta = null; box.replaceChildren(...x.filter(Boolean)); };
      const type = () => edit('');
      function ask(err) { busy = 0; tell(''); const mb = err === 'deny' && micBar(); if (mb) { mb.up(); patch = () => { mb.up(); if (step === 'ask' && Ear.mic() === 'ok') ask(); }; } else patch = null; put('ask', err && h('p.err', { role: 'alert' }, WHY[err] || WHY.fail), mb ? mb.el : h('button.sing', { onclick: rec }, h('em', { 'aria-hidden': 'true' }), h('span', null, err ? '再唱一次' : '開始唱')), err && h('button.lnk', { onclick: type }, '改用打字')); }
      function rec() {
        stopEar(); const t = h('p.live'), em = h('em', { 'aria-hidden': 'true' }), sp = h('span', null, '準備麥克風…'), bt = h('button.sing.on', { disabled: true, onclick: () => e.stop() }, em, sp); put('rec', bt, t);
        const e = ear = Ear.sing({ len, on() { bt.disabled = false; sp.textContent = '唱完了'; }, level(v) { em.style.setProperty('--v', v.toFixed(2)); }, text(x) { t.textContent = x; live(x); },
          busy() { busy = 1; clearTimeout(lvT); const st = h('p.live', { role: 'status' }), up = () => { const n = Ear.loading(); st.textContent = n >= 0 ? `下載辨識模型 ${n}%` : '辨識中…'; }; up(); put('busy', h('div.disc', { 'aria-hidden': 'true' }), st);
            const T = setInterval(() => { if (step !== 'busy' || ear !== e) return clearInterval(T); up(); tell(''); }, 1000); tell(''); } });
        e.result.then(r => { if (ear !== e) return; ear = null; if (r.pcm) take = { g: V.g, i: V.i, pcm: r.pcm }; if (r.why) console.warn('ear', r.why); r.text ? edit(r.text) : ask(r.err); });
      }
      function edit(x) {
        const ok = h('button.btn', { onclick: send }, '送出'), i = h('input.in.word', { maxlength: 40, 'aria-label': '歌詞', autocomplete: 'off', enterkeyhint: 'send', value: x, oninput: () => { ok.disabled = !clean(i.value, 40); live(i.value); }, onkeydown: e => { if (e.key === 'Enter' && !e.isComposing) send(); } });
        put('edit', i, ok, h('button.lnk', { onclick: rec }, x ? '重唱' : '用唱的')); ta = i; ok.disabled = !x; busy = 0; tell(x); if (!x) i.focus();
      }
      c.end = send; ask(); if (navigator.vibrate) navigator.vibrate([60, 40, 60]);
      return [head(), c.el, title(), lines(), boxes(V.q.len), box];
    });
  }

  /* ---------- 唱功：公布時原唱從喇叭播出，用同一支麥克風錄下來，和自己剛才唱的比 ---------- */
  let take = null, orig = null;
  async function skill() {
    const mine = take && V.g === take.g && V.i === take.i; if (take && !mine && V.phase !== 'load') take = null;
    if (V.phase !== 'r' || !mine) { if (orig) { orig.dead = 1; orig.tp && orig.tp.off(); orig = null; } return; }
    if (!orig) { const o = orig = { a: 0, b: 0 }; if (V.orig < 2) try { const tp = await Ear.listen(); if (o.dead) return tp.off(); o.tp = tp; } catch (e) {} o.set = 1; if (V) skill(); return; }
    const o = orig, now = performance.now(); if (V.orig === 1 && !o.a) o.a = now; if (V.orig === 2 && !o.b) o.b = now;
    if (o.b && o.set && !o.p) o.p = o.tp && o.a ? o.tp.cut(o.a, o.b).catch(() => null) : Promise.resolve(null);
    if (V.win !== id || o.said) return; o.said = 1; const at = my(), tell = x => { act.sk = { ...at, ...x }; sync(); };
    if (!o.p) tell({ st: 'wait' }); while (!o.p && !o.dead) await Media.wait(100);
    const r = o.dead ? null : Voice.compare(take && take.pcm, await o.p); if (!o.dead) tell(r ? { st: 'ok', ...r } : { st: 'miss' });
  }

  /* ---------- 公布與結果 ---------- */
  function ranked(ps) { const a = ps.map(p => ({ ...p })).sort((x, y) => y.score - x.score); a.forEach((p, i) => p.rk = i && a[i - 1].score === p.score ? a[i - 1].rk : i + 1); return a; }
  const board = max => { const a = ranked(V.players); return h('ol.rk', null, a.filter((p, i) => !max || i < max || (playing() && p.id === id)).map(p => h('li', { cls: playing() && p.id === id ? 'me' : '' }, h('span.n.num', null, p.rk), h('span', null, p.name), h('span.num', null, p.score + ' 萬')))); };
  function reveal() {
    show(['r', V.k, V.win].join(), () => {
      const w = V.win, bad = V.tries.map((t, i) => [t, i]).filter(([t]) => !t.ok), sk = h('div.sk', { hidden: true, role: 'status' });
      const gauge = (t, v) => h('span', null, t, h('i', null, h('u', { style: `width:${v}%` })), h('b.num', null, v)); let was = '';
      patch = () => { const s = V.sk, k = s ? s.st : ''; if (k === was) return; was = k; sk.hidden = !s; if (s) sk.replaceChildren(...(k === 'ok' ? [h('h2', null, '唱功 ' + s.score), h('strong.num', null, '+' + s.add + ' 萬'), gauge('音準', s.pitch), gauge('節奏', s.beat)] : [h('h2', null, '唱功'), h('span.mut', null, k === 'wait' ? '和原唱比對中…' : '這次沒收清楚，不加分')])); if (k === 'ok') { bd.replaceWith(bd = board(5)); if (window.Fx) Fx.boom(sk, 'gold'); } };
      let bd = board(5);
      return [head(), h('div.res', { cls: w ? 'good' : '' }, h('b', null, w ? nameOf(w) + ' 唱對了' : '沒有人唱對'), w && h('span.num', null, '+' + V.worth + ' 萬')), sk, title(), boxes(V.q.ans, true),
        bad.length > 0 && h('ul.tries', null, bad.map(([t, i]) => h('li', null, h('b', null, t.name), h('span', null, t.x || '沒唱出來'), host() && !w && t.x && h('button', { onclick: () => { if (eng.award(i)) cast(); } }, '算對')))), bd,
        hostBar(V.i + 1 >= V.n ? '看結果' : '下一首', () => eng.next())];
    }, host() ? 'bar' : '');
  }
  function end() {
    show('end' + V.g, () => {
      const a = ranked(V.players), top = a.filter(p => p.rk === 1 && p.score);
      return [h('div.win', null, top.length ? [h('p.mut', null, '百萬大歌星'), h('h1.nm', null, top.map(p => p.name).join('、')), h('p.num', null, top[0].score + ' 萬')] : h('h1', null, '今天沒有大歌星')), board(),
        host() && h('div.hb', null, more(), h('button.btn', { onclick: () => { eng.again(); cast(); } }, '再來一場'))];
    }, host() ? 'bar' : '');
  }
  Back.on(backTo, () => code);
  const m = location.hash.match(/^#(\d{6})$/), old = load('sing-host');
  if (m && old && old.code === m[1] && !old.s) { hop = old; code = old.code; mode = old.mode; connect(); go('create'); }
  else if (m && !(old && old.code === m[1])) { code = m[1]; joinRoom(); } else draw();
})();
