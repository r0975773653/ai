(function () {
  const { Engine, setup, deck, isBad, MIN } = Banquet;
  const NAME = { taster: '老饕', pupil: '徒弟', cook: '廚師', boss: '內鬼頭', fake: '冒牌老饕', fox: '老狐狸', mole: '內鬼' }, ORDER = Object.keys(NAME);
  const team = n => { const d = deck(n); return ORDER.map(r => [r, d.filter(x => x === r).length]).filter(x => x[1]); };
  const nth = i => '第' + '一二三四五'[i] + '道菜';

  // 主持人的裝置出聲，大家就知道該看手機了
  let said = '';
  function say(C, text) {
    const k = C.V.g + '.' + C.V.t; if (!C.host || said === k || !window.speechSynthesis) return; said = k;
    try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = 'zh-TW'; u.rate = .95; speechSynthesis.speak(u); } catch (e) {}
  }

  /* ---------- 五個盤子：每道幾個人、成功或毀了 ---------- */
  function board(C) {
    const { h } = C, V = C.V;
    return h('ol.dishes', null, V.sz.map((n, i) => {
      const x = V.res[i], now = !x && i === V.r;
      return h('li', { cls: x ? (x.bad ? 'ko' : 'ok') : now ? 'cur' : '' }, h('b.num', null, x ? (x.bad ? '✗' : '✓') : [n, h('i', null, '人')]), h('small', null, x ? (x.bad ? '毀了' : '成功') : V.f[i] > 1 ? V.f[i] + ' 份才毀' : ''));
    }));
  }
  const voted = (C, l) => C.h('dl.who', null, [['贊成', l.yes], ['反對', l.no]].map(([t, a]) => [C.h('dt', null, `${t} ${a.length}`), C.h('dd', null, a.map(C.name).join('、') || '－')]));
  const names = (C, a) => a.map(C.name).join('、');
  // 之前每道菜的人和每次投票，推理要靠這些
  function past(C) {
    const { h } = C, V = C.V, rs = [...new Set(V.log.map(l => l.r))].filter(r => V.res[r] || V.log.some(l => l.r === r && l.no && l.no.length >= l.yes.length)).reverse();
    return rs.length > 0 && h('section.past', null, rs.map(r => {
      const x = V.res[r], ls = V.log.filter(l => l.r === r);
      return h('details', null, h('summary', null, h('b', null, nth(r)), h('span', { cls: x ? (x.bad ? 'ko' : 'ok') : '' }, x ? (x.salt ? `加料 ${x.salt} 份` : '沒有加料') : `否決 ${ls.length} 次`), x && h('span.ppls', null, names(C, x.team))),
        ls.map(l => h('div.one', null, h('p', null, h('b', null, C.name(l.cap)), ' 選 ' + names(C, l.team)), l.yes ? voted(C, l) : h('p.mut', null, '最後一次，不用投票'))));
    }));
  }

  /* ---------- 祕密牌 ---------- */
  function lines(C) {
    const { h } = C, X = C.X; if (!X) return [];
    const p = t => h('small', null, t), n = names(C, X.see), out = [h('b', null, NAME[X.r])];
    if (isBad(X.r)) out.push(p('內鬼，同伴是 ' + n));
    if (X.r === 'taster') out.push(p('內鬼有 ' + n), X.fox && p('還有一個老狐狸，你看不出來'), p('別讓內鬼發現你是老饕'));
    if (X.r === 'pupil') out.push(p(n), p('一個是老饕，一個是冒牌的'));
    if (X.r === 'cook') out.push(p('好人，找出誰在加料'));
    if (X.r === 'boss') out.push(p('三道菜成功時，由你猜誰是老饕'));
    if (X.r === 'fake') out.push(p('徒弟會把你和老饕搞混'));
    if (X.r === 'fox') out.push(p('老饕看不出你是內鬼'));
    return out.filter(Boolean);
  }
  function card(C, onSeen, big) {
    if (!C.me) return null; if (!C.V.pl.includes(C.me.id)) return C.h('p.st', null, '下一場加入'); if (!C.X) return null;
    const el = C.peek('按住看你的身分', () => C.h('span.face', null, lines(C)), onSeen); if (!big) el.classList.add('min'); return el;
  }
  const inn = C => !!C.me && C.V.pl.includes(C.me.id);
  // 主持人專用的小連結，按兩次才會執行
  function sure(C, text, ask, c) { if (!C.host) return null; let on = 0; const b = C.h('button.lnk', { onclick: () => { if (on) return C.cmd(c); on = 1; b.textContent = ask; setTimeout(() => { on = 0; b.textContent = text; }, 2500); } }, text); return C.h('div.ct', null, b); }
  const chips = (C, a) => C.h('ul.team', null, a.map(x => C.h('li', { cls: C.me && x === C.me.id ? 'me' : '' }, C.name(x))));
  function waiting(C) { const el = C.h('p.st', { role: 'status' }); return { el, up() { const { wait, all } = C.V; el.textContent = wait.length && wait.length <= 4 && all > wait.length ? '等 ' + names(C, wait) : `${all - wait.length} / ${all} 人完成`; } }; }

  // 選幾個人。選的過程所有人都看得到，方便當場討論
  function chooser(C, okText) {
    const { h } = C, k = () => C.V.pick, mine = !!C.me && k().by === C.me.id, n = k().n; let sel = [...k().sel];
    const tap = id => { if (C.pend('pick')) return; if (sel.includes(id)) sel = sel.filter(x => x !== id); else if (n === 1) sel = [id]; else if (sel.length < n) sel = [...sel, id]; else return; C.act({ type: 'draft', to: sel }); up(); };
    const bs = k().c.map(id => h(mine ? 'button' : 'div', mine ? { type: 'button', onclick: () => tap(id) } : null, h('span', null, C.name(id))));
    const ok = mine && h('button.btn', { onclick: () => { if (sel.length === n && !C.pend('pick')) { C.act({ type: 'pick', to: sel }); up(); } } });
    const up = () => {
      if (!k()) return; const on = mine ? sel : k().sel;
      bs.forEach((b, i) => { const y = on.includes(k().c[i]); b.classList.toggle('sel', y); if (mine) { b.setAttribute('aria-pressed', String(y)); b.classList.toggle('dim', !y && n > 1 && on.length === n); } });
      if (ok) { ok.disabled = on.length < n || !!C.pend('pick'); ok.textContent = on.length < n ? `還要選 ${n - on.length} 人` : okText; }
    };
    return { el: h('div.vote', { cls: bs.length > 8 ? 'many' : '' }, bs), bar: ok ? [ok] : null, mine, up };
  }

  Party.run({
    id: 'banquet', title: '辦桌有內鬼', logo: ['辦桌', '有內鬼'], sub: '阿瓦隆', Engine, cfg: {},
    start: V => V.players.length < MIN ? [false, `至少要 ${MIN} 人`] : [true, '開始'],
    lobby(C) {
      const { h } = C;
      return { key: '', build() {
        const ul = h('ul.team'), box = h('section.qf', null, h('p.hd', null, '這場的角色'), ul);
        return { body: [box], patch() { const n = C.V.players.length; box.hidden = n < MIN; if (!box.hidden) ul.replaceChildren(...team(n).map(([r, k]) => h('li', { cls: isBad(r) ? 'w' : '' }, NAME[r] + (k > 1 ? ' ' + k : '')))); } };
      } };
    },
    screens: {
      role: C => ({ key: C.V.t, build() {
        say(C, '開桌了，看看你的身分'); const { h } = C, V = C.V, w = waiting(C); let seen = 0;
        const ok = h('button.btn', { onclick: () => { C.act({ type: 'ready' }); up(); } }), done = () => C.pend('ready') || (C.X && C.X.b != null);
        const up = () => { w.up(); ok.disabled = !seen || !!done(); ok.textContent = done() ? '等其他人' : seen ? '看好了' : '先看身分'; };
        return { body: [h('h1', null, '開桌'), card(C, () => { seen = 1; up(); }, true), h('div.goal', null, h('p', null, h('b', null, '好人'), '五道菜成功三道'), h('p', null, h('b.w', null, '內鬼'), '毀掉三道，或猜中老饕')), w.el, sure(C, '不等了，直接開始', '確定直接開始？', 'skip')],
          bar: inn(C) ? [ok] : C.host ? [C.stop()] : null, patch: up };
      } }),
      pick: C => ({ key: C.V.t, build() {
        const { h } = C, V = C.V, chat = C.chat(), g = chooser(C, '就這幾個人'), n = V.pick.n, last = V.log[V.log.length - 1], no = V.try > 1 && last;
        say(C, (no ? '否決。' : nth(V.r) + '。') + `${C.name(V.cap)}選 ${n} 個人進廚房`);
        return { body: [board(C), no && h('section.cnt', null, h('b', null, '否決'), voted(C, last)),
          h('div.now', { cls: g.mine ? 'me' : '' }, h('p', null, g.mine ? '你是總舖師' : '總舖師'), h('b', null, g.mine ? `選 ${n} 個人進廚房` : C.name(V.cap)), h('p', null, V.try === V.tries ? '最後一次，選了就算' : `第 ${V.try} 次提名，最多 ${V.tries} 次`)),
          chat.el, g.el, card(C), past(C), !g.mine && sure(C, '換人當總舖師', '確定換人？', 'pass'), C.host && !g.mine && h('div.ct', null, C.stop())], bar: g.bar, patch() { g.up(); chat.up(); } };
      } }),
      vote: C => ({ key: C.V.t, build() {
        const { h } = C, V = C.V, w = waiting(C); say(C, '大家投票');
        const cast = yes => { if (mine() == null) { C.act({ type: 'vote', yes }); up(); } }, mine = () => { const p = C.pend('vote'); return p ? +!!p.yes : C.X ? C.X.b : null; };
        const no = h('button.btn.b2.eq', { onclick: () => cast(0) }, '反對'), yes = h('button.btn.eq', { onclick: () => cast(1) }, '贊成');
        const up = () => { w.up(); const m = mine(); no.hidden = m === 1; yes.hidden = m === 0; no.disabled = yes.disabled = m != null; if (m != null) (m ? yes : no).textContent = '已投' + (m ? '贊成' : '反對'); };
        return { body: [board(C), h('div.now', null, h('p', null, C.name(V.cap) + ' 選了'), chips(C, V.team), h('p', null, '讓他們進廚房嗎？')), w.el, card(C), past(C), sure(C, '不等了，直接開票', '確定直接開票？', 'skip')], bar: inn(C) ? [no, yes] : null, patch: up };
      } }),
      cook: C => ({ key: C.V.t, build() {
        const { h } = C, V = C.V, w = waiting(C), last = V.log[V.log.length - 1], me = !!C.me && V.team.includes(C.me.id); say(C, '通過，進廚房');
        const mine = () => C.pend('cook') || (C.X && C.X.b != null), er = h('p.err.ct', { role: 'alert' }); let sel = -1;
        // 兩個選項的左右每個人不同，旁邊的人看不出按了哪個
        const flip = me && ([...C.me.id].reduce((a, c) => a * 31 + c.charCodeAt(0), V.r * 7 + V.g) >> 1) % 2, opts = [[0, '好好煮'], [1, '加料']]; if (flip) opts.reverse();
        const bs = opts.map(([v, t]) => h('button', { type: 'button', onclick: () => { if (mine()) return; er.textContent = ''; sel = v; up(); } }, t));
        const ok = h('button.btn', { onclick: () => { if (sel < 0 || mine()) return; if (sel && !isBad(C.X.r)) { sel = -1; er.textContent = '好人只能好好煮'; return up(); } C.act({ type: 'cook', salt: sel }); up(); } });
        const box = h('div.vote', null, bs), up = () => { w.up(); if (!me) return; const m = mine(); box.hidden = !!m; bs.forEach((b, i) => { b.classList.toggle('sel', opts[i][0] === sel); b.setAttribute('aria-pressed', String(opts[i][0] === sel)); }); ok.disabled = !!m || sel < 0; ok.textContent = m ? '等其他人' : '上菜'; };
        return { body: [board(C), h('div.now', { cls: me ? 'me' : '' }, h('p', null, me ? '你在廚房，手機別讓人看到' : '正在廚房'), chips(C, V.team), V.f[V.r] > 1 && h('p', null, `${V.f[V.r]} 份加料才會毀`)), me && box, er, w.el, card(C), last && last.yes && h('section.cnt', null, h('b', null, '通過'), voted(C, last)), past(C), sure(C, '不等了，直接上菜', '確定直接上菜？', 'skip')], bar: me ? [ok] : null, patch: up };
      } }),
      dish: C => ({ key: C.V.t, build() {
        const { h } = C, V = C.V, chat = C.chat(), x = V.res[V.res.length - 1]; say(C, x.bad ? `這道菜毀了，有 ${x.salt} 份加料` : x.salt ? `上菜成功，但有 ${x.salt} 份加料` : '上菜成功');
        return { body: [board(C), h('div.plate', { cls: x.bad ? 'ko' : 'ok' }, h('b', null, x.bad ? '毀了' : '成功'), h('span', null, x.salt ? `加料 ${x.salt} 份` : '沒有加料')), chips(C, x.team), chat.el, card(C), past(C)], patch: chat.up,
          bar: C.host && [!V.lead && C.stop(), h('button.btn', { onclick: () => C.cmd('next') }, V.lead === 'bad' ? '看結果' : V.lead ? '內鬼猜老饕' : '下一道菜')] };
      } }),
      guess: C => ({ key: C.V.t, build() {
        const { h } = C, V = C.V, n = V.pick.n, chat = C.chat(), g = chooser(C, n > 1 ? '就猜這兩個' : '就猜這個人'); say(C, '三道菜成功。內鬼現身，猜誰是老饕');
        return { body: [board(C), h('div.now', { cls: g.mine ? 'me' : '' }, h('p', null, g.mine ? '和同伴討論，由你決定' : C.name(V.pick.by) + ' 決定'), h('b.sml', null, n > 1 ? '誰是老饕？可以猜兩個' : '誰是老饕？')), h('section.qf', null, h('p.hd', null, '內鬼'), chips(C, V.bad)), chat.el, g.el, past(C), !g.mine && sure(C, '換另一個內鬼決定', '確定換人？', 'pass')], bar: g.bar, patch() { g.up(); chat.up(); } };
      } }),
      end: C => ({ key: '', build() {
        const { h } = C, V = C.V, m = inn(C), bad = m && isBad(V.ro[C.me.id]), w = V.win === 'bad', t = V.pl.find(x => V.ro[x] === 'taster'); say(C, w ? '內鬼獲勝' : '好人獲勝');
        return { body: [h('div.win', null, m && h('p', null, bad === w ? '你贏了' : '你輸了'), h('div.nm', null, w ? '內鬼獲勝' : '好人獲勝'), h('p', null, !V.hit.length ? '毀了三道菜' : w ? `猜中老饕是 ${C.name(t)}` : `猜了 ${names(C, V.hit)}，老饕是 ${C.name(t)}`)), board(C),
          h('dl.who', null, ORDER.map(r => [r, V.pl.filter(x => V.ro[x] === r)]).filter(x => x[1].length).map(([r, a]) => [h('dt', { cls: isBad(r) ? 'w' : '' }, NAME[r]), h('dd', null, names(C, a))])), past(C)], bar: C.endBar() };
      } })
    }
  });
})();
