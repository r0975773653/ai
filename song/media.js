// 主持人裝置的音樂與歌詞：YouTube 內嵌播放器放歌，LRCLIB 查歌詞與時間，兩邊長度相同才採用
window.Media = (function () {
  const box = document.getElementById('tv'), memo = {}; let yt = null, ready = null, job = 0, on = {}, timer = 0;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  function boot() {
    return ready = ready || new Promise((ok, no) => {
      window.onYouTubeIframeAPIReady = () => { yt = new YT.Player('yt', { width: '100%', height: '100%', playerVars: { playsinline: 1, controls: 0, disablekb: 1, rel: 0, fs: 0, iv_load_policy: 3, origin: location.origin }, events: { onReady: () => ok(), onStateChange: e => on.state && on.state(e.data), onError: e => on.error && on.error(e.data) } }); };
      const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.onerror = () => { ready = null; no(new Error('net')); }; document.head.append(s);
    });
  }
  let conv = null; const trad = () => conv = conv || import('./lib/cn2t.js').then(m => m.Converter({ from: 'cn', to: 'tw' })).catch(() => conv = null);
  async function find(p) {
    const c = new AbortController(), t = setTimeout(() => c.abort(), 12000);
    try { const r = await fetch('https://lrclib.net/api/search?' + new URLSearchParams(p), { signal: c.signal }); if (!r.ok) throw new Error('net'); return await r.json(); } finally { clearTimeout(t); }
  }
  function lyrics(song) {
    const k = song.t + song.a;
    return memo[k] = memo[k] || (async () => {
      const cv = await trad(); let rows = Sing.usable(await find({ track_name: song.t.replace('，', ', '), artist_name: song.a }), song, cv);
      if (rows.length < 2 && song.k[1]) rows = rows.concat(Sing.usable(await find({ track_name: song.t.replace('，', ', '), artist_name: song.k[1] }), song, cv));
      return rows;
    })().catch(e => { delete memo[k]; throw e; });
  }
  // 載入影片，開始播就回報長度和上傳者；不能內嵌就回報 null。廣告或手機擋自動播放時會一直等，由主持人點影片或換一首
  const load = (id, me) => new Promise(ok => {
    let end = r => { clearInterval(iv); on = {}; ok(r); };
    on = { error: () => end(null) }; yt.loadVideoById(id);
    const iv = setInterval(() => {
      if (me !== job) return end(null);
      const d = yt.getDuration && yt.getDuration(), v = yt.getVideoData ? yt.getVideoData() || {} : {};
      if (yt.getPlayerState() === 1 && d > 0 && (!v.video_id || v.video_id === id)) { yt.pauseVideo(); end({ d, by: (v.author || '') + ' ' + (v.title || '') }); }
    }, 60);
  });
  return {
    boot, lyrics,
    show(v) { box.className = v ? 'on' : ''; },
    cancel() { job++; clearInterval(timer); if (yt && yt.pauseVideo) yt.pauseVideo(); },
    async prepare(song, used) { // 回傳題目；這首歌不能用就回傳 null
      const me = ++job; clearInterval(timer); await boot();
      const rows = await lyrics(song); if (me !== job) return undefined; if (!rows.length) return null;
      for (const id of song.v) {
        const r = await load(id, me); if (me !== job) return undefined; if (!r) continue;
        if (r.by.trim() && !song.k.some(k => r.by.toLowerCase().includes(k.toLowerCase()))) continue; // 同名但不是這位歌手
        const q = Sing.pick(rows, r.d, used); // 至少兩份歌詞的時間一致才用，避免停錯句
        if (q && q.trust > 1) return { ...q, t: song.t, a: song.a, v: id };
      }
      return null;
    },
    run(from, to, tick, done) { // 從 from 播到 to，途中回報秒數
      clearInterval(timer); const me = ++job; let seen = 0, kick = 0; yt.seekTo(Math.max(0, from), true); yt.playVideo();
      timer = setInterval(() => {
        if (me !== job) return clearInterval(timer);
        const t = yt.getCurrentTime(); if (!seen) { if (yt.getPlayerState() !== 1 || Math.abs(t - from) > 4) return; seen = 1; }
        if (yt.getPlayerState() === 2 && Date.now() - kick > 800) { kick = Date.now(); yt.playVideo(); } // 有些手機開麥克風時會把影片暫停
        if (t >= to) { clearInterval(timer); yt.pauseVideo(); done && done(); } else tick && tick(t);
      }, 40);
    },
    has: () => !!yt, wait
  };
})();
