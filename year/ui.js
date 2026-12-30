(function () {
  const { Engine, MIN, PUT, NAME, SWAP, BY } = Year, load = k => { try { return JSON.parse(localStorage.getItem('hnct-' + k)); } catch (e) { return null; } };
  // 主持人的裝置播歌。要播哪首只存在主持人這裡，不放進大家看得到的內容，也不顯示在畫面上
  function juke(C) {
    if (!C.host) return; const s = (load('party-host') || {}).s || {}, song = BY.get(s.cur); if (s.phase !== C.V.phase) return;
    Juke.sync(C.V.phase, song, () => C.cmd('on', song.id), () => C.cmd('skip'));
  }
  const head = (C, sec) => { const m = C.me, V = C.V; return C.h('div.top', null, C.h('span', null, `第 ${V.r} 首`), sec, C.h('span', null, m && m.n ? `${m.n} / ${V.cfg.n} 張` : '')); };
  const card = (C, y, cs, cls) => C.h('div.cd', { cls }, C.h('b.num', null, y), C.h('span', null, cs.map(c => c.t).join('、')));
  const groups = line => { const m = new Map(); for (const c of line) m.set(c.y, [...(m.get(c.y) || []), c]); return [...m]; };
  const mine = C => C.X && C.X.line, late = C => C.playing && !mine(C) && C.h('h1', null, '下一首開始加入');
  // 倒數。el 放進畫面，換畫面後自己停
  function clock(C, total) {
    const { h } = C, sec = h('b.num'), bar = h('i'), el = h('div.tb', null, bar); let T = 0;
    const tick = () => { if (T && !el.isConnected) return clearInterval(T); const n = Math.max(0, total - (performance.now() - C.V.t0) / 1000); sec.textContent = Math.ceil(n); bar.style.transform = `scaleX(${n / total})`; el.classList.toggle('late', n <= 5); };
    tick(); T = setInterval(tick, 250); return { sec, el };
  }
  const wait = C => { const el = C.h('p.st', { role: 'status' }); return { el, up() { const V = C.V, n = V.players.filter(p => V.in.includes(p.id) && p.on).length; el.textContent = `${V.did.length} / ${n} 人好了`; } }; };
  const rank = C => { const { h } = C, V = C.V, R = V.rank, pos = x => R.findIndex(y => y.n === x.n && y.k === x.k) + 1; return h('ol.rank', null, R.map(x => h('li', { cls: C.me && x.id === C.me.id ? 'me' : '' }, h('span.num', null, pos(x)), h('div', null, h('b', null, C.name(x.id)), x.k > 0 && h('small', null, `標記 ${x.k}/${SWAP}`)), h('b.num', null, x.n + ' 張')))); };

  Party.run({
    id: 'year', quit: () => Juke.stop(), title: '這首哪一年', logo: ['這首', '哪一年'], sub: '金曲猜歌王', Engine, cfg: { n: 10 },
    options: (C, cfg) => C.seg('先收集幾張', [5, 7, 10].map(n => [n, n + ' 張']), () => cfg.n, v => { cfg.n = v; }),
    start: V => V.players.length < MIN ? [false, `至少要 ${MIN} 人`] : [true, '開始'],
    lobby: C => { if (C.host) Juke.stop(); return { key: '', build: () => ({ body: [] }) }; },
    screens: {
      load: C => ({ key: C.V.t, build() {
        const { h } = C; return { body: [head(C), h('div.disc'), h('p.st', { role: 'status' }, '準備播歌')], bar: C.host && [C.stop(), h('button.btn.b2.wide', { onclick: () => C.cmd('skip') }, '換一首')], patch: () => juke(C) };
      } }),
      play: C => ({ key: [C.V.t, !!mine(C)], build() {
        const { h } = C, k = clock(C, PUT), w = wait(C), L = mine(C); let sel = null;
        const sent = () => { const p = C.pend('put'); return p ? p.i : C.X && C.X.put; };
        const G = L ? groups(L) : [], slot = i => { const a = i ? G[i - 1][0] : 0, b = i < G.length ? G[i][0] : 0, t = !a ? `${b} 以前` : !b ? `${a} 以後` : `${a}～${b}`; return h('button.sl.num', { type: 'button', onclick: () => { sel = i; up(); } }, t); };
        const S = L ? [...G, 0].map((x, i) => slot(i)) : [], ok = L && h('button.btn', { onclick: () => { if (sel != null) { C.act({ type: 'put', i: sel }); up(); } } });
        const up = () => {
          juke(C); w.up(); if (!L) return; const m = sent(), on = m ?? sel;
          S.forEach((b, i) => { b.setAttribute('aria-pressed', String(i === on)); b.disabled = m != null; }); ok.disabled = m != null || sel == null; ok.textContent = m != null ? '等其他人' : sel == null ? '選一格' : '放這裡';
        };
        return { body: [head(C, k.sec), k.el, late(C), L ? h('div.tl', null, S.map((b, i) => [b, G[i] && card(C, G[i][0], G[i][1])])) : h('div.disc'), w.el], bar: [C.host && C.stop(), C.host && h('button.btn.b2', { onclick: () => C.cmd(C.playing ? 'skip' : 'open') }, C.playing ? '換一首' : '公布'), ok], patch: up };
      } }),
      name: C => ({ key: [C.V.t, !!mine(C)], build() {
        const { h } = C, k = clock(C, NAME), w = wait(C), L = mine(C), tag = L ? 'button' : 'div', sent = () => { const p = C.pend('pick'); return p ? p.i : C.X && C.X.pick; };
        const B = C.V.opts.map((o, i) => h(tag + '.op1', L && { type: 'button', onclick: () => { if (sent() == null) { C.act({ type: 'pick', i }); up(); } } }, h('b', null, o.t), h('span', null, o.a)));
        const up = () => { juke(C); w.up(); const m = L ? sent() : null; B.forEach((b, i) => { if (L) { b.disabled = m != null; b.setAttribute('aria-pressed', String(m === i)); } }); };
        return { body: [head(C, k.sec), k.el, h('h1', null, '這是哪首歌？'), late(C), h('div.ops', null, B), w.el], bar: C.host && [C.stop(), h('button.btn', { onclick: () => C.cmd('open') }, '公布')], patch: up };
      } }),
      res: C => ({ key: C.V.t, build() {
        const { h } = C, V = C.V, s = V.song, me = C.me && V.in.includes(C.me.id) ? C.me : null, hit = me && V.hit.includes(me.id), got = me && V.got.includes(me.id), gift = me && V.gift.includes(me.id), fresh = (C.X && C.X.new) || [];
        return { body: [head(C), h('div.res.yr', { cls: !me || hit ? 'good' : '' }, h('div', null, h('b', null, s.t), h('p.mut', null, s.a)), h('span.big', null, s.y)),
          me && h('p.st', null, [hit ? '排對，收下這張' : '沒排對', got && (gift ? '標記集滿，再換一張' : '猜中歌名，標記 +1')].filter(Boolean).join('・')),
          me && mine(C) && h('div.tl', null, groups(mine(C)).map(([y, cs]) => card(C, y, cs, cs.some(c => fresh.includes(c.id)) ? 'new' : ''))), h('h2', null, `目標 ${V.cfg.n} 張`), rank(C)],
          bar: C.host && [!V.win.length && C.stop(), h('button.btn', { onclick: () => C.cmd('next') }, V.win.length ? '看結果' : '下一首')], patch: () => juke(C) };
      } }),
      end: C => { if (C.host) Juke.stop(); return { key: '', build() {
        const { h } = C, V = C.V, w = C.me && V.win.includes(C.me.id);
        return { body: [h('div.win', null, C.me && V.in.includes(C.me.id) && h('p', null, w ? '你贏了' : '你輸了'), h('div.nm', null, V.win.map(C.name).join('、'))), rank(C), mine(C) && h('div.tl', null, groups(mine(C)).map(([y, cs]) => card(C, y, cs)))], bar: C.endBar() };
      } }; }
    }
  });
})();
