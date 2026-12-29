// 聽唱：錄下聲音、轉成文字。瀏覽器內建辨識能用就用（快），不能用就把錄音交給裝置上的 Whisper
window.Ear = (function () {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition, ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Mac/.test(ua) && navigator.maxTouchPoints > 1), android = /Android/.test(ua);
  const inapp = /Line\/|FBA[NV]|Instagram|MicroMessenger|; wv\)/i.test(ua) || (ios && !/Version\/.*Safari/.test(ua)); // iPhone 上的 Chrome 和 App 內建瀏覽器，內建辨識收不到聲音
  let up = false;
  const flag = v => { try { return v === undefined ? localStorage.getItem('hnct-sing-ear') === 'rec' : localStorage.setItem('hnct-sing-ear', v); } catch (e) {} };
  const mobile = ios || android, mark = v => { try { return v === undefined ? localStorage.getItem('hnct-sing-boot') : v ? localStorage.setItem('hnct-sing-boot', v) : localStorage.removeItem('hnct-sing-boot'); } catch (e) {} };
  // 手機不能同時用內建辨識又錄音。模型準備好就錄音（才有唱功可比），還沒好先用內建辨識；電腦兩個一起
  const native = () => !!SR && !inapp && !flag() && !(mobile && up), record = () => !native() || !mobile;
  const roomy = () => { const c = navigator.connection || {}; return !c.saveData && c.type !== 'cellular' && mark() !== 'x'; }; // 行動網路不自動下載模型；上次載入到一半就當掉的裝置也不再試
  let worker = null, pct = -1, seq = 0, miss = 0; const jobs = {};
  function engine() {
    if (worker) return worker;
    if (mobile && SR && !inapp) mark('x'); worker = new Worker('ear-worker.js?v=2', { type: 'module' });
    worker.onmessage = ({ data: d }) => { if (d.load != null) pct = d.load; if (d.ready || d.text != null) up = true; if (d.ready || d.err) mark(''); if (d.n && jobs[d.n]) { jobs[d.n](d); delete jobs[d.n]; } };
    worker.onerror = () => { mark(''); for (const n in jobs) { jobs[n]({ err: 'load' }); delete jobs[n]; } worker = null; };
    worker.postMessage({}); return worker;
  }
  const whisper = pcm => new Promise(ok => { const w = engine(), n = ++seq; jobs[n] = ok; w.postMessage({ n, pcm }); });
  const tidy = s => String(s || '').replace(/[（(\[【][^）)\]】]*[）)\]】]/g, '').replace(/[^\p{L}\p{N}]/gu, '').slice(0, 40);
  const why = e => e === 'NotAllowedError' || e === 'SecurityError' || e === 'not-allowed' ? 'deny' : e === 'NotFoundError' || e === 'NotReadableError' || e === 'audio-capture' ? 'nomic' : 'fail';

  // 內建辨識
  function hear(o) {
    let text = '', err = '', quiet = 0, done; const r = new SR(), end = new Promise(ok => done = ok); r.lang = 'zh-TW'; r.continuous = true; r.interimResults = true;
    r.onresult = e => {
      let t = ''; for (const x of e.results) { const s = tidy(x[0].transcript); t = s.startsWith(t) ? s : t + s; } // 有些 Android 會把前面的字重複回報
      text = t.slice(0, 40); o.text(text); clearTimeout(quiet); quiet = setTimeout(() => o.enough(), text.length >= o.len ? 1200 : 4000);
    };
    r.onerror = e => err = e.error; r.onend = () => { clearTimeout(quiet); done({ text, err }); o.ended(); };
    try { r.start(); } catch (e) { done({ text: '', err: 'start' }); }
    return { end, stop() { clearTimeout(quiet); try { r.stop(); } catch (e) {} setTimeout(() => done({ text, err }), 2500); }, abort() { try { r.abort(); } catch (e) {} } };
  }
  // 錄音，同時回報音量；唱完停頓就自動結束
  async function tape(o, auto) {
    const st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: true } });
    const ac = new (window.AudioContext || window.webkitAudioContext)(), an = ac.createAnalyser(), buf = new Uint8Array(an.fftSize = 1024), mr = new MediaRecorder(st), bits = [];
    ac.resume(); ac.createMediaStreamSource(st).connect(an); let peak = 0, loud = 0, last = performance.now();
    const iv = setInterval(() => { an.getByteTimeDomainData(buf); let s = 0; for (const b of buf) s += (b - 128) ** 2; const v = Math.sqrt(s / buf.length) / 128, now = performance.now(); peak = Math.max(peak, v); o.level(Math.min(1, v * 6)); if (v > Math.max(.012, peak * .18)) { loud += 50; last = now; } if (auto() && loud > 900 && now - last > 1800) o.enough(); }, 50);
    const off = () => { clearInterval(iv); st.getTracks().forEach(t => t.stop()); ac.close().catch(() => {}); };
    mr.ondataavailable = e => { if (e.data.size) bits.push(e.data); }; const end = new Promise(ok => mr.onstop = ok); mr.start(250);
    return { off, async pcm() { if (mr.state !== 'inactive') { mr.stop(); await end; } off(); if (peak < .006 || !bits.length) return null; const c = new OfflineAudioContext(1, 16000, 16000), a = await c.decodeAudioData(await new Blob(bits, { type: mr.mimeType }).arrayBuffer()); return a.getChannelData(0).slice(0, 16000 * 20); } };
  }
  // 一次演唱。回傳 { stop, cancel, result }，result 是 { text } 或 { err: deny | nomic | silent | empty | fail }
  function sing(o) {
    let sr = null, tp = null, dead = false, stopped = false, go; const over = new Promise(ok => go = ok), stop = () => { stopped = true; go(); }, cap = setTimeout(stop, 18000);
    let heard = false; const hook = { ...o, text: t => { heard = heard || !!t; o.text(t); }, enough: stop, ended: () => { if (!tp) stop(); } };
    const result = (async () => {
      let recErr = ''; const useSR = native();
      if (record()) { try { tp = await tape(hook, () => !heard); } catch (e) { recErr = why(e.name); if (!useSR || recErr === 'deny') return { err: recErr }; } if (dead) { tp && tp.off(); return { err: 'dead' }; } }
      if (useSR) sr = hear(hook); o.on(); await over; if (dead) return { err: 'dead' }; o.busy();
      let r = { text: '', err: '' }; if (sr) { sr.stop(); r = await sr.end; }
      const pcm = tp && await tp.pcm(); if (dead) return { err: 'dead' };
      if (r.text) return { text: r.text, pcm };
      if (sr && r.err === 'not-allowed') { if (!tp) return { err: 'deny' }; }
      if (sr && (pcm || (!tp && ((r.err && r.err !== 'no-speech') || ++miss > 1)))) flag('rec'); // 內建辨識沒聽到：這台裝置以後改用錄音
      if (!tp) { if (!native()) engine(); return { err: r.err === 'audio-capture' ? 'nomic' : 'empty' }; }
      if (!pcm) return { err: 'silent' };
      const w = await whisper(pcm); return w.err ? { err: 'fail', why: w.err } : tidy(w.text) ? { text: tidy(w.text), pcm } : { err: 'empty' };
    })().catch(e => ({ err: 'fail', why: String(e) })).finally(() => { clearTimeout(cap); if (tp) tp.off(); });
    return { result, stop, cancel() { dead = true; if (sr) sr.abort(); if (tp) tp.off(); go(); } };
  }
  // 公布答案時，用同一支麥克風錄下喇叭播的原唱，給唱功比對
  async function listen() { const t0 = performance.now(), tp = await tape({ level() {} }, () => false), t1 = performance.now(); return { off: tp.off, async cut(a, b) { const p = await tp.pcm(); return p && p.slice(Math.max(0, (a - t1) * 16 - 4000), Math.max(0, (b - t1) * 16 + 4000)); }, wait: t1 - t0 }; }
  // 麥克風權限：進房那一下就先問，之後唱歌不再跳出來。ask 還沒決定、ok 已允許、deny 被擋、nomic 沒有麥克風、none 這個瀏覽器不支援
  let mic = navigator.mediaDevices && window.MediaRecorder ? 'ask' : 'none', asking = null, told = () => {};
  const setMic = v => { if (mic !== v) { mic = v; told(); } };
  if (mic === 'ask' && navigator.permissions) navigator.permissions.query({ name: 'microphone' }).then(p => { const f = () => setMic({ granted: 'ok', denied: 'deny' }[p.state] || (mic === 'ok' ? 'ok' : 'ask')); f(); p.onchange = f; }).catch(() => {});
  const open = () => mic === 'none' || mic === 'ok' ? Promise.resolve() : asking = asking || navigator.mediaDevices.getUserMedia({ audio: true }).then(st => { st.getTracks().forEach(t => t.stop()); setMic('ok'); }, e => { const w = why(e.name); setMic(w === 'fail' ? 'ask' : w); }).finally(() => { asking = null; });
  // 被擋掉之後的開法。Chrome 有專用的麥克風按鈕，按了會再問一次；iPhone 重新整理就能再問；App 內建瀏覽器或 iPhone 的 Chrome 換到能用的瀏覽器
  const El = () => window.HTMLMicrophoneElement ? 'microphone' : window.HTMLUserMediaElement ? 'usermedia' : '';
  const again = () => { try { return sessionStorage.getItem('hnct-mic'); } catch (e) {} }, page = () => location.host + location.pathname + '?openExternalBrowser=1' + location.hash;
  const hop = () => (mic === 'none' || (mic === 'deny' && (!ios || again()))) && (ios ? (/Version\/.*Safari/.test(ua) ? '' : 'Safari') : inapp && android ? 'Chrome' : ''), stuck = () => mic === 'deny' && !hop() && (!ios || !!again());
  const where = () => ios ? 'aA → 網站設定 → 麥克風 → 允許' : android ? '網址列左邊圖示 → 權限 → 麥克風' : '網址列左邊圖示 → 麥克風';
  function element() { // 瀏覽器自己畫的按鈕，文字由瀏覽器決定
    const e = document.createElement(El()); e.lang = 'zh-TW'; if (e.setConstraints) e.setConstraints({ audio: true });
    e.addEventListener('stream', () => { if (e.stream) e.stream.getTracks().forEach(t => t.stop()); setMic('ok'); }); return e;
  }
  async function press() {
    if (hop()) { location.href = ios ? 'x-safari-https://' + page() : 'intent://' + page().replace('#', '%23') + '#Intent;scheme=https;package=com.android.chrome;end'; return; }
    await open(); if (mic === 'deny' && ios && !again()) { try { sessionStorage.setItem('hnct-mic', 1); } catch (e) { return; } location.reload(); }
  }
  return { sing, listen, open, press, again, hop, stuck, where, element: () => El() && mic === 'deny' ? element() : null, mic: () => mic, watch(f) { told = f; }, warm() { if (!native() || (mobile && roomy())) engine(); }, loading: () => worker && !up ? Math.max(0, pct) : -1 };
})();
