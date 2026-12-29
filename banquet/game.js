// 辦桌有內鬼：規則。五道菜，每道派幾個人進廚房，內鬼偷偷加料；三道成功後，內鬼還能猜出老饕翻盤
(function (root) {
  const { Room, shuffle } = root.Core || require('../party/core.js');
  const Bot = root.BanquetBot || require('./bot.js');
  const MIN = 5, AWAY = 40000; // AWAY：離線的人等這麼久就跳過
  // 每種人數的配置：b 內鬼、sz 每道菜幾個人、f 幾份加料才會毀、tries 每道菜最多提名幾次（最後一次不用投票）
  // 11 人以上用機器人模擬過，好人上滿三道菜的機會和 10 人以下的範圍相近
  function setup(n) {
    const small = [3, 4, 4, 5, 5];
    if (n <= 10) return { b: n <= 6 ? 2 : n <= 9 ? 3 : 4, sz: n === 5 ? [2, 3, 2, 3, 3] : n === 6 ? [2, 3, 4, 3, 4] : n === 7 ? [2, 3, 3, 4, 4] : small, f: [1, 1, 1, n >= 7 ? 2 : 1, 1], tries: 5 };
    if (n === 11) return { b: 4, sz: small, f: [1, 1, 1, 2, 1], tries: 3 };
    return { b: n <= 13 ? 5 : n <= 17 ? 6 : n <= 20 ? 7 : Math.round(n * .36), sz: n <= 15 ? [4, 5, 5, 6, 6] : n <= 18 ? [5, 6, 6, 7, 7] : n <= 20 ? [6, 7, 7, 8, 8] : [.3, .35, .35, .4, .4].map(x => Math.round(n * x)), f: n <= 24 ? [1, 2, 2, 2, 2] : [2, 3, 3, 3, 3], tries: 3 };
  }
  const BAD = ['boss', 'fake', 'fox', 'mole'], isBad = r => BAD.includes(r);
  function deck(n) {
    const bad = ['boss', n >= 7 ? 'fake' : [], n >= 10 ? 'fox' : []].flat(), good = ['taster', n >= 7 ? 'pupil' : [], n >= 15 ? 'pupil' : []].flat(), b = setup(n).b;
    return [...bad, ...Array(b - bad.length).fill('mole'), ...good, ...Array(n - b - good.length).fill('cook')];
  }
  const shots = n => n >= 15 ? 2 : 1; // 最後可以猜幾個人

  class Engine extends Room {
    static bots = true;
    constructor(saved, cfg) { super(saved, cfg); if (!saved) this.reset(); }
    reset() { Object.assign(this.s, { ro: {}, pl: [], ord: [], ci: 0, r: 0, try: 1, sel: [], team: [], b: {}, res: [], log: [], gun: '', hit: [], win: '', spoke: 0, spk: 0 }); }
    conf() { return setup(this.s.pl.length); }
    cap() { return this.s.ord[this.s.ci % this.s.ord.length]; }
    bad() { return this.s.pl.filter(x => isBad(this.s.ro[x])); }
    // 現在要選人的人、可以選誰、要選幾個
    picker() {
      const s = this.s;
      if (s.phase === 'pick') return { by: this.cap(), c: s.pl, n: this.conf().sz[s.r] };
      if (s.phase === 'guess') return { by: s.gun, c: s.pl.filter(x => !isBad(s.ro[x])), n: shots(s.pl.length) };
      return null;
    }
    waits() { return { role: this.s.pl, vote: this.s.pl, cook: this.s.team }[this.s.phase] || []; }

    act(p, a, now) {
      const s = this.s, id = p.id, k = this.picker();
      if (k && (a.type === 'draft' || a.type === 'pick')) {
        const to = Array.isArray(a.to) ? [...new Set(a.to)] : [];
        if (id !== k.by || to.length > k.n || !to.every(x => k.c.includes(x))) return false;
        if (a.type === 'draft') { s.sel = to; return true; }
        return to.length === k.n && (s.phase === 'pick' ? this.propose(to, now) : this.over(to, now));
      }
      if (!this.waits().includes(id) || s.b[id] != null) return false;
      if (a.type === 'ready' && s.phase === 'role') s.b[id] = 1;
      else if (a.type === 'vote' && s.phase === 'vote') s.b[id] = a.yes ? 1 : 0;
      else if (a.type === 'cook' && s.phase === 'cook' && !(a.salt && !isBad(s.ro[id]))) s.b[id] = a.salt ? 1 : 0;
      else return false;
      return true;
    }
    cmd(c, arg, now) {
      const s = this.s;
      if (c === 'start') return this.start(now);
      if (c === 'pass') return this.pass(now);
      if (c === 'skip') return this.close(now);
      if (c === 'next' && s.phase === 'dish') return this.next(now);
      return false;
    }
    /* 電腦玩家，想法在 bot.js */
    wait(p) { const s = this.s, w = this.waits(); return w.includes(p.id) && s.b[p.id] == null ? { role: 1000, vote: 3000, cook: 2500 }[s.phase] + Math.random() * 5000 : null; }
    move(p) {
      const ph = this.s.phase; if (ph === 'role') return { type: 'ready' };
      return ph === 'vote' ? { type: 'vote', yes: Bot.vote(this, p.id) } : { type: 'cook', salt: Bot.salt(this, p.id) };
    }
    choose(now) { // 輪到電腦選人：先說選誰，說完才送出
      const s = this.s, id = this.picker().by, names = a => a.map(x => x === id ? '我自己' : this.name(x)).join('、');
      if (s.spoke === s.t && s.sel.length) return now >= s.quiet && this.act(this.find(id), { type: 'pick', to: s.sel }, now);
      if (now - s.at < 3500) return false; s.spoke = s.t; if (s.phase === 'pick') this.hush();
      s.sel = s.phase === 'pick' ? Bot.team(this, id) : Bot.guess(this);
      return s.phase === 'pick' ? this.speak(id, `我選${names(s.sel)}。`, [s.r ? '看前面的結果，這組比較放心。' : '第一道菜，先試試看。', '覺得不行就投反對。', '有意見現在說。'], now) : this.speak(id, `我猜老饕是${names(s.sel)}。`, ['他投票投得太準了。', '同伴覺得呢？'], now);
    }
    chat(now) { // 上菜後，最多兩位電腦說懷疑誰
      const s = this.s; if (s.spk >= 2 || now < s.quiet || now - s.at < 4000 || this.lead()) return false;
      const a = shuffle(this.bots().map(p => p.id).filter(x => s.pl.includes(x) && !s.said.some(m => m.id === x)))[0]; if (!a) return false;
      s.spk++; const x = this.name(Bot.doubt(this, a)), d = s.res[s.res.length - 1];
      return this.speak(a, d.salt ? `有人加料，我懷疑${x}。` : `這道菜沒事，但我還是會注意${x}。`, ['大家記得看誰投了贊成。', '我自己是好人。', '下一道菜選人要小心。'], now);
    }
    auto(now) {
      const s = this.s; if (s.phase === 'dish') return this.chat(now);
      if (this.picker() && this.bot(this.picker().by)) return this.choose(now);
      const k = this.picker(), here = id => now - s.at < AWAY || this.on(this.find(id), now);
      if (k) return here(k.by) ? false : this.pass(now);
      const w = this.waits(); return w.length && w.every(x => s.b[x] != null || !here(x)) ? this.close(now) : false;
    }
    close(now) { // 不再等人：沒投的不算，沒出手的算好好煮
      const s = this.s;
      if (s.phase === 'role') return this.turn(now);
      if (s.phase === 'vote') return this.count(now);
      return s.phase === 'cook' ? this.serve(now) : false;
    }
    pass(now) { // 換下一個人選，優先換到在線上的人
      const s = this.s, ph = s.phase; if (ph !== 'pick' && ph !== 'guess') return false;
      const on = x => this.on(this.find(x), now); s.sel = [];
      if (ph === 'pick') { const n = s.ord.length; let k = 1; while (k < n && !on(s.ord[(s.ci + k) % n])) k++; s.ci += k < n ? k : 1; }
      else { const b = this.bad(), i = b.indexOf(s.gun), next = [...b.slice(i + 1), ...b.slice(0, i)]; s.gun = next.find(on) || next[0] || s.gun; }
      return this.to(ph, now);
    }

    start(now) {
      const s = this.s; if (s.phase !== 'lobby' || s.players.length < MIN) return false; this.hush();
      s.pl = s.players.map(p => p.id); s.ord = shuffle([...s.pl]); const d = shuffle(deck(s.pl.length)); s.pl.forEach((x, i) => s.ro[x] = d[i]);
      s.b = {}; return this.to('role', now);
    }
    turn(now) { const s = this.s; s.sel = []; s.team = []; s.b = {}; return this.to('pick', now); }
    propose(team, now) {
      const s = this.s; s.team = s.pl.filter(x => team.includes(x)); s.b = {};
      if (s.try < this.conf().tries) return this.to('vote', now);
      s.log.push({ r: s.r, cap: this.cap(), team: s.team, yes: null, no: null }); return this.to('cook', now); // 最後一次提名直接成立
    }
    count(now) {
      const s = this.s, yes = s.pl.filter(x => s.b[x] === 1), no = s.pl.filter(x => s.b[x] === 0);
      s.log.push({ r: s.r, cap: this.cap(), team: s.team, yes, no }); s.b = {};
      if (yes.length > no.length) return this.to('cook', now);
      s.try++; s.ci++; return this.turn(now);
    }
    serve(now) {
      const s = this.s, salt = s.team.filter(x => s.b[x] === 1).length;
      s.res.push({ team: s.team, cap: this.cap(), salt, bad: salt >= this.conf().f[s.r] ? 1 : 0 }); s.spk = 0; this.hush(); return this.to('dish', now);
    }
    lead() { const bad = this.s.res.filter(x => x.bad).length; return bad >= 3 ? 'bad' : this.s.res.length - bad >= 3 ? 'good' : ''; }
    next(now) {
      const s = this.s, l = this.lead(); s.b = {}; s.sel = [];
      if (l === 'bad') return this.over(null, now);
      if (l === 'good') { s.gun = s.pl.find(x => s.ro[x] === 'boss'); return this.to('guess', now); }
      s.r++; s.try = 1; s.ci++; return this.turn(now);
    }
    over(hit, now) { // hit：內鬼猜的人；null 表示已經毀了三道菜
      const s = this.s; s.hit = hit || []; s.win = !hit || hit.some(x => s.ro[x] === 'taster') ? 'bad' : 'good';
      return this.finish('banquet', s.pl.map(id => { const b = isBad(s.ro[id]); return { id, w: b === (s.win === 'bad') ? 1 : 0, k: b ? '內鬼' : '好人' }; }), { win: s.win, salt: s.res.map(x => x.salt), ro: s.pl.map(id => s.ro[id]) }, now);
    }

    pub() {
      const s = this.s, ph = s.phase; if (ph === 'lobby') return {};
      const c = this.conf(), k = this.picker(), shown = ph === 'guess' || ph === 'end';
      return { pl: s.pl, r: s.r, sz: c.sz, f: c.f, tries: c.tries, try: s.try, cap: this.cap(), team: s.team, res: s.res, log: s.log,
        pick: k && { ...k, sel: s.sel }, wait: this.waits().filter(x => s.b[x] == null), all: this.waits().length,
        lead: ph === 'dish' ? this.lead() : '', bad: shown ? this.bad() : null, hit: ph === 'end' ? s.hit : null, win: ph === 'end' ? s.win : '', ro: ph === 'end' ? s.ro : null };
    }
    secret(p) {
      const s = this.s, id = p.id, r = s.ro[id]; if (!r || s.phase === 'lobby') return null;
      const see = f => s.pl.filter(x => x !== id && f(s.ro[x]));
      const o = { r, see: isBad(r) ? see(isBad) : r === 'taster' ? see(q => isBad(q) && q !== 'fox') : r === 'pupil' ? see(q => q === 'taster' || q === 'fake') : [] };
      if (r === 'taster') o.fox = s.pl.some(x => s.ro[x] === 'fox') ? 1 : 0;
      if (this.waits().includes(id)) o.b = s.b[id] ?? null;
      return o;
    }
  }
  const api = { Engine, setup, deck, shots, isBad, MIN };
  if (typeof module !== 'undefined') module.exports = api; else root.Banquet = api;
})(this);
