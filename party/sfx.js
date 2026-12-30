// 音效：瀏覽器即時合成，沒有音檔。只有主持人的裝置出聲，免得一屋子手機各響各的。
// 規則：音效不可洩漏祕密。Sfx.on 只收 V（所有人都看得到的內容），不收 X，也不管手指按了什麼；夜裡、進廚房時有人按完也不出聲。
(function () {
  const get = () => { try { return localStorage.getItem('hnct-sound') !== '0'; } catch (e) { return true; } };
  let ctx = null, main = null, noise = null, on = get(), last = null, busy = 0, clock = null, live = false;
  const hz = n => 440 * 2 ** ((n - 69) / 12);

  /* ---------- 發聲：t 是 ctx 的時間。手機喇叭放不出低音，所以重音都疊一層中音 ---------- */
  function env(t, len, vol, at = .006) { const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + at); g.gain.exponentialRampToValueAtTime(.0001, t + len); g.connect(main); return g; }
  function tone(t, f, len, vol, wave = 'triangle', to, at) { const o = ctx.createOscillator(); o.type = wave; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len * .8); o.connect(env(t, len, vol, at)); o.start(t); o.stop(t + len + .03); }
  function hiss(t, len, vol, f, to, q = 1, at) { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(); s.buffer = noise; s.loop = true; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + len); s.connect(b).connect(env(t, len, vol, at)); s.start(t, Math.random()); s.stop(t + len + .03); }
  function brass(t, n, len, vol) { for (const d of [-5, 5]) { const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = hz(n); o.detune.value = d; f.type = 'lowpass'; f.frequency.setValueAtTime(700, t); f.frequency.linearRampToValueAtTime(3400, t + .05); f.frequency.linearRampToValueAtTime(1500, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .025); g.gain.setValueAtTime(vol, t + len * .65); g.gain.linearRampToValueAtTime(0, t + len); o.connect(f).connect(g).connect(main); o.start(t); o.stop(t + len + .02); } }
  const bell = (t, n, vol, len = 1) => [[1, 1], [2.76, .45], [5.4, .2]].forEach(([k, v]) => tone(t, hz(n) * k, len / Math.sqrt(k), vol * v, 'sine', 0, .002));
  const drum = (t, vol) => { vol *= .75; tone(t, 190, .3, vol, 'sine', 55, .002); tone(t, 420, .09, vol * .5, 'triangle', 160, .002); hiss(t, .06, vol * .5, 1800); };
  const roll = (t, len) => { for (let x = 0, i = 0; x < len; i++) { hiss(t + x, .05, .25 + .7 * x / len, 1500 + 900 * (i % 2), 0, .8, .002); x += .075 - .03 * x / len; } hiss(t, len, .5, 500, 4200, 1.2, len * .9); };

  const LAND = .69, STEP = .48; // 和 fx.js 的 stage() 對齊：字砸下來的時間、每一列隔多久
  const KIND = { // 每個回傳大約多長（秒），主持人的語音等它演完再念
    join: t => { tone(t, 520, .14, .6, 'triangle', 1050); return 0; },
    open: t => { hiss(t, .4, .4, 350, 3800, 1, .28); drum(t + .33, .8); [60, 67, 72, 76].forEach(n => brass(t + .33, n, .55, .07)); return .8; },
    whoosh: t => { hiss(t, .5, .9, 3200, 380, 1.2, .16); return 0; },
    deal: t => { for (let i = 0; i < 4; i++) hiss(t + i * .11, .08, 1.5, 2600 + i * 350, 1300, 1.5, .003); return .4; },
    turn: t => { bell(t, 79, .22, .5); bell(t + .13, 84, .26, .8); return .4; },
    vote: t => { drum(t, .8); drum(t + .17, .8); bell(t + .34, 76, .3, .9); drum(t + .34, .9); return .6; },
    cast: (t, k) => { tone(t, hz(72 + [0, 2, 4, 7, 9][k % 5] + 12 * Math.min(1, k / 5 | 0)), .16, .5); return 0; },
    tick: t => { tone(t, 1150, .07, .5, 'triangle', 0, .002); hiss(t, .02, .5, 3000); return 0; },
    hot: t => { tone(t, 1550, .13, .75, 'triangle', 0, .002); return 0; },
    bell: t => { bell(t, 86, .4, .7); bell(t + .2, 86, .4, 1.1); return .6; },
    good: t => { drum(t, .9); [72, 76, 79, 84].forEach((n, i) => { tone(t + i * .055, hz(n), .5, .2); bell(t + i * .055, n + 12, .07, .7); }); [60, 64, 67].forEach(n => brass(t, n, .5, .06)); return .5; },
    bad: t => { drum(t, 1); hiss(t, .3, .4, 1600, 300, .7, .003); [[63, .0], [62, .16], [61, .32]].forEach(([n, d], i) => { brass(t + d, n, i === 2 ? .5 : .15, .12); brass(t + d, n - 6, i === 2 ? .5 : .15, .08); }); return .8; },
    flat: t => { tone(t, 880, .09, .5, 'triangle', 700, .002); tone(t + .14, 660, .12, .5, 'triangle', 520, .002); return .3; },
    night: t => { [57, 60, 64].forEach(n => tone(t, hz(n), 1.5, .13, 'triangle', hz(n - 5), .4)); [[.35, .16], [.62, .42]].forEach(([d, l]) => tone(t + d, 470, l, .34, 'sine', 400, .05)); return 1.1; }, // 入夜：下沉的和弦，貓頭鷹叫兩聲
    dawn: t => { [60, 64, 67, 72].forEach((n, i) => tone(t + i * .1, hz(n), .8, .15, 'triangle', 0, .05)); [.25, .38, .58].forEach(d => tone(t + d, 2300, .09, .12, 'sine', 3100, .01)); return .7; }, // 天亮：往上的和弦，鳥叫
    aim: t => { [0, .2, .75, .95].forEach((d, i) => drum(t + d, i % 2 ? .6 : 1)); return 1.1; }, // 心跳
    shot: t => { hiss(t, .4, 1.2, 2200, 240, .5, .001); drum(t, 1.2); return .5; },
    caught: t => { [0, .17].forEach((d, i) => { for (const f of [233, 247, 466]) tone(t + d, f, i ? .36 : .12, .14, 'square'); }); return .5; }, // 叭叭
    roll: t => { roll(t, LAND - .03); return 0; },
    win: t => { [[67, 0, .14], [67, .15, .14], [67, .3, .14], [72, .45, .32], [76, .78, .16], [79, .95, .75]].forEach(([n, d, l]) => { brass(t + d, n, l, .13); if (d >= .45) brass(t + d, n - 12, l, .08); }); [72, 76, 84].forEach(n => brass(t + .95, n, .8, .07)); [0, .45, .95].forEach(d => drum(t + d, .9)); hiss(t + .95, .9, .3, 6500, 0, .4, .004); return 1.6; },
    dark: t => { [[60, 0, .22], [63, .24, .22], [67, .48, .22], [68, .72, .3], [67, 1.04, .75]].forEach(([n, d, l]) => { brass(t + d, n, l, .13); brass(t + d, n - 12, l, .09); }); brass(t + 1.04, 63, .75, .08); [0, .48, 1.04].forEach(d => drum(t + d, 1)); return 1.6; } // 壞人贏
  };
  function make(c) {
    ctx = c; const lim = ctx.createDynamicsCompressor(), clip = ctx.createWaveShaper(); clip.curve = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh((i / 512 - 1) * 1.3)); // 防破音
    lim.threshold.value = -14; lim.ratio.value = 8; lim.attack.value = .002; lim.release.value = .12; main = ctx.createGain(); main.gain.value = .85; main.connect(lim).connect(clip).connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const n = noise.getChannelData(0); for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
  }
  const log = []; // 測試用：最近出過的聲音
  function play(k, wait = 0, arg) {
    log.push(k); if (log.length > 200) log.shift(); if (!on || !ctx || ctx.state !== 'running') return;
    const len = KIND[k](ctx.currentTime + .02 + wait, arg); busy = Math.max(busy, performance.now() + (wait + len) * 1000);
  }
  // 一拍鼓聲，再一列一列揭曉
  const reveal = a => { play('roll'); a.forEach((k, i) => play(k, LAND + i * STEP)); };

  /* ---------- 什麼時候響什麼：a 是上一個畫面，b 是現在，都是 V ---------- */
  const turn = (a, b) => b.phase === 'talk' && play('turn'), left = b => ({ span: b.span, t0: b.t0 }), end = (b, evil) => { play('roll'); play(evil ? 'dark' : 'win', LAND); };
  const GAME = { // step：換階段；same：同一階段裡有變化；time：倒數，bell 是時間到要不要敲鐘
    hall: {},
    undercover: {
      step(a, b) { const s = b.phase, r = b.res;
        if (s === 'see') play('deal'); else if (s === 'vote') play('vote'); else if (s === 'end') end(b, b.win === 'spy'); else if (s === 'res') reveal([...r.out.map(x => b.shown.includes(x) || b.blank === x ? 'good' : 'bad'), ...(r.tie.length || !r.out.length ? ['flat'] : [])]); else turn(a, b); }
    },
    werewolf: {
      step(a, b) { const s = b.phase, ev = b.ev.map(e => e.how === 'shot' ? 'shot' : e.wolf ? 'good' : 'bad');
        if (s === 'night') play('night'); else if (s === 'vote') play('vote'); else if (s === 'end') end(b, b.win === 'wolf'); else if (s === 'shoot') { if (ev.length) reveal(ev); play('aim', ev.length ? LAND + ev.length * STEP + .3 : 0); }
        else if (s === 'day' && !ev.length) play(b.pk ? 'turn' : 'dawn'); else reveal([...ev, ...(b.more || !ev.length ? ['flat'] : [])]); },
      time: b => b.phase === 'day' && { ...left(b), n: 10 } // 時間到會直接開始投票，不用敲鐘
    },
    banquet: {
      step(a, b) { const s = b.phase, x = b.res[b.res.length - 1], from = a.phase === 'vote';
        if (s === 'role') play('deal'); else if (s === 'vote') play('vote'); else if (s === 'end') end(b, b.win === 'bad'); else if (s === 'guess') play('aim'); else if (s === 'dish') reveal([x.bad ? 'bad' : 'good']);
        else if (from) reveal([s === 'cook' ? 'good' : 'bad']); else play('turn'); }
    },
    bluff: {
      step(a, b) { const s = b.phase; if (s === 'see') play('deal'); else if (s === 'vote') play('vote'); else if (s === 'res') reveal(['good']); else if (s === 'end') end(b); else turn(a, b); },
      time: b => b.phase === 'talk' && { span: 45000, t0: b.t0, n: 5, bell: 1 }
    },
    taboo: {
      step(a, b) { if (b.phase === 'end') { play('bell'); play('roll', .7); play('win', .7 + LAND); } },
      same(a, b) { const k = l => l && l.length ? l[0].k : 0; if (k(b.log) > k(a.log)) play('caught'); },
      time: b => b.phase === 'play' && { span: b.cfg.min * 60000, t0: b.t0, n: 10 }
    },
    stare: {
      step(a, b) { if (b.phase === 'score') reveal(['good']); else if (b.phase === 'end') end(b); },
      time: b => b.phase === 'play' && { span: 4000, t0: b.t0, n: 3, bell: 1 } // 開始前的三二一
    }
  };
  // 每次畫面更新都會叫。重新整理、剛接回來時沒有上一個畫面，不補響
  function step(id, V) {
    const G = GAME[id], a = last, b = last = { ...V, id, n: V.players.length }; clock = null; if (live !== !!G) { live = !!G; if (live) wake(); else if (ctx) ctx.suspend(); } if (!G) return; if (G.time) clock = G.time(b) || null; // 播歌的遊戲（year、piano）沒列在上面，整款不出聲
    if (!a) return; if (a.id !== id) return play('whoosh'); if (a.g !== b.g) return;
    if (a.t === b.t) { if (b.phase === 'lobby' && b.n > a.n) play('join'); const d = v => v.phase === 'vote' ? v.vote ? v.vote.done.length : v.all - v.wait.length : 0; if (d(b) > d(a)) play('cast', 0, d(b) - 1); if (G.same) G.same(a, b); return; }
    if (a.phase === 'lobby') { play('open'); if (/^(see|role)$/.test(b.phase) || id === 'taboo') play('deal', .85); return; } if (G.step) G.step(a, b);
  }
  let beat = -1; setInterval(() => { // 倒數：最後幾秒每秒一聲，最後三秒變急
    if (!clock || !live) { beat = -1; return; } const n = Math.ceil((clock.span - (performance.now() - clock.t0)) / 1000); if (n === beat) return; const was = beat; beat = n;
    if (n > 0 && n <= clock.n) play(n <= 3 ? 'hot' : 'tick'); else if (n === 0 && was === 1 && clock.bell) play('bell');
  }, 60);

  /* ---------- 開關：右上角，只在主持人的裝置 ---------- */
  const b = document.createElement('button'); b.type = 'button'; b.className = 'snd'; b.hidden = true; b.textContent = '♪'; b.setAttribute('aria-label', '聲音'); b.setAttribute('aria-pressed', String(on));
  b.onclick = () => { on = !on; try { localStorage.setItem('hnct-sound', on ? '1' : '0'); } catch (e) {} b.setAttribute('aria-pressed', String(on)); if (on) { wake(); setTimeout(() => play('turn'), 120); } else { if (ctx) ctx.suspend(); try { speechSynthesis.cancel(); } catch (e) {} } };
  document.getElementById('app').before(b);
  // 瀏覽器規定要先碰過畫面才能出聲
  function wake() {
    if (!on || !live) return; const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    if (!ctx) { try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {} make(new A()); } // iPhone 靜音鍵打開時也要有聲音
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
  }
  ['pointerup', 'click', 'keydown'].forEach(e => addEventListener(e, () => setTimeout(wake)));
  document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : wake(); });

  window.Sfx = {
    on(id, V) { try { step(id, V); } catch (e) { console.warn('sfx', e); } },
    up(show) { b.hidden = !show || !live; document.documentElement.classList.toggle('snd-in', !b.hidden); },
    get muted() { return !on; }, get wait() { return Math.max(0, busy - performance.now()); }, // 語音要等幾毫秒，才不會蓋掉音效
    KIND, make, log // 測試用
  };
})();
