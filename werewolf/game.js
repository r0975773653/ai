// 狼人殺：規則。手機當主持人；夜裡每個人的畫面都一樣、都要按，看不出誰是誰
(function (root) {
  const { Room, Vote, shuffle } = root.Core || require('../party/core.js');
  const Bot = root.WolfBot || require('./bot.js');
  const MIN = 6, MINUTE = 60000, AWAY = 40000, AGREE = 12000; // AWAY：離線的人等這麼久就跳過；AGREE：狼人意見不合時等這麼久就看票數
  const wolves = n => n <= 8 ? 2 : n <= 11 ? 3 : n <= 15 ? 4 : n <= 19 ? 5 : n <= 24 ? 6 : 7; // 模擬過：好人大約贏一半
  const deck = n => { const a = Array(wolves(n)).fill('wolf').concat('seer', n >= 7 ? 'witch' : [], n >= 9 ? 'hunter' : [], n >= 12 ? 'guard' : []); return a.concat(Array(n - a.length).fill('folk')); };

  class Engine extends Room {
    static bots = true;
    constructor(saved, cfg) { super(saved, cfg); if (!saved) this.reset(); }
    reset() { Object.assign(this.s, { ro: {}, pl: [], out: [], day: 0, ev: [], seen: [], heal: 1, bane: 1, last: '', guess: {}, gun: '', tie: [], left: 0, pk: 0, vote: null, res: null, win: '', add: 0, tr: [], claims: [], spk: [], ...this.dark() }); }
    dark() { return { pick: {}, hit: '', lock: 0, wAt: 0, endAt: 0 }; }
    alive() { return this.s.pl.filter(x => !this.s.out.includes(x)); }
    pack() { return this.alive().filter(x => this.s.ro[x] === 'wolf'); }
    // 這個人今晚做的事：kill、see、heal、guard，其他人都是 guess（猜誰是狼人）
    job(id) {
      const s = this.s, r = s.ro[id];
      if (r === 'seer') return 'see';
      if (r === 'wolf') return s.day > 1 ? 'kill' : 'meet';
      if (s.day > 1 && r === 'guard') return 'guard';
      return s.day > 1 && r === 'witch' && (s.heal || s.bane) ? 'heal' : 'guess';
    }

    act(p, a, now) {
      const s = this.s, id = p.id;
      if (a.type === 'pick' && s.phase === 'night') return this.pick(id, a.to || '', now);
      if (a.type === 'vote' && s.phase === 'vote') return Vote.cast(s.vote, id, a.to);
      if (a.type === 'shoot' && s.phase === 'shoot' && s.gun === id) return (!a.to || this.alive().includes(a.to)) && this.shoot(a.to, now);
      return false;
    }
    // 不能選的原因；畫面也用同一套
    static bad(job, id, to, x) {
      if (!to) return '';
      if (job === 'guard') return to === x.last ? '不能連續兩晚守同一人' : '';
      if (job === 'heal') return x.heal && to === x.hit ? '' : !x.bane ? '毒藥用完了' : to === id ? '不能毒自己' : '';
      return to === id && job !== 'kill' && job !== 'meet' ? '選別人' : '';
    }
    pick(id, to, now) {
      const s = this.s, j = this.job(id), wolf = j === 'kill' || j === 'meet';
      if (!this.alive().includes(id) || (to && !this.alive().includes(to)) || Engine.bad(j, id, to, s)) return false;
      if (s.pick[id] != null && !(j === 'kill' && !s.lock)) return false; // 狼人在談妥之前可以改
      if (j === 'heal' && !s.lock) return false;
      s.pick[id] = to; if (wolf) s.wAt = now;
      if (j === 'see' && to) s.seen.push([to, s.ro[to] === 'wolf' ? 1 : 0, s.day]);
      if (j === 'guess' && to) { const g = s.guess[id] = s.guess[id] || [0, 0]; g[1]++; if (s.ro[to] === 'wolf') g[0]++; }
      return true;
    }
    cmd(c, arg, now) {
      const s = this.s;
      if (c === 'start') return this.start(now);
      if (c === 'dawn' && s.phase === 'night') { if (!s.lock) this.settle(); return this.dawn(now); }
      if (c === 'more' && s.phase === 'day') { s.add += MINUTE; return true; }
      if (c === 'poll' && s.phase === 'day') return this.poll(now);
      if (c === 'open' && s.phase === 'vote') return this.count(now);
      if (c === 'skip' && s.phase === 'shoot') return this.shoot('', now);
      if (c === 'next' && s.phase === 'res') return this.next(now);
      return false;
    }
    /* 電腦玩家，想法在 bot.js */
    wait(p, now) {
      const s = this.s, id = p.id, R = (a, b) => a + Math.random() * (b - a);
      if (s.phase === 'vote') return this.ballot(p, now);
      if (s.phase === 'shoot') return s.gun === id ? 4000 : null;
      if (s.phase !== 'night' || !this.alive().includes(id)) return null;
      const j = this.job(id);
      if (j === 'kill' && !s.lock) { // 先等真人同伴選，他改了就跟著改
        const man = this.pack().filter(x => !this.bot(x) && this.on(this.find(x), now)), t = man.map(x => s.pick[x]).find(Boolean);
        if (s.pick[id] != null) return t && t !== s.pick[id] ? 800 : null;
        return man.length && !man.some(x => s.pick[x] != null) && now - s.at < 30000 ? null : R(1500, 6000);
      }
      return s.pick[id] == null && (j !== 'heal' || s.lock) ? R(3000, 10000) : null;
    }
    move(p) {
      const s = this.s, id = p.id;
      if (s.phase === 'vote') return { type: 'vote', to: Bot.vote(this, id) };
      if (s.phase === 'shoot') return { type: 'shoot', to: Bot.shoot(this, id) };
      const to = Bot.night(this, id); return { type: 'pick', to: Engine.bad(this.job(id), id, to, s) ? '' : to };
    }
    chat(now) { // 白天電腦輪流說話，一天最多六位；平手時只有平手的人說
      const s = this.s; if (now - s.at < 5000 || now < s.quiet || s.spk.length >= 6) return false;
      const a = this.alive().filter(x => this.bot(x) && !s.spk.includes(x) && (!s.pk || s.tie.includes(x))); if (!a.length) return false;
      const id = shuffle(a)[0], [x, ...more] = Bot.speech(this, id); s.spk.push(id);
      return this.speak(id, x, [...more, ...shuffle([...Bot.MORE])], now);
    }
    auto(now) {
      const s = this.s;
      if (s.phase === 'vote') return Vote.done(s.vote) ? this.count(now) : false;
      if (s.phase === 'day') return now >= s.at + this.span() ? this.poll(now) : this.chat(now);
      if (s.phase !== 'night') return false;
      const here = id => s.pick[id] != null || now - s.at < AWAY || this.on(this.find(id), now);
      if (!s.lock) {
        const w = this.pack().filter(here); if (w.some(x => s.pick[x] == null)) return false;
        if (new Set(w.map(x => s.pick[x])).size > 1 && now - s.wAt < AGREE) return false;
        this.settle(); return true;
      }
      if (!this.alive().filter(here).every(x => s.pick[x] != null)) { s.endAt = 0; return false; }
      if (!s.endAt) s.endAt = Math.max(s.at + 12000, now + 2000 + Math.random() * 4000); // 隔幾秒才天亮，看不出最後按的是誰
      return now >= s.endAt ? this.dawn(now) : false;
    }
    settle() { // 狼人的目標：最多票的人，同票抽一個
      const s = this.s, n = {}; s.lock = 1; if (s.day === 1) return;
      for (const x of this.pack()) if (s.pick[x]) n[s.pick[x]] = (n[s.pick[x]] || 0) + 1;
      const top = Math.max(0, ...Object.values(n)); s.hit = shuffle(Object.keys(n).filter(x => n[x] === top))[0] || '';
    }
    span() { const s = this.s; return (s.pk ? MINUTE : s.cfg.min * MINUTE) + s.add; }

    start(now) {
      const s = this.s; if (s.phase !== 'lobby' || s.players.length < MIN) return false; this.hush();
      s.pl = s.players.map(p => p.id); const d = shuffle(deck(s.pl.length)); s.pl.forEach((x, i) => s.ro[x] = d[i]);
      return this.night(now);
    }
    night(now) { const s = this.s; s.day++; s.pk = 0; s.ev = []; s.tie = []; s.res = null; s.spk = []; this.hush(); Object.assign(s, this.dark()); return this.to('night', now); }
    dawn(now) {
      const s = this.s, by = r => this.alive().find(x => s.ro[x] === r), w = by('witch'), g = by('guard');
      let hit = s.hit, bane = '';
      if (w && this.job(w) === 'heal' && s.pick[w]) { if (s.heal && s.pick[w] === s.hit) { s.heal = 0; hit = ''; } else { bane = s.pick[w]; s.bane = 0; } }
      if (g && this.job(g) === 'guard') { s.last = s.pick[g] || ''; if (s.last && s.last === hit) hit = ''; }
      const dead = shuffle([...new Set([hit, bane].filter(Boolean))]);
      s.out.push(...dead); s.ev = dead.map(id => ({ id, how: 'night' }));
      return this.fall(dead.find(x => s.ro[x] === 'hunter' && x !== bane), 'day', now); // 被毒死的獵人不能開槍
    }
    fall(gun, then, now) { // 有人出局之後：獵人開槍、判斷勝負
      const s = this.s; if (gun) { s.gun = gun; s.then = then; return this.to('shoot', now); }
      const w = this.pack().length; s.win = !w ? 'good' : w >= this.alive().length - w ? 'wolf' : '';
      if (s.win && then === 'day') return this.over(now);
      s.add = 0; return this.to(then, now);
    }
    shoot(to, now) {
      const s = this.s; s.gun = ''; if (to) { s.out.push(to); s.ev.push({ id: to, how: 'shot', wolf: s.ro[to] === 'wolf' ? 1 : 0 }); }
      return this.fall('', s.then, now);
    }
    poll(now) {
      const s = this.s, a = this.alive(); if (!s.pk) s.left = a.length >= 10 ? 2 : 1; // 人多時一次多淘汰一位，免得拖太久
      s.vote = Vote.open(s.pk ? [...s.tie] : a, a, s.left); return this.to('vote', now);
    }
    count(now) {
      const s = this.s, r = Vote.result(s.vote);
      s.tie = s.pk ? [] : r.tie; s.left = r.left; s.out.push(...r.out); // 平手再投一次，又平手就沒人出局
      s.ev = r.out.map(id => ({ id, how: 'vote', wolf: s.ro[id] === 'wolf' ? 1 : 0 }));
      for (const x of Vote.count(s.vote)) if (r.out.includes(x.id)) for (const y of x.by) s.tr.push([y, x.id, s.ro[x.id] === 'wolf' ? 1 : 0]); // 公開的投票紀錄，電腦推理用
      s.res = { all: Vote.count(s.vote).filter(x => x.by.length) };
      return this.fall(r.out.find(x => s.ro[x] === 'hunter'), 'res', now);
    }
    again2() { const s = this.s, a = this.alive(); return !s.win && s.tie.filter(x => a.includes(x)).length > s.left; } // 還要為平手的人再投一次
    next(now) {
      const s = this.s; if (s.win) { s.ev = []; return this.over(now); }
      if (!this.again2()) return this.night(now);
      const a = this.alive(); s.tie = s.tie.filter(x => a.includes(x)); s.pk = 1; s.add = 0; s.ev = []; s.spk = []; this.hush(); return this.to('day', now);
    }
    over(now) {
      const s = this.s;
      return this.finish('werewolf', s.pl.map(id => { const w = s.ro[id] === 'wolf'; return { id, w: w === (s.win === 'wolf') ? 1 : 0, k: w ? '狼人' : '好人' }; }), { win: s.win, day: s.day, ro: s.pl.map(id => s.ro[id]) }, now);
    }

    pub(now) {
      const s = this.s, ph = s.phase, v = s.vote, best = ph === 'end' ? Object.entries(s.guess).filter(([x, g]) => g[0] && !this.bot(x)).sort((a, b) => b[1][0] / b[1][1] - a[1][0] / a[1][1] || b[1][0] - a[1][0])[0] : null;
      return { pl: s.pl, out: s.out, day: s.day, ev: s.ev, gun: s.gun, pk: s.pk, tie: s.tie, more: ph === 'res' && this.again2() ? 1 : 0, left: s.left, span: ph === 'day' ? this.span() : 0,
        // 只給人數，不給名字，否則最後完成的人會被看穿
        done: ph === 'night' ? this.alive().filter(x => s.pick[x] != null).length : 0,
        vote: ph === 'vote' ? { c: v.c, v: v.v, n: v.n, done: Object.keys(v.b) } : null, res: ph === 'res' ? s.res : null,
        win: ph === 'res' || ph === 'end' ? s.win : '', ro: ph === 'end' ? s.ro : null, best: best ? { id: best[0], n: best[1] } : null };
    }
    secret(p) {
      const s = this.s, id = p.id, r = s.ro[id]; if (!r || s.phase === 'lobby') return null;
      if (s.out.includes(id) && s.gun !== id) return { r, all: s.ro, picks: s.phase === 'night' ? s.pick : {} }; // 出局的人看得到全部
      const o = { r }, night = s.phase === 'night';
      if (r === 'wolf') o.mates = s.pl.filter(x => x !== id && s.ro[x] === 'wolf');
      if (r === 'seer') o.seen = s.seen;
      if (r === 'witch') { o.heal = s.heal; o.bane = s.bane; }
      if (s.phase === 'vote') o.vote = s.vote.b[id] || '';
      if (night) {
        const j = o.job = this.job(id); o.pick = s.pick[id] ?? null;
        o.open = j === 'kill' ? !s.lock : j === 'heal' ? !!s.lock && o.pick == null : o.pick == null; // 現在能不能選
        if (j === 'kill') { o.hit = s.lock ? s.hit : null; o.picks = Object.fromEntries(o.mates.filter(x => s.pick[x] != null).map(x => [x, s.pick[x]])); }
        if (j === 'heal') { o.ready = s.lock; if (s.lock && s.heal) o.hit = s.hit; } // 解藥用掉後就不知道誰被殺
        if (j === 'guard') o.last = s.last;
      }
      return o;
    }
  }
  const api = { Engine, deck, wolves, MIN };
  if (typeof module !== 'undefined') module.exports = api; else root.Werewolf = api;
})(this);
