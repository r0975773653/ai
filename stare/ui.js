(function () {
  const load = k => { try { return JSON.parse(localStorage.getItem('hnct-' + k)); } catch (e) { return null; } };
  const { Engine, MIN, LEAD, DUR, ANSWER, SHOW, SUM, PICS, step, digits } = Stare, { Judge } = Gaze, sec = ms => (ms / 1000).toFixed(1) + ' 秒';
  const own = (C, k) => ((C.X && C.X.my) || []).find(x => x.id === k), kit = k => /^b\d+$/.test(k) ? PICS[+k.slice(1)] : null;
  // 一張干擾圖：內建的，或主持人的照片（照原樣，不加字）
  const card = (C, k, cls = '') => { const p = kit(k), m = own(C, k); return p ? C.h('div.pic', { cls, style: `background:linear-gradient(160deg,${p.a},${p.b})` }, p.img ? C.h('img', { src: p.img, alt: p.n }) : C.h('i', { role: 'img', 'aria-label': p.n }, p.e), C.h('p', null, p.s)) : C.h('div.pic', { cls }, m ? C.pics.img(m, '照片') : null); };
  const lure = (C, lu) => lu ? C.h('div.lu', null, card(C, lu[0]), C.h('small', null, '勾走 ' + sec(lu[1]))) : C.h('small', null, '誰都勾不走');

  /* ---------- 主持人選圖：挑一次就存在這支手機 ---------- */
  let picked = null, job = null;
  function shelf(C, cfg) {
    const { h } = C, box = h('section.qf'), grid = h('ul.shelf'), er = h('p.err', { role: 'alert' }), file = h('input', { type: 'file', accept: 'image/*', multiple: true, hidden: true });
    const seg = C.seg('圖片', [[0, '內建'], [1, '我的照片']], () => cfg.my, v => { cfg.my = v; C.save('st-my', v); paint(); if (v) sync(); });
    const thumbs = new Map(), thumb = o => { if (!thumbs.has(o.id)) thumbs.set(o.id, URL.createObjectURL(Shelf.blob(o))); return thumbs.get(o.id); };
    // 把存好的照片加密，交給這間房
    const sync = () => job = (job || Promise.resolve()).then(async () => {
      if (!cfg.my) return; picked = await Shelf.all(); const has = ((load('party-host') || {}).s || {}).my || [], out = [];
      for (const o of picked) { const old = has.find(x => x.src === o.id); out.push(old || { ...await C.pics.add(Shelf.blob(o)), src: o.id }); }
      if (JSON.stringify(out) !== JSON.stringify(has)) C.cmd('my', out); paint();
    }).catch(e => { console.error(e); er.textContent = '這個瀏覽器存不了照片，請改用 Safari 或 Chrome'; });
    file.onchange = async () => { const fs = [...file.files]; file.value = ''; if (!fs.length) return; add.disabled = true; add.textContent = '處理中'; er.textContent = ''; try { const bad = await Shelf.add(fs); if (bad) er.textContent = bad + ' 張打不開'; } catch (e) { er.textContent = '存不下，請清出一些空間'; } await sync(); paint(); };
    const add = h('button', { type: 'button', onclick: () => file.click() });
    function paint() {
      grid.hidden = !cfg.my; er.hidden = !cfg.my; const a = picked || []; add.disabled = !picked; add.textContent = a.length ? '＋' : '選照片'; add.setAttribute('aria-label', '加照片');
      grid.replaceChildren(...a.map((o, i) => h('li', null, h('img', { src: thumb(o), alt: '照片 ' + (i + 1) }), h('button', { type: 'button', 'aria-label': '拿掉照片 ' + (i + 1), onclick: async () => { await Shelf.del(o.id); sync(); } }, '×'))), ...(a.length < Shelf.MAX ? [h('li.add', { cls: a.length ? '' : 'none' }, add)] : []));
    }
    paint(); if (cfg.my) sync(); box.append(seg, grid, er, file); return box;
  }

  /* ---------- 開鏡頭、校正。結束後告訴主持人準備好了 ---------- */
  let step0 = 'off', err = '';
  function eyes(C) {
    const { h } = C, box = h('section.eyes'), set = (s, e = '') => { step0 = s; err = e; paint(); };
    async function open() { set('busy'); try { await Eye.open(); set('cam'); } catch (e) { set('off', String(e || '')); } }
    async function calib() {
      const st = h('div.st'); document.body.append(st); const good = await Eye.calibrate(st); st.remove();
      if (good) { C.act({ type: 'rd', on: 1 }, true); set('ok'); } else { Eye.model = null; set('cam', '看不準，換亮一點的地方，手機拿正再試一次'); }
    }
    function paint() {
      if (step0 === 'ok' && !Eye.ok()) step0 = 'off'; if (step0 === 'cam' && !Eye.live()) step0 = 'off';
      Eye.on = null; const e = err && h('p.err', { role: 'alert' }, err);
      if (step0 !== 'cam') Eye.hide();
      if (step0 === 'ok') return box.replaceChildren(h('p.fine', null, '準備好了'));
      if (step0 !== 'cam') return box.replaceChildren(...[h('h1', null, '眼神飄走就扣分'), h('p.mut', null, '畫面只留在這支手機'), e, h('button.btn', { type: 'button', disabled: step0 === 'busy', onclick: open }, step0 === 'busy' ? '準備中' : '開鏡頭')].filter(Boolean));
      const b = h('button.btn', { type: 'button', disabled: true, onclick: calib }, '開始'); box.replaceChildren(...[h('h1', null, '眼睛跟著圓點'), Eye.v, e, b].filter(Boolean)); Eye.v.className = 'cam big'; Eye.v.play().catch(() => {});
      Eye.on = f => { Eye.v.classList.toggle('ok', !!f); b.disabled = !f; };
    }
    paint(); if (step0 !== 'ok' && C.me && C.me.rd) C.act({ type: 'rd', on: 0 }, true); // 重新整理過，要再校正
    return box;
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && Eye.live()) Eye.v.play().catch(() => {}); });

  /* ---------- 一回合 ---------- */
  function round(C) {
    const { h } = C, V = C.V, id = C.me.id, ds = digits(V.sd, V.r, id), each = step(V.r), t0 = V.t0, J = new Judge(Eye.model), lu = {};
    const n = h('div.n.num', { 'aria-live': 'off' }), pts = h('b.num', null, '100'), pic = h('div.slot'), say = h('p.go', null, '盯住數字'), st = h('div.st', null, pic, n, h('p.keep', null, '定力', pts), say);
    let on = 0, all = 0, was = '', wasP = -1, started = 0, away = false, over = false, T = 0; const now = () => performance.now() - t0 - LEAD;
    const put = x => { if (x === was) return; was = x; n.replaceChildren(h('span', null, String(x).split('/')[0])); };
    Eye.on = (f, dt) => {
      const t = now(); if (over) return; if (t < 0) { if (f && t > -2000) J.center(f); return; } if (t >= DUR) return;
      if (!started) { started = 1; J.start(); }
      const ok = J.step(f, dt); all += dt; if (ok) on += dt; else if (f) { const i = V.px[Math.floor(t / SHOW)]; if (i) lu[i] = (lu[i] || 0) + dt; }
      if (ok === away) { away = !ok; st.classList.toggle('away', away); if (away && navigator.vibrate) navigator.vibrate(60); }
      pts.textContent = Math.round(100 - (all - on) / DUR * 100);
    };
    const tick = () => {
      if (!st.isConnected) { clearInterval(T); return; } const t = now();
      if (t < 0) { say.hidden = t > -2600; return put(t > -3000 ? Math.ceil(-t / 1000) + '/c' : ''); }
      if (t >= DUR) { clearInterval(T); return finish(); }
      const i = Math.min(ds.length - 1, Math.floor(t / each)); put(ds[i] + '/' + i);
      const p = Math.floor(t / SHOW); if (p !== wasP) { wasP = p; pic.replaceChildren(card(C, V.px[p], 'in' + p % 3)); }
    };
    let finish = () => {}; T = setInterval(tick, 50); setTimeout(tick);
    // 鏡頭中斷的時間不算盯著
    return { st, end: f => { finish = () => { over = true; Eye.on = null; f({ f: Math.round(100 * on / Math.max(all, DUR * .8)), lu }); }; } };
  }

  Party.run({
    id: 'stare', title: '定力大考驗', logo: ['定力', '大考驗'], Engine, cfg: { n: 3, my: load('st-my') ? 1 : 0 },
    options: (C, cfg) => C.h('div.qf', null, C.seg('幾回合', [1, 3, 5].map(n => [n, n + ' 回合']), () => cfg.n, v => { cfg.n = v; }), shelf(C, cfg)),
    start: V => V.cfg.my && !V.nmy ? [false, '先選照片'] : V.players.length < MIN ? [false, `至少要 ${MIN} 人`] : [true, '開始'],
    lobby: () => ({ key: '', build() { Eye.stop(); step0 = 'off'; return { body: [] }; } }),
    screens: {
      check: C => ({ key: C.V.t, build() {
        const { h } = C, ul = h('ul.ppl'), pre = ((C.X && C.X.my) || []).map(m => C.pics.img(m, '')), st = h('p.st', { role: 'status' }), go = C.host && h('button.btn', { cls: C.playing ? 'wide b2' : '', onclick: () => C.cmd('next') }, '不等了，開始'); let sig = '';
        return { body: [C.playing ? eyes(C) : h('h1', null, '拿起手機，開鏡頭'), st, ul], bar: go && [go], patch() {
          const P = C.V.players, k = P.filter(p => p.rd).length; st.textContent = `${k} / ${P.length} 人準備好`; if (go) go.disabled = !k;
          if (!pre.length && C.X && C.X.my) pre.push(...C.X.my.map(m => C.pics.img(m, ''))); // 先載好照片
          const s = P.map(p => p.id + p.rd + p.on).join(); if (s === sig) return; sig = s; ul.replaceChildren(...P.map(p => h('li.tk', { cls: (p.rd ? 'rd' : '') + (p.on ? '' : ' off') }, p.name)));
        } };
      } }),
      play: C => ({ key: C.V.t, build() {
        const { h } = C, V = C.V, mine = C.me && V.pl.includes(C.me.id), st = h('p.st', { role: 'status' }), up = () => { st.textContent = `${C.V.done.length} / ${C.V.pl.length} 人答完`; };
        if (!mine || !Eye.ok() || C.V.done.includes(C.me.id)) { // 大螢幕放大圖，也來干擾；沒參加這回合的人在旁邊看
          const slot = h('div.slot.show'), t0 = V.t0; let was = -1;
          const T = setInterval(() => { if (was >= 0 && !slot.isConnected) return clearInterval(T); const t = performance.now() - t0 - LEAD, p = t < 0 ? 0 : t < DUR ? 1 + Math.floor(t / SHOW) : 99; if (p === was) return; was = p; slot.replaceChildren(p === 0 ? h('h1', null, '盯住數字') : p === 99 ? h('h1', null, '總和是多少？') : card(C, V.px[p - 1], 'in' + p % 3)); }, 100);
          return { body: [h('div.top', null, `第 ${V.r} / ${V.cfg.n} 回合`), slot, st], patch: up };
        }
        const { st: stage, end } = round(C), wrap = h('div.ans', null, stage);
        end(got => {
          const till = V.t0 + LEAD + DUR + ANSWER - 4000; let sent = false;
          const i = h('input.in.code', { inputmode: 'numeric', maxlength: 3, 'aria-label': '總和', autocomplete: 'off', oninput: () => { i.value = i.value.replace(/\D/g, ''); b.disabled = !i.value; } }), b = h('button.btn', { disabled: true }, '送出'), bar = h('i');
          const send = () => { if (sent) return; sent = true; C.act({ type: 'res', f: got.f, lu: got.lu, an: i.value ? +i.value : null }); wrap.replaceChildren(h('h1', null, i.value ? '你答 ' + i.value : '沒有作答'), st); up(); };
          wrap.replaceChildren(h('form.qf', { onsubmit: e => { e.preventDefault(); if (i.value) send(); } }, h('h1', null, '總和是多少？'), h('div.tb', null, bar), i, b)); i.focus();
          const T = setInterval(() => { const l = till - performance.now(); bar.style.transform = `scaleX(${Math.max(0, l / (ANSWER - 4000))})`; if (sent || !wrap.isConnected) return clearInterval(T); if (l <= 0) send(); }, 200);
        });
        return { body: [wrap], patch: up };
      } }),
      score: C => ({ key: C.V.t, build() {
        const { h } = C, V = C.V, me = C.me && V.res.find(x => x.id === C.me.id), worst = V.res.filter(x => x.lu).sort((a, b) => b.lu[1] - a.lu[1])[0], last = V.r >= V.cfg.n;
        const go = C.host && h('button.btn', { onclick: () => C.cmd('next') }, last ? '看結果' : '下一回合');
        return { body: [h('div.top', null, `第 ${V.r} / ${V.cfg.n} 回合`),
          worst ? h('section.got', null, card(C, worst.lu[0]), h('div', null, h('p', null, '最會分心'), h('b', null, C.name(worst.id)), h('p', null, `被${(kit(worst.lu[0]) || { n: '這張' }).n}勾走 ${sec(worst.lu[1])}`))) : h('h1', null, '全場都沒分心'),
          me && h('div.stat', null, h('div', null, h('b.num', null, me.f), h('span', null, '定力')), h('div', { cls: me.ok ? 'yes' : '' }, h('b.num', null, me.ok ? '+' + SUM : me.an == null ? '－' : me.an), h('span', null, me.ok ? '總和答對' : '總和是 ' + me.sum))),
          C.playing && !Eye.ok() && !last && eyes(C),
          h('ol.rank', null, V.res.map(x => h('li', { cls: C.me && x.id === C.me.id ? 'me' : '' }, h('div', null, h('b', null, C.name(x.id)), h('small', null, `定力 ${x.f}・總和${x.ok ? '對' : '錯'}`)), h('b.num', null, '+' + x.n))))],
          bar: C.host && [C.stop(), go], patch() { if (go) go.disabled = !last && !C.V.players.some(p => p.rd); } };
      } }),
      end: C => ({ key: '', build() {
        const { h } = C, R = C.V.rank, top = R.filter(x => R[0] && x.n === R[0].n), pos = n => R.findIndex(x => x.n === n) + 1; Eye.stop(); step0 = 'off';
        return { body: [h('div.win', null, h('p', null, '定力王'), h('div.nm', null, top.map(x => C.name(x.id)).join('、') || '沒有人')),
          h('ol.rank', null, R.map(x => h('li', { cls: C.me && x.id === C.me.id ? 'me' : '' }, h('span.num', null, pos(x.n)), h('div', null, h('b', null, C.name(x.id)), h('small', null, `定力 ${x.f}・總和對 ${x.ok} 次`), lure(C, x.lu)), h('b.num', null, x.n + ' 分')))),
          C.V.stay.length > 0 && h('section.qf', null, h('h2', null, '最讓人分心'), h('ul.stay', null, C.V.stay.map(x => h('li', null, h('details', null, h('summary', null, card(C, x.k), h('div', null, h('b.num', null, '平均 ' + sec(x.avg)), h('div.tb', null, h('i', { style: `transform:scaleX(${x.avg / (C.V.stay[0].avg || 1)})` })))), h('p', null, x.by.length ? x.by.map(([id, ms]) => C.name(id) + ' ' + sec(ms)).join('、') : '沒有人看')))))),
          C.endLinks()], bar: C.endBar() };
      } })
    }
  });
})();
