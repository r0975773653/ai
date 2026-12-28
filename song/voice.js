// 唱功：把唱的人和剛播出的原唱（同一支麥克風錄到的）逐段比對。評音準走向和節奏，不評音色
(function (root) {
  const SR = 16000, N = 2048, HOP = 640, F0 = 82, BINS = 60; // 40 毫秒一格；從 E2 起五個八度，每半音一格
  const cos = new Float32Array(N / 2), sin = new Float32Array(N / 2), win = new Float32Array(N);
  for (let i = 0; i < N / 2; i++) { cos[i] = Math.cos(2 * Math.PI * i / N); sin[i] = Math.sin(2 * Math.PI * i / N); }
  for (let i = 0; i < N; i++) win[i] = .5 - .5 * Math.cos(2 * Math.PI * i / N);
  function spectrum(x, at) {
    const re = new Float32Array(N), im = new Float32Array(N);
    for (let i = 0, j = 0; i < N; i++) { re[j] = (x[at + i] || 0) * win[i]; let b = N >> 1; while (j & b) { j ^= b; b >>= 1; } j |= b; }
    for (let s = 2; s <= N; s <<= 1) { const h = s >> 1, st = N / s; for (let i = 0; i < N; i += s) for (let k = 0; k < h; k++) { const c = cos[k * st], d = sin[k * st], a = i + k, b = a + h, r = re[b] * c + im[b] * d, q = im[b] * c - re[b] * d; re[b] = re[a] - r; im[b] = im[a] - q; re[a] += r; im[a] += q; } }
    const m = new Float32Array(N / 2); for (let i = 0; i < N / 2; i++) m[i] = Math.sqrt(Math.hypot(re[i], im[i])); return m;
  }
  // 每一格算出「哪個音高最像有人在唱」：把基音和泛音的能量加起來
  function frames(x) {
    const out = [];
    for (let at = 0; at + N <= x.length; at += HOP) {
      const m = spectrum(x, at), s = new Float32Array(BINS); let e = 0; for (let i = at; i < at + N; i++) e += x[i] * x[i];
      for (let b = 0; b < BINS; b++) { const f = F0 * 2 ** (b / 12); let v = 0; for (let h = 1; h <= 6; h++) { const p = f * h * N / SR, i = Math.round(p); if (i + 1 < m.length) v += Math.max(m[i - 1] * .7, m[i], m[i + 1] * .7) * .8 ** (h - 1); } s[b] = v; }
      out.push({ e: Math.sqrt(e / N), s });
    }
    return out;
  }
  const chroma = s => { const c = new Float32Array(12); for (let b = 0; b < BINS; b++) c[b % 12] = Math.max(c[b % 12], s[b]); const lo = Math.min(...c), hi = Math.max(...c); return c.map(v => ((v - lo) / (hi - lo || 1)) ** 2); };
  // 去掉前後空白，留下有聲音的一段
  function trim(f) { const e = f.map(x => x.e).sort((a, b) => a - b), top = e[Math.floor(e.length * .95)] || 0, th = Math.max(.004, top * .16); let a = f.findIndex(x => x.e > th), b = f.length; while (b > a && f[b - 1].e <= th) b--; return a < 0 ? [] : f.slice(a, b).map(x => ({ c: chroma(x.s), on: x.e > th })); }
  // 每一格取最強的音級；唱的人只看這條旋律線
  const top = c => { let k = 0; for (let i = 1; i < 12; i++) if (c[i] > c[k]) k = i; return k; };
  function align(P, O, shift) { // 時間可以快慢，音可以整首升降，算沿路平均有多合
    const n = P.length, m = O.length, w = Math.max(6, Math.round(m * .22)); let prev = null, best = -1;
    const S = new Float32Array(m), C = new Float32Array(m), S0 = new Float32Array(m), C0 = new Float32Array(m);
    for (let i = 0; i < n; i++) {
      const mid = i / n * m; for (let j = 0; j < m; j++) {
        if (Math.abs(j - mid) > w) { S[j] = -1e9; C[j] = 1; continue; }
        let s = i || j ? -1e9 : 0, c = 0; const v = O[j][(P[i] + shift) % 12];
        if (i) for (const [k, g] of [[j - 1, 0], [j, .02], [j - 2, .02]]) if (k >= 0 && S0[k] - g > s) { s = S0[k] - g; c = C0[k]; }
        if (!i && j <= w) { s = 0; c = 0; }
        S[j] = s + v; C[j] = c + 1;
      }
      S0.set(S); C0.set(C);
    }
    for (let j = Math.max(0, m - w); j < m; j++) best = Math.max(best, S0[j] / C0[j]); return best;
  }
  function compare(sung, orig, secs) {
    if (!sung || !orig) return null;
    const a = trim(frames(sung)), b = trim(frames(orig)); if (a.length < 12 || b.length < 12) return null;
    const P = a.filter(x => x.on).map(x => top(x.c)), O = b.map(x => x.c); let best = -1, flat = 0;
    for (let k = 0; k < 12; k++) { best = Math.max(best, align(P, O, k)); let v = 0; for (const c of O) v += c[k]; flat = Math.max(flat, (align(P.map(() => 0), O, k) + v / O.length) / 2); } // flat：從頭到尾只唱一個音能拿到的分數，當作零分線
    const same = Math.max(...P.reduce((h, k) => (h[k]++, h), Array(12).fill(0))) / P.length, move = Math.max(0, Math.min(1, (.95 - same) / .35)); // 幾乎只唱同一個音，不算唱對旋律
    const pitch = Math.max(0, Math.min(1, (best - flat) / (1 - flat) * 1.15)) * move, r = Math.abs(Math.log2(a.length / Math.min(b.length, secs ? secs * 25 : 1e9))), beat = Math.max(0, 1 - Math.max(0, r - .22) * 1.5);
    return { pitch: Math.round(pitch * 100), beat: Math.round(beat * 100), score: Math.round((pitch * .75 + beat * .25 * Math.min(1, pitch * 2.5)) * 100) };
  }
  const api = { compare, frames, trim, top };
  if (typeof module !== 'undefined') module.exports = api; else root.Voice = api;
})(this);
