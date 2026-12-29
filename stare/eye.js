// 鏡頭與眼神：開鏡頭、校正、每一格回報臉部特徵。畫面只在這支手機上處理，不存檔也不送出
(function () {
  const G = window.Gaze, base = new URL('./lib/', document.currentScript.src).href, v = document.createElement('video');
  v.playsInline = v.muted = true; v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true'); v.className = 'cam';
  let lm, loading, stream, last = 0, lastT = -1, run = 0;
  const load = () => loading ||= (async () => {
    const { FaceLandmarker } = await import(base + 'vision.js');
    // 用 CPU：各家手機的 GPU 結果不一致
    lm = await FaceLandmarker.createFromOptions({ wasmLoaderPath: base + 'vision_wasm_internal.js', wasmBinaryPath: base + 'vision_wasm_internal.wasm' },
      { baseOptions: { modelAssetPath: base + 'face.task', delegate: 'CPU' }, runningMode: 'VIDEO', numFaces: 1, outputFaceBlendshapes: true });
  })().catch(e => { loading = null; throw e; });

  const Eye = window.Eye = {
    v, model: null, on: null, // on(特徵或 null, 經過毫秒)
    live: () => !!stream && stream.getVideoTracks().some(t => t.readyState === 'live'),
    ok: () => !!Eye.model && Eye.live(),
    hide() { v.className = 'cam'; if (v.parentNode !== document.body) { document.body.append(v); if (stream) v.play().catch(() => {}); } }, // 不看時仍留在頁面上，iPhone 才會繼續播放
    async open() { // 失敗時丟出給人看的訊息
      if (Eye.live() && lm) return; const me = ++run; Eye.hide();
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw '這裡開不了鏡頭，請改用 Safari 或 Chrome';
      let s; try { s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 } } }); }
      catch (e) { throw e.name === 'NotAllowedError' ? '沒有鏡頭權限，請允許後再試，或改用 Safari、Chrome 開啟' : e.name === 'NotFoundError' ? '找不到鏡頭' : '鏡頭打不開，可能有別的程式正在用'; }
      if (me !== run) { s.getTracks().forEach(t => t.stop()); throw ''; }
      stream = s; v.srcObject = s;
      try { await Promise.all([load(), v.play()]); } catch (e) { console.error(e); Eye.stop(); throw '載入失敗，請再試一次'; }
      if (me !== run) throw '';
      last = performance.now(); lastT = -1; requestAnimationFrame(() => tick(s));
    },
    stop() { run++; Eye.on = Eye.model = null; if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; v.srcObject = null; v.remove(); }
  };
  function tick(s) {
    if (s !== stream) return; requestAnimationFrame(() => tick(s));
    if (v.readyState < 2 || v.currentTime === lastT) return; lastT = v.currentTime;
    const r = lm.detectForVideo(v, performance.now()), t = performance.now(), dt = Math.min(250, t - last); last = t; let f = null;
    if (r.faceLandmarks.length) { const bs = {}; for (const c of r.faceBlendshapes[0].categories) bs[c.categoryName] = c.score; f = G.features(r.faceLandmarks[0], bs, v.videoWidth, v.videoHeight); }
    if (Eye.on) Eye.on(f, dt);
  }

  // 校正：圓點在數字和圖片的位置之間來回，學這個人看兩邊時差在哪。約 9 秒，回傳準不準
  const NUM = [.85, .10], PIC = [[.41, .48], [.41, .77], [.2, .62], [.62, .62]];
  Eye.calibrate = box => new Promise(done => {
    Eye.hide(); const pts = PIC.sort(() => Math.random() - .5).flatMap((p, i) => [{ at: [NUM[0] + (i % 2 ? .02 : -.02), NUM[1] + (i > 1 ? .015 : -.015)], on: 1, f: [] }, { at: p, on: 0, f: [] }]);
    const lost = document.createElement('div'); lost.className = 'lost'; lost.setAttribute('role', 'status'); lost.textContent = '看不到臉'; lost.hidden = true; box.replaceChildren(lost);
    let i = -1, t = 0, gone = 0, d;
    const next = () => {
      if (d) d.remove(); if (++i === pts.length) { Eye.on = null; const good = G.check(pts) >= .85; Eye.model = G.learn(pts); return done(good); }
      t = 0; d = document.createElement('div'); d.className = 'dot'; d.style.left = pts[i].at[0] * 100 + '%'; d.style.top = pts[i].at[1] * 100 + '%'; box.append(d);
    };
    next();
    Eye.on = (f, dt) => { // 看不到臉就停著等
      gone = f ? 0 : gone + dt; lost.hidden = gone < 500; if (!f) return;
      t += dt; if (t > 500) pts[i].f.push(f); if (t > 1150 && pts[i].f.length >= 8) next();
    };
  });
})();
