// 記錄到主持人自己的 Google 試算表。網址只存在主持人的裝置，不會傳給朋友
(function () {
  const K = 'hnct-sheet', P = 'hnct-pend', H = 'hnct-games', D = 'hnct-gone';
  const get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
  const set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  async function post(url, o) {
    const r = await fetch(url, { method: 'POST', body: JSON.stringify(o) }); // 不設標頭，避免瀏覽器先送預檢而被 Google 拒絕
    const j = await r.json(); if (!j.ok) throw new Error('bad'); return j;
  }
  window.Sheet = {
    valid: u => /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(u),
    url: () => get(K, ''), off() { localStorage.removeItem(K); },
    async link(u) { await post(u, { ping: 1 }); set(K, u); },
    // 每場都先存在這台裝置；有連接試算表才另外排隊上傳。回傳是否真的存進去（空間滿了會失敗）
    // got 表示別人主持、自己有參加的場次：只進題庫，不算進戰績、不上傳。這台刪過的不再收
    add(game) {
      const has = () => get(H, []).some(x => x.id === game.id); if (!has() && !(game.got && get(D, []).includes(game.id))) set(H, [game, ...get(H, [])].sort((a, b) => b.at - a.at));
      if (!game.got && get(K, '')) { const p = get(P, []); if (!p.some(x => x.id === game.id)) set(P, [...p, game]); }
      return has(); },
    local: () => get(H, []),
    ids: () => [...get(H, []).map(g => g.id), ...get(D, [])],
    mine: () => get(H, []).filter(g => !g.got),
    async all() { // 合併這台裝置與試算表的紀錄
      const mine = get(H, []), u = get(K, ''); if (!u) return mine;
      const far = (await post(u, { list: 1 })).games; if (!far) throw new Error('old');
      const ids = new Set(mine.map(g => g.id));
      return [...mine, ...far.filter(g => !ids.has(g.id))].sort((a, b) => b.at - a.at);
    },
    async upload() { set(P, this.mine()); return this.flush(); }, // 剛連接時，把以前的場次補上去
    async del(id) {
      const u = get(K, ''); if (u && !(await post(u, { del: id })).del) throw new Error('old');
      set(D, [...get(D, []), id]); set(H, get(H, []).filter(g => g.id !== id)); set(P, get(P, []).filter(g => g.id !== id));
    },
    async flush() { // 沒送成功的留著，下次再送；試算表端會擋重複
      const u = get(K, ''); if (!u) return true;
      for (const g of get(P, [])) { try { await post(u, g); set(P, get(P, []).filter(x => x.id !== g.id)); } catch (e) { return false; } }
      return true;
    },
    code: `function doPost(e) {
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var d = JSON.parse(e.postData.contents), ok = ContentService.createTextOutput('{"ok":true}').setMimeType(ContentService.MimeType.JSON);
    var qs = tab('題庫', ['場次', '日期', '題目', '甲', '乙', '丙', '丁', '正解', '出題者', '作答人數', '答對人數', '答對率']);
    var rs = tab('戰績', ['場次', '日期', '名次', '名字', '總分', '答對題數', '出題得分', '角色', '作答題數']);
    var js = tab('回顧用（勿改）', ['場次', '內容']);
    if (d.ping) return ok;
    if (d.list) return ContentService.createTextOutput(JSON.stringify({ ok: true, games: js.getDataRange().getValues().slice(1).map(function (r) { return JSON.parse(r[1]); }) })).setMimeType(ContentService.MimeType.JSON);
    if (d.del) {
      [qs, rs, js].forEach(function (s) { var v = s.getDataRange().getValues(); for (var i = v.length - 1; i > 0; i--) if (v[i][0] === d.del) s.deleteRow(i + 1); });
      return ContentService.createTextOutput('{"ok":true,"del":true}').setMimeType(ContentService.MimeType.JSON);
    }
    var last = rs.getLastRow();
    if (last > 1 && rs.getRange(2, 1, last - 1, 1).getValues().some(function (r) { return r[0] === d.id; })) return ok;
    var day = new Date(d.at);
    put(qs, d.qs.map(function (q) { return [d.id, day, q.t].concat(q.o, ['甲乙丙丁'[q.a], q.by, q.n, q.right, q.n ? q.right / q.n : '']); }));
    put(rs, d.ps.map(function (p) { return [d.id, day, p.rk, p.name, p.score, p.right, p.auth, p.role || p.name, p.n]; }));
    var t = JSON.stringify(d); if (t.length > 49000) { d.qs.forEach(function (q) { delete q.w; }); t = JSON.stringify(d); }
    put(js, [[d.id, t]]);
    return ok;
  } finally { lock.releaseLock(); }
}
function tab(name, head) {
  var ss = SpreadsheetApp.getActive(), s = ss.getSheetByName(name);
  if (!s) { s = ss.insertSheet(name); s.appendRow(head); s.setFrozenRows(1); }
  else s.getRange(1, 1, 1, head.length).setValues([head]);
  return s;
}
function put(s, rows) {
  if (!rows.length) return;
  rows = rows.map(function (r) { return r.map(function (v) { return typeof v === 'string' && /^[=+\\-@']/.test(v) ? "'" + v : v; }); });
  s.getRange(s.getLastRow() + 1, 1, rows.length, rows[0].length).setValues(rows);
}`
  };
})();
