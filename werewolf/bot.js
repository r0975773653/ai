// 狼人殺的電腦玩家。只用自己看得到的祕密（secret）和大家都知道的事，不偷看別人的身分
(function (root) {
  const { shuffle, lean } = root.Core || require('../party/core.js');
  const MORE = ['我自己是好人，請相信我。', '如果猜錯了，先跟大家抱歉。', '其他人也說說看。', '投票前我會再想一下。', '有不同想法的人可以講出來。'];
  // 每個人有多可疑。public：只看公開的事，狼人要裝好人時用
  function doubt(e, id, pub) {
    const s = e.s, X = pub ? {} : e.secret(e.find(id)), m = {}, by = [...new Set(s.claims.map(c => c.by))]; for (const x of s.pl) m[x] = 0;
    for (const [v, , wolf] of s.tr) m[v] += wolf ? -.5 : .35; // 投過好人的比較可疑
    for (const c of s.claims) { const k = by.length === 1 ? 2.5 : .8; m[c.to] += c.wolf ? k : -k; }
    for (const x of by) m[x] += by.length === 1 ? -1.5 : .3;
    for (const c of s.claims) if (c.to === id && c.wolf && X.r !== 'wolf') m[c.by] += 8; // 我不是狼人，他卻說我是
    if (X.r === 'seer') { for (const x of by) if (x !== id) m[x] += 9; for (const [x, w] of X.seen) m[x] = w ? 30 : -30; }
    return m;
  }
  const mates = X => X.mates || [];
  function night(e, id) {
    const s = e.s, X = e.secret(e.find(id)), D = doubt(e, id), a = e.alive().filter(x => x !== id), by = s.claims.map(c => c.by);
    if (X.job === 'meet') return '';
    if (X.job === 'kill') { // 有同伴選了就跟，先跟真人
      const p = Object.keys(X.picks || {}).filter(x => X.picks[x]).sort((x, y) => e.bot(x) - e.bot(y))[0]; if (p) return X.picks[p];
      return lean(a.filter(x => !mates(X).includes(x)), x => by.includes(x) ? 2.5 : -.3 * D[x]);
    }
    if (X.job === 'see') return lean(a.filter(x => !X.seen.some(q => q[0] === x)), x => D[x]);
    if (X.job === 'guard') return lean([...a, id].filter(x => x !== X.last), x => by.includes(x) ? 2 : x === id ? .7 : 0);
    if (X.job === 'heal') {
      if (X.hit && Math.random() < .7) return X.hit;
      const t = X.bane ? a.filter(x => D[x] >= 2 && x !== X.hit).sort((x, y) => D[y] - D[x])[0] : ''; return t && Math.random() < .7 ? t : '';
    }
    return lean(a, x => D[x]);
  }
  function vote(e, id) {
    const s = e.s, X = e.secret(e.find(id)), wolf = X.r === 'wolf', D = doubt(e, id, wolf), c = s.vote.c.filter(x => x !== id), foe = wolf ? c.filter(x => !mates(X).includes(x)) : c;
    return lean(foe.length ? foe : c, x => D[x] + e.crowd(x) * .8);
  }
  function shoot(e, id) { const D = doubt(e, id), a = e.alive().filter(x => D[x] > 0); return a.length ? lean(a, x => D[x]) : ''; }
  // 白天說的話。會順便把「自稱預言家」記成公開的事
  function speech(e, id) {
    const s = e.s, n = x => e.name(x), X = e.secret(e.find(id)), wolf = X.r === 'wolf', D = doubt(e, id, wolf), a = e.alive().filter(x => x !== id), by = [...new Set(s.claims.map(c => c.by))], done = by.includes(id);
    const claim = (to, w) => { if (!s.claims.some(c => c.by === id && c.to === to)) s.claims.push({ by: id, to, wolf: w }); };
    const hit = s.claims.find(c => c.to === id && c.wolf);
    if (X.r === 'seer') {
      const bad = X.seen.filter(q => q[1] && a.includes(q[0])), fake = by.find(x => x !== id && a.includes(x));
      if (done || bad.length || fake || hit || s.day >= 3) {
        X.seen.forEach(([x, w]) => claim(x, w)); if (fake) claim(fake, 1);
        return [`我是預言家。${X.seen.filter(q => a.includes(q[0])).slice(-3).map(([x, w]) => n(x) + (w ? '是狼人' : '是好人')).join('，') || '查到的人都出局了'}。` + (fake ? `${n(fake)}在說謊。` : ''), bad.length ? `今天請大家投${n(bad[0][0])}。` : '']; }
    }
    if (wolf) {
      const foe = s.claims.find(c => c.wolf && (c.to === id || mates(X).includes(c.to)) && a.includes(c.by) && !mates(X).includes(c.by));
      if (foe && !by.some(x => x === id || mates(X).includes(x)) && Math.random() < .5 || done && foe) { claim(foe.by, 1); return [`我才是預言家，${n(foe.by)}是狼人。`, '他是看到有人要被抓，才跳出來的。']; }
    }
    if (hit) return [`我不是狼人，${n(hit.by)}亂講。`, `要投就投${n(hit.by)}。`];
    const foe = a.filter(x => !mates(X).includes(x)), t = lean(foe.length ? foe : a, x => D[x], 1.5), wrong = s.tr.filter(q => q[0] === t && !q[2]).pop(), told = s.claims.find(c => c.to === t && c.wolf);
    if (told && told.by !== id) return [`我相信${n(told.by)}，今天投${n(t)}。`];
    if (wrong) return [`我懷疑${n(t)}。`, `他之前投了${n(wrong[1])}，結果投錯人。`];
    return [shuffle([`我懷疑${n(t)}。`, `我覺得${n(t)}怪怪的。`, `目前我會投${n(t)}。`])[0], shuffle(['沒有證據，就是直覺。', '現在線索還不多。', '說不上來哪裡怪。'])[0]];
  }
  const api = { doubt, night, vote, shoot, speech, MORE };
  if (typeof module !== 'undefined') module.exports = api; else root.WolfBot = api;
})(this);
