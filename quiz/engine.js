// 遊戲規則（只在主持人的裝置上執行，沒有畫面、沒有網路）
(function (root) {
  const MAX = 30, ONLINE = 20000, GRACE = 800;
  const clean = (s, n) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n);
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  function cleanQ(q) {
    if (!q || !Array.isArray(q.o) || q.o.length !== 4) return null;
    const t = clean(q.t, 80), o = q.o.map(x => clean(x, 40)), a = q.a | 0;
    if (!t || o.some(x => !x) || new Set(o).size !== 4 || a < 0 || a > 3) return null;
    return { t, o, a, th: /^[a-z]{2,10}$/.test(q.th) ? q.th : '' };
  }
  class Engine {
    constructor(saved, cfg) {
      this.s = saved || { phase: 'lobby', g: 1, cfg, players: [], kicked: [], deck: [], i: -1, end: 0, ans: {}, rv: null, log: [] };
    }
    find(id) { return this.s.players.find(p => p.id === id); }
    on(p, now) { return now - p.seen < ONLINE; }
    // 玩家每次都送「我目前的完整狀態」，重複收到也不會出錯。回傳是否需要廣播
    recv(m, now) {
      const s = this.s;
      if (!m || typeof m.id !== 'string' || !/^[a-z0-9]{6,20}$/.test(m.id) || s.kicked.includes(m.id)) return false;
      let p = this.find(m.id), ch = false;
      if (!p) {
        const role = clean(m.role, 10), want = clean(m.name, 10) || role; if (!role) return false;
        const same = s.players.find(x => x.role === role);
        if (same && this.on(same, now)) return false; // 這個角色已經在場上
        if (same) { this.rekey(same, m.id); p = same; } // 換裝置回來，接續原本的分數
        else {
          if (s.players.length >= MAX) return false;
          p = { id: m.id, role, want, name: this.nick(want), score: 0, right: 0, n: 0, auth: 0, qs: [], qv: '', seen: now };
          s.players.push(p);
        }
        ch = true;
      }
      if (!this.on(p, now)) ch = true;
      p.seen = now;
      if (s.phase === 'lobby' && m.g === s.g && typeof m.qv === 'string' && m.qv && m.qv !== p.qv && Array.isArray(m.qs)) {
        p.qs = m.qs.slice(0, s.cfg.per).map(cleanQ).filter(Boolean); p.qv = m.qv.slice(0, 20); ch = true;
      }
      if (s.phase === 'lobby') { // 開始前可以換暱稱或角色
        const role = clean(m.role, 10), want = clean(m.name, 10) || role;
        if (role && role !== p.role && !s.players.some(x => x.role === role)) { p.role = role; ch = true; }
        if (want && want !== p.want) { p.want = want; p.name = this.nick(want, p); ch = true; }
      }
      const a = m.ans, q = s.deck[s.i];
      if (s.phase === 'q' && a && a.g === s.g && a.i === s.i && !s.ans[p.id] && a.c >= 0 && a.c <= 3 && now <= s.end + GRACE) {
        const lim = s.cfg.sec * 1000, host = lim - (s.end - now);
        // 用玩家手機量的作答時間（網路慢不吃虧），但最多只比主持人量到的快 3 秒
        const ms = Math.min(lim, Math.max(0, host - 3000, Math.min(host, Number.isFinite(a.ms) ? a.ms : host)));
        s.ans[p.id] = { c: a.c | 0, ms }; ch = true;
      }
      return ch;
    }
    nick(want, me) { // 暱稱撞名就加數字
      let n = want; for (let k = 2; this.s.players.some(x => x !== me && x.name === n); k++) n = want.slice(0, 8) + k; return n;
    }
    rekey(p, id) {
      const s = this.s, old = p.id; p.id = id;
      s.deck.forEach(q => { if (q.by === old) q.by = id; });
      if (s.ans[old]) { s.ans[id] = s.ans[old]; delete s.ans[old]; }
      if (s.rv) { if (old in s.rv.gain) { s.rv.gain[id] = s.rv.gain[old]; delete s.rv.gain[old]; } if (old in s.rv.pick) { s.rv.pick[id] = s.rv.pick[old]; delete s.rv.pick[old]; } }
    }
    kick(id) { const s = this.s; if (s.phase !== 'lobby') return; s.players = s.players.filter(p => p.id !== id); s.kicked.push(id); }
    count() { return this.s.players.reduce((n, p) => n + p.qs.length, 0); }
    start(now) {
      const s = this.s; if (s.phase !== 'lobby' || !this.count() || s.players.length < 2) return false;
      s.deck = shuffle(s.players.flatMap(p => p.qs.map(q => {
        const ix = shuffle([0, 1, 2, 3]);
        return { by: p.id, t: q.t, o: ix.map(k => q.o[k]), a: ix.indexOf(q.a), th: q.th };
      })));
      s.i = -1; s.log = []; return this.next(now);
    }
    next(now) {
      const s = this.s; if (s.phase !== 'lobby' && s.phase !== 'r') return false;
      if (s.i + 1 >= s.deck.length) { s.phase = 'end'; return true; }
      s.i++; s.ans = {}; s.rv = null; s.phase = 'q'; s.end = now + s.cfg.sec * 1000; return true;
    }
    reveal() {
      const s = this.s; if (s.phase !== 'q') return false;
      const q = s.deck[s.i], lim = s.cfg.sec * 1000, gain = {}, pick = {}, cnt = [0, 0, 0, 0];
      let right = 0, n = 0, or = 0, on = 0; // or、on：不含出題者
      for (const p of s.players) {
        const a = s.ans[p.id]; if (!a) continue; const own = p.id === q.by;
        n++; if (!own) { on++; p.n++; } cnt[a.c]++; pick[p.id] = a.c; gain[p.id] = 0;
        if (a.c === q.a) { right++; if (!own) { or++; p.right++; } gain[p.id] = 500 + Math.round(500 * (1 - a.ms / lim)); }
      }
      // 出題者自己答照樣得分；出題得分只看其他人：一半人答對拿滿 1000，全對或全錯都是 0
      const r = on ? or / on : 0, by = this.find(q.by), auth = by ? Math.round(4000 * r * (1 - r)) : 0;
      if (by) { gain[q.by] = (gain[q.by] || 0) + auth; by.auth += auth; }
      for (const p of s.players) p.score += gain[p.id] || 0;
      s.rv = { a: q.a, cnt, gain, pick, right, n, auth };
      s.log.push({ t: q.t, o: q.o, a: q.a, th: q.th, by: by ? by.name : '', right, n, w: [0, 1, 2, 3].map(k => s.players.filter(p => pick[p.id] === k).map(p => p.name)) });
      s.phase = 'r'; return true;
    }
    tick(now) {
      const s = this.s; if (s.phase !== 'q') return false;
      if (now > s.end + GRACE) return this.reveal();
      const w = s.players.filter(p => this.on(p, now) || s.ans[p.id]);
      return w.length > 0 && w.every(p => s.ans[p.id]) ? this.reveal() : false;
    }
    finish() { const s = this.s; if (s.phase === 'q') this.reveal(); if (s.phase === 'r') s.phase = 'end'; return true; }
    again() {
      const s = this.s; s.g++; s.phase = 'lobby'; s.deck = []; s.i = -1; s.ans = {}; s.rv = null; s.log = []; s.endAt = 0;
      s.players.forEach(p => { p.score = 0; p.right = 0; p.n = 0; p.auth = 0; p.qs = []; p.qv = ''; }); return true;
    }
    view(now) { // 廣播給所有人的內容。公布前不含正解
      const s = this.s, q = s.deck[s.i];
      return {
        phase: s.phase, g: s.g, cfg: s.cfg, kicked: s.kicked,
        players: s.players.map(p => ({ id: p.id, name: p.name, role: p.role, score: p.score, right: p.right, n: p.n, auth: p.auth, nq: p.qs.length, qv: p.qv, on: this.on(p, now) ? 1 : 0 })),
        i: s.i, total: s.deck.length,
        q: q && (s.phase === 'q' || s.phase === 'r') ? { t: q.t, o: q.o, by: q.by, th: q.th } : null,
        left: s.phase === 'q' ? Math.max(0, s.end - now) : 0,
        done: s.phase === 'q' ? Object.keys(s.ans) : [],
        rv: s.phase === 'r' ? s.rv : null
      };
    }
  }
  // 別人傳來的場次，先確認格式完整再存，免得壞資料讓題庫打不開。舊紀錄可能沒有 role、n、w
  function okGame(g) {
    const s = (x, m) => typeof x === 'string' && x.length <= m, n = Number.isFinite, opt = (x, f) => x == null || f(x);
    const list = (a, m, f) => Array.isArray(a) && a.length <= m && a.every(f);
    return !!g && s(g.id, 40) && /^[\w-]+$/.test(g.id) && n(g.at) && g.at < 864e13
      && list(g.ps, MAX, p => p && s(p.name, 12) && opt(p.role, x => s(x, 10)) && opt(p.n, n) && [p.rk, p.score, p.right, p.auth].every(n))
      && list(g.qs, MAX * 3, q => q && s(q.t, 80) && s(q.by, 12) && n(q.n) && n(q.right) && [0, 1, 2, 3].includes(q.a) && list(q.o, 4, x => s(x, 40)) && q.o.length === 4
        && opt(q.w, w => list(w, 4, l => list(l, MAX, x => s(x, 12))) && w.length === 4)) && g.qs.length > 0;
  }
  // 把歷次場次整理成每個角色的績效。舊紀錄沒有角色，就用當時的名字
  function stats(games) {
    const m = new Map();
    for (const g of [...games].sort((a, b) => b.at - a.at)) for (const p of g.ps) {
      const r = p.role || p.name; if (!m.has(r)) m.set(r, { r, nick: p.name, g: 0, win: 0, n: 0, right: 0, auth: 0, aq: 0, rec: [] });
      const x = m.get(r), aq = g.qs.filter(q => q.by === p.name).length;
      const n = p.n != null ? p.n : g.qs.every(q => q.w) ? g.qs.filter(q => q.w.some(l => l.includes(p.name))).length : g.qs.length - aq;
      x.g++; if (p.rk === 1 && p.score > 0) x.win++; x.n += n; x.right += p.right; x.auth += p.auth; x.aq += aq;
      if (x.rec.length < 8) x.rec.push([g.at, p.name, p.rk, g.ps.length, p.right, n, p.score]);
    }
    return [...m.values()].sort((a, b) => b.win - a.win || b.right / (b.n || 1) - a.right / (a.n || 1) || b.g - a.g).slice(0, 60);
  }
  const api = { Engine, cleanQ, clean, stats, okGame };
  if (typeof module !== 'undefined') module.exports = api; else root.Quiz = api;
})(this);
