// 連線底層：同時接兩個中繼站，壞了就換一條新的。所有遊戲共用
// 實測：中繼站本身很快（一則約 0.2 秒）、不掉訊息；慢的是「重新連線」（一支 0.9 秒，18 支一起連要 3～8 秒），所以能不重連就不重連。
// 手機鎖屏、切到 LINE、換網路之後，舊連線常常「看起來還在、其實收不到」，要 15～30 秒才會自己發現，所以一醒來就先接新的，接上再丟舊的。
(function () {
  const QUIET = 5000; // 主持人至少每 3 秒廣播一次，超過 5 秒沒聲音就當作壞了
  const MQ = { clean: true, keepalive: 10, reconnectPeriod: 1000, connectTimeout: 10000, queueQoSZero: false };
  // onMsg(密文)、onLink(接上幾站, 是不是剛接上新的)、quiet()：現在是不是應該一直有訊息進來
  window.Link = function (urls, sub, onMsg, onLink, quiet) {
    let dead = false, hid = 0, kept; const now = () => Date.now(), slots = urls.map(u => ({ u, c: null, next: null, at: 0, heard: now(), gap: QUIET }));
    const count = () => slots.filter(s => s.c && s.c.connected).length;
    function open(s) {
      const c = mqtt.connect(s.u, MQ); s.next = c; s.at = now();
      c.on('connect', () => {
        if (dead || s.c !== c && s.next !== c) return c.end(true);
        if (s.c !== c) { const old = s.c; s.c = c; s.next = null; if (old) old.end(true); }
        s.heard = now(); c.subscribe(sub); if (kept) c.publish(kept[0], kept[1], { retain: true }); onLink(count(), true);
      });
      c.on('close', () => { if (!dead && s.c === c) onLink(count(), false); }); c.on('error', () => {});
      c.on('message', (_, b) => {
        s.heard = now(); s.gap = QUIET; b = new Uint8Array(b); if (dead || b.length > 200000) return;
        if (b.length > 12) onMsg(b);
      });
    }
    const renew = s => { if (dead || s.next && now() - s.at < 10000) return; if (s.next) s.next.end(true); open(s); };
    const wake = () => slots.forEach(renew);
    const vis = () => { if (document.hidden) hid = now(); else if (hid && now() - hid > 1500) { hid = 0; wake(); } };
    const T = setInterval(() => { if (!document.hidden && quiet()) for (const s of slots) if (now() - Math.max(s.heard, s.at) > s.gap) { s.gap = Math.min(60000, s.gap * 2); renew(s); } }, 1000);
    const nc = navigator.connection; document.addEventListener('visibilitychange', vis); addEventListener('online', wake); if (nc && nc.addEventListener) nc.addEventListener('change', swap);
    let kind = nc && nc.type; function swap() { if (nc.type !== kind) { kind = nc.type; wake(); } } // Wi-Fi 和行動網路互換
    slots.forEach(open);
    return {
      send(topic, b) { for (const s of slots) if (s.c && s.c.connected) s.c.publish(topic, b); }, count, wake,
      keep(topic, b) { kept = [topic, b]; for (const s of slots) if (s.c && s.c.connected) s.c.publish(topic, b, { retain: true }); }, // 留在中繼站上，晚到的手機一接上就收到；空的代表清掉
      close() { dead = true; clearInterval(T); document.removeEventListener('visibilitychange', vis); removeEventListener('online', wake); if (nc && nc.removeEventListener) nc.removeEventListener('change', swap); slots.forEach(s => { for (const c of [s.c, s.next]) if (c) c.end(true); }); }
    };
  };
})();
