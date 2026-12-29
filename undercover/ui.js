(function () {
  const { Engine, need: least } = Undercover, { clean } = Core;
  let editing = false; // 正在自己出詞
  const word = C => { // 只有自己看得到的那張牌
    const { h } = C, X = C.X; if (!X || !C.me) return null;
    const first = () => { if (C.V.phase === 'see' && C.V.pl.includes(C.me.id) && !C.V.seen.includes(C.me.id) && !C.pend('seen')) C.act({ type: 'seen' }); };
    const small = C.V.phase === 'see' ? '' : 'min';
    let b = null;
    if (X.word || X.white === 1) b = C.peek('按住看你的詞', () => C.X.word ? h('b', null, C.X.word) : [h('b', null, '白板'), h('small', null, '你沒有詞')], first);
    else if (X.w) b = C.peek('按住看答案', () => [h('small', null, `平民 ${C.X.w[0]}　臥底 ${C.X.w[1]}`), h('small', null, '臥底是 ' + C.X.spy.map(C.name).join('、')), C.X.white && h('small', null, '白板是 ' + C.name(C.X.white))].filter(Boolean));
    if (b && small) b.classList.add(small); return b;
  };
  const role = C => { const V = C.V, m = C.me; return !m ? '' : V.by === m.id ? '這場的詞是你出的' : !V.pl.includes(m.id) ? '下一場加入' : V.out.includes(m.id) ? '你出局了' : ''; };
  const head = C => { const V = C.V, n = V.pl.length - V.out.length; return C.h('div.top', null, C.h('span', null, V.r ? `第 ${V.r} 輪` : ''), C.h('span', null, `剩 ${n} 人・臥底 ${V.spies - V.shown.length}${V.nb ? `・白板 ${V.blank ? 0 : 1}` : ''}`)); };

  Party.run({
    least,
    id: 'undercover', title: '誰是臥底', logo: ['誰是', '臥底'], Engine, cfg: { n: 0, blank: 0 },
    options: (C, cfg) => C.h('div.opts', null, C.seg('臥底人數', [[0, '自動'], ...[1, 2, 3, 4, 5].map(n => [n, String(n)])], () => cfg.n || 0, v => { cfg.n = v; }), C.seg('白板', [[0, '不加'], [1, '加 1 人']], () => cfg.blank || 0, v => { cfg.blank = v; })),
    start: V => { const n = least(V.cfg); return V.players.length < n ? [false, `至少要 ${n} 人`] : [true, '開始']; },
    lobby(C) {
      const { h } = C, sent = C.pend('pair') || (C.X && C.X.pair), need = C.playing && editing;
      return { key: [need, !!sent], build() {
        if (!need && !sent) return { body: [h('button.btn.b2', { onclick: () => { editing = true; C.redraw(); } }, '自己出詞')] };
        if (!need) { const t = C.peek('按住看你出的詞', () => { const p = C.pend('pair'), x = p ? [p.a, p.b] : C.X.pair; return h('span', null, x.join(' ／ ')); }); t.classList.add('min'); const wait = h('p.mut');
          return { patch() { const n = least(C.V.cfg) + 1 - C.V.players.length; const b = C.V.players.some(p => p.bot); wait.hidden = !b && n <= 0; wait.textContent = b ? '電腦只會內建的詞，沒有電腦的那場才會用到' : `再多 ${n} 人才會用到`; }, body: [h('section.okc.qf', null, h('h2', null, '詞交出去了'), wait, t, h('button.lnk.back', { onclick: () => { editing = true; C.save('uc-draft', C.X.pair || []); C.redraw(); } }, '修改'))] }; }
        const d = C.load('uc-draft', []), er = h('p.err', { role: 'alert' }), put = () => C.save('uc-draft', ins.map(i => i.value));
        const ins = ['牛奶', '豆漿'].map((x, i) => h('input.in', { maxlength: 12, placeholder: '例如：' + x, 'aria-label': `第 ${i + 1} 個詞`, autocomplete: 'off', value: d[i] || '', oninput: put }));
        return { body: [h('form.qf', { onsubmit: e => { e.preventDefault(); const [a, b] = ins.map(i => clean(i.value, 12)); if (!a || !b) return er.textContent = '兩個詞都要填'; if (a === b) return er.textContent = '兩個詞不能一樣'; editing = false; C.save('uc-draft', []); C.act({ type: 'pair', a, b }, true); } },
          h('h2', null, '出兩個相近的詞'), h('div.duo', null, ins), er, h('button.btn', { cls: C.host ? 'b2' : '' }, '交出去'), h('button.lnk', { type: 'button', onclick: () => { editing = false; C.redraw(); } }, '取消'))] };
      } };
    },
    screens: {
      see: C => ({ key: '', build() {
        const { h } = C, st = h('p.st', { role: 'status' }), ul = h('ul.ppl');
        return { body: [head(C), role(C) && h('h1', null, role(C)), word(C), !C.playing && h('h1', null, '看自己的詞'), st, ul], bar: C.host && [C.stop(), h('button.btn', { onclick: () => C.cmd('talk') }, '開始描述')],
          patch() { const V = C.V, w = V.pl.filter(x => !V.seen.includes(x)); st.textContent = w.length ? '還沒看詞' : ''; ul.replaceChildren(...w.map(x => h('li', null, C.name(x)))); } };
      } }),
      talk: C => ({ key: [C.V.r, C.V.pk], build() {
        const { h } = C, chat = C.chat(), now = h('div.now'), ol = h('ol.ord'), bt = h('button.btn', { onclick: () => mine() ? C.act({ type: 'said' }) : C.cmd('step') }), mine = () => C.me && C.V.order[C.V.i] === C.me.id; let sig = '';
        return { body: [head(C), C.V.pk ? h('p.hd', null, '平手，再描述一次') : null, now, word(C), role(C) && h('p.st', null, role(C)), ol, chat.el], bar: [C.host && C.stop(), bt],
          patch() {
            chat.up(); const V = C.V, me = mine(), busy = !!C.pend('said'), k = V.t + ':' + me; bt.hidden = !me && !C.host; bt.parentNode && (bt.parentNode.hidden = bt.hidden); bt.disabled = busy;
            bt.textContent = me ? '說完了' : '下一位'; if (k === sig) return; sig = k;
            now.className = 'now' + (me ? ' me' : ''); now.replaceChildren(h('p', null, me ? '換你描述' : '正在描述'), h('b', null, C.name(V.order[V.i])));
            ol.replaceChildren(...V.order.map((x, i) => h('li', { cls: i < V.i ? 'past' : i === V.i ? 'cur' : '' }, C.name(x)))); } };
      } }),
      vote: C => ({ key: [C.V.r, C.V.pk], build() {
        const { h } = C, chat = C.chat(), b = C.ballot({ vote: () => C.V.vote, mine: () => (C.pend('vote') || {}).to || (C.X && C.X.vote) || '', onVote: to => C.act({ type: 'vote', to }), force: () => C.cmd('open') });
        return { ...b, body: [head(C), h('h1', null, '誰是臥底？'), C.V.vote.n > 1 && h('p.hd', null, `票數前 ${C.V.vote.n} 名出局`), ...b.body, role(C) ? h('p.st', null, role(C)) : word(C), chat.el], patch() { b.patch(); chat.up(); } };
      } }),
      res: C => ({ key: C.V.t, build() {
        const { h } = C, V = C.V, r = V.res;
        return { body: [head(C), r.out.length ? r.out.map(x => { const s = V.shown.includes(x), w = V.blank === x; return h('div.res', { cls: s || w ? 'good' : '' }, h('b', null, C.name(x)), h('b', null, w ? '是白板' : s ? '是臥底' : '不是臥底')); }) : null,
          r.tie.length ? h('div.res', null, h('b', null, r.tie.map(C.name).join('、')), h('b', null, '平手')) : !r.out.length && h('div.res', null, h('b', null, '沒有人出局')),
          h('ul.tal', null, r.all.map(x => h('li', null, h('b', null, C.name(x.id)), h('b.num', null, x.by.length + ' 票'), h('span.mut.sm', null, x.by.map(C.name).join('、')))))],
          bar: C.host && [!V.win && C.stop(), h('button.btn', { onclick: () => C.cmd('next') }, V.win ? '看結果' : r.tie.length ? '平手的人再描述' : '下一輪')] };
      } }),
      end: C => ({ key: '', build() {
        const { h } = C, V = C.V, m = C.me, spy = m && (V.shown.includes(m.id) || V.blank === m.id), inn = m && V.pl.includes(m.id);
        return { body: [h('div.win', null, inn && h('p', null, spy === (V.win === 'spy') ? '你贏了' : '你輸了'), h('div.nm', null, V.win === 'spy' ? '臥底獲勝' : '平民獲勝')),
          h('div.stat', null, h('div', null, h('span', null, '平民的詞'), h('b.wd', null, V.w[0])), h('div.spy', null, h('span', null, '臥底的詞'), h('b.wd', null, V.w[1]))),
          h('section.qf', null, h('p.hd', null, '臥底'), h('ul.ppl', null, V.shown.map(x => h('li.rd', null, C.name(x))))), V.blank && h('section.qf', null, h('p.hd', null, '白板'), h('ul.ppl', null, h('li.rd', null, C.name(V.blank)))), V.by && h('p.mut', null, C.name(V.by) + ' 出詞')], bar: C.endBar() };
      } })
    }
  });
})();
