// 記錄到主持人自己的 Google 試算表。網址只存在主持人的裝置，不會傳給朋友
(function () {
  const K = 'hnct-sheet', P = 'hnct-pend';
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
    add(game) { if (!get(K, '')) return; const p = get(P, []); if (!p.some(x => x.id === game.id)) set(P, [...p, game].slice(-20)); },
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
    var rs = tab('戰績', ['場次', '日期', '名次', '名字', '總分', '答對題數', '出題得分']);
    if (d.ping) return ok;
    var last = rs.getLastRow();
    if (last > 1 && rs.getRange(2, 1, last - 1, 1).getValues().some(function (r) { return r[0] === d.id; })) return ok;
    var day = new Date(d.at);
    put(qs, d.qs.map(function (q) { return [d.id, day, q.t].concat(q.o, ['甲乙丙丁'[q.a], q.by, q.n, q.right, q.n ? q.right / q.n : '']); }));
    put(rs, d.ps.map(function (p) { return [d.id, day, p.rk, p.name, p.score, p.right, p.auth]; }));
    return ok;
  } finally { lock.releaseLock(); }
}
function tab(name, head) {
  var ss = SpreadsheetApp.getActive(), s = ss.getSheetByName(name);
  if (!s) { s = ss.insertSheet(name); s.appendRow(head); s.setFrozenRows(1); }
  return s;
}
function put(s, rows) {
  if (!rows.length) return;
  rows = rows.map(function (r) { return r.map(function (v) { return typeof v === 'string' && /^[=+\\-@']/.test(v) ? "'" + v : v; }); });
  s.getRange(s.getLastRow() + 1, 1, rows.length, rows[0].length).setValues(rows);
}`
  };
})();
