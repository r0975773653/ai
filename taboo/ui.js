(function () {
  const { Engine, MIN, MINE } = Taboo, { clean } = Core, KIND = ['不能說', '不能做'], DID = ['說了', '做了'];
  const newId = () => Math.random().toString(36).slice(2, 10).padEnd(6, '0');

  // 要按兩次才會執行的按鈕
  function sure(C, cls, label, ask, f) {
    let on = 0; const b = C.h('button.' + cls, { type: 'button', onclick: () => { if (on) return f(); on = 1; b.textContent = ask; setTimeout(() => { on = 0; b.textContent = label; }, 2500); } }, label); return b;
  }
  const kind = (C, d) => C.h('i.kd', { cls: d ? 'do' : '' }, KIND[d]);

  /* ---------- 出禁忌：送出後留在原地，可以連續出 ---------- */
  function desk(C) {
    const { h } = C, sent = new Map(), gone = new Set(), ul = h('ul.mine'), er = h('p.err', { role: 'alert' }); let d = C.load('tb-kind', 0) ? 1 : 0, sig = '';
    const mine = () => { const a = (C.X && C.X.mine) || []; for (const x of a) sent.delete(x.i); return [...a, ...sent.values()].filter(x => !gone.has(x.i)); };
    const hint = () => { w.placeholder = d ? '例如：摸頭髮' : '例如：真的'; };
    const w = h('input.in', { maxlength: 12, 'aria-label': '禁忌', autocomplete: 'off', enterkeyhint: 'send', value: C.load('tb-draft', ''), oninput: () => { er.textContent = ''; C.save('tb-draft', w.value); } }); hint();
    const form = h('form.qf', { onsubmit: e => {
      e.preventDefault(); const t = clean(w.value, 12), a = mine();
      if (!t) return w.focus(); if (a.some(x => x.w === t)) return er.textContent = '這張出過了'; if (a.length >= MINE) return er.textContent = `最多 ${MINE} 張`;
      const q = { i: newId(), d, w: t }; sent.set(q.i, q); w.value = ''; C.save('tb-draft', ''); C.act({ type: 'q', ...q }, true); w.focus();
    } }, h('h2', null, '給別人出禁忌'), C.seg('', KIND.map((t, i) => [i, t]), () => d, v => { d = v; C.save('tb-kind', v); hint(); }), w, er, h('button.btn', { cls: C.host ? 'b2' : '' }, '交出去'));
    function up() {
      const a = mine(), k = JSON.stringify(a); if (k === sig) return; sig = k;
      ul.replaceChildren(...a.map(q => h('li', null, kind(C, q.d), h('b', null, q.w), h('button', { type: 'button', 'aria-label': '刪除' + q.w, onclick: () => { gone.add(q.i); C.act({ type: 'del', i: q.i }, true); up(); } }, '×'))));
    }
    return { body: [form, ul], patch: up };
  }

  // 一筆被抓的紀錄
  const line = (C, e) => [C.h('b', null, C.name(e.b)), DID[e.d] + '「' + e.w + '」', C.h('span.mut', null, C.name(e.a) + ' 抓到')];

  Party.run({
    id: 'taboo', title: '你剛剛說了', logo: ['你剛剛', '說了'], sub: '害你在心口難開玩法', Engine, cfg: { min: 10 },
    options: (C, cfg) => C.seg('一場多久', [5, 10, 15].map(n => [n, n + ' 分鐘']), () => cfg.min, v => { cfg.min = v; }),
    start: V => V.players.length < MIN ? [false, `至少要 ${MIN} 人`] : [true, '開始'],
    lobby: C => ({ key: '', build: () => desk(C) }),
    screens: {
      play: C => ({ key: C.V.t, build() {
        const { h } = C, total = C.V.cfg.min * 60; let pick = null, sig = '', lsig = '', hk = 0, T = 0;
        const sec = h('b.num'), pts = h('span'), bar = h('i'), clock = h('div.tb', null, bar), grid = h('div.tc'), last = h('ul.log', { 'aria-live': 'polite' }), pop = h('div.hit', { role: 'alertdialog', 'aria-label': '你被抓到了', hidden: true });
        const tick = () => {
          if (T && !clock.isConnected) return clearInterval(T);
          const n = Math.max(0, Math.ceil(total - (performance.now() - C.V.t0) / 1000)); sec.textContent = Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0');
          bar.style.transform = `scaleX(${n / total})`; clock.classList.toggle('late', n <= 30);
        };
        T = setInterval(tick, 500);
        const go = C.playing && h('button.btn', { onclick: () => { if (!pick) return; C.act({ type: 'hit', to: pick.id, n: pick.n }); pick = null; patch(); } });
        const stop = C.host && sure(C, 'btn.b2', '結束', '確定結束？', () => C.cmd('stop'));
        function cards() {
          const on = (C.X && C.X.on) || []; if (pick && !on.some(x => x.id === pick.id && x.n === pick.n)) pick = null; // 剛被別人抓走
          const k = JSON.stringify([on, pick, C.X && C.X.has]); if (k === sig) return; const old = new Set(sig ? JSON.parse(sig)[0].map(x => x.n) : on.map(x => x.n)); sig = k;
          const had = document.activeElement && document.activeElement.dataset.id;
          grid.replaceChildren(h('div.me', null, h('span', null, '你'), h('b', null, '？？？')), ...on.map(x => h('button', { type: 'button', 'data-id': x.id, cls: old.has(x.n) ? '' : 'new', 'aria-pressed': String(!!pick && pick.id === x.id), onclick: () => { pick = pick && pick.id === x.id ? null : x; patch(); } }, h('span', null, C.name(x.id), kind(C, x.d)), h('b', null, x.w))));
          if (had) { const b = grid.querySelector(`[data-id="${had}"]`); if (b) b.focus(); }
        }
        function caught() {
          const e = C.X && C.X.hit, p = C.pend('ok'), k = e && !(p && p.k === e.k) ? e.k : 0; if (k === hk) return; hk = k; pop.hidden = !k; if (!k) return;
          if (navigator.vibrate) navigator.vibrate([200, 80, 200]);
          const t = Date.now(), b = h('button.btn', { onclick: () => { if (Date.now() - t < 600) return; C.act({ type: 'ok', k }); patch(); } }, '繼續'); // 剛跳出來時手指可能正要點牌，先不算
          pop.replaceChildren(h('p', null, '你剛剛' + DID[e.d]), h('b', null, e.w), h('p', null, C.name(e.a) + ' 抓到你'), b); b.focus(); if (window.Fx) { Fx.flash('#fff', .35); Fx.boom(pop, 'blast'); }
        }
        function patch() {
          tick(); const V = C.V;
          if (C.playing) { cards(); caught(); pts.textContent = C.me ? C.me.n + ' 分' : ''; go.disabled = !pick; go.textContent = pick ? '抓到 ' + C.name(pick.id) : '抓人'; }
          grid.classList.toggle('many', V.players.length > 8); const L = V.log.slice(0, C.playing ? 1 : V.players.length > 8 ? 3 : 6), k = JSON.stringify([L, C.playing || V.players.map(p => p.n)]); if (k === lsig) return; lsig = k;
          last.replaceChildren(...L.map((e, i) => h('li', null, h('div', null, line(C, e)), C.host && !i && sure(C, 'lnk', '不算', '確定不算？', () => C.cmd('undo', e.k)))));
          if (!C.playing) grid.replaceChildren(...[...V.players].sort((a, b) => b.n - a.n).map(p => h('div', null, h('span', null, p.name), h('b.num', null, p.n + ' 分'))));
        }
        return { body: [h('div.top', null, sec, pts), clock, last, grid, pop], bar: [stop, go], patch };
      } }),
      end: C => ({ key: '', build() {
        const { h } = C, R = C.V.rank, any = R.some(x => x.a), top = R.filter(x => x.n === R[0].n), pos = n => R.findIndex(x => x.n === n) + 1, me = C.me && R.find(x => x.id === C.me.id);
        return { body: [h('div.win', null, any && h('p', null, '第一名'), h('div.nm', null, any ? top.map(x => C.name(x.id)).join('、') : '沒有人被抓')),
          me && me.c && h('section.last', null, h('p', null, '你最後' + KIND[me.c.d]), h('b', null, me.c.w)),
          h('ol.rank', null, R.map(x => h('li', { cls: me === x ? 'me' : '' }, h('span.num', null, pos(x.n)), h('div', null, h('b', null, C.name(x.id)), h('small', null, `抓到 ${x.a}・被抓 ${x.b}`), x.c && me !== x && h('small', null, KIND[x.c.d] + '「' + x.c.w + '」')), h('b.num', null, x.n + ' 分')))),
          C.endLinks()], bar: C.endBar() };
      } })
    }
  });
})();
