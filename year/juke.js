// 播歌：只在主持人的裝置。猜的時候影片縮成一條並蓋住（影片裡有歌名），公布後才打開來看
window.Juke = (function () {
  const box = document.getElementById('tv'), tip = document.getElementById('tip'); let yt = null, ready = null, job = 0, now = '', on = false, cb = {}, watch = 0;
  function boot() {
    return ready = ready || new Promise((ok, no) => {
      window.onYouTubeIframeAPIReady = () => { yt = new YT.Player('yt', { width: '100%', height: '100%', playerVars: { playsinline: 1, controls: 0, disablekb: 1, rel: 0, fs: 0, iv_load_policy: 3, origin: location.origin }, events: { onReady: () => ok(), onError: () => cb.error && cb.error() } }); };
      const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.onerror = () => { ready = null; no(new Error('net')); }; document.head.append(s);
    });
  }
  // mode：'' 不顯示、'wait' 等播放（手機可能要點一下影片）、'hide' 蓋住、'open' 看影片
  const look = m => { if (box.className !== m) box.className = m; };
  const state = () => yt && yt.getPlayerState ? yt.getPlayerState() : -1;
  // 從副歌附近開始；一直沒播出來就請主持人點一下，影片壞了就換下一個版本，都不行回報 bad
  function play(song, done, bad) {
    const me = ++job; now = song.id; on = false; let k = -1, t0 = Date.now(), sought = 0; clearInterval(watch); tip.hidden = true;
    const next = () => { if (me !== job) return; if (++k >= song.v.length) { clearInterval(watch); now = ''; return bad(); } t0 = Date.now(); sought = 0; yt.loadVideoById(song.v[k]); };
    boot().then(() => {
      if (me !== job) return; cb = { error: next }; next();
      watch = setInterval(() => {
        if (me !== job) return clearInterval(watch); const d = yt.getDuration(), v = yt.getVideoData ? yt.getVideoData() || {} : {}, late = Date.now() - t0;
        if (!on && late > 5000) tip.hidden = false;
        if (state() !== 1 || !(d > 0) || v.video_id && v.video_id !== song.v[k]) return;
        if (!sought) { sought = 1; yt.seekTo(d * .2, true); return; }
        if (!on && yt.getCurrentTime() > d * .2 - 2) { on = true; tip.hidden = true; clearInterval(watch); done(); }
      }, 150);
    }).catch(() => { if (me === job) { now = ''; tip.hidden = false; tip.textContent = '連不到 YouTube，請檢查網路'; setTimeout(() => { if (me === job) bad(); }, 4000); } });
  }
  return {
    // 每次重畫都會呼叫：該播哪首、現在露不露影片
    sync(phase, song, done, bad) {
      if (!song) return this.stop(); if (now !== song.id) play(song, done, bad);
      look(phase === 'res' ? 'open' : on ? 'hide' : 'wait'); if (on && state() === 2) yt.playVideo();
    },
    stop() { if (!now && !box.className) return; job++; now = ''; on = false; clearInterval(watch); look(''); tip.hidden = true; if (yt && yt.pauseVideo) yt.pauseVideo(); }
  };
})();
