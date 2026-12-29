(function () {
  const $ = document.getElementById('app'), bar = document.getElementById('net');
  const L = ['甲', '乙', '丙', '丁'], { Engine, cleanQ, clean, stats, okGame } = Quiz;
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem('hnct-' + k)) ?? d; } catch (e) { return d; } };
  const save = (k, v) => { try { localStorage.setItem('hnct-' + k, JSON.stringify(v)); } catch (e) {} };
  const rid = () => [...crypto.getRandomValues(new Uint8Array(10))].map(b => (b % 36).toString(36)).join('');
  const h = (tag, a, ...kids) => {
    const [t, ...c] = tag.split('.'), e = document.createElement(t); if (c.length) e.className = c.join(' ');
    for (const k in a || {}) { const v = a[k]; if (v == null || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'value') e.value = v; else if (k === 'cls') e.className += ' ' + v; else e.setAttribute(k, v === true ? '' : v); }
    e.append(...kids.flat().filter(x => x != null && x !== false)); return e;
  };
  let id = load('id'); if (!id) save('id', id = rid());
  let role = load('role', ''), name = load('name', ''), joined = false, R = load('roster', []), gotR = false, over = '', code = '', net = null, eng = null, mode = 'play', V = null, vn = 0, lastAt = 0, links = 0, joinedAt = 0;
  let sub = null, editing = false, ans = null, deadline = 0, qKey = '', viewKey = '', patch = null, msg = '';
  const host = () => !!eng, playing = () => !eng || mode === 'play', me = () => V && V.players.find(p => p.id === id);

  /* ---------- 連線 ---------- */
  function apply(v) {
    V = v; lastAt = Date.now();
    if (v.phase === 'q') {
      const k = v.g + ':' + v.i, d = performance.now() + v.left;
      if (k !== qKey) { qKey = k; deadline = d; if (!(ans && ans.g === v.g && ans.i === v.i)) ans = null; } else deadline = Math.min(deadline, d);
    }
    draw();
  }
  /* 角色績效：由主持人的歷史紀錄算出，傳給房間裡的人，各自留一份 */
  function setR(r) { R = r; gotR = true; save('roster', r); if (patch) patch(); }
  async function refresh() {
    if (!Sheet.cloud() || !R.length) setR(stats(Sheet.mine()));
    if (Sheet.cloud()) try { setR(stats(await Sheet.all())); } catch (e) {}
    sendR();
  }
  let rT = 0;
  function sendR() { if (!rT) rT = setTimeout(() => { rT = 0; if (net && eng) net.send({ roster: R, cloud: Sheet.cloud() }); }, 400); }
  /* 題庫：在大廳和結束時互相補齊缺的場次，讓每個人的手機都有 */
  const calm = () => !!V && (V.phase === 'lobby' || V.phase === 'end');
  let out = [], oT = 0, haveAt = 0; const asked = {};
  function sendG(ids) { // 主持人：一場一則，慢慢送；開始比賽就停，之後會再補
    out.push(...ids.filter(x => !out.includes(x))); if (oT || !out.length) return;
    oT = setInterval(() => {
      const g = calm() && net && Sheet.local().find(x => x.id === out[0]); out = calm() ? out.slice(1) : [];
      if (g) net.send({ game: g }); if (!out.length) { clearInterval(oT); oT = 0; }
    }, 250);
  }
  function onHave(m) { // 主持人：對方缺的送過去，自己缺的跟對方要
    if (!calm()) return; const all = Sheet.ids(), now = Date.now();
    sendG(Sheet.local().map(g => g.id).filter(x => !m.have.includes(x)));
    const want = m.have.filter(x => typeof x === 'string' && !all.includes(x) && !(now - asked[x] < 20000)).slice(0, 20);
    if (want.length) { want.forEach(x => asked[x] = now); net.send({ want, to: m.id }); }
  }
  const getG = g => { if (okGame(g)) { Sheet.add({ ...g, got: 1 }); Sheet.flush(); } };
  function sendHave() { // 玩家：剛比完還沒收到就催，平常 30 秒對一次
    if (!calm()) return; const ids = Sheet.ids(), miss = V.phase === 'end' && !ids.some(x => x.startsWith(code + '-' + V.g + '-'));
    if (Date.now() - haveAt > (miss ? 4000 : 30000)) { haveAt = Date.now(); net.send({ id, have: ids }); }
  }
  let castT = 0;
  function cast() { // 主持人：存檔、更新自己的畫面、廣播
    save('host', { code, mode, s: eng.s, at: Date.now() });
    apply(eng.view(Date.now()));
    if (!castT) castT = setTimeout(() => { castT = 0; if (net && eng) net.send({ n: vn = Math.max(vn + 1, Date.now()), v: eng.view(Date.now()) }); }, 120);
  }
  function sync() { // 玩家：送出目前的完整狀態
    if (!playing() || !code) return;
    if (!eng && net && !gotR) net.send({ id, ask: 1 });
    if (!eng && net) sendHave();
    if (!joined) return;
    const p = me(), m = { id, role, name };
    if (V && sub && sub.g === V.g) { m.g = V.g; m.qv = sub.qv; if (!p || p.qv !== sub.qv) m.qs = sub.qs; }
    if (ans && V && V.phase === 'q' && !V.done.includes(id)) m.ans = ans;
    if (eng) { if (eng.recv(m, Date.now())) cast(); } else if (net) net.send(m);
  }
  async function connect() {
    joinedAt = Date.now();
    net = await Net(code, host() ? 'host' : 'player',
      m => { if (host()) { if (m && m.ask) sendR(); else if (m && Array.isArray(m.have)) onHave(m); else if (m && m.give) getG(m.give); else if (eng.recv(m, Date.now())) cast(); } else if (m && Array.isArray(m.roster)) { Sheet.follow(m.cloud); setR(m.roster); } else if (m && m.game) getG(m.game); else if (m && Array.isArray(m.want)) { if (m.to === id) Sheet.local().filter(g => m.want.includes(g.id)).forEach(g => net.send({ id, give: g })); } else if (m && m.v && m.n > vn) { const first = !V; vn = m.n; apply(m.v); if (first) sync(); } },
      n => { const up = !links && n; links = n; if (up) host() ? (cast(), sendR()) : sync(); });
    awake();
  }
  setInterval(() => { if (eng && eng.tick(Date.now())) cast(); }, 300);
  setInterval(() => { if (eng) cast(); }, 3000);
  let beat = 0;
  setInterval(() => {
    const p = me(), pend = V && ((sub && sub.g === V.g && p && p.qv !== sub.qv) || (ans && V.phase === 'q' && !V.done.includes(id)) || !p || (!eng && !gotR));
    if (code && (pend || ++beat % 5 === 0)) sync();
    status();
  }, 1000);
  function status() {
    let t = '';
    if (code && net) {
      if (!links && Date.now() - joinedAt > 6000) t = '連線中斷，正在重連。若一直沒好，換用行動網路試試';
      else if (!host() && V && Date.now() - lastAt > 12000) t = '主持人暫時離線，回來就會繼續';
    }
    bar.hidden = !t; if (bar.textContent !== t) bar.textContent = t;
  }
  let lock; async function awake() { try { lock = await navigator.wakeLock.request('screen'); } catch (e) {} }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && code) { awake(); host() ? cast() : sync(); } });

  /* ---------- 進出房間 ---------- */
  const hold = () => navigator.locks ? new Promise(r => navigator.locks.request('hnct-host', { ifAvailable: true }, l => { r(!!l); return l ? new Promise(() => {}) : null; })) : Promise.resolve(true);
  async function hostRoom(saved, cfg) {
    if (!await hold()) { msg = '這個瀏覽器的另一個分頁正在主持，請先關掉它。'; return go('home'); }
    code = saved ? saved.code : String(crypto.getRandomValues(new Uint32Array(1))[0] % 900000 + 100000);
    if (saved) mode = saved.mode;
    eng = new Engine(saved && saved.s, cfg); history.replaceState(null, '', '#' + code); restore(); joined = playing() && !!role;
    if (playing() && !role) page = 'name';
    refresh(); sync(); cast(); connect();
  }
  function joinRoom() { // 先連線拿到角色名單，再選角色；重新整理時直接接續
    history.replaceState(null, '', '#' + code); const r = load('room'); joined = !!(role && r && r.code === code && r.in); restore();
    go(joined ? 'wait' : 'name'); connect();
  }
  function restore() { const r = load('room'); if (r && r.code === code) { sub = r.sub; ans = r.ans; } else save('room', { code }); }
  const keep = () => save('room', { code, sub, ans, in: joined });
  function leave() { if (net) net.close(); localStorage.removeItem('hnct-host'); localStorage.removeItem('hnct-room'); Back.forget(); Back.home(); }
  function pause() { if (V.phase === 'end') return leave(); if (eng) cast(); if (net) net.close(); Back.keep('quiz', code); Back.home(); } // 先離開，房間留著，主畫面可以回來
  function backTo() {
    if (!V || (playing() && !joined)) {
      const up = { create: 'home', roles: 'home', games: 'home', role: 'roles', game: 'games', sheet: 'create' }[page]; if (up) return { go: () => go(up) };
      return { go: page === 'home' ? Back.hub : V && me() ? () => { joined = true; go('wait'); sync(); } : leave };
    }
    if (!host() && V.kicked.includes(id)) return { go: leave };
    if (over && (V.phase === 'lobby' || V.phase === 'end')) return { go: () => nav(over === 'role' ? 'roles' : '') };
    if (V.phase === 'lobby' && editing && sub) return { go: () => { editing = false; draw(); } };
    return { ask: '離開房間？', note: V.phase === 'end' ? '' : host() ? '大家會先暫停，回來就能繼續' : '大家會繼續玩，你隨時可以回來', yes: '離開', go: pause };
  }

  /* ---------- 畫面 ---------- */
  let page = 'home';
  function go(p) { page = p; viewKey = ''; draw(); }
  function show(key, cls, build) { // key 相同只更新數字，不重建（避免打字中斷）
    if (key !== viewKey) { viewKey = key; patch = null; $.className = cls; bg(V && V.q && /^[qr],/.test(key) ? theme(V.q) : '', key[0]); const r = build(); $.replaceChildren(...r.filter(Boolean)); scrollTo(0, 0); music(); if (patch) patch(); Back.up(); if (window.Fx) Fx.show($, key); return; }
    if (patch) patch();
  }
  // 音樂只在主持的裝置播，開關放在下方按鈕列
  let mk = '';
  function music() {
    if (!host() || !V) return; const k = [V.phase, V.g, V.i].join(); if (k !== mk) { mk = k; Music.set(V.phase, V.phase === 'q' ? deadline : 0); }
    const row = $.querySelector('.hb'); if (!row) return;
    const b = h('button.btn.b2.mus', { 'aria-label': '背景音樂', 'aria-pressed': String(Music.on()), onclick: () => b.setAttribute('aria-pressed', String(Music.toggle())) }, '♪'); row.prepend(b);
  }
  function seg(label, opts, get, set) {
    const bs = opts.map(([v, t]) => h('button', { type: 'button', 'aria-pressed': String(get() === v), onclick: () => { set(v); bs.forEach((b, i) => b.setAttribute('aria-pressed', String(opts[i][0] === v))); } }, t));
    return h('fieldset', null, h('legend', null, label), h('div.seg', null, bs));
  }
  // 選角色＋這場的暱稱。角色固定、用來累積績效；暱稱每場可換
  function ident() {
    const box = h('ul.pick'), rl = h('input.in', { id: 'rl', maxlength: 10, placeholder: '例如：小明', 'aria-label': '角色', autocomplete: 'off', value: role, oninput: () => mark() });
    const nm = h('input.in', { id: 'nm', maxlength: 10, placeholder: '沒填就用角色名', 'aria-label': '這場的暱稱', autocomplete: 'off', value: name === role ? '' : name });
    const lab = h('p', { style: 'font-weight:700' }), busy = r => !!V && V.players.some(p => p.role === r && p.on && p.id !== id);
    let sig = '';
    const mark = () => box.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.r === clean(rl.value, 10))));
    const up = () => {
      const k = R.map(x => x.r + busy(x.r)).join('|'); if (k === sig) return; sig = k;
      lab.textContent = R.length ? '選你的角色，或輸入新的' : '建立你的角色';
      box.replaceChildren(...[...R].sort((a, b) => a.r.localeCompare(b.r, 'zh-TW')).map(x => h('li', null, h('button', { type: 'button', 'data-r': x.r, disabled: busy(x.r), onclick: () => { rl.value = x.r; mark(); } }, x.r + (busy(x.r) ? '（已在場上）' : ''))))); mark();
    };
    up();
    return { up, el: h('div.qf', null, lab, box, rl, h('p', { style: 'font-weight:700;margin-top:8px' }, '這場的暱稱'), nm),
      ok() { const r = clean(rl.value, 10); if (!r) { rl.focus(); return false; } role = r; name = clean(nm.value, 10) || r; save('role', role); save('name', name); return true; }, busy: () => busy(clean(rl.value, 10)) };
  }
  function draw() {
    if (joined && !host() && V && !me() && V.players.some(p => p.role === role && p.on)) { joined = false; keep(); msg = '「' + role + '」正在場上。如果是你自己換手機，等 20 秒再試。'; page = 'name'; viewKey = ''; }
    if (!V || (playing() && !joined)) return ({ home, create, name: askName, wait, sheet, games, game: gameView, roles, role: roleView }[page])();
    if (!host() && V.kicked.includes(id)) return show('kick', '', () => [h('div.home', null, h('h1', null, '你已被移出房間'), h('button.btn', { onclick: leave }, '回首頁'))]);
    if (V.phase === 'q' || V.phase === 'r') over = '';
    if (over) return ({ roles, role: roleView })[over]();
    ({ lobby, q: ask, r: reveal, end })[V.phase]();
  }
  function home() {
    show('home', '', () => {
      const old = load('host'), can = old && Date.now() - old.at < 864e5 && old.s.phase !== 'end';
      const c = h('input.in.code', { inputmode: 'numeric', maxlength: 6, placeholder: '輸入 6 位數房號', 'aria-label': '房號', autocomplete: 'off', oninput: () => { c.value = c.value.replace(/\D/g, ''); if (c.value.length === 6) { code = c.value; joinRoom(); } } });
      const m = msg; msg = '';
      return [h('div.home.hero', null, h('h1.logo', null, '算你', h('br'), h('b', null, '厲害'), h('small', null, 'Kahoot')), m && h('p.err', { role: 'alert' }, m), c,
        can && h('button.btn', { onclick: () => hostRoom(old) }, '繼續主持 ' + old.code), h('button.btn', { cls: can ? 'b2' : '', onclick: () => go('create') }, '開新房間'), h('button.btn.b2', { onclick: () => go('games') }, '題庫'), R.length || Sheet.mine().length || Sheet.cloud() ? h('button.lnk', { onclick: () => go('roles') }, '角色戰績') : null)];
    });
  }
  function create() {
    const cfg = { per: 1, sec: 20 }, who = ident();
    show('create', '', () => [h('h1', null, '開新房間'),
      seg('這台裝置', [['play', '我也要玩'], ['tv', '只當大螢幕']], () => mode, v => { mode = v; nb.hidden = v === 'tv'; }),
      nb = h('div', { hidden: mode === 'tv' }, who.el),
      seg('每人出幾題', [[1, '1 題'], [2, '2 題'], [3, '3 題']], () => cfg.per, v => cfg.per = v),
      seg('每題幾秒', [[15, '15 秒'], [20, '20 秒'], [30, '30 秒']], () => cfg.sec, v => cfg.sec = v),
      h('button.btn', { onclick: () => { if (mode === 'tv' || who.ok()) hostRoom(null, cfg); } }, '開房間'),
      (Sheet.url() || !Sheet.cloud()) && h('button.lnk', { onclick: () => go('sheet') }, Sheet.url() ? '✓ 會記錄到你的 Google Sheets' : '把題目和戰績記到 Google Sheets')]);
  }
  let nb;
  function sheet() {
    show('sheet', '', () => {
      const st = h('p', { role: 'status', style: 'font-weight:700' }), on = Sheet.url();
      const u = h('input.in', { placeholder: '貼上 /exec 結尾的網址', 'aria-label': 'Apps Script 網址', value: on, autocomplete: 'off' });
      const cp = h('button.btn.b2', { onclick: async () => { try { await navigator.clipboard.writeText(Sheet.code()); cp.textContent = '已複製'; } catch (e) { ta.hidden = false; ta.select(); cp.textContent = '請手動複製下面的程式'; } } }, '複製程式');
      const ta = h('textarea.in', { readonly: true, hidden: true, rows: 8 }, Sheet.code());
      const step = (n, ...x) => h('li', { style: 'display:grid;grid-template-columns:26px 1fr' }, h('b', { style: 'color:var(--y)' }, n), h('div', null, x));
      const go1 = h('button.btn', { onclick: async () => {
        const v = u.value.trim(); if (!Sheet.valid(v)) return st.textContent = '網址不對，要是 https://script.google.com/macros/s/…/exec';
        go1.disabled = true; st.textContent = '測試連線中…';
        try { await Sheet.link(v); await Sheet.upload(); go('sheet'); } catch (e) { st.textContent = '連不上。請確認第 4 步的存取權選了「所有人」'; }
        go1.disabled = false; } }, '測試並連接');
      if (on) return [h('h1', null, '雲端題庫'), h('p', { style: 'font-weight:700' }, '✓ 這台主持的每一場都會存上去'),
        h('section.join', { cls: 'big' }, qr(base() + '#w=' + Sheet.pass()), h('div', null, h('p', { style: 'font-weight:700' }, '會用別台主持？用那台掃一下'), h('p', null, '只給自己掃，不要傳給朋友'))),
        h('button.btn', { onclick: () => go('games') }, '看題庫'), h('button.lnk', { onclick: () => { Sheet.off(); go('create'); } }, '停止記錄')];
      return [h('h1', null, '記到 Google Sheets'), h('p.mut', null, '用電腦做一次就好，約 5 分鐘。'),
        h('ol.qf', null, step(1, '開一份', h('a', { href: 'https://sheets.new', target: '_blank', rel: 'noopener', style: 'color:var(--y)' }, '新的試算表'), '，選單點「擴充功能」→「Apps Script」。'), step(2, '刪掉裡面原本的內容，貼上這段程式，按儲存。'), cp, ta,
          step(3, '右上角「部署」→「新增部署作業」，齒輪選「網頁應用程式」。'), step(4, '執行身分選「我」，存取權選「所有人」，按「部署」並授權。出現「Google 尚未驗證」時，點「進階」→「前往」。'), step(5, '複製網頁應用程式的網址，貼到這裡。')), u, st, go1];
    });
  }
  function askName() {
    show('name', '', () => {
      const who = ident(), er = h('p.err', { role: 'alert' }, msg), t0 = Date.now(), st = h('p.mut', { role: 'status' }); msg = '';
      const T = setInterval(() => viewKey === 'name' ? patch() : clearInterval(T), 1000);
      patch = () => { who.up(); st.textContent = '房號 ' + code + (V ? '' : Date.now() - t0 > 9000 ? '，還沒找到。請確認房號，並請主持人保持畫面開著' : '，連線中…'); };
      return [h('form.home', { onsubmit: e => { e.preventDefault(); if (who.busy()) return er.textContent = '這個角色已經在場上，請選別的'; if (!who.ok()) return; joined = true; keep(); go('wait'); sync(); } }, st, h('h1', null, '你是誰？'), who.el, er, h('button.btn', null, V && me() ? '確定' : '加入'))];
    });
  }
  function wait() {
    show('wait', '', () => {
      const s = h('p.mut', null, '正在加入房間 ' + code + '…');
      setTimeout(() => { if (!V) s.textContent = '還沒找到房間 ' + code + '。請確認房號，並請主持人保持畫面開著。'; }, 9000);
      return [h('div.home', null, h('h1', null, '嗨，' + name), s)];
    });
  }
  const base = () => location.origin + location.pathname, url = () => base() + '?openExternalBrowser=1#' + code; // 從 LINE 點開時改用手機的瀏覽器，戰績才會留著
  function qr(to) { const q = qrcode(0, 'M'); q.addData(to || url()); q.make(); const n = q.getModuleCount(); let d = ''; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', `-1 -1 ${n + 2} ${n + 2}`); s.setAttribute('role', 'img'); s.setAttribute('aria-label', 'QR Code'); s.setAttribute('shape-rendering', 'crispEdges'); s.innerHTML = `<path d="${d}" fill="#04201f"/>`; return s; }
  const share = b => send(b, '來玩「算你厲害」，房號 ' + code, url());
  async function send(b, text, to) {
    const was = b.textContent;
    try { if (navigator.share && matchMedia('(pointer:coarse)').matches) return await navigator.share({ text, url: to }); await navigator.clipboard.writeText(text + '\n' + to); b.textContent = '已複製連結'; setTimeout(() => b.textContent = was, 1800); }
    catch (e) { if (e.name !== 'AbortError') prompt('複製這個連結給朋友', to); }
  }
  function form() { // 出題表單，草稿即時存在自己的裝置
    const per = V.cfg.per, dr = load('draft', []), er = h('p.err', { role: 'alert' });
    for (let i = 0; i < per; i++) dr[i] = dr[i] || { t: '', o: ['', '', '', ''], a: -1, th: '' };
    const put = () => save('draft', dr);
    const fs = dr.slice(0, per).map((q, i) => {
      const bs = [], ins = [], mark = () => bs.forEach((b, k) => { b.setAttribute('aria-pressed', String(q.a === k)); b.textContent = '✓'; ins[k].classList.toggle('ok', q.a === k); });
      const rows = L.map((c, k) => { bs[k] = h('button', { type: 'button', 'aria-label': `把${c}設為正解`, onclick: () => { q.a = k; mark(); put(); } }); ins[k] = h('input.in', { maxlength: 40, placeholder: '選項' + c, 'aria-label': '選項' + c, value: q.o[k], oninput: e => { q.o[k] = e.target.value; put(); tint(); } }); return h('div.or', null, bs[k], ins[k]); });
      mark();
      const ths = Theme.list.map(([k, n], j) => h('button', { type: 'button', style: `--x:${j / (Theme.list.length - 1) * 100}%`, onclick: () => { q.th = q.th === k ? '' : k; put(); tint(); } }, h('span', null, n)));
      const how = h('span.mut.sm'), tint = () => { const cur = theme(q); how.textContent = q.th ? '自選' : '自動'; ths.forEach((b, j) => b.setAttribute('aria-pressed', String(Theme.list[j][0] === cur))); };
      tint();
      return h('div.qf', null, h('h2', null, per > 1 ? `第 ${i + 1} 題` : '出一題考大家'), h('textarea.in', { maxlength: 80, rows: 2, placeholder: '例如：我大學最常翹哪一堂課？', 'aria-label': '題目', oninput: e => { q.t = e.target.value; put(); tint(); } }, q.t), rows, h('p', { style: 'font-weight:700;margin-top:6px' }, '背景　', how), h('div.ths', null, ths));
    });
    return [h('p.mut.sm', null, '越接近一半人答對，出題得分越高（最多 1000）'), ...fs, er, h('button.btn', { type: 'button', onclick: () => {
      const use = dr.slice(0, per);
      for (let i = 0; i < per; i++) { const q = use[i], w = per > 1 ? `第 ${i + 1} 題：` : '';
        if (!clean(q.t, 80)) return er.textContent = w + '還沒寫題目'; if (q.o.some(x => !clean(x, 40))) return er.textContent = w + '四個選項都要填';
        if (q.a < 0) return er.textContent = w + '還沒標出正確答案'; if (!cleanQ(q)) return er.textContent = w + '選項不能重複'; }
      sub = { g: V.g, qv: rid(), qs: use.map(q => ({ ...cleanQ(q), th: theme(q) })) }; editing = false; keep(); draw(); sync();
    } }, '交題目')];
  }
  // 背景：q.th 是題目主題，沒有就依文字判斷（舊題目也適用）
  const theme = q => Theme.ids.includes(q.th) ? q.th : Theme.pick(q.t, q.o);
  const bgEl = document.getElementById('bg'); let pre = 0;
  function bg(t, how) { bgEl.className = t ? how : ''; bgEl.style.backgroundImage = t ? `url(bg/${t}.webp)` : ''; }
  const preload = () => { if (!pre) { pre = 1; Theme.ids.forEach(t => { new Image().src = `bg/${t}.webp`; }); } };
  const pct = (a, b) => b ? Math.round(a / b * 100) + '%' : '－';
  const nav = p => { if (V) { over = p; viewKey = ''; draw(); } else go(p); };
  const roleBtn = () => h('button.lnk', { onclick: () => nav('roles') }, '看角色戰績');
  let curR = '';
  function roles() {
    show('roles', '', () => {
      const ul = h('ul.gl'), st = h('p.mut'); let was = null;
      patch = () => { if (was === R) return; was = R; st.textContent = R.length ? '' : '玩完第一場就會有戰績。';
        ul.replaceChildren(...R.map(x => h('li', null, h('button', { onclick: () => { curR = x.r; nav('role'); } }, h('b', null, x.r), h('span.mut', null, `${x.g} 場・冠軍 ${x.win} 次・答對率 ${pct(x.right, x.n)}`))))); };
      if (!V && (Sheet.mine().length || Sheet.cloud())) refresh();
      return [h('h1', null, '角色戰績'), st, ul];
    });
  }
  function roleView() {
    show('role', '', () => {
      const x = R.find(r => r.r === curR); if (!x) return [h('h1', null, curR)];
      const box = (n, t) => h('div', null, h('b.num', null, n), h('span', null, t));
      return [h('h1.logo', { style: 'font-size:clamp(40px,13vw,60px)' }, x.r),
        h('div.stat', null, box(pct(x.right, x.n), `答對率（${x.right}/${x.n} 題）`), box(x.win, `冠軍（共 ${x.g} 場）`), box(x.aq ? Math.round(x.auth / x.aq) : '－', '出題平均得分（滿分 1000）'), box(x.aq, '出過的題數')),
        h('h2', null, '最近幾場'), h('ul.rec', null, x.rec.map(([at, nick, rk, of, right, n, sc]) => h('li', null, h('div', null, h('b', null, `第 ${rk} 名`), h('span.mut', null, ` / ${of} 人`)), h('div.num', null, `答對 ${right}/${n}`), h('span.mut.sm', null, day(at) + (nick !== x.r ? '・暱稱 ' + nick : '')), h('span.mut.sm.num', null, sc + ' 分'))))];
    });
  }
  const tag = p => p.role && p.role !== p.name ? h('small.mut', null, '（' + p.role + '）') : null;
  const day = t => new Date(t).toLocaleString('zh-TW', { year: 'numeric', month: 'numeric', day: 'numeric', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false });
  let list = null, cur = null;
  function games() {
    show('games', '', () => {
      const ul = h('ul.gl'), st = h('p.mut', { role: 'status' });
      const fill = a => { list = a; ul.replaceChildren(...a.map(g => h('li', null, h('button', { onclick: () => { cur = g; go('game'); } }, h('b', null, day(g.at)), h('span.mut', null, `${g.ps.length} 人・${g.qs.length} 題・冠軍 ${g.ps.filter(p => p.rk === 1).map(p => p.name).join('、')}`))))); if (!a.length) st.textContent = '還沒有比賽'; };
      fill(Sheet.local());
      const sb = h('button.btn.b2', { onclick: () => send(sb, '「算你厲害」題庫', base() + '#b=' + Sheet.cloud()) }, '分享題庫');
      if (Sheet.cloud()) { st.textContent = '讀取中…'; Sheet.all().then(a => { st.textContent = ''; fill(a); }).catch(e => st.textContent = e.message === 'old' ? 'Google Sheets 裡的程式是舊版，請重新貼上一次' : '讀不到雲端，先顯示這台裝置有的場次'); }
      return [h('h1', null, '題庫'), st, ul, Sheet.cloud() && sb, !Sheet.cloud() && Sheet.local().length > 0 && h('p.mut.sm', null, '目前只存在這台裝置的瀏覽器，清除瀏覽資料就會消失。'), !Sheet.cloud() && Sheet.local().length > 0 && h('button.btn.b2', { onclick: () => go('sheet') }, '備份到 Google Sheets')];
    });
  }
  function gameView() {
    show('game', '', () => {
      const g = cur; let armed = 0;
      const er = h('p.err', { role: 'alert' }), del = h('button.lnk', { onclick: async () => {
        if (!armed) { armed = 1; del.textContent = '確定刪除？刪了無法復原'; setTimeout(() => { armed = 0; del.textContent = '刪除這一場'; }, 3000); return; }
        del.disabled = true; try { await Sheet.del(g.id); go('games'); } catch (e) { del.disabled = false; er.textContent = '刪除失敗，請稍後再試'; } } }, '刪除這一場');
      return [h('h1', { style: 'font-size:24px' }, day(g.at)),
        ...g.qs.map((q, i) => h('section.rq', null, h('p.mut.sm', null, `第 ${i + 1} 題・${q.by} 出題・${q.n} 人作答，${q.right} 人答對`), h('h2', null, q.t),
          h('ul', null, q.o.map((o, k) => h('li', { cls: k === q.a ? 'ok' : '' }, h('b', null, k === q.a ? '✓' : L[k]), h('div', null, o, q.w && q.w[k].length > 0 && h('small', null, q.w[k].join('、')))))))),
        h('h2', null, '名次'), h('ol.rk', null, g.ps.map(p => h('li', null, h('span.n.num', null, p.rk), h('span', null, p.name, tag(p)), h('span.g.num', null, `答對 ${p.right} 題`), h('span.num', null, p.score)))),
        er, del];
    });
  }
  function lobby() {
    preload();
    if (sub && sub.g !== V.g) { sub = null; ans = null; save('draft', []); keep(); }
    const need = playing() && (!sub || editing);
    show(['lobby', V.g, need, host()].join(), (host() ? 'bar ' : '') + (playing() ? '' : 'tv'), () => {
      const ul = h('ul.ppl'), hd = h('p', { style: 'font-weight:700' }), st = h('p.mut'), bt = h('button.btn', { onclick: () => { if (eng.start(Date.now())) cast(); } });
      const sb = h('button.btn.b2', { onclick: () => share(sb) }, '分享邀請連結');
      let sig = '';
      patch = () => {
        const ps = V.players, rd = ps.filter(p => p.nq).length, n = ps.reduce((a, p) => a + p.nq, 0), m = me();
        hd.textContent = ps.length ? `${ps.length} 人加入，${rd} 人交題` : '等朋友加入…';
        const k = ps.map(p => p.id + p.nq + p.on + p.name + p.role).join(); if (k !== sig) { sig = k; ul.replaceChildren(...ps.map(p => h('li', { cls: (p.nq ? 'rd' : '') + (p.on ? '' : ' off') }, p.name + (p.id === id && playing() ? '（你）' : ''), tag(p), host() && p.id !== id && h('button', { 'aria-label': '移除' + p.name, onclick: () => { eng.kick(p.id); cast(); } }, '×')))); }
        if (st.isConnected || !need) st.textContent = m && sub && m.qv === sub.qv ? (host() ? '等大家交題就能開始。' : '等主持人開始。') : '正在送出…';
        bt.disabled = !n || ps.length < 2; bt.textContent = ps.length < 2 ? '至少要 2 人' : !n ? '等大家交題' : rd < ps.length ? `開始 ${n} 題（${ps.length - rd} 人未交）` : `開始 ${n} 題`;
      };
      return [host() && h('section.join', null, qr(), h('div', null, h('p', null, '房號'), h('div.rc.num', null, code.slice(0, 3) + ' ' + code.slice(3)), !playing() && h('p', null, location.host + location.pathname))),
        playing() && host() && sb, !host() && h('p.mut', null, '房號 ' + code),
        playing() && (need ? h('section.qf', null, form()) : h('section.okc', null, h('h2', null, '題目交出去了'), st, h('button.lnk', { style: 'padding:0', onclick: () => { editing = true; draw(); } }, '修改題目'))),
        h('section.qf', null, hd, ul), h('div', { style: 'text-align:center' }, roleBtn(), playing() && h('button.lnk', { onclick: () => { joined = false; go('name'); } }, '換暱稱或角色')), host() && h('div.hb', null, bt)];
    });
  }
  const opEl = (tag, k, a, ...x) => h(tag + '.op', { style: `--c:var(--o${k})`, ...a }, h('i', null, L[k]), h('span', null, V.q.o[k]), h('span.num', null, ...x));
  const nameOf = x => (V.players.find(p => p.id === x) || {}).name || '？';
  function endBtn() { let armed = 0; const b = h('button.btn.b2', { onclick: () => { if (!armed) { armed = 1; b.textContent = '確定結束？'; setTimeout(() => { armed = 0; b.textContent = '結束'; }, 2500); } else { eng.finish(); cast(); } } }, '結束'); return b; }
  function ask() {
    show(['q', V.g, V.i].join(), (host() ? 'bar ' : '') + (playing() ? '' : 'tv'), () => {
      const mine = playing() && V.q.by === id, can = playing(), clk = h('span.clk.num'), fill = h('i'), st = h('p.st', { role: 'status' });
      const os = L.map((_, k) => opEl(can ? 'button' : 'div', k, can ? { onclick: () => { if (ans || performance.now() > deadline) return; ans = { g: V.g, i: V.i, c: k, ms: Math.max(0, Math.round(V.cfg.sec * 1000 - (deadline - performance.now()))) }; if (navigator.vibrate) navigator.vibrate(20); keep(); patch(); sync(); } } : null));
      const key = viewKey, T = setInterval(() => { if (viewKey !== key) return clearInterval(T); clock(); }, 100);
      const clock = () => { const l = Math.max(0, deadline - performance.now()), s = Math.ceil(l / 1000); clk.textContent = s; clk.classList.toggle('hot', s <= 5); fill.style.transform = `scaleX(${l / V.cfg.sec / 1000})`; if (!l && can) { if (!ans) os.forEach(o => o.classList.add('dim')); os.forEach(o => o.disabled = true); } };
      patch = () => {
        clock(); if (V.phase !== 'q') return;
        const n = V.done.length, all = V.players.filter(p => p.on || V.done.includes(p.id)).length;
        if (ans) os.forEach((o, k) => { o.classList.toggle('me', k === ans.c); o.classList.toggle('dim', k !== ans.c); });
        st.textContent = mine && !ans ? `這是你出的題（${n}/${all}）` : ans ? `已作答，等其他人（${n}/${all}）` : `${n}/${all} 人已作答`;
      };
      return [h('div.top', null, h('span', null, `第 ${V.i + 1} / ${V.total} 題`), clk), h('div.tb', null, fill), h('h1.qt', null, V.q.t), h('div.ops', null, os), st,
        host() && h('div.hb', null, endBtn(), h('button.btn', { onclick: () => { if (eng.reveal()) cast(); } }, '公布答案'))];
    });
  }
  const ranked = () => { const a = [...V.players].sort((x, y) => y.score - x.score); a.forEach((p, i) => p.rk = i && a[i - 1].score === p.score ? a[i - 1].rk : i + 1); return a; };
  function board(max) {
    const a = ranked(), show = max ? a.filter((p, i) => i < max || (playing() && p.id === id)) : a, g = V.rv ? V.rv.gain : {};
    return h('ol.rk', null, show.map(p => h('li', { cls: playing() && p.id === id ? 'me' : '' }, h('span.n.num', null, p.rk), h('span', null, p.name, !max && tag(p)), h('span.g.num', null, g[p.id] ? '+' + g[p.id] : ''), h('span.num', null, p.score))));
  }
  function reveal() {
    show(['r', V.g, V.i].join(), (host() ? 'bar ' : '') + (playing() ? '' : 'tv'), () => {
      const r = V.rv, mine = V.q.by === id, my = r.pick[id], g = r.gain[id] || 0, au = r.auth ?? r.gain[V.q.by] ?? 0, last = V.i + 1 >= V.total;
      const good = mine ? g > 0 : my === r.a;
      const t = mine ? '你出的題' : my == null ? '沒作答' : good ? '答對了' : '答錯了';
      return [playing() ? h('div.res', { cls: good ? 'good' : '' }, h('div', null, h('b', null, t), h('p.mut.sm', null, mine ? `出題 +${au}，作答 +${g - au}` : `${nameOf(V.q.by)} 出的題`)), h('span.num', null, '+' + g))
        : h('div.top', null, h('span', null, `第 ${V.i + 1} / ${V.total} 題`), h('span', null, `${nameOf(V.q.by)} 出題，得 ${au} 分`)),
        h('h1.qt', null, V.q.t),
        h('div.two', null, h('div.ops', null, L.map((_, k) => opEl('div', k, { cls: (k === r.a ? '' : 'no') + (playing() && my === k ? ' me' : '') }, (k === r.a ? '✓ ' : '') + r.cnt[k] + ' 人'))), board(playing() ? 5 : 8)),
        host() && h('div.hb', null, !last && endBtn(), h('button.btn', { onclick: () => { if (eng.next(Date.now())) cast(); } }, last ? '看最後名次' : '下一題'))];
    });
  }
  function end() {
    show(['end', V.g].join(), (host() ? 'bar ' : '') + (playing() ? '' : 'tv'), () => {
      const a = ranked(), w = a.filter(p => p.rk === 1 && p.score > 0), au = [...V.players].sort((x, y) => y.auth - x.auth)[0];
      const rec = host() && eng.s.log.length ? h('p.mut.sm', { role: 'status', style: 'text-align:center' }, Sheet.url() ? '正在存到 Google Sheets…' : '') : null;
      if (rec) { if (!eng.s.endAt) { eng.s.endAt = Date.now(); save('host', { code, mode, s: eng.s, at: Date.now() }); }
        const g = { id: code + '-' + V.g + '-' + eng.s.endAt.toString(36), at: eng.s.endAt, qs: eng.s.log, ps: a.map(p => ({ rk: p.rk, name: p.name, role: p.role, n: p.n, score: p.score, right: p.right, auth: p.auth })) };
        const ok = Sheet.add(g); sendG([g.id]);
        if (!Sheet.url()) { rec.textContent = ok ? '✓ 已存進題庫' : '這台裝置空間滿了，這場沒存進題庫'; refresh(); } else Sheet.flush().then(ok => (refresh(), ok)).then(ok => rec.textContent = ok ? '✓ 已存到 Google Sheets' : '還沒存成功，下次打開會自動補存'); }
      return [h('div.win', null, h('p.mut', null, '冠軍'), h('div.nm', null, w.length ? w.map(p => p.name).join('、') : '從缺'), au && au.auth > 0 && h('p', null, `最會出題：${au.name}（出題得 ${au.auth} 分）`)), board(0), rec, roleBtn(),
        host() && h('div.hb', null, h('button.btn', { onclick: () => { eng.again(); cast(); } }, '再玩一場'))];
    });
  }

  /* ---------- 啟動 ---------- */
  async function boot() {
    const bank = location.hash.match(/^#(b|w)=([\w-]{20,200})(?:\.([0-9a-f]{32}))?$/);
    if (bank) { // 題庫連結：b 只能看，w 是自己另一台主持裝置，可以寫入
      history.replaceState(null, '', location.pathname);
      if (bank[1] === 'b') { Sheet.follow(bank[2]); return go('games'); }
      if (bank[3] && (!Sheet.url() || Sheet.cloud() === bank[2] || confirm('這台已連到另一份題庫，要換成這一份嗎？'))) try { await Sheet.adopt(bank[2] + '.' + bank[3]); return go('sheet'); } catch (e) { msg = '題庫沒連上，請再掃一次'; }
      return home();
    }
    const m = location.hash.match(/^#(\d{6})$/), old = load('host');
    if (!m) return home();
    if (old && old.code === m[1]) { const st = navigator.locks ? await navigator.locks.query() : { held: [] }; if (!st.held.some(l => l.name === 'hnct-host')) return hostRoom(old); }
    code = m[1]; joinRoom();
  }
  addEventListener('hashchange', () => { if (/^#[bw]=/.test(location.hash)) location.reload(); if (/^#\d{6}$/.test(location.hash) && location.hash.slice(1) !== code) location.reload(); });
  Back.on(backTo, () => code); boot(); Sheet.flush();
})();
