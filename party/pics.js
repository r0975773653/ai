// 圖片傳送：先縮小，再用每張圖自己的金鑰加密、切成小塊送。中繼站和還沒輪到看的人只拿得到密文。
// 金鑰放在各遊戲的 secret()，不要放 pub()。密文存在主持人的裝置（IndexedDB），離開房間就刪
(function () {
  const SIDE = 900, MAX = 60000, PART = 16000, PARTS = 8, KEEP = 300, S = crypto.subtle;
  const wait = ms => new Promise(r => setTimeout(r, ms)), okId = x => typeof x === 'string' && /^[a-z0-9]{8,12}$/.test(x);
  const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
  const un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const aes = k => S.importKey('raw', un64(k), 'AES-GCM', false, ['encrypt', 'decrypt']);

  // 重畫成 JPEG：縮小，也順便去掉照片裡的位置等資訊
  async function shrink(file) {
    const src = URL.createObjectURL(file), im = new Image();
    try {
      await new Promise((r, j) => { im.onload = r; im.onerror = () => j(new Error('open')); im.src = src; });
      const c = document.createElement('canvas'), x = c.getContext('2d');
      for (let side = SIDE; side >= 300; side *= .75) {
        const z = Math.min(1, side / Math.max(im.naturalWidth, im.naturalHeight)); c.width = Math.max(1, Math.round(im.naturalWidth * z)); c.height = Math.max(1, Math.round(im.naturalHeight * z));
        x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
        for (const q of [.8, .65, .5]) { const b = await new Promise(r => c.toBlob(r, 'image/jpeg', q)); if (b && b.size <= MAX) return b; }
      }
      throw new Error('size');
    } finally { URL.revokeObjectURL(src); }
  }

  /* 主持人的存放處；瀏覽器不給用就只放記憶體 */
  const mem = new Map();
  const db = () => new Promise((r, j) => { const q = indexedDB.open('hnct-pics', 1); q.onupgradeneeded = () => q.result.createObjectStore('p', { keyPath: 'id' }); q.onsuccess = () => r(q.result); q.onerror = () => j(q.error); });
  async function tx(mode, f) {
    try { const d = await db(); return await new Promise((r, j) => { const t = d.transaction('p', mode), q = f(t.objectStore('p')); t.oncomplete = () => { d.close(); r(q && q.result); }; t.onerror = t.onabort = () => { d.close(); j(t.error); }; }); } catch (e) { return null; }
  }
  const store = {
    async put(o) { mem.set(o.id, o); await tx('readwrite', s => s.put(o)); },
    async get(id) { if (!mem.has(id)) { const o = await tx('readonly', s => s.get(id)); if (o) mem.set(id, o); } return mem.get(id); },
    // 清掉這款遊戲沒在用、而且放超過 age 毫秒的圖
    async sweep(game, used, age) { for (const o of await tx('readonly', s => s.getAll()) || []) if (o.game === game && !used.includes(o.id) && Date.now() - o.at >= age) { mem.delete(o.id); await tx('readwrite', s => s.delete(o.id)); } }
  };

  window.Pics = function ({ game, dev, host, send, known }) {
    const urls = {}, jobs = {}, parts = {}, asks = {}, coming = {}, due = {}, sent = {};
    const missing = p => [...Array(p.n).keys()].filter(i => !p.c[i]);
    const fit = (p, m) => p && m.n === p.n && Number.isInteger(m.i) && m.i >= 0 && m.i < p.n && typeof m.d === 'string' && m.d.length <= PART;
    const okN = n => Number.isInteger(n) && n > 0 && n <= PARTS;

    async function fetchAll(id) {
      if (host()) { const o = await store.get(id); if (!o) throw new Error('gone'); return o.c; }
      for (let k = 0; k < 40; k++) {
        const p = parts[id]; if (p === 'gone') { delete parts[id]; throw new Error('gone'); } if (p && !missing(p).length) return p.c;
        if (!p || Date.now() - p.at > 1200) send({ dev, pic: { id, want: p ? missing(p) : [] } });
        for (let z = 0; z < 15 && !(parts[id] && (parts[id] === 'gone' || !missing(parts[id]).length)); z++) await wait(100);
      }
      throw new Error('slow');
    }
    const load = pic => jobs[pic.id] = jobs[pic.id] || (async () => {
      const u = un64((await fetchAll(pic.id)).join('')), d = await S.decrypt({ name: 'AES-GCM', iv: u.slice(0, 12) }, await aes(pic.k), u.slice(12));
      delete parts[pic.id]; return urls[pic.id] = URL.createObjectURL(new Blob([d], { type: 'image/jpeg' }));
    })().catch(e => { delete jobs[pic.id]; throw e; });

    return {
      // 縮小、加密、交給主持人。回傳 { id, k }；step(0～1) 回報進度
      async add(file, step) {
        const blob = await shrink(file), k = b64(crypto.getRandomValues(new Uint8Array(32))), iv = crypto.getRandomValues(new Uint8Array(12));
        const id = [...crypto.getRandomValues(new Uint8Array(10))].map(b => (b % 36).toString(36)).join('');
        const d = new Uint8Array(await S.encrypt({ name: 'AES-GCM', iv }, await aes(k), await blob.arrayBuffer())), u = new Uint8Array(12 + d.length); u.set(iv); u.set(d, 12);
        const c = b64(u).match(new RegExp(`.{1,${PART}}`, 'g')), n = c.length;
        if (host()) await store.put({ id, game, at: Date.now(), c });
        else for (let quiet = 0; ;) { // 問主持人缺哪幾塊，補到齊為止
          const a = Math.random(), need = await new Promise(r => { asks[id] = m => { if (m.a === a) r(m.need); }; setTimeout(() => r(null), 1500); send({ dev, pic: { id, n, a } }); });
          delete asks[id];
          if (!need) { if (++quiet > 20) throw new Error('slow'); continue; }
          quiet = 0; if (step) step(1 - need.length / n); if (!need.length) break;
          for (const i of need) if (c[i]) { send({ dev, pic: { id, n, i, d: c[i] } }); await wait(40); }
          await wait(150);
        }
        urls[id] = URL.createObjectURL(blob); jobs[id] = Promise.resolve(urls[id]); return { id, k };
      },
      url: id => urls[id] || '',
      // 圖片元素；還沒收到就先空著，到了自動補上。lost：這張圖已經不在了
      img(pic, alt, lost) { const e = new Image(); e.alt = alt; if (urls[pic.id]) e.src = urls[pic.id]; else { e.className = 'wait'; load(pic).then(u => { e.src = u; e.className = ''; }, () => { e.className = 'fail'; if (lost) lost(); }); } return e; },
      sweep: (used, age) => store.sweep(game, used, age),
      async toHost(m) {
        const p = m.pic; if (!p || !okId(p.id) || !known(m.dev)) return;
        if (Array.isArray(p.want)) { // 很多人同時要，合併成廣播一次
          const o = await store.get(p.id); if (!o) return send({ pic: { id: p.id, gone: 1 } }); const all = o.c.map((_, i) => i), first = !due[p.id], q = due[p.id] = due[p.id] || new Set();
          (p.want.length ? p.want.filter(i => all.includes(i)) : all).forEach(i => q.add(i)); if (!first) return;
          await wait(250); delete due[p.id];
          for (const i of q) { const key = p.id + i; if (Date.now() - (sent[key] || 0) < 1000) continue; sent[key] = Date.now(); send({ pic: { id: p.id, n: o.c.length, i, d: o.c[i] } }); await wait(30); }
          return;
        }
        if (!okN(p.n)) return;
        const have = await store.get(p.id), up = coming[m.dev];
        if (p.a != null) {
          let need = []; if (!have) { if (mem.size >= KEEP) return; if (!up || up.id !== p.id || up.n !== p.n) coming[m.dev] = { id: p.id, n: p.n, c: [] }; need = missing(coming[m.dev]); }
          return send({ pic: { id: p.id, to: m.dev, a: p.a, need } });
        }
        if (have || !up || up.id !== p.id || !fit(up, p)) return;
        up.c[p.i] = p.d; if (!missing(up).length) { delete coming[m.dev]; await store.put({ id: up.id, game, at: Date.now(), c: up.c }); }
      },
      toPlayer(m) {
        const p = m.pic; if (!p || !okId(p.id)) return;
        if (p.to) { if (p.to === dev && asks[p.id] && Array.isArray(p.need)) asks[p.id](p); return; }
        if (urls[p.id]) return; if (p.gone) { parts[p.id] = 'gone'; return; } if (!okN(p.n)) return; if (parts[p.id] === 'gone') delete parts[p.id];
        const q = parts[p.id] = parts[p.id] || { n: p.n, c: [] }; if (fit(q, p)) { q.c[p.i] = p.d; q.at = Date.now(); }
      }
    };
  };
})();
