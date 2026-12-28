// 你剛剛說了：規則。每人有一張自己看不到、別人都看得到的禁忌，邊聊天邊引誘別人犯規；被抓就換一張，時間到比分數
(function (root) {
  const { Room, clean, shuffle } = root.Core || require('../party/core.js');
  const MIN = 3, EACH = 2, MINE = 20, SPARE = 3; // 平均每人要出幾張才能開始；每人最多幾張；每人至少要有幾張別人出的可換
  class Engine extends Room {
    constructor(saved, cfg) { super(saved, cfg); if (!saved) { Object.assign(this.s, { qs: [], had: {}, n: 0 }); this.reset(); } }
    reset() { Object.assign(this.s, { on: {}, hit: {}, log: [] }); } // 牌和看過的紀錄留著，再玩一場不用重出
    kick(id) { const ok = super.kick(id); if (ok) this.s.qs = this.s.qs.filter(x => x.by !== id); return ok; }

    act(p, a, now) {
      const s = this.s;
      if (a.type === 'q' && s.phase === 'lobby') {
        const w = clean(a.w, 12), mine = s.qs.filter(x => x.by === p.id);
        if (!w || !/^[a-z0-9]{4,12}$/.test(a.i) || s.qs.some(x => x.i === a.i) || mine.length >= MINE || mine.some(x => x.w === w)) return false;
        s.qs.push({ i: a.i, by: p.id, d: a.d ? 1 : 0, w, u: 0 }); return true; // d：1 不能做、0 不能說；u：用過幾次
      }
      if (a.type === 'del' && s.phase === 'lobby') { const n = s.qs.length; s.qs = s.qs.filter(x => x.i !== a.i || x.by !== p.id); return s.qs.length < n; }
      if (a.type === 'hit' && s.phase === 'play') { // n 是牌的編號：兩個人同時抓同一張，只算先到的
        const c = s.on[a.to]; if (a.to === p.id || !c || c.n !== a.n) return false;
        const e = { k: s.log.length + 1, a: p.id, b: a.to, d: c.d, w: c.w }; s.log.push(e); s.hit[a.to] = e;
        this.deal(a.to); return true;
      }
      if (a.type === 'ok' && s.hit[p.id] && s.hit[p.id].k === a.k) { delete s.hit[p.id]; return true; }
      return false;
    }
    cmd(c, arg, now) {
      const s = this.s;
      if (c === 'start') { if (s.phase !== 'lobby' || this.lack()) return false; for (const p of shuffle([...s.players])) this.deal(p.id); return this.to('play', now); }
      if (c === 'undo' && s.phase === 'play') { // 抓錯了：分數還原，但牌已經曝光，不換回來
        const e = s.log.find(x => x.k === arg && !x.x); if (!e) return false;
        e.x = 1; if (s.hit[e.b] && s.hit[e.b].k === e.k) delete s.hit[e.b]; return true;
      }
      if (c === 'stop' && s.phase === 'play') return s.log.some(x => !x.x) ? this.over(now) : this.again(now);
      return false;
    }
    auto(now) {
      const s = this.s; if (s.phase !== 'play') return false;
      if (now - s.at >= s.cfg.min * 60000) return this.over(now);
      let ch = false; for (const p of s.players) if (!s.on[p.id] && this.deal(p.id)) ch = true; return ch; // 中途加入的人也發一張
    }
    // 不發自己出過的；依序避開：自己拿過的、別人正拿著的、用過比較多次的
    can(id) { const s = this.s, own = new Set(s.qs.filter(x => x.by === id).map(x => x.w)); return s.qs.filter(x => !own.has(x.w)); }
    deal(id) {
      const s = this.s, all = this.can(id); if (!all.length) return false;
      const had = s.had[id] = s.had[id] || [], held = new Set(Object.keys(s.on).filter(x => x !== id).map(x => s.on[x].w));
      const cost = x => (had.lastIndexOf(x.w) + 1) * 1e6 + (held.has(x.w) ? 1e4 : 0) + x.u;
      const q = shuffle(all).sort((a, b) => cost(a) - cost(b))[0];
      q.u++; had.push(q.w); if (had.length > 60) had.shift(); s.on[id] = { n: ++s.n, d: q.d, w: q.w }; return true;
    }
    // 還不能開始的原因：缺幾張牌，或 -1 表示牌太集中在某個人
    lack() {
      const s = this.s, n = s.players.length * (s.g > 1 ? 1 : EACH) - s.qs.length; // 第二場起放寬，中途加入的人不用補出也能再玩
      return n > 0 ? n : s.players.length < MIN || s.players.some(p => new Set(this.can(p.id).map(x => x.w)).size < SPARE) ? -1 : 0;
    }
    score(id) { let a = 0, b = 0; for (const x of this.s.log) if (!x.x) { if (x.a === id) a++; if (x.b === id) b++; } return { a, b, n: a - b }; }
    rank() { return this.s.players.map(p => ({ id: p.id, ...this.score(p.id) })).sort((x, y) => y.n - x.n || y.a - x.a); }
    over(now) {
      const s = this.s, R = this.rank(), L = s.log.filter(x => !x.x), role = id => (this.find(id) || {}).role;
      return this.finish('taboo', R.map(x => ({ id: x.id, w: L.length ? (x.n === R[0].n ? 1 : 0) : null, k: '' })), { hits: L.slice(-40).map(x => [role(x.a), role(x.b), x.d, x.w]) }, now);
    }
    each(p) { return { ok: this.s.qs.filter(x => x.by === p.id).length >= EACH ? 1 : 0, n: this.score(p.id).n }; }
    pub() {
      const s = this.s, P = s.phase, end = P === 'end';
      return { nq: s.qs.length, lack: P === 'lobby' ? this.lack() : 0, log: P === 'play' ? s.log.filter(x => !x.x).slice(-6).reverse() : [],
        rank: end ? this.rank().map(x => ({ ...x, c: s.on[x.id] || null })) : null };
    }
    secret(p) { // 只給別人的牌；自己的那張絕不送到自己的手機
      const s = this.s;
      if (s.phase === 'lobby') return { mine: s.qs.filter(x => x.by === p.id).map(({ i, d, w }) => ({ i, d, w })) };
      if (s.phase !== 'play') return null;
      return { has: s.on[p.id] ? 1 : 0, hit: s.hit[p.id] || null, on: s.players.filter(x => x !== p && s.on[x.id]).map(x => ({ id: x.id, ...s.on[x.id] })) };
    }
  }
  const api = { Engine, MIN, EACH, MINE };
  if (typeof module !== 'undefined') module.exports = api; else root.Taboo = api;
})(this);
