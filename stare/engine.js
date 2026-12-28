// 眼神判斷：臉部特徵 → 螢幕位置（0～1），再歸到最近的區域。不碰畫面，可單獨測試
(function (root) {
  // 每項特徵的固定尺度：頭沒動時的微小抖動才不會被放大
  const SCALE = [.05, .04, .08, .3, .3, .06, .05, .08, .08, .08], N = SCALE.length;
  const median = a => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

  // lm：478 個臉部點；bs：{名稱: 分數}；w, h：影像像素
  function features(lm, bs, w, h) {
    const p = i => ({ x: lm[i].x * w, y: lm[i].y * h });
    const eye = (a, b, up, lo, iris) => {
      a = p(a); b = p(b); up = p(up); lo = p(lo); iris = p(iris);
      const d = Math.hypot(b.x - a.x, b.y - a.y), ex = (b.x - a.x) / d, ey = (b.y - a.y) / d;
      const dx = iris.x - (a.x + b.x) / 2, dy = iris.y - (a.y + b.y) / 2;
      return [(dx * ex + dy * ey) / d, (dy * ex - dx * ey) / d, Math.hypot(up.x - lo.x, up.y - lo.y) / d];
    };
    const r = eye(33, 133, 159, 145, 468), l = eye(362, 263, 386, 374, 473), g = k => bs[k] || 0;
    const nose = p(1), chin = p(152), c1 = p(234), c2 = p(454), o1 = p(33), o2 = p(263);
    const ex = (o1.x + o2.x) / 2, ey = (o1.y + o2.y) / 2, fx = c2.x - c1.x, fy = c2.y - c1.y, fw = Math.hypot(fx, fy);
    const cx = chin.x - ex, cy = chin.y - ey;
    return [
      (r[0] + l[0]) / 2, (r[1] + l[1]) / 2, (r[2] + l[2]) / 2,
      (g('eyeLookOutLeft') + g('eyeLookInRight') - g('eyeLookInLeft') - g('eyeLookOutRight')) / 2,
      (g('eyeLookUpLeft') + g('eyeLookUpRight') - g('eyeLookDownLeft') - g('eyeLookDownRight')) / 2,
      ((nose.x - c1.x) * fx + (nose.y - c1.y) * fy) / (fw * fw) - .5,
      ((nose.x - ex) * cx + (nose.y - ey) * cy) / (cx * cx + cy * cy),
      nose.x / w, nose.y / h, fw / w
    ];
  }

  function solve(A, B) { // 高斯消去，B 有多欄
    const n = A.length, M = A.map((r, i) => [...r, ...B[i]]);
    for (let c = 0; c < n; c++) {
      let k = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[k][c])) k = r;
      [M[c], M[k]] = [M[k], M[c]];
      for (let r = 0; r < n; r++) if (r !== c) { const f = M[r][c] / M[c][c]; for (let j = c; j < M[r].length; j++) M[r][j] -= f * M[c][j]; }
    }
    return M.map((r, i) => r.slice(n).map(v => v / r[i]));
  }

  // dots：[{x, y, f: [特徵, …]}]。先去掉眨眼的影格，每個點權重相同
  function fit(dots) {
    const rows = [];
    for (const d of dots) {
      const lid = median(d.f.map(f => f[2])), ok = d.f.filter(f => Math.abs(f[2] - lid) < .08);
      for (const f of ok) rows.push({ f, y: [d.x, d.y], w: 1 / ok.length / dots.length });
    }
    const mean = SCALE.map((_, i) => rows.reduce((s, r) => s + r.w * r.f[i], 0));
    const my = [0, 1].map(i => rows.reduce((s, r) => s + r.w * r.y[i], 0));
    const A = SCALE.map((_, i) => SCALE.map((_, j) => i === j ? .02 : 0)), B = SCALE.map(() => [0, 0]);
    for (const r of rows) {
      const z = r.f.map((v, i) => (v - mean[i]) / SCALE[i]);
      for (let i = 0; i < N; i++) {
        for (let j = 0; j < N; j++) A[i][j] += r.w * z[i] * z[j];
        for (let k = 0; k < 2; k++) B[i][k] += r.w * z[i] * (r.y[k] - my[k]);
      }
    }
    return { mean, my, W: solve(A, B) };
  }
  const predict = (m, f) => m.my.map((b, k) => b + f.reduce((s, v, i) => s + (v - m.mean[i]) / SCALE[i] * m.W[i][k], 0));

  // 取最近幾格的中位數，去掉抖動和眨眼
  function smoother(n = 5) {
    const q = [];
    return p => { q.push(p); if (q.length > n) q.shift(); return [median(q.map(a => a[0])), median(q.map(a => a[1]))]; };
  }

  // spots：{區域: [x, y]}；ratio：螢幕高 / 寬
  function nearest(spots, p, ratio) {
    let best, bd = Infinity;
    for (const k in spots) { const d = Math.hypot(p[0] - spots[k][0], (p[1] - spots[k][1]) * ratio); if (d < bd) { bd = d; best = k; } }
    return best;
  }

  // log：[{want, got}]，區域為 corner / face / body。兩邊各自的正確率取平均，瞎猜是 0.5
  function score(log) {
    const rate = (a, ok) => a.length ? a.filter(ok).length / a.length : 0;
    const of = k => log.filter(l => l.want === k), pic = log.filter(l => l.want !== 'corner');
    const inPic = k => of(k).filter(l => l.got !== 'corner');
    return {
      away: (rate(of('corner'), l => l.got === 'corner') + rate(pic, l => l.got !== 'corner')) / 2,
      part: (rate(inPic('face'), l => l.got === 'face') + rate(inPic('body'), l => l.got === 'body')) / 2
    };
  }

  function shuffle(a) { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  // 每區 n 次，同一區不連續出現
  function trials(keys, n) {
    for (;;) { const t = shuffle(keys.flatMap(k => Array(n).fill(k))); if (t.every((k, i) => k !== t[i - 1])) return t; }
  }

  const api = { features, fit, predict, smoother, nearest, score, shuffle, trials, median };
  if (typeof module !== 'undefined') module.exports = api; else root.Gaze = api;
})(this);
