// 辦桌有內鬼的電腦玩家。只用自己看得到的祕密和公開紀錄，抽樣各種「誰是內鬼」的可能來推理
(function (root) {
  const { shuffle, lean } = root.Core || require('../party/core.js');
  const bad = r => ['boss', 'fake', 'fox', 'mole'].includes(r);
  const comb = (n, k) => { let r = 1; for (let i = 0; i < k; i++) r = r * (n - i) / (i + 1); return r; };
  // 回傳 { p: 每個人是內鬼的機率, fail(team): 這組人毀掉的機率 }。id 空白＝路人的角度，內鬼要裝好人時用
  function think(e, id, M = 900) {
    const s = e.s, c = e.conf(), X = id ? e.secret(e.find(id)) : { see: [] }, all = s.pl.filter(x => x !== id), ws = [];
    for (let i = 0; i < M; i++) {
      let w; const rest = k => shuffle(all.filter(x => !X.see.includes(x))).slice(0, k);
      if (X.r === 'taster') w = [...X.see, ...rest(c.b - X.see.length)];
      else if (X.r === 'pupil' && X.see.length === 2) w = [X.see[Math.random() * 2 | 0], ...rest(c.b - 1)];
      else w = shuffle([...all]).slice(0, c.b);
      const B = new Set(w); let q = 1;
      for (const d of s.res) { const k = d.team.filter(x => B.has(x)).length; q *= k < d.salt ? 0 : comb(k, d.salt) * Math.pow(.75, d.salt) * Math.pow(.25, k - d.salt); }
      if (q) for (const l of s.log) if (l.yes) { const h = l.team.some(x => B.has(x)); for (const x of l.yes) q *= B.has(x) === h ? 1.12 : .9; for (const x of l.no) q *= B.has(x) === h ? .9 : 1.12; }
      if (q) ws.push([B, q]);
    }
    const T = ws.reduce((a, x) => a + x[1], 0), f = c.f[s.r], sum = g => T ? ws.reduce((a, x) => a + (g(x[0]) ? x[1] : 0), 0) / T : .5;
    return { p: Object.fromEntries(s.pl.map(x => [x, x === id ? 0 : sum(B => B.has(x))])), fail: t => sum(B => t.filter(x => B.has(x)).length >= f) };
  }
  function team(e, id) {
    const s = e.s, c = e.conf(), n = c.sz[s.r], X = e.secret(e.find(id)), evil = bad(X.r), P = think(e, evil ? '' : id).p;
    const t = [id]; if (evil && c.f[s.r] > 1) t.push(...shuffle([...X.see]).slice(0, c.f[s.r] - 1));
    const by = s.pl.filter(x => !t.includes(x) && !(evil && X.see.includes(x))).map(x => [x, P[x] + Math.random() * .08]).sort((a, b) => a[1] - b[1]).map(x => x[0]);
    return [...t, ...by, ...X.see].filter((x, i, a) => a.indexOf(x) === i).slice(0, n);
  }
  function vote(e, id) {
    const s = e.s, c = e.conf(), X = e.secret(e.find(id));
    if (e.cap() === id) return true;
    if (bad(X.r)) { const k = s.team.filter(x => x === id || X.see.includes(x)).length; return Math.random() < (k >= c.f[s.r] ? .85 : s.r ? .3 : .55); }
    const T = think(e, id), best = Object.entries(T.p).sort((a, b) => a[1] - b[1]).slice(0, s.team.length).map(x => x[0]);
    return T.fail(s.team) <= T.fail(best) + .06 + s.try * .07 + Math.random() * .12;
  }
  function salt(e, id) {
    const s = e.s, f = e.conf().f[s.r], X = e.secret(e.find(id)); if (!bad(X.r)) return 0;
    const k = s.team.filter(x => x === id || X.see.includes(x)).length, lost = s.res.filter(x => !x.bad).length;
    if (k < f) return 0; if (lost === 2 || s.res.filter(x => x.bad).length === 2) return 1;
    return Math.random() < (k > f ? .6 : s.r ? .9 : .6) ? 1 : 0;
  }
  function guess(e) { // 老饕知道答案，所以投票比別人準
    const s = e.s, k = e.picker(), B = new Set(e.bad()), sc = {}; for (const x of k.c) sc[x] = 0;
    for (const l of s.log) if (l.yes) { const h = l.team.some(x => B.has(x)); for (const x of l.yes) if (x in sc) sc[x] += h ? -1 : .8; for (const x of l.no) if (x in sc) sc[x] += h ? .8 : -.6; }
    const out = []; while (out.length < k.n) out.push(lean(k.c.filter(x => !out.includes(x)), x => sc[x])); return out;
  }
  function doubt(e, id) { // 說一個懷疑的人；內鬼會推給好人
    const s = e.s, X = e.secret(e.find(id)), evil = bad(X.r), P = think(e, evil ? '' : id).p, a = s.pl.filter(x => x !== id && !(evil && X.see.includes(x)));
    return lean(a, x => P[x] * (X.r === 'taster' ? 2 : 5));
  }
  const api = { think, team, vote, salt, guess, doubt };
  if (typeof module !== 'undefined') module.exports = api; else root.BanquetBot = api;
})(this);
