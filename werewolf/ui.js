(function () {
  const { Engine, deck, MIN } = Werewolf;
  const NAME = { wolf: '狼人', seer: '預言家', witch: '女巫', hunter: '獵人', guard: '守衛', folk: '平民' }, ORDER = Object.keys(NAME);
  const team = n => { const d = deck(n); return ORDER.map(r => [r, d.filter(x => x === r).length]).filter(x => x[1]); };
  const paint = V => { document.body.dataset.ph = V.phase; };

  // 主持人的裝置出聲，大家就知道該看手機了
  let said = '';
  function say(C, text) {
    const k = C.V.g + '.' + C.V.t; if (!C.host || said === k || !window.speechSynthesis) return; said = k;
    try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = 'zh-TW'; u.rate = .95; speechSynthesis.speak(u); } catch (e) {}
  }
  const alive = V => V.pl.filter(x => !V.out.includes(x));
  const live = C => !!C.me && C.V.pl.includes(C.me.id) && (!C.V.out.includes(C.me.id) || C.V.gun === C.me.id);
  const head = C => C.h('div.top', null, C.h('span', null, `第 ${C.V.day} 天`), C.h('span', null, `剩 ${alive(C.V).length} 人`));
  const listen = (el, f) => { const T = setInterval(() => el.isConnected ? f() : clearInterval(T), 500); };

  /* ---------- 祕密牌：身分、任務、查到的結果都在這張牌裡，按住才看得到 ---------- */
  function lines(C) {
    const { h } = C, X = C.X, V = C.V, n = C.name, out = [], p = t => out.push(h('small', null, t));
    if (!X) return out;
    if (X.all) return [h('div.all', null, ORDER.flatMap(r => V.pl.filter(x => X.all[x] === r).map(x => h('div', { cls: V.out.includes(x) ? 'gone' : '' }, h('i', { cls: r === 'wolf' ? 'w' : '' }, NAME[r]), ' ' + n(x) + (X.picks[x] ? ' → ' + n(X.picks[x]) : '')))))];
    out.push(h('b', null, NAME[X.r]));
    if (X.r === 'wolf') p(X.mates.length ? '同伴 ' + X.mates.map(x => n(x) + (V.out.includes(x) ? '（出局）' : '')).join('、') : '沒有同伴');
    const guess = '猜猜誰是狼人';
    if (V.phase === 'night') {
      if (X.job === 'meet') p('今晚不能殺人，隨便選一個');
      if (X.job === 'kill') { if (X.hit != null) p(X.hit ? '你們殺了 ' + n(X.hit) : '今晚沒有殺人'); else { p('選一個人殺掉，狼人要選同一個'); for (const x in X.picks) p(n(x) + ' 選 ' + (X.picks[x] ? n(X.picks[x]) : '不殺')); } }
      if (X.job === 'see' && X.pick == null) p('選一個人，查是不是狼人');
      if (X.job === 'guard') p(X.pick == null ? '選一個人，今晚不會被狼人殺' : X.pick ? '守住 ' + n(X.pick) : '今晚不守');
      if (X.job === 'heal') {
        if (!X.ready) p('等狼人選好');
        else if (X.pick != null) p(!X.pick ? '今晚不用藥' : X.pick === X.hit ? '救了 ' + n(X.pick) : '毒了 ' + n(X.pick));
        else { if (X.hit) p(`${n(X.hit)} 被殺了，選 ${n(X.hit)} 就是救`); else p(X.heal ? '今晚沒有人被殺' : '解藥用完了'); p(X.bane ? '選其他人就是下毒' : '毒藥用完了'); }
      }
      if (X.job === 'guess') p(X.pick ? '你猜 ' + n(X.pick) : guess);
    }
    if (X.r === 'seer') { X.seen.forEach(([id, w]) => p(n(id) + (w ? ' 是狼人' : ' 是好人'))); }
    if (X.r === 'witch' && V.phase !== 'night') p([X.heal ? '解藥還在' : '解藥用完', X.bane ? '毒藥還在' : '毒藥用完'].join('・'));
    if (X.r === 'hunter') p('出局時可以帶走一個人，被毒死不行');
    if (X.r === 'folk' && V.phase !== 'night') p('找出狼人，投票淘汰');
    if (X.r === 'guard' && V.phase !== 'night') p('每晚守一個人，不能連守');
    return out;
  }
  function card(C, onSeen) { // 回傳 { el, up }；按著的時候內容也會更新
    if (!C.me || !C.X) return { el: C.me && !C.V.pl.includes(C.me.id) ? C.h('p.st', null, '下一場加入') : null, up() {} };
    const face = C.h('span.face'), up = () => face.replaceChildren(...lines(C));
    const el = C.peek(live(C) ? '按住看你的身分' : '你出局了，按住看所有人', () => { up(); return face; }, onSeen); if (C.V.phase !== 'night') el.classList.add('min');
    return { el, up: () => { if (el.classList.contains('on')) up(); } };
  }
  const event = C => e => C.h('div.res', { cls: e.wolf ? 'good' : '' }, C.h('b', null, C.name(e.id)), C.h('b', null, e.how === 'night' ? '昨晚出局' : e.how === 'shot' ? (e.wolf ? '中槍，是狼人' : '中槍，不是狼人') : e.wolf ? '是狼人' : '不是狼人'));
  // 選一個人。夜裡所有人看到的格子、按鈕都一樣
  function grid(C, ids, onTap) {
    const { h } = C, bs = ids.map(id => h('button', { type: 'button', onclick: () => onTap(id) }, h('span', null, C.name(id))));
    return { el: h('div.vote', { cls: ids.length > 8 ? 'many' : '' }, bs), mark: sel => bs.forEach((b, i) => { b.classList.toggle('sel', ids[i] === sel); b.setAttribute('aria-pressed', String(ids[i] === sel)); }) };
  }
  let seenAt = ''; // 第一晚要先看過身分才能選

  Party.run({
    id: 'werewolf', title: '狼人殺', logo: ['狼人', '殺'], Engine, cfg: { min: 3 },
    options: (C, cfg) => C.seg('每天討論', [[2, '2 分鐘'], [3, '3 分鐘'], [5, '5 分鐘']], () => cfg.min, v => { cfg.min = v; }),
    start: V => V.players.length < MIN ? [false, `至少要 ${MIN} 人`] : [true, '開始'],
    lobby(C) {
      paint(C.V); const { h } = C;
      return { key: '', build() {
        const ul = h('ul.team'), box = h('section.qf', null, h('p.hd', null, '這場的角色'), ul);
        return { body: [box], patch() { const n = C.V.players.length; box.hidden = n < MIN; if (!box.hidden) ul.replaceChildren(...team(n).map(([r, k]) => h('li', { cls: r === 'wolf' ? 'w' : '' }, NAME[r] + (k > 1 ? ' ' + k : '')))); } };
      } };
    },
    screens: {
      night: C => { paint(C.V); return { key: [C.V.day, live(C)], build() {
        say(C, C.V.day === 1 ? '天黑了，看看你的身分' : '天黑了，請看自己的手機');
        const { h } = C, V0 = C.V, st = h('p.st', { role: 'status' }), er = h('p.err.ct', { role: 'alert' }), t0 = V0.t0, k = [V0.g, V0.day].join(), on = live(C);
        const known = () => C.V.day > 1 || seenAt === k || (C.X && C.X.pick != null);
        const c = card(C, () => { seenAt = k; up(); }); let sel = null;
        const mine = () => { const p = C.pend('pick'); return p ? p.to : C.X ? C.X.pick : null; };
        const open = () => known() && C.X && C.X.open && (!C.pend('pick') || C.X.job === 'kill');
        const g = on ? grid(C, alive(V0), id => { if (!open()) return; er.textContent = ''; sel = sel === id ? null : id; up(); }) : null;
        const go = to => { if (!open()) return; const bad = Engine.bad(C.X.job, C.me.id, to, C.X); if (bad) return er.textContent = bad; sel = null; C.act({ type: 'pick', to }); };
        const pass = h('button.btn.b2', { onclick: () => go('') }, '略過'), ok = h('button.btn', { onclick: () => { if (sel) go(sel); } });
        let armed = 0; const skip = h('button.lnk', { onclick: () => { if (armed) return C.cmd('dawn'); armed = 1; skip.textContent = '確定直接天亮？'; setTimeout(() => { armed = 0; skip.textContent = '不等了，直接天亮'; }, 2500); } }, '不等了，直接天亮');
        const up = () => {
          const V = C.V, n = alive(V), off = n.filter(x => !(V.players.find(p => p.id === x) || {}).on);
          c.up(); st.textContent = `${V.done} / ${n.length} 人完成`;
          skip.hidden = !C.host || performance.now() - t0 < 45000; gone.hidden = !C.host || !off.length; gone.textContent = '離線：' + off.map(C.name).join('、');
          if (!g) return; const m = mine(), o = open();
          g.mark(sel || m || ''); pass.hidden = !o || m != null; ok.disabled = !o || !sel;
          ok.textContent = !known() ? '先看身分' : !o || (m != null && !sel) ? '等其他人' : sel ? (m != null ? '改選 ' : '選 ') + C.name(sel) : '選一個人';
        };
        const gone = h('p.st.mut'); listen(st, up);
        return { body: [head(C), h('h1', null, '天黑了'), c.el, st, er, g && g.el, gone, C.host && h('div.ct', null, skip)], bar: g ? [pass, ok] : C.host ? [C.stop()] : null, patch: up };
      } }; },
      shoot: C => { paint(C.V); return { key: '', build() {
        const { h } = C, V = C.V, me = C.me && V.gun === C.me.id; say(C, `${C.name(V.gun)}是獵人，可以帶走一個人`);
        let sel = ''; const ok = h('button.btn', { onclick: () => { if (sel && !C.pend('shoot')) { C.act({ type: 'shoot', to: sel }); up(); } } }), no = h('button.btn.b2', { onclick: () => C.act({ type: 'shoot', to: '' }) }, '不開槍');
        const g = me ? grid(C, alive(V), id => { if (C.pend('shoot')) return; sel = id; up(); }) : null;
        const up = () => { if (!g) return; const p = C.pend('shoot'); g.mark(sel); no.hidden = !!p; ok.disabled = !sel || !!p; ok.textContent = sel ? '帶走 ' + C.name(sel) : '選一個人'; };
        return { body: [head(C), V.ev.map(event(C)), h('div.now', { cls: me ? 'me' : '' }, h('p', null, me ? '你是獵人' : C.name(V.gun) + ' 是獵人'), h('b', null, me ? '帶走誰？' : '正在瞄準')), g && g.el],
          bar: me ? [no, ok] : C.host ? [C.stop(), h('button.btn', { onclick: () => C.cmd('skip') }, '跳過開槍')] : null, patch: up };
      } }; },
      day: C => { paint(C.V); return { key: [C.V.day, C.V.pk, live(C)], build() {
        const { h } = C, V0 = C.V, chat = C.chat(), c = card(C), dead = V0.ev.filter(e => e.how === 'night').map(e => C.name(e.id));
        say(C, V0.pk ? '平手，請' + V0.tie.map(C.name).join('、') + '說話' : dead.length ? '天亮了，昨晚出局的是' + dead.join('、') : '天亮了，昨晚是平安夜');
        const clock = h('div.clk.num', { role: 'timer' }), more = h('button.lnk', { onclick: () => C.cmd('more') }, '加 1 分鐘');
        const tick = () => { const V = C.V; if (V.phase !== 'day') return; const s = Math.max(0, Math.ceil((V.span - (performance.now() - V.t0)) / 1000)); clock.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); clock.classList.toggle('hot', s <= 15); };
        listen(clock, tick);
        return { body: [head(C), V0.pk ? h('div.now', null, h('p', null, '平手，換他們說話'), h('b.sml', null, V0.tie.map(C.name).join('、'))) : [h('h1', null, V0.ev.length ? '天亮了' : '平安夜'), V0.ev.map(event(C))],
          h('div.ct', null, clock, C.host && more), c.el, chat.el, h('ul.ppl', null, alive(V0).map(x => h('li.rd', null, C.name(x))), V0.out.map(x => h('li.gone', null, C.name(x))))],
          bar: C.host && [C.stop(), h('button.btn', { onclick: () => C.cmd('poll') }, '開始投票')], patch() { tick(); c.up(); chat.up(); } };
      } }; },
      vote: C => { paint(C.V); return { key: [C.V.day, C.V.pk, live(C)], build() {
        const { h } = C, n = C.V.vote.n, chat = C.chat(), c = card(C); say(C, '開始投票');
        const b = C.ballot({ vote: () => C.V.vote, mine: () => (C.pend('vote') || {}).to || (C.X && C.X.vote) || '', onVote: to => C.act({ type: 'vote', to }), force: () => C.cmd('open') });
        return { ...b, body: [head(C), h('h1', null, '誰是狼人？'), n > 1 && h('p.hd', null, `票數前 ${n} 名出局`), ...b.body, c.el, chat.el], patch() { b.patch(); c.up(); chat.up(); } };
      } }; },
      res: C => { paint(C.V); return { key: C.V.t, build() {
        const { h } = C, V = C.V, tie = V.more ? V.tie : [];
        say(C, V.ev.length ? V.ev.map(e => C.name(e.id) + (e.wolf ? '是狼人' : '不是狼人')).join('，') : tie.length ? '平手' : '沒有人出局');
        return { body: [head(C), V.ev.map(event(C)), tie.length ? h('div.res', null, h('b', null, tie.map(C.name).join('、')), h('b', null, '平手')) : !V.ev.length && h('div.res', null, h('b', null, '沒有人出局')),
          h('ul.tal', null, V.res.all.map(x => h('li', null, h('b', null, C.name(x.id)), h('b.num', null, x.by.length + ' 票'), h('span.mut.sm', null, x.by.map(C.name).join('、')))))],
          bar: C.host && [!V.win && C.stop(), h('button.btn', { onclick: () => C.cmd('next') }, V.win ? '看結果' : tie.length ? '平手的人說話' : '天黑')] };
      } }; },
      end: C => { paint(C.V); return { key: '', build() {
        const { h } = C, V = C.V, m = C.me, inn = m && V.pl.includes(m.id), wolf = inn && V.ro[m.id] === 'wolf'; say(C, V.win === 'wolf' ? '狼人獲勝' : '好人獲勝');
        return { body: [h('div.win', null, inn && h('p', null, wolf === (V.win === 'wolf') ? '你贏了' : '你輸了'), h('div.nm', null, V.win === 'wolf' ? '狼人獲勝' : '好人獲勝')), V.ev.map(event(C)),
          h('dl.who', null, ORDER.map(r => [r, V.pl.filter(x => V.ro[x] === r)]).filter(x => x[1].length).map(([r, a]) => [h('dt', { cls: r === 'wolf' ? 'w' : '' }, NAME[r]), h('dd', null, a.map(C.name).join('、'))])),
          V.best && h('p.st', null, `最會猜狼：${C.name(V.best.id)}，${V.best.n[1]} 次中 ${V.best.n[0]} 次`)], bar: C.endBar() };
      } }; }
    }
  });
})();
