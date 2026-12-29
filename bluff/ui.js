(function () {
  const { Engine, MIN, MINE } = Bluff, { clean } = Core, SEC = 45;
  const newId = () => Math.random().toString(36).slice(2, 10).padEnd(6, '0');
  const onStage = C => !!C.me && C.V.on.includes(C.me.id), author = C => !!C.me && C.V.by === C.me.id;

  // 要按兩次才會執行的按鈕
  function sure(C, cls, label, ask, c) {
    let on = 0; const b = C.h('button.' + cls, { type: 'button', onclick: () => { if (on) return C.cmd(c); on = 1; b.textContent = ask; setTimeout(() => { on = 0; b.textContent = label; }, 2500); } }, label); return b;
  }
  const stop = C => sure(C, 'btn.b2', '結束', '確定結束？', 'stop');
  const skip = C => C.host && C.h('div.ct', null, sure(C, 'lnk', '跳過這題', '確定跳過？', 'skip'));

  /* ---------- 出題：大廳和公布答案時都能用 ---------- */
  let edit = null; // null 沒在寫、'' 新的一題、其他是正在改的那題
  let job = null; // 正在上傳的圖片
  function desk(C, small) {
    const { h } = C, box = h('div'), draft = d => { job = null; C.save('bf-draft', d); }; let sig = null;
    const mine = () => { // 已按下、還沒被收到的也先顯示
      let a = [...((C.X && C.X.mine) || [])]; const p = C.pend('q'), d = C.pend('del');
      if (p) a = a.some(x => x.i === p.i) ? a.map(x => x.i === p.i ? p : x) : [...a, p]; return d ? a.filter(x => x.i !== d.i) : a;
    };
    const set = (v, q) => { edit = v; if (q || v === null) draft(q ? [q.w, q.m, q.t, q.pic] : []); up(); };
    function form(a) {
      const d = C.load('bf-draft', []), er = h('p.err', { role: 'alert' }), put = () => C.save('bf-draft', [w.value, m.value, t.value, pic]);
      let pic = d[3] || null;
      const w = h('input.in', { maxlength: 12, placeholder: '沒人懂的詞', 'aria-label': '詞', autocomplete: 'off', value: d[0] || '', oninput: put });
      const m = h('textarea.in', { maxlength: 60, rows: 2, placeholder: '真正的意思', 'aria-label': '真正的意思', value: d[1] || '', oninput: put });
      const t = h('input.in', { maxlength: 20, placeholder: '引導方向（可不填）', 'aria-label': '引導方向', autocomplete: 'off', value: d[2] || '', oninput: put });
      const file = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: () => { const f = file.files[0]; file.value = ''; if (f) upload(f); } });
      const box = h('div.pic'), ok = h('button.btn', { cls: C.host ? 'b2' : '' });
      const drop = () => { pic = null; put(); paint(); };
      const paint = () => {
        const busy = !!job, b = (label, f) => h('button', { type: 'button', disabled: busy, onclick: f }, label), pick = () => file.click();
        box.replaceChildren(...(pic && !busy ? [C.pics.img(pic, '這題的圖片', drop), h('div', null, b('換一張', pick), b('拿掉', drop))] : [b(busy ? `圖片上傳中 ${Math.round(job.n * 100)}%` : '加圖片', pick)]));
        ok.disabled = busy; ok.textContent = busy ? '等圖片上傳' : edit ? '改好了' : '交出去';
      };
      async function upload(f) {
        const j = job = { n: 0 }; er.textContent = ''; paint();
        try { const p = await C.pics.add(f, n => { j.n = n; if (job === j) paint(); }); if (job !== j) return; pic = p; put(); }
        catch (e) { if (job === j) er.textContent = e.message === 'slow' ? '圖片沒傳成功，再試一次' : '這張圖片打不開，換一張'; }
        if (job === j) { job = null; paint(); }
      }
      job = null; paint();
      return h('form.qf', { onsubmit: e => {
        e.preventDefault(); if (job) return; const x = clean(w.value, 12), y = clean(m.value, 60), z = clean(t.value, 20); if (!x && !pic || !y) return er.textContent = x || pic ? '真正的意思還沒填' : '要有詞或圖片';
        const i = edit || newId(); edit = null; draft([]); C.act({ type: 'q', i, w: x, m: y, t: z, pic }, true); up(); } },
        h('h2', null, edit ? '修改這題' : '出一題'), w, box, file, m, t, er, ok,
        (a.length > 0 || small) && h('div.ct', null, edit && h('button.lnk', { type: 'button', onclick: () => { const i = edit; edit = null; draft([]); C.act({ type: 'del', i }, true); up(); } }, '刪除'), h('button.lnk', { type: 'button', onclick: () => set(null) }, '取消')));
    }
    function up() {
      const a = mine(), open = edit != null || (!small && !a.length), k = JSON.stringify([open, edit, a]); if (k === sig) return;
      if (open && sig && JSON.parse(sig)[0] && JSON.parse(sig)[1] === edit && a.length) { sig = k; return; } // 正在打字就不重畫
      sig = k;
      const more = a.length < MINE && h('button.lnk', { type: 'button', onclick: () => set('') }, a.length ? '再出一題' : '出題');
      box.replaceChildren(open ? form(a) : small ? h('div.ct', null, more || '') : h('section.okc.qf', null, h('h2', null, '你出的題'), h('ul.mine', null, a.map(q => h('li', null, h('button', { type: 'button', onclick: () => set(q.i, q) }, q.pic ? h('span.th', null, C.pics.img(q.pic, '圖片'), h('b', null, q.w)) : h('b', null, q.w), h('span', null, '修改'))))), more || ''));
    }
    return { el: box, up };
  }

  /* ---------- 辭典條目：意思先塗黑，公布時才露出來 ---------- */
  // 圖片點一下放大，再點一下縮回
  const photo = C => { if (!C.V.pic || !C.X || !C.X.pic) return null; const b = C.h('button.ph', { type: 'button', 'aria-label': '放大圖片', onclick: () => b.classList.toggle('big') }, C.pics.img(C.X.pic, '這題的圖片')); return b; };
  const entry = (C, m) => C.h('section.dic', { cls: m ? 'open' : '' }, photo(C), C.V.w && C.h('b', null, C.V.w), C.V.way && C.h('p.way', null, '引導方向：' + C.V.way), m ? C.h('p', null, m) : C.h('div.ink', { role: 'img', 'aria-label': '意思還沒公布' }, C.h('i'), C.h('i')), C.h('small', null, C.name(C.V.by) + ' 出題'));
  // 台上每個人的牌長得差不多，被瞄到也不容易分辨
  function card(C, onSeen, big) {
    const { h } = C; let b = null;
    if (onStage(C)) b = C.peek('按住看你的牌', () => C.X && C.X.m ? [h('small', null, '你要說真話'), h('b.mean', null, C.X.m)] : [h('small', null, '你要瞎掰'), h('b.mean', null, '它是什麼東西？誰會用到？怎麼來的？')], onSeen);
    else if (author(C)) b = C.peek('按住看誰說真話', () => h('b', null, C.X ? C.name(C.X.real) : ''));
    if (b && !big) b.classList.add('min'); return b;
  }

  Party.run({
    id: 'bluff', title: '講得跟真的一樣', logo: ['講得跟', '真的一樣'], sub: '瞎掰王', Engine, cfg: {},
    ready: p => p.ok,
    start: V => V.players.length < MIN ? [false, `至少要 ${MIN} 人`] : !V.nq ? [false, '等一個人出題'] : [true, V.players.some(p => p.bot) ? '開始' : `開始，有 ${V.nq} 題`],
    lobby: C => ({ key: '', build() {
      const d = desk(C), note = C.h('p.mut'); // 有電腦時由電腦出題；真人不到 4 位，出的題留到下次
      return { body: [d.el, note], patch() { d.up(); const V = C.V, men = V.players.filter(p => !p.bot).length; note.hidden = men === V.players.length || men >= 4 || !V.own; note.textContent = '真人滿 4 位才會用到大家出的題，這場先由電腦出題'; } };
    } }),
    screens: {
      see: C => ({ key: C.V.t, build() {
        const { h } = C, V = C.V, me = onStage(C), st = h('p.st', { role: 'status' }); let seen = 0;
        const done = () => C.pend('ok') || (C.X && C.X.ok), ok = h('button.btn', { onclick: () => { C.act({ type: 'ok' }); up(); } });
        const up = () => { st.textContent = `${C.V.nok} / ${C.V.on.length} 人準備好了`; ok.disabled = !seen || !!done(); ok.textContent = done() ? '等其他人' : seen ? '準備好了' : '先看牌'; };
        return { body: [entry(C), h('h1', null, me ? '你要上台' : '準備上台'), card(C, () => { seen = 1; up(); }, true), h('ul.ord', null, V.on.map(x => h('li', { cls: C.me && x === C.me.id ? 'cur' : '' }, C.name(x)))), st,
          C.host && h('div.ct', null, sure(C, 'lnk', '不等了，直接開始', '確定直接開始？', 'talk')), skip(C)], bar: [C.host && stop(C), me && ok], patch: up };
      } }),
      talk: C => ({ key: C.V.r, build() {
        const { h } = C, chat = C.chat(), now = h('div.now'), ol = h('ol.ord'), mine = () => !!C.me && C.V.on[C.V.i] === C.me.id, bt = h('button.btn', { onclick: () => mine() ? C.act({ type: 'said' }) : C.cmd('step') }); let sig = '', T = 0;
        const bar = h('i'), clock = h('div.tb', null, bar), sec = h('p.st.num'), tick = () => { if (T && !now.isConnected) return clearInterval(T); const n = Math.max(0, SEC - Math.floor((performance.now() - C.V.t0) / 1000)); sec.textContent = n ? n + ' 秒' : '時間到'; bar.style.transform = `scaleX(${n / SEC})`; clock.classList.toggle('late', n <= 10); };
        T = setInterval(tick, 500);
        return { body: [entry(C), now, h('div', null, clock, sec), card(C), ol, chat.el, skip(C)], bar: C.host || onStage(C) ? [C.host && stop(C), bt] : null,
          patch() {
            tick(); chat.up(); const V = C.V, me = mine(), k = V.t + ':' + me; bt.hidden = !me && !C.host; if (bt.parentNode && !C.host) bt.parentNode.hidden = bt.hidden; bt.disabled = !!C.pend('said'); bt.textContent = me ? '說完了' : '下一位';
            if (k === sig) return; sig = k; now.className = 'now' + (me ? ' me' : ''); now.replaceChildren(h('p', null, me ? '換你解釋' : '正在解釋'), h('b', null, C.name(V.on[V.i])));
            ol.replaceChildren(...V.on.map((x, i) => h('li', { cls: i < V.i ? 'past' : i === V.i ? 'cur' : '' }, C.name(x)))); } };
      } }),
      vote: C => ({ key: C.V.t, build() {
        const { h } = C, chat = C.chat(), can = !!C.me && C.V.vote.v.includes(C.me.id), b = C.ballot({ verb: '相信', vote: () => C.V.vote, mine: () => (C.pend('vote') || {}).to || (C.X && C.X.vote) || '', onVote: to => C.act({ type: 'vote', to }), force: () => C.cmd('open') });
        return { ...b, body: [entry(C), h('h1', null, onStage(C) ? '大家在問你們' : '誰說的是真的？'), ...b.body, chat.el, card(C), C.me && !can && !onStage(C) && !author(C) && h('p.st', null, '下一題加入'), C.host && h('div.ct', null, sure(C, 'lnk', '跳過這題', '確定跳過？', 'skip'), sure(C, 'lnk', '結束', '確定結束？', 'stop'))], patch() { b.patch(); chat.up(); } };
      } }),
      res: C => ({ key: C.V.t, build() {
        let armed = 0; const { h } = C, V = C.V, r = V.res, d = C.me ? desk(C, true) : null, g = C.me ? r.gain[C.me.id] : null, end = h('button.btn', { onclick: () => { if (!armed && C.V.nq && !C.V.all) { armed = 1; end.textContent = '確定結束？'; setTimeout(() => { armed = 0; end.textContent = '看結果'; }, 2500); } else C.cmd('stop'); } }, '看結果'), next = h('button.btn', { onclick: () => C.cmd('next') });
        const all = [...r.all].sort((a, b) => (b.id === r.real) - (a.id === r.real) || b.by.length - a.by.length);
        return { body: [entry(C, r.m), h('ul.who', null, all.map(x => h('li', { cls: x.id === r.real ? 'real' : '' }, h('b', null, C.name(x.id)), h('b', null, x.id === r.real ? '真話' : '瞎掰'), h('span', null, x.by.length ? x.by.map(C.name).join('、') + ' 相信' : '沒有人相信')))),
          C.me && h('p.gain', null, g ? [h('b.num', null, '+' + g), ' 分'] : '這題沒得分'), d && d.el], bar: C.host ? [end, next] : null,
          patch() { if (d) d.up(); const n = C.V.nq, fin = C.V.all || !n; next.hidden = !n; next.textContent = '下一題'; next.classList.toggle('b2', fin); end.classList.toggle('b2', !fin); } };
      } }),
      end: C => ({ key: '', build() {
        const { h } = C, V = C.V, R = V.rank, top = R.filter(x => x.n === R[0].n), pos = n => R.findIndex(x => x.n === n) + 1;
        return { body: [h('div.win', null, h('p', null, '第一名'), h('div.nm', null, top.map(x => C.name(x.id)).join('、'))),
          h('ol.rank', null, R.map(x => h('li', { cls: C.me && x.id === C.me.id ? 'me' : '' }, h('span.num', null, pos(x.n)), h('b', null, C.name(x.id)), h('b.num', null, x.n + ' 分')))),
          h('section.qf', null, h('h2', null, '這場的詞'), h('dl.words', null, V.hist.map(q => [h('dt', null, q.pic && C.pics.url(q.pic) ? h('img', { src: C.pics.url(q.pic), alt: '圖片' }) : null, q.w || (q.pic && !C.pics.url(q.pic) ? '圖片' : '')), h('dd', null, q.m)])))], bar: C.endBar() };
      } })
    }
  });
})();
