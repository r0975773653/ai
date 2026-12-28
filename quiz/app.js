(function () {
  const $ = document.getElementById('app'), bar = document.getElementById('net');
  const L = ['甲', '乙', '丙', '丁'], { Engine, cleanQ, clean } = Quiz;
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem('hnct-' + k)) ?? d; } catch (e) { return d; } };
  const save = (k, v) => { try { localStorage.setItem('hnct-' + k, JSON.stringify(v)); } catch (e) {} };
  const rid = () => [...crypto.getRandomValues(new Uint8Array(10))].map(b => (b % 36).toString(36)).join('');
  const h = (tag, a, ...kids) => {
    const [t, ...c] = tag.split('.'), e = document.createElement(t); if (c.length) e.className = c.join(' ');
    for (const k in a || {}) { const v = a[k]; if (v == null || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'value') e.value = v; else if (k === 'cls') e.className += ' ' + v; else e.setAttribute(k, v === true ? '' : v); }
    e.append(...kids.flat().filter(x => x != null && x !== false)); return e;
  };
  let id = load('id'); if (!id) save('id', id = rid());
  let name = load('name', ''), code = '', net = null, eng = null, mode = 'play', V = null, vn = 0, lastAt = 0, links = 0, joinedAt = 0;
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
  let castT = 0;
  function cast() { // 主持人：存檔、更新自己的畫面、廣播
    save('host', { code, mode, s: eng.s, at: Date.now() });
    apply(eng.view(Date.now()));
    if (!castT) castT = setTimeout(() => { castT = 0; if (net && eng) net.send({ n: vn = Math.max(vn + 1, Date.now()), v: eng.view(Date.now()) }); }, 120);
  }
  function sync() { // 玩家：送出目前的完整狀態
    if (!playing() || !name || !code) return;
    const p = me(), m = { id, name };
    if (V && sub && sub.g === V.g) { m.g = V.g; m.qv = sub.qv; if (!p || p.qv !== sub.qv) m.qs = sub.qs; }
    if (ans && V && V.phase === 'q' && !V.done.includes(id)) m.ans = ans;
    if (eng) { if (eng.recv(m, Date.now())) cast(); } else if (net) net.send(m);
  }
  async function connect() {
    joinedAt = Date.now();
    net = await Net(code, host() ? 'host' : 'player',
      m => { if (host()) { if (eng.recv(m, Date.now())) cast(); } else if (m && m.v && m.n > vn) { const first = !V; vn = m.n; apply(m.v); if (first) sync(); } },
      n => { const up = !links && n; links = n; if (up) host() ? cast() : sync(); });
    awake();
  }
  setInterval(() => { if (eng && eng.tick(Date.now())) cast(); }, 300);
  setInterval(() => { if (eng) cast(); }, 3000);
  let beat = 0;
  setInterval(() => {
    const p = me(), pend = V && ((sub && sub.g === V.g && p && p.qv !== sub.qv) || (ans && V.phase === 'q' && !V.done.includes(id)) || !p);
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
    eng = new Engine(saved && saved.s, cfg); history.replaceState(null, '', '#' + code); restore();
    sync(); cast(); connect();
  }
  function joinRoom() { history.replaceState(null, '', '#' + code); restore(); go('wait'); connect(); }
  function restore() { const r = load('room'); if (r && r.code === code) { sub = r.sub; ans = r.ans; } else save('room', { code }); }
  const keep = () => save('room', { code, sub, ans });
  function leave() { if (net) net.close(); localStorage.removeItem('hnct-host'); location.hash = ''; location.reload(); }

  /* ---------- 畫面 ---------- */
  let page = 'home';
  function go(p) { page = p; viewKey = ''; draw(); }
  function show(key, cls, build) { // key 相同只更新數字，不重建（避免打字中斷）
    if (key !== viewKey) { viewKey = key; patch = null; $.className = cls; const r = build(); $.replaceChildren(...r.filter(Boolean)); scrollTo(0, 0); }
    if (patch) patch();
  }
  function seg(label, opts, get, set) {
    const bs = opts.map(([v, t]) => h('button', { type: 'button', 'aria-pressed': String(get() === v), onclick: () => { set(v); bs.forEach((b, i) => b.setAttribute('aria-pressed', String(opts[i][0] === v))); } }, t));
    return h('fieldset', null, h('legend', null, label), h('div.seg', null, bs));
  }
  const nameIn = () => h('input.in', { id: 'nm', maxlength: 10, placeholder: '你的名字', 'aria-label': '你的名字', autocomplete: 'nickname', value: name });
  const setName = () => { const v = clean(document.getElementById('nm').value, 10); if (!v) { document.getElementById('nm').focus(); return false; } name = v; save('name', v); return true; };
  function draw() {
    if (!V) return ({ home, create, name: askName, wait, sheet, games, game: gameView }[page])();
    if (!host() && V.kicked.includes(id)) return show('kick', '', () => [h('div.home', null, h('h1', null, '你已被移出房間'), h('button.btn', { onclick: leave }, '回首頁'))]);
    ({ lobby, q: ask, r: reveal, end })[V.phase]();
  }
  function home() {
    show('home', '', () => {
      const old = load('host'), can = old && Date.now() - old.at < 864e5 && old.s.phase !== 'end';
      const c = h('input.in.code', { inputmode: 'numeric', maxlength: 6, placeholder: '輸入 6 位數房號', 'aria-label': '房號', autocomplete: 'off', oninput: () => { c.value = c.value.replace(/\D/g, ''); if (c.value.length === 6) { code = c.value; go('name'); } } });
      const m = msg; msg = '';
      return [h('div.home', null, h('h1.logo', null, '換你', h('br'), h('b', null, '出題')), h('p.mut', null, '每個人出一題，大家一起搶答。'), m && h('p.err', { role: 'alert' }, m), c,
        can && h('button.btn', { onclick: () => hostRoom(old) }, '繼續主持 ' + old.code), h('button.btn', { cls: can ? 'b2' : '', onclick: () => go('create') }, '開新房間'), Sheet.local().length || Sheet.url() ? h('button.lnk', { onclick: () => go('games') }, '回顧玩過的場次') : null)];
    });
  }
  function create() {
    const cfg = { per: 1, sec: 20 };
    show('create', '', () => [h('h1', null, '開新房間'),
      seg('這台裝置', [['play', '我也要玩'], ['tv', '只當大螢幕']], () => mode, v => { mode = v; nb.hidden = v === 'tv'; }),
      nb = h('div', { hidden: mode === 'tv' }, nameIn()),
      seg('每人出幾題', [[1, '1 題'], [2, '2 題'], [3, '3 題']], () => cfg.per, v => cfg.per = v),
      seg('每題幾秒', [[15, '15 秒'], [20, '20 秒'], [30, '30 秒']], () => cfg.sec, v => cfg.sec = v),
      h('button.btn', { onclick: () => { if (mode === 'tv' || setName()) hostRoom(null, cfg); } }, '開房間'),
      h('button.lnk', { onclick: () => go('sheet') }, Sheet.url() ? '✓ 會記錄到你的 Google Sheets' : '把題目和戰績記到 Google Sheets'), h('button.lnk', { onclick: () => go('home') }, '返回')]);
  }
  let nb;
  function sheet() {
    show('sheet', '', () => {
      const st = h('p', { role: 'status', style: 'font-weight:700' }), on = Sheet.url();
      const u = h('input.in', { placeholder: '貼上 /exec 結尾的網址', 'aria-label': 'Apps Script 網址', value: on, autocomplete: 'off' });
      const cp = h('button.btn.b2', { onclick: async () => { try { await navigator.clipboard.writeText(Sheet.code); cp.textContent = '已複製'; } catch (e) { ta.hidden = false; ta.select(); cp.textContent = '請手動複製下面的程式'; } } }, '複製程式');
      const ta = h('textarea.in', { readonly: true, hidden: true, rows: 8 }, Sheet.code);
      const step = (n, ...x) => h('li', { style: 'display:grid;grid-template-columns:26px 1fr' }, h('b', { style: 'color:var(--y)' }, n), h('div', null, x));
      const go1 = h('button.btn', { onclick: async () => {
        const v = u.value.trim(); if (!Sheet.valid(v)) return st.textContent = '網址不對，要是 https://script.google.com/macros/s/…/exec';
        go1.disabled = true; st.textContent = '測試連線中…';
        try { await Sheet.link(v); const up = await Sheet.upload(); st.textContent = '✓ 連好了。之後你在這台裝置主持的每一場都會自動記錄' + (Sheet.local().length ? up ? '，以前的場次也補上去了' : '；以前的場次會稍後補上' : ''); } catch (e) { st.textContent = '連不上。請確認第 4 步的存取權選了「所有人」'; }
        go1.disabled = false; } }, '測試並連接');
      return [h('h1', null, '記到 Google Sheets'), h('p.mut', null, '用電腦做一次就好，約 5 分鐘。'),
        h('ol.qf', null, step(1, '開一份', h('a', { href: 'https://sheets.new', target: '_blank', rel: 'noopener', style: 'color:var(--y)' }, '新的試算表'), '，選單點「擴充功能」→「Apps Script」。'), step(2, '刪掉裡面原本的內容，貼上這段程式，按儲存。'), cp, ta,
          step(3, '右上角「部署」→「新增部署作業」，齒輪選「網頁應用程式」。'), step(4, '執行身分選「我」，存取權選「所有人」，按「部署」並授權。'), step(5, '複製網頁應用程式的網址，貼到這裡。')), u, st, go1,
        h('p.mut.sm', null, '拿到這個網址的人都能寫入這份試算表，所以不要傳給別人。它只會存在這台裝置。'),
        on && h('button.lnk', { onclick: () => { Sheet.off(); go('create'); } }, '停止記錄'), h('button.lnk', { onclick: () => go('create') }, '返回')];
    });
  }
  function askName() {
    show('name', '', () => [h('form.home', { onsubmit: e => { e.preventDefault(); if (setName()) joinRoom(); } }, h('p.mut', null, '房號 ' + code), h('h1', null, '你叫什麼名字？'), nameIn(), h('button.btn', null, '加入'),
      h('button.lnk', { type: 'button', onclick: () => { code = ''; history.replaceState(null, '', location.pathname); go('home'); } }, '換一個房號'))]);
  }
  function wait() {
    show('wait', '', () => {
      const s = h('p.mut', null, '正在加入房間 ' + code + '…');
      setTimeout(() => { if (!V) s.textContent = '還沒找到房間 ' + code + '。請確認房號，並請主持人保持畫面開著。'; }, 9000);
      return [h('div.home', null, h('h1', null, '嗨，' + name), s, h('button.lnk', { onclick: leave }, '取消'))];
    });
  }
  const url = () => location.origin + location.pathname + '#' + code;
  function qr() { const q = qrcode(0, 'M'); q.addData(url()); q.make(); const n = q.getModuleCount(); let d = ''; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', `-1 -1 ${n + 2} ${n + 2}`); s.setAttribute('role', 'img'); s.setAttribute('aria-label', '加入房間的 QR Code'); s.setAttribute('shape-rendering', 'crispEdges'); s.innerHTML = `<path d="${d}" fill="#04201f"/>`; return s; }
  async function share(b) {
    const text = '來玩「換你出題」，房號 ' + code;
    try { if (navigator.share && matchMedia('(pointer:coarse)').matches) return await navigator.share({ text, url: url() }); await navigator.clipboard.writeText(text + '\n' + url()); b.textContent = '已複製連結'; setTimeout(() => b.textContent = '分享邀請連結', 1800); }
    catch (e) { if (e.name !== 'AbortError') prompt('複製這個連結給朋友', url()); }
  }
  function form() { // 出題表單，草稿即時存在自己的裝置
    const per = V.cfg.per, dr = load('draft', []), er = h('p.err', { role: 'alert' });
    for (let i = 0; i < per; i++) dr[i] = dr[i] || { t: '', o: ['', '', '', ''], a: -1 };
    const put = () => save('draft', dr);
    const fs = dr.slice(0, per).map((q, i) => {
      const bs = [], ins = [], mark = () => bs.forEach((b, k) => { b.setAttribute('aria-pressed', String(q.a === k)); b.textContent = q.a === k ? '✓' : L[k]; ins[k].classList.toggle('ok', q.a === k); });
      const rows = L.map((c, k) => { bs[k] = h('button', { type: 'button', 'aria-label': `把${c}設為正解`, onclick: () => { q.a = k; mark(); put(); } }); ins[k] = h('input.in', { maxlength: 40, placeholder: '選項' + c, 'aria-label': '選項' + c, value: q.o[k], oninput: e => { q.o[k] = e.target.value; put(); } }); return h('div.or', null, bs[k], ins[k]); });
      mark();
      return h('div.qf', null, h('h2', null, per > 1 ? `第 ${i + 1} 題` : '出一題考大家'), h('textarea.in', { maxlength: 80, rows: 2, placeholder: '例如：我大學最常翹哪一堂課？', 'aria-label': '題目', oninput: e => { q.t = e.target.value; put(); } }, q.t), h('p.mut.sm', null, '點左邊的甲乙丙丁，標出正確答案'), rows);
    });
    return [h('p.mut.sm', null, '出題訣竅：越接近一半人答對，你拿越多分，最多 1000。太簡單或太難都是 0 分。'), ...fs, er, h('button.btn', { type: 'button', onclick: () => {
      const use = dr.slice(0, per);
      for (let i = 0; i < per; i++) { const q = use[i], w = per > 1 ? `第 ${i + 1} 題：` : '';
        if (!clean(q.t, 80)) return er.textContent = w + '還沒寫題目'; if (q.o.some(x => !clean(x, 40))) return er.textContent = w + '四個選項都要填';
        if (q.a < 0) return er.textContent = w + '還沒標出正確答案'; if (!cleanQ(q)) return er.textContent = w + '選項不能重複'; }
      sub = { g: V.g, qv: rid(), qs: use.map(cleanQ) }; editing = false; keep(); draw(); sync();
    } }, '交題目')];
  }
  const day = t => new Date(t).toLocaleString('zh-TW', { year: 'numeric', month: 'numeric', day: 'numeric', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false });
  let list = null, cur = null;
  function games() {
    show('games', '', () => {
      const ul = h('ul.gl'), st = h('p.mut', { role: 'status' });
      const fill = a => { list = a; ul.replaceChildren(...a.map(g => h('li', null, h('button', { onclick: () => { cur = g; go('game'); } }, h('b', null, day(g.at)), h('span.mut', null, `${g.ps.length} 人・${g.qs.length} 題・冠軍 ${g.ps.filter(p => p.rk === 1).map(p => p.name).join('、')}`))))); if (!a.length) st.textContent = '還沒有紀錄。你主持完一場就會出現在這裡。'; };
      fill(Sheet.local());
      if (Sheet.url()) { st.textContent = '正在讀取 Google Sheets…'; Sheet.all().then(a => { st.textContent = ''; fill(a); }).catch(e => st.textContent = e.message === 'old' ? 'Google Sheets 裡的程式是舊版，請重新貼上一次' : '讀不到 Google Sheets，先顯示這台裝置的紀錄'); }
      return [h('h1', null, '玩過的場次'), st, ul, !Sheet.url() && h('p.mut.sm', null, '目前只存在這台裝置的瀏覽器，清除瀏覽資料就會消失。'), !Sheet.url() && h('button.btn.b2', { onclick: () => go('sheet') }, '備份到 Google Sheets'), h('button.lnk', { onclick: () => go('home') }, '返回')];
    });
  }
  function gameView() {
    show('game', '', () => {
      const g = cur; let armed = 0;
      const er = h('p.err', { role: 'alert' }), del = h('button.lnk', { onclick: async () => {
        if (!armed) { armed = 1; del.textContent = '確定刪除？刪了無法復原'; setTimeout(() => { armed = 0; del.textContent = '刪除這一場'; }, 3000); return; }
        del.disabled = true; try { await Sheet.del(g.id); go('games'); } catch (e) { del.disabled = false; er.textContent = '刪除失敗，請稍後再試'; } } }, '刪除這一場');
      return [h('button.lnk', { style: 'align-self:start;padding:0', onclick: () => go('games') }, '← 所有場次'), h('h1', null, day(g.at)),
        h('ol.rk', null, g.ps.map(p => h('li', null, h('span.n.num', null, p.rk), h('span', null, p.name), h('span.g.num', null, `答對 ${p.right} 題`), h('span.num', null, p.score)))),
        ...g.qs.map((q, i) => h('section.rq', null, h('p.mut.sm', null, `第 ${i + 1} 題・${q.by} 出題・${q.n} 人作答，${q.right} 人答對`), h('h2', null, q.t),
          h('ul', null, q.o.map((o, k) => h('li', { cls: k === q.a ? 'ok' : '' }, h('b', null, k === q.a ? '✓' : L[k]), h('div', null, o, q.w && q.w[k].length > 0 && h('small', null, q.w[k].join('、')))))))),
        er, del];
    });
  }
  function lobby() {
    if (sub && sub.g !== V.g) { sub = null; ans = null; save('draft', []); keep(); }
    const need = playing() && (!sub || editing);
    show(['lobby', V.g, need, host()].join(), (host() ? 'bar ' : '') + (playing() ? '' : 'tv'), () => {
      const ul = h('ul.ppl'), hd = h('p', { style: 'font-weight:700' }), st = h('p.mut'), bt = h('button.btn', { onclick: () => { if (eng.start(Date.now())) cast(); } });
      const sb = h('button.btn.b2', { onclick: () => share(sb) }, '分享邀請連結');
      let sig = '';
      patch = () => {
        const ps = V.players, rd = ps.filter(p => p.nq).length, n = ps.reduce((a, p) => a + p.nq, 0), m = me();
        hd.textContent = ps.length ? `${ps.length} 人加入，${rd} 人交題` : '等朋友加入…';
        const k = ps.map(p => p.id + p.nq + p.on).join(); if (k !== sig) { sig = k; ul.replaceChildren(...ps.map(p => h('li', { cls: (p.nq ? 'rd' : '') + (p.on ? '' : ' off') }, p.name + (p.id === id && playing() ? '（你）' : ''), host() && p.id !== id && h('button', { 'aria-label': '移除' + p.name, onclick: () => { eng.kick(p.id); cast(); } }, '×')))); }
        if (st.isConnected || !need) st.textContent = m && sub && m.qv === sub.qv ? (host() ? '等大家交題就能開始。' : '等主持人開始。') : '正在送出…';
        bt.disabled = !n || ps.length < 2; bt.textContent = ps.length < 2 ? '至少要 2 人' : !n ? '等大家交題' : rd < ps.length ? `開始 ${n} 題（${ps.length - rd} 人未交）` : `開始 ${n} 題`;
      };
      return [host() && h('section.join', null, qr(), h('div', null, h('p', null, '掃描，或輸入房號'), h('div.rc.num', null, code.slice(0, 3) + ' ' + code.slice(3)), !playing() && h('p', null, location.host + location.pathname))),
        playing() && host() && sb, !host() && h('p.mut', null, '房號 ' + code),
        playing() && (need ? h('section.qf', null, form()) : h('section.okc', null, h('h2', null, '題目交出去了'), st, h('button.lnk', { style: 'padding:0', onclick: () => { editing = true; draw(); } }, '修改題目'))),
        h('section.qf', null, hd, ul), host() && h('div.hb', null, bt)];
    });
  }
  const opEl = (tag, k, a, ...x) => h(tag + '.op', { style: `--c:var(--o${k})`, ...a }, h('i', null, L[k]), h('span', null, V.q.o[k]), h('span.num', null, ...x));
  const nameOf = x => (V.players.find(p => p.id === x) || {}).name || '？';
  function endBtn() { let armed = 0; const b = h('button.btn.b2', { onclick: () => { if (!armed) { armed = 1; b.textContent = '確定結束？'; setTimeout(() => { armed = 0; b.textContent = '結束'; }, 2500); } else { eng.finish(); cast(); } } }, '結束'); return b; }
  function ask() {
    show(['q', V.g, V.i].join(), (host() ? 'bar ' : '') + (playing() ? '' : 'tv'), () => {
      const mine = playing() && V.q.by === id, can = playing() && !mine, clk = h('span.clk.num'), fill = h('i'), st = h('p.st', { role: 'status' });
      const os = L.map((_, k) => opEl(can ? 'button' : 'div', k, can ? { onclick: () => { if (ans || performance.now() > deadline) return; ans = { g: V.g, i: V.i, c: k, ms: Math.max(0, Math.round(V.cfg.sec * 1000 - (deadline - performance.now()))) }; if (navigator.vibrate) navigator.vibrate(20); keep(); patch(); sync(); } } : null));
      const key = viewKey, T = setInterval(() => { if (viewKey !== key) return clearInterval(T); clock(); }, 100);
      const clock = () => { const l = Math.max(0, deadline - performance.now()), s = Math.ceil(l / 1000); clk.textContent = s; clk.classList.toggle('hot', s <= 5); fill.style.transform = `scaleX(${l / V.cfg.sec / 1000})`; if (!l && can) { if (!ans) os.forEach(o => o.classList.add('dim')); os.forEach(o => o.disabled = true); } };
      patch = () => {
        clock(); if (V.phase !== 'q') return;
        const n = V.done.length, all = V.players.filter(p => p.on && p.id !== V.q.by || V.done.includes(p.id)).length;
        if (ans) os.forEach((o, k) => { o.classList.toggle('me', k === ans.c); o.classList.toggle('dim', k !== ans.c); });
        st.textContent = mine ? `這是你出的題，看大家怎麼答（${n}/${all}）` : ans ? `已作答，等其他人（${n}/${all}）` : `${n}/${all} 人已作答`;
      };
      return [h('div.top', null, h('span', null, `第 ${V.i + 1} / ${V.total} 題`), clk), h('div.tb', null, fill), h('h1.qt', null, V.q.t), h('div.ops', null, os), st,
        host() && h('div.hb', null, endBtn(), h('button.btn', { onclick: () => { if (eng.reveal()) cast(); } }, '直接公布答案'))];
    });
  }
  const ranked = () => { const a = [...V.players].sort((x, y) => y.score - x.score); a.forEach((p, i) => p.rk = i && a[i - 1].score === p.score ? a[i - 1].rk : i + 1); return a; };
  function board(max) {
    const a = ranked(), show = max ? a.filter((p, i) => i < max || (playing() && p.id === id)) : a, g = V.rv ? V.rv.gain : {};
    return h('ol.rk', null, show.map(p => h('li', { cls: playing() && p.id === id ? 'me' : '' }, h('span.n.num', null, p.rk), h('span', null, p.name), h('span.g.num', null, g[p.id] ? '+' + g[p.id] : ''), h('span.num', null, p.score))));
  }
  function reveal() {
    show(['r', V.g, V.i].join(), (host() ? 'bar ' : '') + (playing() ? '' : 'tv'), () => {
      const r = V.rv, mine = V.q.by === id, my = r.pick[id], g = r.gain[id] || 0, last = V.i + 1 >= V.total;
      const good = mine ? g > 0 : my === r.a;
      const t = mine ? '你出的題' : my == null ? '沒作答' : good ? '答對了' : '答錯了';
      return [playing() ? h('div.res', { cls: good ? 'good' : '' }, h('div', null, h('b', null, t), h('p.mut.sm', null, mine ? `${r.n} 人作答，${r.right} 人答對` : `${nameOf(V.q.by)} 出的題`)), h('span.num', null, '+' + g))
        : h('div.top', null, h('span', null, `第 ${V.i + 1} / ${V.total} 題`), h('span', null, `${nameOf(V.q.by)} 出題，得 ${r.gain[V.q.by] || 0} 分`)),
        h('h1.qt', null, V.q.t),
        h('div.two', null, h('div.ops', null, L.map((_, k) => opEl('div', k, { cls: (k === r.a ? '' : 'no') + (playing() && my === k ? ' me' : '') }, (k === r.a ? '✓ ' : '') + r.cnt[k] + ' 人'))), board(playing() ? 5 : 8)),
        host() && h('div.hb', null, !last && endBtn(), h('button.btn', { onclick: () => { if (eng.next(Date.now())) cast(); } }, last ? '看最後名次' : '下一題'))];
    });
  }
  function end() {
    show(['end', V.g].join(), (host() ? 'bar ' : '') + (playing() ? '' : 'tv'), () => {
      const a = ranked(), w = a.filter(p => p.rk === 1 && p.score > 0), au = [...V.players].sort((x, y) => y.auth - x.auth)[0];
      const rec = host() && eng.s.log.length ? h('p.mut.sm', { role: 'status', style: 'text-align:center' }, Sheet.url() ? '正在存到 Google Sheets…' : '✓ 已存到這台裝置，可在首頁回顧') : null;
      if (rec) { if (!eng.s.endAt) { eng.s.endAt = Date.now(); save('host', { code, mode, s: eng.s, at: Date.now() }); }
        Sheet.add({ id: code + '-' + V.g + '-' + eng.s.endAt.toString(36), at: eng.s.endAt, qs: eng.s.log, ps: a.map(p => ({ rk: p.rk, name: p.name, score: p.score, right: p.right, auth: p.auth })) }); if (Sheet.url()) Sheet.flush().then(ok => rec.textContent = ok ? '✓ 已存到 Google Sheets' : '還沒存成功，下次打開會自動補存'); }
      return [h('div.win', null, h('p.mut', null, '冠軍'), h('div.nm', null, w.length ? w.map(p => p.name).join('、') : '從缺'), au && au.auth > 0 && h('p', null, `最會出題：${au.name}（出題得 ${au.auth} 分）`)), board(0), rec,
        host() ? h('div.hb', null, h('button.btn.b2', { onclick: leave }, '離開'), h('button.btn', { onclick: () => { eng.again(); cast(); } }, '再玩一場')) : h('button.lnk', { onclick: leave }, '離開房間')];
    });
  }

  /* ---------- 啟動 ---------- */
  async function boot() {
    const m = location.hash.match(/^#(\d{6})$/), old = load('host');
    if (!m) return home();
    if (old && old.code === m[1]) { const st = navigator.locks ? await navigator.locks.query() : { held: [] }; if (!st.held.some(l => l.name === 'hnct-host')) return hostRoom(old); }
    code = m[1]; const r = load('room');
    if (name && r && r.code === code) joinRoom(); else go('name');
  }
  addEventListener('hashchange', () => { if (/^#\d{6}$/.test(location.hash) && location.hash.slice(1) !== code) location.reload(); });
  boot(); Sheet.flush();
})();
