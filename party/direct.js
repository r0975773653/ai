// 直連：主持人和每支手機之間多接一條 WebRTC，同一個 Wi-Fi 時不用繞國外的中繼站，約 0.2 秒變 0.02 秒。
// 中繼站照樣同時送，直連接不起來或斷了都不影響；兩邊送來的同一則由 net.js 去掉重複。
(function () {
  const ICE = { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }] }, BIG = 60000, HUSH = 2200;
  // role：host 或 player；signal(內容)：用中繼站傳接線資料；onBytes(密文)；onDead()：直連突然沒聲音，多半是網路換了
  window.Direct = function (role, signal, onBytes, onDead) {
    if (!window.RTCPeerConnection) return { on() {}, poke() {}, send() {}, count: () => 0, close() {} };
    const host = role === 'host', me = [...crypto.getRandomValues(new Uint8Array(8))].map(b => (b % 36).toString(36)).join(''), peers = new Map(); let dead = false, next = 0, gap = 4000;
    const drop = id => { const p = peers.get(id); if (!p) return; peers.delete(id); try { p.pc.close(); } catch (e) {} };
    // 等位址收集好再一次送出，少幾趟來回；收不完最多等 0.8 秒
    const ready = pc => pc.iceGatheringState === 'complete' ? Promise.resolve() : new Promise(r => { const t = setTimeout(r, 800); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); r(); } }); });
    function wire(id, p, dc) {
      p.dc = dc; dc.binaryType = 'arraybuffer'; dc.onopen = () => { p.at = Date.now(); p.open = 1; gap = 4000; };
      dc.onmessage = e => { p.at = Date.now(); if (e.data instanceof ArrayBuffer && e.data.byteLength > 12) onBytes(new Uint8Array(e.data)); }; dc.onclose = () => { if (peers.get(id) === p) drop(id); };
      p.pc.onconnectionstatechange = () => { if (/failed|closed/.test(p.pc.connectionState) && peers.get(id) === p) drop(id); };
    }
    async function call() { // 玩家先開口
      const p = { pc: new RTCPeerConnection(ICE), k: Math.random(), t: Date.now() }; drop('h'); peers.set('h', p); wire('h', p, p.pc.createDataChannel('g'));
      try { await p.pc.setLocalDescription(await p.pc.createOffer()); await ready(p.pc); if (peers.get('h') === p) signal({ rtc: { f: me, k: p.k, s: p.pc.localDescription.sdp } }); } catch (e) { if (peers.get('h') === p) drop('h'); }
    }
    async function on(m) {
      if (dead || !m || typeof m.s !== 'string') return;
      if (!host) { const p = peers.get('h'); if (m.t === me && p && m.k === p.k && !p.got) { p.got = 1; try { await p.pc.setRemoteDescription({ type: 'answer', sdp: m.s }); } catch (e) { drop('h'); } } return; }
      if (typeof m.f !== 'string' || !m.f || peers.size > 40 && !peers.has(m.f)) return; const old = peers.get(m.f); if (old && old.k === m.k) return;
      drop(m.f); const p = { pc: new RTCPeerConnection(ICE), k: m.k, t: Date.now() }; peers.set(m.f, p); p.pc.ondatachannel = e => wire(m.f, p, e.channel);
      try { await p.pc.setRemoteDescription({ type: 'offer', sdp: m.s }); await p.pc.setLocalDescription(await p.pc.createAnswer()); await ready(p.pc); if (peers.get(m.f) === p) signal({ rtc: { t: m.f, k: m.k, s: p.pc.localDescription.sdp } }); } catch (e) { if (peers.get(m.f) === p) drop(m.f); }
    }
    const up = p => p.open && p.dc.readyState === 'open';
    const T = setInterval(() => {
      const now = Date.now();
      for (const [id, p] of peers) {
        if (host) { if (up(p)) try { p.dc.send('.'); } catch (e) {} else if (now - p.t > 15000) drop(id); }
        else if (up(p) ? now - p.at > HUSH && !document.hidden : now - p.t > 12000) { const was = p.open; drop(id); next = was ? now + 500 : next; if (was) onDead(); }
      }
    }, 600);
    return {
      on,
      // 玩家收到主持人的訊息時呼叫：確定對方在，還沒直連就試一次；一直不成就越隔越久
      poke() { const now = Date.now(); if (host || dead || peers.has('h') || now < next) return; next = now + gap; gap = Math.min(120000, gap * 2.5); call(); },
      again() { if (!host) { next = 0; gap = 4000; const p = peers.get('h'); if (p && !up(p)) drop('h'); } },
      send(b) { if (b.length < BIG) for (const p of peers.values()) if (up(p) && p.dc.bufferedAmount < 1e6) try { p.dc.send(b); } catch (e) {} },
      count: () => [...peers.values()].filter(up).length,
      close() { dead = true; clearInterval(T); for (const id of [...peers.keys()]) drop(id); }
    };
  };
})();
