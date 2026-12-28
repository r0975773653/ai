// 背景音樂：瀏覽器即時合成，沒有音檔。只在主持的裝置播，避免一屋子手機各放各的
(function () {
  const get = () => { try { return localStorage.getItem('hnct-music') !== '0'; } catch (e) { return true; } };
  let ctx = null, main, noise, on = get(), song = '', step = 0, at = 0, until = 0;
  const hz = n => 440 * 2 ** ((n - 69) / 12);
  // 每個和弦一小節，一小節 16 格；音高用 MIDI 編號
  const SONG = {
    lobby: { bpm: 104, ch: [[60, 64, 67, 71], [57, 60, 64, 67], [65, 69, 72, 76], [67, 71, 74, 77]], arp: [0, , , 2, , , 1, , 3, , , 2, , 1, , ,], bass: [0, , , , , , 0, , 0, , , , , , 7, ,], kick: [0, 8], hat: [4, 12], wave: 'triangle' },
    q: { bpm: 126, ch: [[57, 60, 64, 69], [57, 60, 64, 69], [53, 57, 60, 65], [55, 59, 62, 67]], arp: [0, , 1, , 2, , 1, , 3, , 1, , 2, , 1, ,], bass: [0, , 0, , 0, , 0, , 0, , 0, , 0, , 0, ,], kick: [0, 4, 8, 12], hat: [2, 6, 10, 14], wave: 'square' }
  };
  function tone(f, t, len, vol, wave) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = wave; o.frequency.value = f;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + len);
    o.connect(g).connect(main); o.start(t); o.stop(t + len + .02);
  }
  function kick(t) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(45, t + .11);
    g.gain.setValueAtTime(.4, t); g.gain.exponentialRampToValueAtTime(.0001, t + .17); o.connect(g).connect(main); o.start(t); o.stop(t + .2);
  }
  function hat(t, vol) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; f.type = 'highpass'; f.frequency.value = 7000;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + .05); s.connect(f).connect(g).connect(main); s.start(t); s.stop(t + .06);
  }
  function play(s, i, t, hot) {
    const c = s.ch[Math.floor(i / 16) % 4], k = i % 16, soft = s.wave === 'square' ? .035 : .16;
    if (s.arp[k] != null) tone(hz(c[s.arp[k]] + 12), t, .32, soft, s.wave);
    if (s.bass[k] != null) tone(hz(c[0] - 12 + s.bass[k]), t, .24, .24, 'triangle');
    if (s.kick.includes(k)) kick(t);
    if (s.hat.includes(k) || hot) hat(t, hot ? .13 : .08);
    if (hot && k % 4 === 0) tone(1320, t, .06, .07, 'sine'); // 最後五秒的滴答
  }
  const jingle = (notes, gap, t) => notes.forEach((n, i) => tone(hz(n), t + i * gap, i === notes.length - 1 ? .9 : .3, .16, 'triangle'));
  function tick() {
    if (!ctx || ctx.state !== 'running' || !song || !on) return;
    const s = SONG[song], d = 60 / s.bpm / 4; if (at < ctx.currentTime) at = ctx.currentTime + .05;
    while (at < ctx.currentTime + .2) { play(s, step++, at, until && performance.now() + (at - ctx.currentTime) * 1000 > until - 5000); at += d; }
  }
  function make(c) {
    ctx = c; const lim = ctx.createDynamicsCompressor(); main = ctx.createGain(); main.gain.value = .9; main.connect(lim).connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate / 10, ctx.sampleRate); const n = noise.getChannelData(0); for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
  }
  // 瀏覽器規定要先碰過畫面才能出聲
  function wake() { if (!on || !song) return; const A = window.AudioContext || window.webkitAudioContext; if (!A) return; if (!ctx) make(new A()); if (ctx.state !== 'running') ctx.resume(); }
  ['pointerup', 'click', 'keydown'].forEach(e => addEventListener(e, () => setTimeout(wake)));
  document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : wake(); });
  setInterval(tick, 50);
  window.Music = {
    SONG, play, make, jingle, // 測試用
    on: () => on,
    toggle() { on = !on; try { localStorage.setItem('hnct-music', on ? '1' : '0'); } catch (e) {} if (on) wake(); else if (ctx) ctx.suspend(); return on; },
    // name：lobby 等人、q 作答、r 公布、end 名次。end 是作答截止的 performance.now()
    set(name, end) {
      const next = name === 'q' ? 'q' : 'lobby'; until = end || 0; if (next !== song) { song = next; step = 0; at = 0; } wake();
      if (!ctx || ctx.state !== 'running' || !on) return; const t = ctx.currentTime + .05;
      if (name === 'r') { jingle([72, 76, 79], .09, t); at = t + .9; step = 0; }
      if (name === 'end') { jingle([67, 72, 76, 79, 76, 84], .14, t); at = t + 1.7; step = 0; }
    }
  };
})();
