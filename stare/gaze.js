// 眼神判斷：臉部特徵 → 有沒有盯著角落的數字。不碰畫面，可單獨測試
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

  // dots：[{x, y, f: [特徵, …]}]，x、y 是要學的值。先去掉眨眼的影格，每個點權重相同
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

  // 只分兩邊：1 是角落的數字，0 是圖片。直接學「差在哪」，和這件事無關的漂移自然不算
  const learn = dots => fit(dots.map(d => ({ x: d.on, y: 0, f: d.f })));
  const side = (m, f) => predict(m, f)[0];
  // 校正準不準：輪流拿掉一個點，用其他點去猜它，回傳猜對的比例
  const check = dots => dots.filter((d, i) => { const m = learn(dots.filter((_, j) => j !== i)); return (median(d.f.map(f => side(m, f))) > .5 ? 1 : 0) === d.on; }).length / dots.length;

  // 判斷有沒有盯著。倒數時大家本來就看著數字，拿來歸零；盯著的時候再慢慢修正漂移
  const GRACE = 250, MAX = .35, lim = x => Math.max(-MAX, Math.min(MAX, x));
  class Judge {
    constructor(m) { this.m = m; this.q = []; this.ref = []; this.off = 0; this.bad = 0; }
    center(f) { this.ref.push(side(this.m, f)); }
    start() { if (this.ref.length > 4) this.off = lim(1 - median(this.ref)); }
    step(f, dt) { // f 是 null 代表看不到臉；回傳是否盯著
      if (f) {
        this.q.push(side(this.m, f)); if (this.q.length > 5) this.q.shift(); const v = median(this.q) + this.off;
        if (v > .6) this.off = lim(this.off + (1 - v) * Math.min(1, dt / 4000));
        this.bad = v < (this.bad ? .55 : .45) ? this.bad + dt : 0;
      } else this.bad += dt;
      return this.bad < GRACE;
    }
  }

  const api = { features, fit, predict, learn, side, check, Judge, median };
  if (typeof module !== 'undefined') module.exports = api; else root.Gaze = api;
})(this);
