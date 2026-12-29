// 這首哪一年：規則。全場聽同一首歌，各自排進自己的年代順序；排對就收下，先收滿的人贏。
// 歌：years.js（查證過的年份）＋ ../song/songs.js（影片）。歌名、歌手、年份在公布前只留在主持人的裝置
(function (root) {
  const { Room, clean, shuffle } = root.Core || require('../party/core.js');
  const MIN = 2, PUT = 45, NAME = 12, SWAP = 3; // 最少人數；排卡、猜歌名各幾秒；幾個標記換一張卡
  const SONGS = root.YearSongs || require('./years.js'), BY = new Map(SONGS.map(x => [x.id, x]));
  const show = id => { const x = BY.get(id); return x && { t: x.t, a: x.a, y: x.y }; };
  const years = line => [...new Set(line.map(id => BY.get(id).y))].sort((a, b) => a - b); // 同一年的歌算同一格
  const fits = (ys, i, y) => (i === 0 || ys[i - 1] <= y) && (i === ys.length || y <= ys[i]);
  const played = () => { try { return JSON.parse(localStorage.getItem('hnct-plays') || '[]').filter(g => g.game === 'year' && g.x && g.x.s).flatMap(g => g.x.s); } catch (e) { return []; } };

  class Engine extends Room {
    constructor(saved, cfg) { super(saved, cfg); const s = this.s; s.used = s.used || []; if (!saved) this.reset(); }
    reset() { Object.assign(this.s, { line: {}, mark: {}, r: 0, cur: '', put: {}, opts: [], pick: {}, hit: [], got: [], gift: {}, win: [], heard: [] }); }

    act(p, a, now) {
      const s = this.s;
      if (a.type === 'put' && s.phase === 'play' && s.line[p.id] && s.put[p.id] == null && Number.isInteger(a.i) && a.i >= 0 && a.i <= years(s.line[p.id]).length) { s.put[p.id] = a.i; return true; }
      if (a.type === 'pick' && s.phase === 'name' && s.line[p.id] && s.pick[p.id] == null && Number.isInteger(a.i) && a.i >= 0 && a.i < s.opts.length) { s.pick[p.id] = a.i; return true; }
      return false;
    }
    cmd(c, arg, now) {
      const s = this.s;
      if (c === 'start') { if (s.phase !== 'lobby' || s.players.length < MIN) return false; this.hush(); return this.next(now); }
      if (c === 'on' && s.phase === 'load' && arg === s.cur) return this.to('play', now); // 歌開始播了才計時
      if (c === 'skip' && (s.phase === 'load' || s.phase === 'play')) return this.draw(now); // 放不出來，或主持人換一首
      if (c === 'open' && s.phase === 'play') return this.ask(now);
      if (c === 'open' && s.phase === 'name') return this.judge(now);
      if (c === 'next' && s.phase === 'res') return s.win.length ? this.over(now) : this.next(now);
      return false;
    }
    auto(now) {
      const s = this.s, wait = m => s.players.some(p => s.line[p.id] && m[p.id] == null && this.on(p, now)); // 離線的人不等
      if (s.phase === 'play') return (now - s.at > PUT * 1000 + 800 || now - s.at > 3000 && !wait(s.put)) && this.ask(now);
      if (s.phase === 'name') return (now - s.at > NAME * 1000 + 800 || !wait(s.pick)) && this.judge(now);
      return false;
    }

    deal() { // 抽一首沒用過的：先抽年代再抽歌，免得都是歌最多的那幾年
      const s = this.s; let left = SONGS.filter(x => !s.used.includes(x.id));
      if (!left.length) { const keep = new Set(Object.values(s.line).flat().concat(s.cur)); s.used = [...keep]; left = SONGS.filter(x => !keep.has(x.id)); }
      const old = new Set(played()), fresh = left.filter(x => !old.has(x.id)); if (fresh.length > 20) left = fresh;
      const g = {}; for (const x of left) (g[Math.floor(x.y / 5)] = g[Math.floor(x.y / 5)] || []).push(x);
      const b = Object.values(g), w = b.map(a => Math.sqrt(a.length)); let r = Math.random() * w.reduce((x, y) => x + y, 0), a = b.find((x, i) => (r -= w[i]) <= 0) || b[b.length - 1];
      const x = a[Math.floor(Math.random() * a.length)]; s.used.push(x.id); return x.id;
    }
    next(now) { // 中途加入的人從這首開始，先拿一張
      const s = this.s; for (const p of s.players) if (!s.line[p.id]) { s.line[p.id] = [this.deal()]; s.mark[p.id] = 0; }
      s.r++; return this.draw(now);
    }
    draw(now) { const s = this.s; Object.assign(s, { cur: this.deal(), put: {}, pick: {}, opts: [], hit: [], got: [], gift: {} }); return this.to('load', now); }
    ask(now) { // 選項挑年代接近、同類歌手的歌，不然一聽就知道
      const s = this.s, c = BY.get(s.cur), o = [c.id], as = [c.a], ts = [c.t];
      for (const far of [4, 8, 99]) for (const x of shuffle(SONGS.filter(x => x.g === c.g && Math.abs(x.y - c.y) <= far))) if (o.length < 4 && !as.includes(x.a) && !ts.includes(x.t)) { o.push(x.id); as.push(x.a); ts.push(x.t); }
      s.opts = shuffle(o); return this.to('name', now);
    }
    judge(now) {
      const s = this.s, y = BY.get(s.cur).y; s.heard.push(s.cur);
      for (const p of s.players) {
        const L = s.line[p.id]; if (!L) continue;
        if (s.put[p.id] != null && fits(years(L), s.put[p.id], y)) { s.hit.push(p.id); L.push(s.cur); }
        if (s.pick[p.id] != null && s.opts[s.pick[p.id]] === s.cur) { s.got.push(p.id); if (++s.mark[p.id] >= SWAP) { s.mark[p.id] -= SWAP; L.push(s.gift[p.id] = this.deal()); } }
      }
      const top = this.rank()[0]; s.win = top.n >= s.cfg.n ? this.rank().filter(x => x.n === top.n && x.k === top.k).map(x => x.id) : [];
      return this.to('res', now);
    }
    rank() { const s = this.s; return s.players.filter(p => s.line[p.id]).map(p => ({ id: p.id, n: s.line[p.id].length, k: s.mark[p.id] })).sort((a, b) => b.n - a.n || b.k - a.k); }
    over(now) { const s = this.s; return this.finish('year', this.rank().map(x => ({ id: x.id, w: s.win.includes(x.id) ? 1 : 0, k: x.n + ' 張' })), { s: s.heard.slice(-60) }, now); }

    each(p) { const s = this.s, L = s.line[p.id]; return { n: L ? L.length : 0, k: s.mark[p.id] || 0 }; }
    pub() {
      const s = this.s, ph = s.phase, done = ph === 'res';
      return { r: s.r, in: Object.keys(s.line), did: Object.keys(ph === 'play' ? s.put : ph === 'name' ? s.pick : {}), opts: ph === 'name' ? s.opts.map(id => { const x = show(id); return { t: x.t, a: x.a }; }) : [],
        song: done ? show(s.cur) : null, hit: done ? s.hit : [], got: done ? s.got : [], gift: done ? Object.keys(s.gift) : [], win: done || ph === 'end' ? s.win : [], rank: done || ph === 'end' ? this.rank() : [] };
    }
    secret(p) {
      const s = this.s, L = s.line[p.id]; if (!L || s.phase === 'lobby') return null;
      return { line: L.map(id => ({ id, ...show(id) })).sort((a, b) => a.y - b.y), put: s.put[p.id] ?? null, pick: s.pick[p.id] ?? null, new: s.phase === 'res' ? [s.hit.includes(p.id) ? s.cur : '', s.gift[p.id] || ''] : [] };
    }
  }
  const api = { Engine, MIN, PUT, NAME, SWAP, BY, years, fits };
  if (typeof module !== 'undefined') module.exports = api; else root.Year = api;
})(this);
