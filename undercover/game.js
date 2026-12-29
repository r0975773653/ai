// 誰是臥底：規則。詞由系統出，所有人下場；有人自己出詞就先用他的，出詞的人那一場不下場
(function (root) {
  const { Room, Vote, clean, shuffle } = root.Core || require('../party/core.js');
  const WORDS = root.UndercoverWords || require('./words.js');
  const spies = n => n <= 6 ? 1 : n <= 10 ? 2 : n <= 15 ? 3 : 4, MIN = 3; // 自動時的臥底人數；最少幾人下場
  // 設定：cfg.n 臥底人數（0 自動）、cfg.blank 加一位白板。白板沒有詞，和臥底同一邊
  const need = cfg => Math.max(MIN, 2 * ((cfg.n || 1) + (cfg.blank ? 1 : 0)) + 1); // 開場時平民一定要比較多
  const count = (cfg, n) => cfg.n || Math.max(1, spies(n) - (cfg.blank ? 1 : 0));
  const played = () => { try { return JSON.parse(localStorage.getItem('hnct-plays') || '[]').filter(g => g.game === 'undercover' && g.x && g.x.w).map(g => [...g.x.w].sort().join()); } catch (e) { return []; } };
  class Engine extends Room {
    constructor(saved, cfg) { super(saved, cfg); const s = this.s; s.pairs = s.pairs || []; s.sat = s.sat || []; s.used = s.used || []; if (!saved) this.reset(); }
    reset() { Object.assign(this.s, { by: '', w: [], pl: [], spy: [], blank: '', out: [], seen: [], order: [], i: 0, r: 0, vote: null, res: null, left: 0, win: '' }); }
    odd(id) { return this.s.spy.includes(id) || this.s.blank === id; } // 不是平民
    alive() { return this.s.pl.filter(x => !this.s.out.includes(x)); }
    kick(id) { const ok = super.kick(id); if (ok) this.s.pairs = this.s.pairs.filter(x => x.by !== id); return ok; }

    act(p, a, now) {
      const s = this.s;
      if (a.type === 'pair') { // 任何時候都能先交下一組
        const x = clean(a.a, 12), y = clean(a.b, 12); if (!x || !y || x === y) return false;
        s.pairs = [...s.pairs.filter(q => q.by !== p.id), { by: p.id, a: x, b: y }]; return true;
      }
      if (a.type === 'seen' && s.phase === 'see' && s.pl.includes(p.id) && !s.seen.includes(p.id)) { s.seen.push(p.id); return true; }
      if (a.type === 'said' && s.phase === 'talk' && s.order[s.i] === p.id) return this.step(now);
      if (a.type === 'vote' && s.phase === 'vote') return Vote.cast(s.vote, p.id, a.to);
      return false;
    }
    cmd(c, arg, now) {
      const s = this.s;
      if (c === 'start') return this.start(now);
      if (c === 'talk' && s.phase === 'see') return this.round(now);
      if (c === 'step' && s.phase === 'talk') return now - s.at > 700 && this.step(now); // 主持人和描述的人同時按，只算一次
      if (c === 'open' && s.phase === 'vote') return this.count(now);
      if (c === 'next' && s.phase === 'res') return this.next(now);
      return false;
    }
    auto(now) {
      const s = this.s;
      if (s.phase === 'see' && s.pl.every(x => s.seen.includes(x))) return this.round(now);
      return s.phase === 'vote' && Vote.done(s.vote) ? this.count(now) : false;
    }
    start(now) {
      const s = this.s; if (s.phase !== 'lobby' || s.players.length < need(s.cfg)) return false;
      const q = s.pairs.length && s.players.length > need(s.cfg) ? this.own() : this.pick(); // 人數不夠讓出詞的人休息，就先用內建的
      s.by = q.by || ''; s.w = shuffle([q.a, q.b]); s.pl = shuffle(s.players.map(p => p.id).filter(x => x !== s.by));
      const mix = shuffle([...s.pl]), n = count(s.cfg, s.pl.length); s.spy = mix.slice(0, n); s.blank = s.cfg.blank ? mix[n] : '';
      return this.to('see', now);
    }
    pick() { // 內建的詞：避開這個房間用過的，以及戰績裡玩過的
      const s = this.s, key = x => [...x].sort().join(); let left = WORDS.filter(x => !s.used.includes(key(x)));
      if (!left.length) { s.used = []; left = WORDS; }
      const old = played(), fresh = left.filter(x => !old.includes(key(x))), x = shuffle(fresh.length ? fresh : [...left])[0];
      s.used.push(key(x)); return { a: x[0], b: x[1] };
    }
    own() {
      const s = this.s;
      const fresh = s.pairs.filter(q => !s.sat.includes(q.by)), q = shuffle(fresh.length ? fresh : [...s.pairs])[0]; // 優先用還沒休息過的人出的詞
      s.pairs = s.pairs.filter(x => x !== q); s.sat = fresh.length ? [...s.sat, q.by] : [q.by]; return q;
    }
    round(now) { // 新的一輪：每輪換人先講
      const s = this.s; if (s.r) s.pl.push(s.pl.shift());
      s.r++; s.pk = 0; s.order = this.alive(); s.i = 0; s.left = s.order.length >= 14 ? 3 : s.order.length >= 8 ? 2 : 1; // 人多時一次多淘汰幾位，免得拖太久
      return this.to('talk', now);
    }
    step(now) {
      const s = this.s; s.i++; if (s.i < s.order.length) return this.to('talk', now);
      s.vote = Vote.open(s.pk ? [...s.order] : this.alive(), this.alive(), s.left); return this.to('vote', now);
    }
    count(now) {
      const s = this.s, r = Vote.result(s.vote), tie = s.pk ? [] : r.tie; // 平手再描述一次，又平手就沒人出局
      s.out.push(...r.out); s.left = r.left;
      s.res = { out: r.out, tie, all: Vote.count(s.vote).filter(x => x.by.length) };
      const a = this.alive(), k = a.filter(x => this.odd(x)).length;
      s.win = !k ? 'civ' : k >= a.length - k ? 'spy' : '';
      return this.to('res', now);
    }
    next(now) {
      const s = this.s;
      if (s.win) return this.finish('undercover', [...s.pl.map(id => { return { id, w: this.odd(id) === (s.win === 'spy') ? 1 : 0, k: s.blank === id ? '白板' : s.spy.includes(id) ? '臥底' : '平民' }; }), ...(s.by ? [{ id: s.by, w: null, k: '出詞' }] : [])], { w: s.w, win: s.win }, now);
      if (s.res.tie.length) { s.pk = 1; s.order = [...s.res.tie]; s.i = 0; return this.to('talk', now); }
      return this.round(now);
    }
    each(p) { return { ok: this.s.pairs.some(q => q.by === p.id) ? 1 : 0 }; }
    pub() {
      const s = this.s, on = s.phase !== 'lobby', shown = s.phase === 'end' ? s.spy : s.out.filter(x => s.spy.includes(x)), v = s.vote;
      return { np: s.pairs.length, by: s.by, pl: s.pl, out: s.out, shown, spies: on ? s.spy.length : 0, nb: s.blank ? 1 : 0, blank: s.phase === 'end' || s.out.includes(s.blank) ? s.blank : '', seen: s.phase === 'see' ? s.seen : [], r: s.r, pk: s.pk, order: s.order, i: s.i, left: s.left,
        vote: s.phase === 'vote' ? { c: v.c, v: v.v, n: v.n, done: Object.keys(v.b) } : null, res: s.phase === 'res' ? s.res : null, win: s.phase === 'res' || s.phase === 'end' ? s.win : '', w: s.phase === 'end' ? s.w : null };
    }
    secret(p) {
      const s = this.s, q = s.pairs.find(q => q.by === p.id), o = { pair: q ? [q.a, q.b] : null };
      if (s.phase === 'lobby') return o;
      if (p.id === s.by) return { ...o, w: s.w, spy: s.spy, white: s.blank };
      if (s.pl.includes(p.id)) { if (p.id === s.blank) o.white = 1; else o.word = s.w[s.spy.includes(p.id) ? 1 : 0]; if (s.phase === 'vote') o.vote = s.vote.b[p.id] || ''; }
      return o;
    }
  }
  const api = { Engine, spies, need, count, MIN };
  if (typeof module !== 'undefined') module.exports = api; else root.Undercover = api;
})(this);
