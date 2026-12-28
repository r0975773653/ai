// 眼神測試頁：校正 9 點 → 測 3 區 → 結果。鏡頭畫面只在這支手機上處理
const G = window.Gaze, $ = s => document.querySelector(s), app = $('#app'), st = $('#st'), v = $('#v');
const SPOTS = { corner: [.85, .10], face: [.41, .48], body: [.41, .77] };
const COLOR = { corner: '#ffd23f', face: '#ff7a66', body: '#43dd9b' };
const PIC = '<div class="pic" id="pic"><svg viewBox="0 0 70 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path class="zone z2" fill="#ffffff66" d="M35 47c-20 0-29 11-29 27v30h58V74c0-16-9-27-29-27Z"/><circle class="zone z1" fill="#ffffff99" cx="35" cy="25" r="17"/></svg></div>';
let lm, loading, stream, onFrame = null, last = null, lastT = -1, seen = 0, frames = [], model, run = 0;

function load() {
  return loading ||= (async () => {
    const { FaceLandmarker } = await import('./lib/vision.js');
    const at = f => new URL('./lib/' + f, import.meta.url).href;
    // 用 CPU：各家手機的 GPU 結果不一致
    lm = await FaceLandmarker.createFromOptions(
      { wasmLoaderPath: at('vision_wasm_internal.js'), wasmBinaryPath: at('vision_wasm_internal.wasm') },
      { baseOptions: { modelAssetPath: at('face.task'), delegate: 'CPU' }, runningMode: 'VIDEO', numFaces: 1, outputFaceBlendshapes: true });
  })().catch(e => { loading = null; throw e; });
}

function tick(now) {
  if (!stream) return;
  requestAnimationFrame(tick);
  if (!lm || v.readyState < 2 || v.currentTime === lastT) return;
  lastT = v.currentTime;
  const r = lm.detectForVideo(v, now), t = performance.now(), dt = Math.min(100, t - (last || t));
  last = t;
  frames.push(t); while (frames[0] < t - 2000) frames.shift();
  let f = null;
  if (r.faceLandmarks.length) {
    const bs = {}; for (const c of r.faceBlendshapes[0].categories) bs[c.categoryName] = c.score;
    f = G.features(r.faceLandmarks[0], bs, v.videoWidth, v.videoHeight); seen = t;
  }
  const lost = $('.lost'); if (lost) lost.hidden = t - seen < 500;
  onFrame?.(f, dt);
}

function stop() {
  run++; onFrame = null; stream?.getTracks().forEach(t => t.stop()); stream = null; v.srcObject = null;
}
function page(html) { onFrame = null; v.className = ''; document.body.append(v); st.hidden = true; st.innerHTML = ''; app.hidden = false; app.innerHTML = html; }
function stage(html) { v.className = ''; document.body.append(v); app.hidden = true; st.hidden = false; st.innerHTML = html + '<div class="lost" role="status" hidden>看不到臉</div>'; }

function home(err) {
  stop();
  page(`<h1 class="logo">定力<br><b>大考驗</b></h1><p class="mut">畫面只留在這支手機</p>${err ? `<p class="err" role="alert">${err}</p>` : ''}<button class="btn" id="go">開鏡頭</button>`);
  $('#go').onclick = open;
}

async function open() {
  const b = $('#go'), me = ++run; b.disabled = true; b.textContent = '準備中';
  if (!navigator.mediaDevices?.getUserMedia) return home('這裡開不了鏡頭，請改用 Safari 或 Chrome');
  let s;
  try {
    s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 } } });
  } catch (e) {
    if (me !== run) return;
    return home(e.name === 'NotAllowedError' ? '沒有鏡頭權限，請允許後再試，或改用 Safari、Chrome 開啟' : e.name === 'NotFoundError' ? '找不到鏡頭' : '鏡頭打不開，可能有別的程式正在用');
  }
  if (me !== run) return s.getTracks().forEach(t => t.stop());
  stream = s; v.srcObject = s;
  try { await Promise.all([load(), v.play()]); } catch (e) { console.error(e); if (me === run) home('載入失敗，請再試一次'); return; }
  if (me !== run) return;
  last = null; lastT = -1; requestAnimationFrame(tick); ready();
}

function ready() {
  page('<h2 class="c">眼睛跟著圓點</h2><div id="cam"></div><button class="btn" id="go" disabled>開始</button>');
  $('#cam').append(v); v.className = 'on'; v.play().catch(() => {});
  $('#go').onclick = calibrate;
  onFrame = f => { v.classList.toggle('ok', !!f); $('#go').disabled = !f; };
}

