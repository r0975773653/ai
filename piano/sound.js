// 鋼琴聲：瀏覽器自己算，沒有音檔。先算好每個音，點下去只要播放，延遲最小
window.Sound = (function () {
  let ctx = null, main = null; const memo = {};
  function on() { // 必須在點擊當下呼叫，手機才准出聲
    if (!ctx) {
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {} // iPhone 靜音鍵打開時也要有聲音
      ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
      const c = ctx.createWaveShaper(), v = new Float32Array(1025); for (let i = 0; i < 1025; i++) v[i] = Math.tanh((i / 512 - 1) * 1.6) / Math.tanh(1.6); c.curve = v; main = ctx.createGain(); main.gain.value = .6; // 防破音；不用壓縮器，它會多慢 6 毫秒
      main.connect(c).connect(ctx.destination);
    }
    if (ctx.state !== 'running') ctx.resume();
  }
  function tone(n) {
    if (memo[n]) return memo[n];
    const sr = ctx.sampleRate, f = 440 * 2 ** ((n - 69) / 12), N = Math.floor(sr * 2.4), b = ctx.createBuffer(1, N, sr), d = b.getChannelData(0), B = .0004;
    for (let k = 1; k <= 9; k++) {
      const fk = f * k * Math.sqrt(1 + B * k * k); if (fk > sr * .45) break;
      const w = 2 * Math.PI * fk / sr, c = 2 * Math.cos(w), r = Math.exp(-(1.1 + .55 * k) * (f / 262) ** .5 / sr); let a = Math.exp(-.42 * (k - 1)) * (k % 7 ? 1 : .3), y1 = 0, y2 = -Math.sin(w);
      for (let i = 0; i < N; i++) { const y = c * y1 - y2; y2 = y1; y1 = y; d[i] += y * a; a *= r; }
    }
    const at = Math.floor(sr * .002), end = Math.floor(sr * .2); let top = 0;
    for (let i = 0; i < at * 6; i++) d[i] += (Math.random() * 2 - 1) * .25 * Math.exp(-i / at);
    for (let i = 0; i < at; i++) d[i] *= i / at; for (let i = 0; i < end; i++) d[N - 1 - i] *= i / end;
    for (let i = 0; i < N; i++) top = Math.max(top, Math.abs(d[i])); for (let i = 0; i < N; i++) d[i] *= .6 / top;
    return memo[n] = b;
  }
  return {
    on, prepare(list) { list.forEach(tone); },
    // 排在 at 這個時間出聲；回傳 cut()：馬上收掉（漏點、離開）
    play(n, vol, at) { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = tone(n); g.gain.value = vol; s.connect(g).connect(main); s.start(at || 0); return () => { try { g.gain.setTargetAtTime(0, ctx.currentTime, .03); s.stop(Math.max(ctx.currentTime, at || 0) + .2); } catch (e) {} }; },
    get ok() { return !!ctx && ctx.state === 'running'; }, get now() { return ctx.currentTime; },
    bad() { const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime; o.type = 'sawtooth'; o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(48, t + .35); g.gain.setValueAtTime(.35, t); g.gain.exponentialRampToValueAtTime(.001, t + .4); o.connect(g).connect(main); o.start(t); o.stop(t + .42); },
    get lag() { return ctx.outputLatency || (ctx.baseLatency || 0) + .015; } // 排好的時間到耳朵聽到，差幾秒
  };
})();
