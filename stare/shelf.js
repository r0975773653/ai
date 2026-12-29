// 主持人自己選的照片：一次挑好，存在這支手機（IndexedDB），之後開房直接用。
// 開房時才經加密連線傳給在場的手機（../party/pics.js），不會放上網站
(function () {
  const SIDE = 1200, MAX = 12;
  const db = () => new Promise((r, j) => { const q = indexedDB.open('hnct-stare', 1); q.onupgradeneeded = () => q.result.createObjectStore('p', { keyPath: 'id' }); q.onsuccess = () => r(q.result); q.onerror = () => j(q.error); });
  async function tx(mode, f) { const d = await db(); try { return await new Promise((r, j) => { const t = d.transaction('p', mode), q = f(t.objectStore('p')); t.oncomplete = () => r(q && q.result); t.onerror = t.onabort = () => j(t.error); }); } finally { d.close(); } }
  async function small(file) {
    const src = URL.createObjectURL(file), im = new Image();
    try {
      await new Promise((r, j) => { im.onload = r; im.onerror = j; im.src = src; }); const z = Math.min(1, SIDE / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
      c.width = Math.round(im.naturalWidth * z); c.height = Math.round(im.naturalHeight * z); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      const b = await new Promise(r => c.toBlob(r, 'image/jpeg', .88)); return await b.arrayBuffer();
    } finally { URL.revokeObjectURL(src); }
  }
  const blob = o => new Blob([o.d], { type: 'image/jpeg' });
  window.Shelf = {
    MAX, blob,
    all: async () => (await tx('readonly', s => s.getAll())).sort((a, b) => a.at - b.at || a.i - b.i),
    async add(files) { // 回傳有幾張讀不了
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); // 請瀏覽器不要自動清掉
      let bad = 0, i = 0; const room = MAX - (await this.all()).length, at = Date.now();
      for (const f of [...files].slice(0, room)) { try { const d = await small(f); await tx('readwrite', s => s.put({ id: Math.random().toString(36).slice(2, 10).padEnd(8, '0'), at, i: i++, d })); } catch (e) { bad++; } }
      return bad;
    },
    del: id => tx('readwrite', s => s.delete(id))
  };
})();