// 圓點依序出現；只有看得到臉時才算時間
function follow(points, settle, hold, minN, each, done) {
  let i = -1, t, n, d;
  const next = () => {
    if (++i === points.length) { onFrame = null; return done(); }
    t = n = 0; d?.remove(); d = document.createElement('div'); d.className = 'dot';
    d.style.left = points[i][0] * 100 + '%'; d.style.top = points[i][1] * 100 + '%'; st.append(d);
  };
  next();
  onFrame = (f, dt) => {
    if (!f) return;
    t += dt; const live = t > settle; if (live) n++;
    each(i, f, live);
    if (t > settle + hold && n >= minN) next();
  };
}

function calibrate() {
  const xs = [.12, .5, .88], ys = [.08, .5, .92];
  const pts = [[.5, .5], ...G.shuffle(xs.flatMap(x => ys.map(y => [x, y])).filter(p => p[0] !== .5 || p[1] !== .5))];
  const dots = pts.map(([x, y]) => ({ x, y, f: [] }));
  stage('');
  follow(pts, 550, 750, 8, (i, f, live) => { if (live) dots[i].f.push(f); }, () => { model = G.fit(dots); test(); });
}

function test() {
  const order = G.trials(Object.keys(SPOTS), 4), ratio = innerHeight / innerWidth, smooth = G.smoother(), log = [];
  const pts = order.map(k => SPOTS[k].map(c => c + (Math.random() - .5) * .06));
  stage(PIC + '<div class="n"></div>');
  follow(pts, 700, 800, 8, (i, f, live) => {
    const p = smooth(G.predict(model, f));
    if (live) log.push({ want: order[i], got: G.nearest(SPOTS, p, ratio), p });
  }, () => result(log, ratio));
}

function result(log, ratio) {
  const s = G.score(log), pc = x => Math.round(x * 100) + '%', fps = Math.round(frames.length / 2), H = 100 * ratio;
  const word = s.away >= .9 ? '分得出來' : s.away >= .75 ? '大致分得出來' : '分不出來', clamp = x => Math.min(.97, Math.max(.03, x));
  const spot = (k, r, name) => `<circle cx="${SPOTS[k][0] * 100}" cy="${SPOTS[k][1] * H}" r="${r}" fill="none" stroke="${COLOR[k]}" stroke-width="1.5"/><text x="${SPOTS[k][0] * 100}" y="${SPOTS[k][1] * H + r + 9}" font-size="8" fill="${COLOR[k]}">${name}</text>`;
  page(`<h2>${word}</h2><div class="res"><span>角落還是圖片</span><b>${pc(s.away)}</b></div><div class="res"><span>臉還是身體</span><b>${pc(s.part)}</b></div>${fps < 12 ? `<p class="err">手機偏慢，每秒只判斷 ${fps} 次</p>` : ''}
<svg class="map" viewBox="0 0 100 ${H}" role="img" aria-label="眼神落點">${log.map(l => `<circle cx="${clamp(l.p[0]) * 100}" cy="${clamp(l.p[1]) * H}" r="1.7" fill="${COLOR[l.want]}" opacity=".6"/>`).join('')}${spot('corner', 9, '角落')}${spot('face', 11, '臉')}${spot('body', 11, '身體')}</svg>
<button class="btn" id="free">自由看</button><button class="btn b2" id="again">再測一次</button>`);
  $('#free').onclick = () => free(() => result(log, ratio)); $('#again').onclick = ready;
}

function free(back) {
  const ratio = innerHeight / innerWidth, smooth = G.smoother(); let ms = 0, nt = 1e9;
  stage(PIC + '<div class="n" id="n"></div><p class="sec">圖片 <span id="s">0.0</span> 秒</p><div class="gz" id="gz" hidden></div><button class="back" id="bk">返回</button>');
  $('#bk').onclick = back;
  onFrame = (f, dt) => {
    if ((nt += dt) > 900) { nt = 0; const o = $('#n').textContent; let x; do x = 1 + Math.floor(Math.random() * 9); while (String(x) === o); $('#n').textContent = x; }
    if (!f) return;
    const p = smooth(G.predict(model, f)), k = G.nearest(SPOTS, p, ratio), g = $('#gz');
    g.hidden = false; g.style.left = Math.min(.95, Math.max(.05, p[0])) * 100 + '%'; g.style.top = Math.min(.97, Math.max(.03, p[1])) * 100 + '%';
    $('#pic').className = 'pic ' + k; $('#n').className = k === 'corner' ? 'n on' : 'n';
    if (k !== 'corner') { ms += dt; $('#s').textContent = (ms / 1000).toFixed(1); }
  };
}

// 離開頁面就關鏡頭；轉向後校正失效，重來
document.addEventListener('visibilitychange', () => { if (document.hidden && stream) home(); });
matchMedia('(orientation:portrait)').addEventListener('change', () => { if (lm && stream) ready(); });
home();
