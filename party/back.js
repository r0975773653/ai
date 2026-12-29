// 返回：七款遊戲和總入口共用。左上角的按鈕和手機的返回鍵做同一件事。
// Back.on(target, code)：target() 回傳 null（沒有上一頁）、{ go }（直接返回）或 { ask, note, yes, go }（先問再走）。畫面重畫後呼叫 Back.up()
(function () {
  const root = document.documentElement, $ = document.getElementById('app'), load = k => { try { return JSON.parse(localStorage.getItem('hnct-' + k)); } catch (e) { return null; } };
  const el = (t, c, x) => { const e = document.createElement(t); e.className = c; if (x) e.textContent = x; return e; }, DAY = 864e5, HALF = 432e5;
  let path = location.pathname, target = () => null, code = () => '', armed = false, sheet = null;
  const b = el('button', 'bk'); b.type = 'button'; b.setAttribute('aria-label', '返回'); b.innerHTML = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
  b.onclick = press; b.hidden = true; $.before(b);

  function close() { if (sheet) { sheet.remove(); sheet = null; if (!b.hidden) b.focus({ preventScroll: true }); } }
  function press() {
    if (sheet) return close(); const t = target(); if (!t) return; if (!t.ask) return t.go();
    const no = el('button', 'btn b2', '留下'), yes = el('button', 'btn', t.yes), box = el('div', ''), h = el('h2', '', t.ask); no.type = yes.type = 'button'; no.onclick = close; yes.onclick = () => { close(); t.go(); };
    sheet = el('div', 'bks'); sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-modal', 'true'); sheet.setAttribute('aria-label', t.ask); sheet.onclick = e => { if (e.target === sheet) close(); }; sheet.onkeydown = e => { if (e.key === 'Escape') close(); };
    const row = el('div', 'row2'); row.append(no, yes); box.append(h); if (t.note) box.append(el('p', '', t.note)); box.append(row); sheet.append(box); document.body.append(sheet); no.focus();
  }
  // 手機的返回鍵：多放一格紀錄擋著，按了就改做 press()。瀏覽器要求使用者碰過畫面才算數
  const arm = () => { try { history.pushState({ bk: 1 }, '', path + (code() ? '#' + code() : '')); armed = true; } catch (e) {} };
  addEventListener('pointerdown', () => { if (!armed && target()) arm(); }, true);
  addEventListener('popstate', e => { if (!armed || e.state && e.state.bk) return; armed = false; if (!sheet && !target()) return history.back(); arm(); press(); });

  // 還在的桌遊房間：host 是這台主持的，不然就是加入過的
  function room() {
    const o = load('party-host'), r = load('party-room'), now = Date.now();
    return o && o.code && o.game && now - o.at < DAY ? { code: o.code, host: 1 } : r && r.in && r.code && now - r.at < HALF ? { code: r.code } : null;
  }
  window.Back = {
    on(t, c) { target = t; code = c; this.up(); },
    up() {
      const f = $.firstElementChild, tv = $.classList.contains('tv'); b.hidden = !target();
      root.classList.toggle('bk-tv', tv); root.classList.toggle('bk-in', !b.hidden && !!f && f.matches('.top,h1:not(.logo),p.mut')); root.classList.toggle('bk-row', !b.hidden && !!f && !f.matches('.top,h1:not(.logo),p.mut,.hero'));
    },
    at(p) { path = p; }, // 換遊戲沒換頁時，網址跟著換
    room, home: () => location.replace('../play/'), // 主畫面
    hub() { const r = room(); location.replace('../play/' + (r ? '#' + r.code : '')); }, // 從「算你厲害」「百萬大歌星」回來：桌遊的房間還在就直接回房間
    keep(game, code) { try { localStorage.setItem('hnct-last', JSON.stringify({ game, code, at: Date.now() })); } catch (e) {} }, // 記住剛離開的房間，主畫面放一個回去的按鈕
    last() { const l = load('last'); return l && /^\d{6}$/.test(l.code) && Date.now() - l.at < HALF / 2 ? l : null; },
    forget() { try { localStorage.removeItem('hnct-last'); } catch (e) {} }
  };
})();
