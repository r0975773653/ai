// 房間規則：進房、換裝置、收動作、投票、戰績。只在主持人的裝置上執行，沒有畫面、沒有網路
(function (root) {
  const MAX = 30, ONLINE = 20000;
  const clean = (s, n) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n);
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const BOTS = ['阿福', '小美', '阿土', '春嬌', '大頭', '阿花', '志明', '小胖', '阿珠', '阿昌', '秋香', '旺來', '小玉', '阿財', '美雲'].map(x => '電腦' + x), SEC = 10;
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  // 各遊戲繼承這個類別，覆寫下方標示的方法
  class Room {
    constructor(saved, cfg) { this.s = saved || { phase: 'lobby', g: 1, t: 0, at: 0, seq: 0, cfg, players: [], kicked: [] }; }

    /* 各遊戲覆寫 */
    act(p, a, now) { return false; }      // 玩家的動作；有改變就回傳 true
    cmd(c, arg, now) { return false; }    // 主持人的按鈕
    auto(now) { return false; }           // 每 0.3 秒檢查一次，用來自動進下一步
    pub(now) { return {}; }               // 所有人都看得到的內容，不可放祕密
    each(p) { return {}; }                // 每位玩家附帶的公開欄位
    secret(p) { return null; }            // 只有這位玩家看得到的內容，會單獨加密
    reset() {}                            // 再玩一場時清掉上一場

    // 電腦玩家：遊戲要設 static bots = true，並覆寫這兩個
    wait(p, now) { return null; }         // 這位電腦現在該不該動；要動就回傳想幾毫秒
    move(p, now) { return null; }         // 要做的動作，和真人送來的格式一樣

    find(id) { return this.s.players.find(p => p.id === id); }
    name(id) { const p = this.find(id); return p ? p.name : '？'; }
    bot(id) { const p = this.find(id); return !!p && !!p.bot; }
    bots() { return this.s.players.filter(p => p.bot); }
    on(p, now) { return !!p.bot || now - p.seen < ONLINE; }
    to(phase, now) { const s = this.s; s.phase = phase; s.t++; s.at = now; return true; } // 換階段；舊階段遲到的動作會被丟掉

    // 每 0.3 秒一次：先輪到電腦，再看要不要自動進下一步
    tick(now) { return this.think(now) || this.auto(now); }
    think(now) {
      const s = this.s; if (this.dueT !== s.t) { this.dueT = s.t; this.due = {}; }
      for (const p of this.bots()) {
        const w = this.wait(p, now); if (w == null) continue;
        if (this.due[p.id] == null) this.due[p.id] = now + w; if (now < this.due[p.id]) continue;
        this.due[p.id] = now + 1500; const a = this.move(p, now); if (a && this.act(p, a, now)) return true;
      }
      return false;
    }
    addBot() {
      const s = this.s, n = BOTS.find(x => !s.players.some(p => p.role === x || p.name === x)); if (s.phase !== 'lobby' || !n || s.players.length >= MAX) return false;
      const id = 'p' + ++s.seq; s.players.push({ id, dev: 'bot-' + id, pk: '', role: n, want: n, name: n, ack: 0, seen: 0, bot: 1 }); return true;
    }
    // 電腦說話：文字給所有人看，主持人的裝置念出來。say 一定會說，more 依設定的秒數補上；quiet 之後才輪到下一位
    speak(id, say, more, now) {
      const s = this.s, sec = s.sec || SEC; let x = say; for (const m of more || []) if (x.length < sec * 3.6 - 8) x += m;
      s.sk = (s.sk || 0) + 1; s.said = [...(s.said || []), { k: s.sk, id, x }].slice(-40); s.quiet = now + Math.max(sec * 1000, (x.length + 5) * 240 + 800); return true;
    }
    hush() { this.s.said = []; this.s.quiet = 0; }
    // 真人都投完（或等了 25 秒）電腦才投，並參考真人的票：電腦聽不到大家講的話
    ballot(p, now) { const s = this.s, v = s.vote; if (!v || !v.v.includes(p.id) || v.b[p.id] || (v.c.length === 1 && v.c[0] === p.id)) return null; return now - s.at < 25000 && v.v.some(x => !this.bot(x) && !v.b[x] && !(v.c.length === 1 && v.c[0] === x) && this.on(this.find(x), now)) ? null : 600 + Math.random() * 2000; }
    crowd(id) { const v = this.s.vote; return v ? v.v.filter(x => !this.bot(x) && v.b[x] === id).length : 0; }

    // 玩家重複送也不會出錯。回傳是否需要廣播
    recv(m, now) {
      const s = this.s;
      if (!m || typeof m.dev !== 'string' || !/^[a-z0-9]{6,20}$/.test(m.dev) || s.kicked.includes(m.dev)) return false;
      // role：認人用，現在和名字一樣（以前分成角色和暱稱）
      const role = clean(m.role, 10), want = clean(m.name, 10) || role; if (!role) return false;
      let p = s.players.find(x => x.dev === m.dev), ch = false;
      if (!p) {
        p = s.players.find(x => x.role === role);
        if (p) { if (this.on(p, now)) return false; p.dev = m.dev; p.pk = ''; p.ack = 0; } // 換裝置回來，接續原本的身分
        else {
          if (s.players.length >= MAX) return false;
          p = { id: 'p' + ++s.seq, dev: m.dev, pk: '', role, want, name: this.nick(want), ack: 0 };
          s.players.push(p);
        }
        ch = true;
      }
      if (!this.on(p, now)) ch = true;
      p.seen = now;
      if (typeof m.pk === 'string' && m.pk.length < 200 && m.pk !== p.pk) { p.pk = m.pk; ch = true; }
      if (s.phase === 'lobby') { // 開始前可以改名字
        if (role !== p.role && !s.players.some(x => x.role === role)) { p.role = role; ch = true; }
        if (want !== p.want) { p.want = want; p.name = this.nick(want, p); ch = true; }
      }
      for (const x of Array.isArray(m.acts) ? m.acts.slice(0, 20) : []) {
        if (!x || !Number.isFinite(x.k) || x.k <= p.ack) continue;
        p.ack = x.k; ch = true;
        if (x.a && (x.t == null || x.t === s.t)) this.act(p, x.a, now);
      }
      return ch;
    }
    nick(want, me) { let n = want; for (let k = 2; this.s.players.some(x => x !== me && x.name === n); k++) n = want.slice(0, 8) + k; return n; }
    kick(id) { const s = this.s, p = this.find(id); if (s.phase !== 'lobby' || !p) return false; s.players = s.players.filter(x => x !== p); if (!p.bot) s.kicked.push(p.dev); return true; }
    again(now) { this.reset(); this.hush(); this.s.g++; this.s.play = null; return this.to('lobby', now); }
    // 結束並留下戰績。ps：[{ id, w: 1 贏 / 0 輸 / null 不計, k: 陣營名稱 }]，x：這款遊戲想留的內容
    finish(game, ps, x, now) {
      this.s.play = { id: uid(), at: now, game, ps: ps.map(o => { const p = this.find(o.id); return { r: p.role, n: p.name, w: p.bot ? null : o.w, k: o.k }; }), x };
      return this.to('end', now);
    }
    view(now) {
      const s = this.s;
      return { phase: s.phase, g: s.g, t: s.t, cfg: s.cfg, kicked: s.kicked, el: now - s.at, sec: s.sec || SEC, said: s.said || [], play: s.phase === 'end' ? s.play : null,
        players: s.players.map(p => ({ id: p.id, dev: p.dev, role: p.role, name: p.name, bot: p.bot ? 1 : 0, ack: p.ack, on: this.on(p, now) ? 1 : 0, ...this.each(p) })), ...this.pub(now) };
    }
  }

  // 投票。c 候選人、v 投票人、n 要選出幾位；內容是純資料，可直接存進 s
  const Vote = {
    open: (c, v, n = 1) => ({ c, v, n, b: {} }),
    cast(o, by, to) { if (!o.v.includes(by) || !o.c.includes(to) || by === to || o.b[by]) return false; o.b[by] = to; return true; },
    done: o => o.v.every(x => o.b[x] || (o.c.length === 1 && o.c[0] === x)),
    count(o) { return o.c.map(id => ({ id, by: o.v.filter(x => o.b[x] === id) })).sort((a, b) => b.by.length - a.by.length); },
    // out：確定選出的人；tie：同票、分不出來的人；left：還差幾位
    result(o) {
      const out = [], all = this.count(o).filter(x => x.by.length); let left = o.n;
      while (all.length && left > 0) {
        const g = all.filter(x => x.by.length === all[0].by.length); all.splice(0, g.length);
        if (g.length > left) return { out, tie: g.map(x => x.id), left };
        out.push(...g.map(x => x.id)); left -= g.length;
      }
      return { out, tie: [], left: 0 };
    }
  };

  // 戰績：每場一筆，所有遊戲同一種格式
  function cleanPlay(g) {
    if (!g || !/^[a-z0-9]{6,30}$/.test(g.id) || !Number.isFinite(g.at) || !/^[a-z]{2,20}$/.test(g.game) || !Array.isArray(g.ps) || !g.ps.length || g.ps.length > MAX) return null;
    const ps = g.ps.map(p => ({ r: clean(p && p.r, 10), n: clean(p && p.n, 10), w: p && (p.w === 1 || p.w === 0) ? p.w : null, k: clean(p && p.k, 10) }));
    return ps.some(p => !p.r) || JSON.stringify(g.x || null).length > 4000 ? null : { id: g.id, at: g.at, game: g.game, ps, x: g.x || null };
  }
  // 整理成 [{ r, n, w, games: { 遊戲: { n, w, ks: { 陣營: { n, w } } } } }]，w 是贏的場數；quiz 是「算你厲害」的績效。目前沒有畫面用到
  function tally(plays, quiz) {
    const m = new Map(), at = r => { if (!m.has(r)) m.set(r, { r, n: 0, w: 0, games: {} }); return m.get(r); };
    for (const q of quiz || []) if (q && q.r) { const x = at(q.r); x.n += q.g; x.w += q.win; x.games.quiz = { n: q.g, w: q.win, ks: {} }; }
    for (const g of plays) for (const p of g.ps) {
      const x = at(p.r); if (p.w == null) continue;
      const y = x.games[g.game] = x.games[g.game] || { n: 0, w: 0, ks: {} }, z = y.ks[p.k] = y.ks[p.k] || { n: 0, w: 0 };
      for (const o of [x, y, z]) { o.n++; o.w += p.w; }
    }
    return [...m.values()].sort((a, b) => b.w - a.w || b.n - a.n || a.r.localeCompare(b.r, 'zh-TW'));
  }

  // 換遊戲。房間和玩家帶著走，各遊戲自己的東西（出好的題、設定）收在 bag，換回來時還在
  const SHARED = ['g', 't', 'at', 'seq', 'players', 'kicked', 'bag', 'sec'];
  function pack(s, from) {
    const o = {}, own = {}; for (const k in s) if (SHARED.includes(k)) o[k] = s[k]; else if (k !== 'phase' && k !== 'play') own[k] = s[k];
    o.bag = { ...s.bag, [from]: own }; return o;
  }
  function unpack(Engine, o, to, cfg) {
    o = { ...o, bag: { ...o.bag } }; const B = o.bag.bots || [], ps = o.players.filter(p => !p.bot); // 不能加電腦的遊戲先把電腦收起來，換回來再放出來
    const all = [...o.players.filter(p => p.bot), ...B]; delete o.bag.bots;
    if (!Engine.bots) { o.players = ps; if (all.length) o.bag.bots = all; } else o.players = [...ps, ...all.filter(b => !ps.some(p => p.role === b.role || p.name === b.name))].slice(0, MAX);
    const e = new Engine(null, cfg), own = { ...(o.bag || {})[to] }, ids = new Set(o.players.map(p => p.id));
    for (const k in own) if (Array.isArray(own[k])) own[k] = own[k].filter(x => !x || !x.by || ids.has(x.by)); // 出題的人已被移出
    Object.assign(e.s, own, o, { bag: { ...o.bag } }); delete e.s.bag[to]; return e;
  }

  // 依分數抽一個：分數越高越容易抽到，不會每次都一樣
  function lean(a, score, hard = 1) { const w = a.map(x => Math.exp(Math.max(-20, Math.min(20, score(x) * hard)))); let r = Math.random() * w.reduce((x, y) => x + y, 0); return a.find((x, i) => (r -= w[i]) <= 0) || a[a.length - 1] || ''; }

  const api = { lean, SEC, Room, Vote, pack, unpack, clean, shuffle, cleanPlay, tally };
  if (typeof module !== 'undefined') module.exports = api; else root.Core = api;
})(this);
