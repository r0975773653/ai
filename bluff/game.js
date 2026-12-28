// 講得跟真的一樣：規則。每題幾個人上台解釋同一個冷僻的詞，只有一個人看過真正的意思，台下猜是誰
(function (root) {
  const { Room, Vote, clean, shuffle } = root.Core || require('../party/core.js');
  const MIN = 5, HIT = 3, ASK = 2, MINE = 10; // 猜對、出題各得幾分（每被一個人相信得 1 分）；每人最多同時存幾題
  const seats = n => n <= 7 ? 3 : n <= 13 ? 4 : 5; // 台上幾個人；人再多也不加，免得一題拖太久
  // 詞、圖片至少有一個；t 是引導方向（可不填，全場看得到），pic 是圖片代號與金鑰，傳送見 party/pics.js
  const okPic = p => !!p && /^[a-z0-9]{8,12}$/.test(p.id) && typeof p.k === 'string' && /^[A-Za-z0-9+/=]{40,50}$/.test(p.k);
  class Engine extends Room {
    constructor(saved, cfg) { super(saved, cfg); this.s.qs = this.s.qs || []; if (!saved) this.reset(); }
    reset() { Object.assign(this.s, { q: null, on: [], real: '', ok: [], i: 0, r: 0, vote: null, res: null, pts: {}, up: {}, asked: {}, hist: [] }); }
    kick(id) { const ok = super.kick(id); if (ok) this.s.qs = this.s.qs.filter(x => x.by !== id); return ok; }

    act(p, a, now) {
      const s = this.s;
      if (a.type === 'q') { // 任何時候都能出題；同一個代號就是修改
        const w = clean(a.w, 12), m = clean(a.m, 60), t = clean(a.t, 20), pic = okPic(a.pic) ? { id: a.pic.id, k: a.pic.k } : null; if (!(w || pic) || !m || !/^[a-z0-9]{4,12}$/.test(a.i)) return false;
        const old = s.qs.find(x => x.i === a.i); if (old) { if (old.by !== p.id) return false; Object.assign(old, { w, m, t, pic }); return true; }
        if (s.q && s.q.i === a.i || s.qs.filter(x => x.by === p.id).length >= MINE) return false;
        s.qs.push({ i: a.i, by: p.id, w, m, t, pic }); return true;
      }
      if (a.type === 'del') { const n = s.qs.length; s.qs = s.qs.filter(x => x.i !== a.i || x.by !== p.id); return s.qs.length < n; }
      if (a.type === 'ok' && s.phase === 'see' && s.on.includes(p.id) && !s.ok.includes(p.id)) { s.ok.push(p.id); return true; }
      if (a.type === 'said' && s.phase === 'talk' && s.on[s.i] === p.id) return this.step(now);
      if (a.type === 'vote' && s.phase === 'vote') return Vote.cast(s.vote, p.id, a.to);
      return false;
    }
    cmd(c, arg, now) {
      const s = this.s;
      if (c === 'start') return s.phase === 'lobby' && s.players.length >= MIN && this.deal(now);
      if (c === 'talk' && s.phase === 'see') { s.i = 0; return this.to('talk', now); }
      if (c === 'step' && s.phase === 'talk') return now - s.at > 700 && this.step(now); // 主持人和台上的人同時按，只算一次
      if (c === 'open' && s.phase === 'vote') return this.count(now);
      if (c === 'next' && s.phase === 'res') return this.deal(now);
      if (c === 'skip' && ['see', 'talk', 'vote'].includes(s.phase)) { // 台上有人離開時，這題作廢
        for (const x of s.on) s.up[x]--; s.asked[s.q.by]--; s.r--; return this.deal(now) || this.stop(now);
      }
      if (c === 'stop' && s.phase !== 'lobby' && s.phase !== 'end') return this.stop(now);
      return false;
    }
    auto(now) {
      const s = this.s;
      if (s.phase === 'see' && s.on.every(x => s.ok.includes(x))) { s.i = 0; return this.to('talk', now); }
      return s.phase === 'vote' && Vote.done(s.vote) ? this.count(now) : false;
    }
    deal(now) { // 出題人和上台的人都優先找次數最少的
      const s = this.s; if (!s.qs.length) return false;
      const few = (a, n) => shuffle([...a]).sort((x, y) => n(x) - n(y));
      s.q = few(s.qs, x => s.asked[x.by] || 0)[0]; s.qs = s.qs.filter(x => x !== s.q);
      const rest = s.players.filter(p => p.id !== s.q.by), k = seats(s.players.length);
      s.on = shuffle(few(rest, p => (this.on(p, now) ? 0 : 1000) + (s.up[p.id] || 0)).slice(0, k).map(p => p.id));
      s.real = s.on[Math.floor(Math.random() * s.on.length)];
      for (const x of s.on) s.up[x] = (s.up[x] || 0) + 1;
      s.asked[s.q.by] = (s.asked[s.q.by] || 0) + 1; s.ok = []; s.i = 0; s.vote = s.res = null; s.r++;
      return this.to('see', now);
    }
    step(now) {
      const s = this.s; s.i++; if (s.i < s.on.length) return this.to('talk', now);
      s.vote = Vote.open([...s.on], s.players.map(p => p.id).filter(x => x !== s.q.by && !s.on.includes(x))); return this.to('vote', now);
    }
    count(now) {
      const s = this.s, all = Vote.count(s.vote), gain = { [s.q.by]: ASK };
      for (const x of all) { gain[x.id] = x.by.length; if (x.id === s.real) for (const y of x.by) gain[y] = HIT; }
      for (const id in gain) s.pts[id] = (s.pts[id] || 0) + gain[id];
      s.res = { real: s.real, m: s.q.m, all, gain }; s.hist.push({ w: s.q.w, pic: s.q.pic, m: s.q.m, by: s.q.by, real: s.real });
      return this.to('res', now);
    }
    rank() { return this.s.players.map(p => ({ id: p.id, n: this.s.pts[p.id] || 0 })).sort((a, b) => b.n - a.n); }
    stop(now) { // 一題都沒玩完就回大廳，否則照目前的分數結算
      const s = this.s; if (!s.hist.length) return this.again(now);
      const R = this.rank(), role = id => (this.find(id) || {}).role;
      return this.finish('bluff', R.map(x => ({ id: x.id, w: x.n === R[0].n ? 1 : 0, k: '' })), { q: s.hist.slice(-25).map(x => ({ w: x.w || '圖片', m: x.m, by: role(x.by) })) }, now);
    }
    each(p) { return { ok: this.s.qs.some(q => q.by === p.id) ? 1 : 0 }; }
    pub() {
      const s = this.s, P = s.phase, v = s.vote, live = P !== 'lobby' && P !== 'end';
      return { nq: s.qs.length, r: s.r, w: live ? s.q.w : '', way: live && s.q.t || '', pic: live && s.q.pic ? s.q.pic.id : '', by: live ? s.q.by : '', on: live ? s.on : [], i: s.i, nok: s.ok.length,
        all: P === 'res' && s.players.every(p => s.up[p.id] || s.asked[p.id]), // 每個人都上過台或出過題
        vote: P === 'vote' ? { c: v.c, v: v.v, n: 1, done: Object.keys(v.b) } : null, res: P === 'res' ? s.res : null, rank: P === 'end' ? this.rank() : null, hist: P === 'end' ? s.hist.map(x => ({ w: x.w, m: x.m, pic: x.pic ? x.pic.id : '' })) : null };
    }
    screen() { const s = this.s; return { pic: s.q && s.phase !== 'lobby' && s.phase !== 'end' ? s.q.pic : null }; } // 輪到這題才給看圖的金鑰
    pics() { const s = this.s; return [...s.qs, ...(s.q ? [s.q] : []), ...s.hist].filter(x => x.pic).map(x => x.pic.id); }
    secret(p) {
      const s = this.s, o = { mine: s.qs.filter(x => x.by === p.id)
        .map(({ i, w, m, t, pic }) => ({ i, w, m, t, pic })), ...this.screen() };
      if (!['see', 'talk', 'vote'].includes(s.phase)) return o;
      if (p.id === s.q.by) { o.m = s.q.m; o.real = s.real; }
      else if (s.on.includes(p.id)) { o.m = p.id === s.real ? s.q.m : ''; o.ok = s.ok.includes(p.id) ? 1 : 0; }
      else if (s.vote) o.vote = s.vote.b[p.id] || '';
      return o;
    }
  }
  const api = { Engine, seats, MIN, HIT, ASK, MINE };
  if (typeof module !== 'undefined') module.exports = api; else root.Bluff = api;
})(this);
