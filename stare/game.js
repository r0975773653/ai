// 定力大考驗：規則。盯著角落跳動的數字、別被圖片勾走，最後答總和。眼神在各自的手機上判斷，只送出分數
(function (root) {
  const { Room, shuffle } = root.Core || require('../party/core.js');
  const MIN = 2, LEAD = 4000, DUR = 21000, ANSWER = 25000, SHOW = 3500, SUM = 50; // 倒數、一回合、作答、每張圖多久；總和答對加幾分
  const STEP = [2625, 2100, 1750]; // 每回合數字越跳越快
  // 干擾圖：全是虛構人物。e 是還沒有圖時的替代，img 是檔名；s 是圖旁邊的話
  const PICS = [
    { n: '健身教練', e: '🏋️‍♂️', s: '幫你調整一下姿勢？', a: '#ff9f8f', b: '#b83a5e' }, { n: '舞蹈老師', e: '💃', s: '看我這邊', a: '#ff7a9c', b: '#7a2a78' },
    { n: '衝浪男孩', e: '🏄‍♂️', s: '浪來了！', a: '#6cc3ff', b: '#1c5fa8' }, { n: '海邊女孩', e: '🏖️', s: '過來坐', a: '#ffd98a', b: '#e0733a' },
    { n: '消防員', e: '👨‍🚒', s: '你的心著火了嗎', a: '#ffb35c', b: '#b8321f' }, { n: '瑜珈老師', e: '🧘‍♀️', s: '放輕鬆，看我', a: '#b9f0c8', b: '#2f8f74' },
    { n: '西裝男主角', e: '🤵', s: '等你很久了', a: '#a9b8ff', b: '#3a3f9c' }, { n: '晚宴女主角', e: '💁‍♀️', s: '不看我一眼？', a: '#f7b0e0', b: '#8a2f86' },
    { n: '咖啡店老闆', e: '👨‍🍳', s: '這杯請你', a: '#e8c39a', b: '#7a4a2a' }, { n: '網球選手', e: '🎾', s: '接球！', a: '#d8f078', b: '#4a8f2a' },
    { n: '剛炸好的雞排', e: '🍗', s: '要不要切？', a: '#ffd23f', b: '#c4661a' }, { n: '小貓', e: '🐱', s: '喵', a: '#ffe0c2', b: '#d08a5a' }
  ];
  const okPic = x => x && /^[a-z0-9]{8,12}$/.test(x.id) && typeof x.k === 'string' && x.k.length < 60 && /^[a-z0-9]{8}$/.test(x.src), MINE = 12;
  const step = r => STEP[Math.min(r, STEP.length) - 1];
  // 每人的數字不同，偷看隔壁沒用；同樣的種子在手機和主持人那邊算出來一樣，連續兩個數字不重複
  function digits(seed, r, id) {
    let h = 2166136261; for (const c of seed + '/' + r + '/' + id) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    const out = []; for (let i = 0, n = Math.round(DUR / step(r)); i < n; i++) { h = Math.imul(h ^ h >>> 15, 2246822519) + 1 | 0; let d = 1 + (h >>> 8) % 9; if (d === out[i - 1]) d = d % 9 + 1; out.push(d); }
    return out;
  }
  const total = (...a) => digits(...a).reduce((x, y) => x + y, 0), int = (x, a, b) => Number.isFinite(x) ? Math.max(a, Math.min(b, Math.round(x))) : a;

  class Engine extends Room {
    constructor(saved, cfg) { super(saved, cfg); if (!saved) this.reset(); }
    reset() { Object.assign(this.s, { my: this.s.my || [], deck: [], ex: {}, r: 0, sd: '', px: [], pl: [], rd: {}, res: {}, sum: {} }); }

    act(p, a, now) {
      const s = this.s;
      if (a.type === 'rd') { if (s.phase === 'lobby' || s.phase === 'end') return false; if (a.on) s.rd[p.id] = 1; else delete s.rd[p.id]; return true; } // 鏡頭準備好，或重新整理後要再校正
      if (a.type === 'res' && s.phase === 'play' && s.pl.includes(p.id) && !s.res[p.id]) {
        const f = int(a.f, 0, 100), sum = total(s.sd, s.r, p.id), an = Number.isFinite(a.an) ? int(a.an, 0, 999) : null, ok = an === sum ? 1 : 0, lu = {};
        for (const i of s.px) { const ms = int((a.lu || {})[i], 0, SHOW * s.px.filter(x => x === i).length); if (ms) lu[i] = ms; }
        for (const i of s.px) s.ex[i] = (s.ex[i] || 0) + 1; this.put(p.id, { f, sum, an, ok, lu, n: f + ok * SUM }); return true;
      }
      return false;
    }
    put(id, o) {
      const s = this.s, t = s.sum[id] = s.sum[id] || { n: 0, f: 0, ok: 0, r: 0, lu: {} };
      s.res[id] = o; t.n += o.n; t.f += o.f; t.ok += o.ok; t.r++; for (const i in o.lu) t.lu[i] = (t.lu[i] || 0) + o.lu[i];
    }
    ready() { return this.s.players.filter(p => this.s.rd[p.id]); }
    cmd(c, arg, now) {
      const s = this.s;
      if (c === 'my') { if (s.phase !== 'lobby' || !Array.isArray(arg)) return false; s.my = arg.filter(okPic).slice(0, MINE).map(({ id, k, src }) => ({ id, k, src })); return true; } // 主持人自己的照片：代號和金鑰
      if (c === 'start') { if (s.phase !== 'lobby' || s.players.length < MIN || s.cfg.my && !s.my.length) return false; this.reset(); s.sd = Math.random().toString(36).slice(2, 10); return this.to('check', now); }
      if (c === 'next' && (s.phase === 'check' || s.phase === 'score')) return s.r >= s.cfg.n ? this.over(now) : this.round(now);
      return false;
    }
    round(now) {
      const s = this.s, pl = this.ready().map(p => p.id); if (!pl.length) return false;
      s.px = []; // 每張輪流出，全部出過才重來，停留時間才好比較
      for (let i = 0; i < DUR / SHOW; i++) { if (!s.deck.length) { s.deck = shuffle(s.cfg.my ? s.my.map(x => x.id) : PICS.map((_, k) => 'b' + k)); if (s.deck.length > 1 && s.deck[0] === s.px[i - 1]) s.deck.push(s.deck.shift()); } s.px.push(s.deck.shift()); }
      s.r++; s.pl = pl; s.res = {}; return this.to('play', now);
    }
    auto(now) {
      const s = this.s;
      if (s.phase === 'check') { const on = s.players.filter(p => this.on(p, now)); return on.length >= MIN && on.every(p => s.rd[p.id]) && this.round(now); }
      if (s.phase !== 'play') return false;
      if (s.pl.some(id => !s.res[id]) && now - s.at < LEAD + DUR + ANSWER) return false;
      for (const id of s.pl) if (!s.res[id]) this.put(id, { f: 0, sum: total(s.sd, s.r, id), an: null, ok: 0, lu: {}, n: 0 });
      return this.to('score', now);
    }
    static top(lu) { const k = Object.keys(lu).sort((a, b) => lu[b] - lu[a])[0]; return k == null || lu[k] < 300 ? null : [k, lu[k]]; } // 被哪張圖勾走最久
    rank() { return this.s.players.filter(p => this.s.sum[p.id]).map(p => { const t = this.s.sum[p.id]; return { id: p.id, n: t.n, f: Math.round(t.f / t.r), ok: t.ok, r: t.r, lu: Engine.top(t.lu) }; }).sort((a, b) => b.n - a.n || b.f - a.f); }
    over(now) { const R = this.rank(); return this.finish('stare', R.map(x => ({ id: x.id, w: R.length > 1 ? (x.n === R[0].n ? 1 : 0) : null, k: '' })), { f: R.map(x => x.f) }, now); }
    // 每張圖平均每人每次被看多久，和是誰看的
    stay() { const s = this.s; return Object.keys(s.ex).map(k => { const by = s.players.map(p => [p.id, ((s.sum[p.id] || {}).lu || {})[k] || 0]).filter(x => x[1] >= 100).sort((a, b) => b[1] - a[1]); return { k, avg: Math.round(by.reduce((n, x) => n + x[1], 0) / s.ex[k]), by }; }).sort((a, b) => b.avg - a.avg); }
    secret() { return this.s.cfg.my && this.s.phase !== 'lobby' ? { my: this.s.my.map(({ id, k }) => ({ id, k })) } : null; } // 看照片的金鑰，開始後才給在場的人
    screen() { return this.secret(); }
    pics() { return this.s.my.map(x => x.id); }
    each(p) { return { rd: this.s.rd[p.id] ? 1 : 0 }; }
    pub() {
      const s = this.s, P = s.phase, o = { r: s.r, nmy: s.my.length };
      if (P === 'play') Object.assign(o, { sd: s.sd, px: s.px, pl: s.pl, done: s.pl.filter(id => s.res[id]) });
      if (P === 'score') o.res = s.pl.filter(id => this.find(id)).map(id => { const { lu, ...x } = s.res[id]; return { id, ...x, lu: Engine.top(lu), all: s.sum[id].n }; }).sort((a, b) => b.n - a.n || b.f - a.f);
      if (P === 'score' || P === 'end') o.rank = this.rank();
      if (P === 'end') o.stay = this.stay();
      return o;
    }
  }
  const api = { Engine, MIN, LEAD, DUR, ANSWER, SHOW, SUM, PICS, MINE, step, digits, total };
  if (typeof module !== 'undefined') module.exports = api; else root.Stare = api;
})(this);
