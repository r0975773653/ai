// 遊戲規則：選句、判定、搶答、計分（只在主持人的裝置上執行，沒有畫面、沒有網路）
(function (root) {
  const MAX = 30, ONLINE = 20000, BUZZ = 25000, SING = 45000, WIN = 600, GRACE = 2000, BONUS = .5; // 唱功滿分多得這首歌的一半
  const clean = (s, n) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n);

  /* ---------- 歌詞 ---------- */
  // 同音或通用的寫法視為相同，其餘要一字不差
  const SAME = {}; for (const g of ['你妳您', '他她它牠祂', '里裡裏', '着著', '台臺', '為爲', '麼麽嘛嗎', '什甚', '喔哦噢歐', '啊阿呀', '喲唷', '的得地', '那哪', '做作', '分份', '像象', '只祇衹', '才纔', '線綫', '吧叭', '啦拉', '佔占', '床牀', '群羣', '峰峯', '嘆歎', '癒愈', '迴回', '週周', '淒凄']) for (const c of g) SAME[c] = g[0];
  const norm = s => [...String(s || '').normalize('NFKC').toLowerCase()].filter(c => /[\p{L}\p{N}]/u.test(c)).map(c => SAME[c] || c).join('');
  const SIMP = /[们这说爱来时会过还没对开问见让长东车门书学觉话谁给记忆梦难风飞乐听种样从个儿头发无为与岁岛伤泪离别热边远进轻恋惯总现实业声对单双结缘红绿灯旧间关闭阳阴云雾鸟鱼马龙凤齐刚刘张陈让话语词谢变]/g;
  const JUNK = /[:：]|作詞|作曲|編曲|製作|混音|監製|演唱|未經|OP|SP/i, LIVE = /live|現場|现场|演唱會|dj|remix|伴奏|cover|翻唱|karaoke|instrumental/i;
  function parse(lrc) {
    const out = [];
    for (const l of String(lrc).split(/\r?\n/)) { const m = l.match(/^((?:\[\d+:\d+(?:[.:]\d+)?\])+)(.*)$/); if (m) for (const s of m[1].matchAll(/\[(\d+):(\d+(?:[.:]\d+)?)\]/g)) out.push({ t: s[1] * 60 + parseFloat(s[2].replace(':', '.')), x: clean(m[2], 60) }); }
    return out.sort((a, b) => a.t - b.t);
  }
  const traditional = r => { const s = r.syncedLyrics; return (s.match(SIMP) || []).filter(c => !'云种为与别泪恋岁'.includes(c)).length < 8; };
  // trad 是簡轉繁的函式；有它就把簡體歌詞轉成繁體來用，沒有就不採用
  const usable = (rows, song, trad) => (Array.isArray(rows) ? rows : []).filter(r => r && r.syncedLyrics && !LIVE.test(r.trackName + ' ' + (r.albumName || '')) && song.k.some(k => (r.artistName + (trad ? trad(String(r.artistName)) : '')).toLowerCase().includes(k.toLowerCase())))
    .map(r => traditional(r) ? r : trad ? { ...r, syncedLyrics: trad(r.syncedLyrics) } : null).filter(Boolean);
  // 比賽範圍：年代、歌手類型、指定歌手都可複選，空的代表不限；指定了歌手就只看歌手
  const decade = y => y < 1990 ? 1980 : Math.floor(y / 10) * 10;
  const range = (songs, { y = [], g = [], a = [] } = {}) => songs.filter(s => (!y.length || y.includes(decade(s.y))) && (a.length ? a.includes(s.a) : !g.length || g.includes(s.g)));
  // 從長度和影片相同的歌詞裡挑一句。多份歌詞都有、時間也一致的句子才可信；重複出現的多半是副歌，比較好猜
  function pick(rows, dur, used, rnd = Math.random) {
    const all = rows.map(r => ({ d: r.duration, l: parse(r.syncedLyrics) })), near = all.filter(r => Math.abs(r.d - dur) <= 2).sort((a, b) => Math.abs(a.d - dur) - Math.abs(b.d - dur));
    let best = [];
    for (const r of near) {
      const L = r.l.filter(x => x.x), ks = L.map(x => norm(x.x)), c = [];
      L.forEach((x, i) => {
        const k = ks[i], lead = L.slice(Math.max(0, i - 3), i), nx = L[i + 1];
        if (i < 4 || x.t < 15 || x.t > dur - 8 || !/^[\p{Script=Han}\s，。！？、,.!?…]+$/u.test(x.x) || k.length < 5 || k.length > 14 || JUNK.test(x.x)) return;
        if (lead.length < 3 || lead.some((p, j) => JUNK.test(p.x) || norm(p.x).includes(k) || (lead[j + 1] || x).t - p.t > 10) || x.t - lead[2].t < 1.2 || (nx && nx.t - x.t < 1.5)) return;
        const text = all.filter(o => o.l.some(y => norm(y.x) === k)).length, time = near.filter(o => o.l.some(y => norm(y.x) === k && Math.abs(y.t - x.t) < .7)).length;
        const rep = ks.filter(y => y === k).length;
        c.push({ key: k, at: lead[0].t, stop: x.t, end: nx ? Math.min(nx.t, x.t + 9) : x.t + 7, lead: lead.map(p => ({ t: p.t, x: p.x })), ans: x.x.replace(/[，。！？、,.!?…]+$/, ''), trust: (time > 1 ? 2 : 0) + (text > 1 ? 1 : 0), w: rep > 1 ? 3 : 1 });
      });
      if (!c.length) continue;
      const top = Math.max(...c.map(x => x.trust), ...best.map(x => x.trust));
      best = [...best, ...c].filter(x => x.trust === top);
      if (top === 3) break;
    }
    const fresh = best.filter(x => !used.includes(x.key)); if (fresh.length) best = fresh;
    if (!best.length) return null;
    let n = rnd() * best.reduce((a, x) => a + x.w, 0); return best.find(x => (n -= x.w) < 0) || best[best.length - 1];
  }

  /* ---------- 比賽 ---------- */
  class Engine {
    constructor(saved, cfg) { this.s = saved || { phase: 'lobby', g: 1, cfg, players: [], kicked: [], i: -1, k: 0, q: null, line: 0, tried: [], tries: [], bz: {}, bzAt: 0, end: 0, turn: null, win: null, orig: 0, sk: null, log: [], used: [] }; }
    find(id) { return this.s.players.find(p => p.id === id); }
    on(p, now) { return now - p.seen < ONLINE; }
    worth() { return Math.round(100 * (this.s.i + 1) / this.s.cfg.n); } // 單位：萬。最後一首 100 萬
    nick(want, me) { let n = want; for (let k = 2; this.s.players.some(x => x !== me && x.name === n); k++) n = want.slice(0, 8) + k; return n; }
    // 玩家每次都送「目前的完整狀態」，重複收到也不會出錯。回傳是否需要廣播
    recv(m, now) {
      const s = this.s; if (!m || typeof m.id !== 'string' || !/^[a-z0-9]{6,20}$/.test(m.id) || s.kicked.includes(m.id)) return false;
      const role = clean(m.role, 10), want = clean(m.name, 10) || role; let p = this.find(m.id), ch = false;
      if (!p) {
        if (!role) return false;
        const same = s.players.find(x => x.role === role);
        if (same && this.on(same, now)) return false; // 這個角色已經在場上
        if (same) { this.rekey(same, m.id); p = same; } // 換裝置回來，接續原本的分數
        else { if (s.players.length >= MAX) return false; p = { id: m.id, role, want, name: this.nick(want), score: 0, right: 0, n: 0, seen: now }; s.players.push(p); }
        ch = true;
      }
      if (!this.on(p, now)) ch = true;
      p.seen = now;
      if (s.phase === 'lobby') {
        if (role && role !== p.role && !s.players.some(x => x.role === role)) { p.role = role; ch = true; }
        if (want && want !== p.want) { p.want = want; p.name = this.nick(want, p); ch = true; }
      }
      const ok = x => x && x.g === s.g && x.i === s.i && x.k === s.k;
      if (s.phase === 'buzz' && ok(m.bz) && !s.tried.includes(p.id) && !(p.id in s.bz)) {
        const host = now - (s.end - BUZZ); // 用手機量的反應時間（網路慢不吃虧），但最多只比主持人量到的快 1.5 秒
        s.bz[p.id] = Math.max(0, host - 1500, Math.min(host, Number.isFinite(m.bz.ms) ? m.bz.ms : host)); if (!s.bzAt) s.bzAt = now;
      }
      if (s.phase === 'sing' && s.turn.id === p.id) {
        if (ok(m.an)) return this.judge(m.an.x, now);
        if (ok(m.lv)) {
          const x = clean(m.lv.x, 40), b = m.lv.b ? 1 : 0; if (x !== s.turn.x || b !== s.turn.b) { s.turn.x = x; s.turn.b = b; ch = true; }
          if (b && s.end < now + 28000) { s.end = Math.min(s.turn.at + 180000, now + 30000); ch = true; } // 辨識中不扣時間，留 30 秒改字
        }
      }
      if (s.phase === 'r' && s.win === p.id && ok(m.sk) && !(s.sk && s.sk.st !== 'wait')) { // 唱功：贏的人自己的裝置比對原唱後回報
        const n = v => Math.max(0, Math.min(100, Math.round(+v) || 0)), st = ['wait', 'miss', 'ok'].includes(m.sk.st) ? m.sk.st : 'miss';
        if (!s.sk || s.sk.st !== st) { s.sk = { st }; if (st === 'ok') { Object.assign(s.sk, { score: n(m.sk.score), pitch: n(m.sk.pitch), beat: n(m.sk.beat) }); p.score += s.sk.add = Math.round(this.worth() * BONUS * s.sk.score / 100); } ch = true; }
      }
      return ch;
    }
    sound(n) { const s = this.s; if (s.phase !== 'r' || s.orig === n) return false; s.orig = n; return true; } // 公布時原唱：1 播放中、2 播完
    rekey(p, id) {
      const s = this.s, o = p.id; p.id = id; s.tried = s.tried.map(x => x === o ? id : x); s.tries.forEach(t => { if (t.id === o) t.id = id; });
      if (s.turn && s.turn.id === o) s.turn.id = id; if (s.win === o) s.win = id; if (o in s.bz) { s.bz[id] = s.bz[o]; delete s.bz[o]; }
    }
    kick(id) { const s = this.s; if (s.phase !== 'lobby') return; s.players = s.players.filter(p => p.id !== id); s.kicked.push(id); }
    start() { const s = this.s; if (s.phase !== 'lobby' || !s.players.length) return false; s.i = -1; s.log = []; return this.next(); }
    next() {
      const s = this.s; if (s.phase !== 'lobby' && s.phase !== 'r') return false;
      if (s.i + 1 >= s.cfg.n) { s.phase = 'end'; return true; }
      s.i++; return this.reload();
    }
    reload() { const s = this.s; Object.assign(s, { phase: 'load', q: null, line: 0, tried: [], tries: [], bz: {}, bzAt: 0, turn: null, win: null, orig: 0, sk: null }); s.k++; return true; }
    play(q) { const s = this.s; if (s.phase !== 'load') return false; s.q = q; s.line = 0; s.phase = 'play'; s.used.push(q.key); return true; }
    step(n) { const s = this.s; if (s.phase !== 'play' || s.line === n) return false; s.line = n; return true; }
    open(now) { const s = this.s; if (s.phase !== 'play' && s.phase !== 'sing') return false; s.line = s.q.lead.length - 1; s.phase = 'buzz'; s.k++; s.bz = {}; s.bzAt = 0; s.turn = null; s.end = now + BUZZ; return true; }
    judge(x, now) {
      const s = this.s, p = this.find(s.turn.id), t = clean(x, 40), ok = !!t && norm(t) === norm(s.q.ans);
      s.tried.push(p.id); s.tries.push({ id: p.id, name: p.name, x: t, ok }); p.n++;
      if (ok) { this.give(p); s.phase = 'r'; this.done(); return true; }
      return s.players.some(o => this.on(o, now) && !s.tried.includes(o.id)) ? this.open(now) : this.reveal(); // 剩下的人再搶
    }
    give(p) { const s = this.s; s.win = p.id; p.score += this.worth(); p.right++; }
    done() { const s = this.s, w = this.find(s.win); s.turn = null; s.log[s.i] = { t: s.q.t, a: s.q.a, w: w ? w.name : '' }; }
    award(n) { const s = this.s, t = s.tries[n], p = t && this.find(t.id); if (s.phase !== 'r' || s.win || !p) return false; t.ok = true; this.give(p); this.done(); return true; }
    reveal() { const s = this.s; if (s.phase !== 'buzz' && s.phase !== 'sing') return false; s.phase = 'r'; this.done(); return true; }
    tick(now) {
      const s = this.s, left = () => s.players.some(p => this.on(p, now) && !s.tried.includes(p.id));
      if (s.phase === 'sing') {
        if (now > s.end + GRACE) return this.judge(s.turn.x, now); // 時間到就用已經唱出來的字判定
      }
      if (s.phase === 'buzz') {
        if (s.bzAt && now > s.bzAt + WIN) { const id = Object.keys(s.bz).sort((a, b) => s.bz[a] - s.bz[b])[0]; s.phase = 'sing'; s.turn = { id, x: '', b: 0, at: now }; s.end = now + SING; return true; }
        if (!s.bzAt && (now > s.end || !left())) return this.reveal();
      }
      return false;
    }
    finish() { const s = this.s; if (s.phase !== 'lobby') s.phase = 'end'; return true; }
    again() { const s = this.s; s.g++; Object.assign(s, { phase: 'lobby', i: -1, q: null, turn: null, tries: [], tried: [], win: null, log: [], saved: 0 }); s.players.forEach(p => { p.score = p.right = p.n = 0; }); return true; }
    view(now) { // 廣播給所有人的內容。公布前不含答案，只有字數
      const s = this.s, q = s.q, r = s.phase === 'r';
      return { phase: s.phase, g: s.g, i: s.i, k: s.k, n: s.cfg.n, worth: this.worth(), kicked: s.kicked,
        players: s.players.map(p => ({ id: p.id, name: p.name, role: p.role, score: p.score, right: p.right, n: p.n, on: this.on(p, now) ? 1 : 0 })),
        q: q && s.phase !== 'end' ? { t: q.t, a: q.a, lead: q.lead.slice(0, s.line + 1).map(l => l.x), len: q.ans.replace(/[^\s]/g, '□'), ans: r ? q.ans : '' } : null,
        left: s.phase === 'buzz' || s.phase === 'sing' ? Math.max(0, s.end - now) : 0, tried: s.tried, tries: s.tries, turn: s.turn, win: s.win, orig: s.orig, sk: s.sk };
    }
  }
  function stats(games) {
    const m = new Map();
    for (const g of games) for (const p of g.ps) { if (!m.has(p.role)) m.set(p.role, { r: p.role, g: 0, win: 0, right: 0, n: 0 }); const x = m.get(p.role); x.g++; if (p.rk === 1 && p.score) x.win++; x.right += p.right; x.n += p.n; }
    return [...m.values()].sort((a, b) => b.win - a.win || b.right - a.right).slice(0, 60);
  }
  const api = { Engine, norm, parse, usable, range, decade, pick, clean, stats, BUZZ, SING };
  if (typeof module !== 'undefined') module.exports = api; else root.Sing = api;
})(this);
