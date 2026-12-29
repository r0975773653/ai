// 規則與資料，純邏輯，可用 node 測。曲子只收著作權已過期的老歌；流行歌不放旋律和歌詞，只放 YouTube 影片編號
(function (root) {
  // 簡譜：, 低八度 ' 高八度；_ 半拍 . 一拍半 - 每個多一拍；0 休止。ch 是每小節的和弦根音，a/b 表示小節中間換
  const TUNES = [
    { id: 'newyear', t: '新年好', key: 65, bpm: 104, bar: 3, m: '1_ 1_ 1 5,|3_ 3_ 3 1|1_ 3_ 5 5|4_ 3_ 2-|2_ 3_ 4 4|3_ 2_ 3 1|1_ 3_ 2 5,|7,_ 2_ 1-', ch: '1 1 1 5 5 1 5 5/1' },
    { id: 'jasmine', t: '茉莉花', key: 63, bpm: 92, bar: 4, m: "3 3_ 5_ 6_ 1'_ 1'_ 6_|5 5_ 6_ 5-|3 3_ 5_ 6_ 1'_ 1'_ 6_|5 5_ 6_ 5-|5 5 5 3_ 5_|6 6 5-|3 2_ 3_ 5 3_ 2_|1 1_ 2_ 1-|3_ 2_ 1_ 3_ 2. 3_|5 6_ 1'_ 5-|2 3_ 5_ 2_ 3_ 1_ 6,_|5,- 6, 1|2. 3_ 1_ 2_ 1_ 6,_|5,---", ch: '1 1 1 1 1 4/1 1 1 1/5 1 5/6 1/4 5/6 1' },
    { id: 'farewell', t: '送別', key: 62, bpm: 92, bar: 4, m: "5 3_ 5_ 1'-|6 1' 5-|5 1_ 2_ 3 2_ 1_|2---|5 3_ 5_ 1'. 7_|6 1' 5-|5 2_ 3_ 4. 7,_|1---|6 1' 1'-|7 6_ 7_ 1'-|6_ 7_ 1'_ 6_ 6_ 5_ 3_ 1_|2---|5 3_ 5_ 1'. 7_|6 1' 5-|5 2_ 3_ 4. 7,_|1---", ch: '1 4/1 1 5 1 4/1 5 1 4 5/1 4/1 5 1 4/1 5 1' },
    { id: 'kangding', t: '康定情歌', key: 62, bpm: 108, bar: 4, m: '3 5 6 6_ 5_|6. 3_ 2-|3 5 6 6_ 5_|6 3--|3 5 6 6_ 5_|6. 3_ 2-|5 3 2_ 3_ 2_ 1_|2 6,--|6 2--|5 3--|2_ 1_ 6,--|5 3 2_ 3_ 2_ 1_|2 6,--', ch: '6 2 6 6 6 2 1 6 2 1 6 1 6' },
    { id: 'tigers', t: '兩隻老虎', key: 65, bpm: 112, bar: 4, m: '1 2 3 1|1 2 3 1|3 4 5-|3 4 5-|5_ 6_ 5_ 4_ 3 1|5_ 6_ 5_ 4_ 3 1|1 5, 1-|1 5, 1-', ch: '1 1 1 1 1 1 1 1' },
    { id: 'birthday', t: '生日快樂', key: 65, bpm: 100, bar: 3, m: '0- 5,_ 5,_|6, 5, 1|7,- 5,_ 5,_|6, 5, 2|1- 5,_ 5,_|5 3 1|7, 6, 4_ 4_|3 1 2|1--', ch: '1 1 5 5 1 1 4 1 1' }
  ];
  const POP = [
    { id: 'kiss', t: '告白氣球', a: '周杰倫', v: ['cSqlwNjq77c', 'bu7nU9Mhpyo'] },
    { id: 'sunset', t: '日不落', a: '蔡依林', v: ['oydy3YHzeLM', 'ViTyw_t-lSU'] },
    { id: 'loveu', t: '愛你', a: '王心凌', v: ['2podd1OfLtA', 'LI1Kc6TpM-0', 'is3YqAiIeLc'] }
  ];
  const DEG = [0, 0, 2, 4, 5, 7, 9, 11];

  // 展開成黑塊 [{ b: 第幾拍, len, n: [音高…] }]。長音中間每拍補一塊伴奏，手才不會停下來
  function chart(s) {
    const bars = s.m.split('|'), ch = s.ch.split(' '), out = []; let b = 0;
    if (bars.length !== ch.length) throw new Error(s.t + ' 和弦數不對');
    const root = at => { const i = Math.floor(at / s.bar), c = ch[i].split('/'); return +(c[1] && at - i * s.bar >= Math.floor(s.bar / 2) ? c[1] : c[0]); };
    const chord = at => { const r = root(at); return [0, 2, 4].map(k => { const d = r - 1 + k; return s.key - 12 + DEG[d % 7 + 1] + 12 * Math.floor(d / 7) - (r > 4 ? 12 : 0); }); };
    bars.forEach((bar, i) => {
      for (const tk of bar.trim().split(/\s+/)) {
        const [, d, oct, len] = /^([0-7])([,']*)([_.]|-*)$/.exec(tk), n = len === '_' ? .5 : len === '.' ? 1.5 : 1 + len.length;
        if (+d) {
          const p = s.key + DEG[+d] + [...oct].reduce((a, c) => a + (c === ',' ? -12 : 12), 0), strong = b % s.bar === 0 || s.bar === 4 && b % 2 === 0;
          out.push({ b, len: Math.min(n, 1), n: strong ? [p, chord(b)[0], chord(b)[2]] : [p] });
          for (let k = 1; k < n - .5; k++) out.push({ b: b + k, len: 1, soft: 1, n: k % 2 ? chord(b + k).slice(1) : [chord(b + k)[0], chord(b + k)[2]] });
        }
        b += n;
      }
      if (b !== (i + 1) * s.bar) throw new Error(s.t + ' 第 ' + (i + 1) + ' 小節拍數不對');
    });
    const first = out[0].b; out.forEach(x => x.b -= first); return { notes: out, beats: b };
  }
  // 相鄰兩塊不同欄
  const lane = (last, rnd = Math.random) => last < 0 ? Math.floor(rnd() * 4) : (last + 1 + Math.floor(rnd() * 3)) % 4;

  // 影片時鐘：YouTube 每隔一小段才回報一次秒數，而且只會晚到、不會早到，所以取最近幾秒內最領先的一次
  class Clock {
    constructor() { this.reset(); }
    reset() { this.a = []; this.last = null; this.off = null; }
    see(v, now) { // v：影片秒數，now：這台裝置的秒數
      if (v === this.last) return; this.last = v; const o = v - now;
      if (this.off != null && Math.abs(o - this.off) > .6) { this.a = []; this.off = null; } // 跳段或卡住
      this.a.push([now, o]); while (this.a[0][0] < now - 5) this.a.shift();
      const m = Math.max(...this.a.map(x => x[1])); this.off = this.off == null || this.a.length < 6 ? m : this.off + (m - this.off) * .2;
    }
    ready() { return this.a.length >= 6; }
    at(now) { return now + this.off; }
  }

  // 拍子：玩家跟著音樂點，用最小平方法求每拍長度 p 和起點 o。手的習慣、藍牙和螢幕的延遲都一起算進 o，所以自動抵消
  class Grid {
    constructor(saved) { this.x = []; if (saved) { this.p = saved.p; this.o = saved.o; } this.seed = saved || null; }
    tap(t) { // 還沒對上：自己判斷是第幾拍
      const last = this.x[this.x.length - 1]; if (last && t - last[1] < .2) return;
      if (last && t - last[1] > 3) this.x = [];
      this.x.push([0, t]); if (this.x.length > 32) this.x.shift(); if (this.x.length < 4) return;
      const d = this.x.slice(1).map((v, i) => v[1] - this.x[i][1]).sort((a, b) => a - b), m = d[d.length >> 1];
      let k = 0; this.x.forEach((v, i) => { if (i) k += Math.max(1, Math.round((v[1] - this.x[i - 1][1]) / m)); v[0] = k; }); this.fit();
    }
    hit(i, t) { this.x.push([i, t]); if (this.x.length > 96) this.x.shift(); if (this.x.length >= 12) this.fit(); }
    fit() {
      const n = this.x.length, mx = this.x.reduce((a, v) => a + v[0], 0) / n, my = this.x.reduce((a, v) => a + v[1], 0) / n;
      let u = 0, w = 0; for (const [i, t] of this.x) { u += (i - mx) * (t - my); w += (i - mx) ** 2; } if (!w) return;
      this.p = u / w; this.o = my - this.p * mx; this.sd = Math.sqrt(this.x.reduce((a, [i, t]) => a + (t - this.o - this.p * i) ** 2, 0) / n);
    }
    locked() { return this.x.length >= 16 && this.sd < .055; }
    time(i) { return this.o + this.p * i; }
  }
  root.Piano = { TUNES, POP, chart, lane, Clock, Grid };
  if (typeof module !== 'undefined') module.exports = root.Piano;
})(typeof window === 'undefined' ? globalThis : window);
