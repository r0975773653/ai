// 即時連線：同時接兩個公開 MQTT 中繼站，內容以房號衍生的金鑰加密，任一站斷線仍可玩。
// 祕密（身分、詞、投票）另外用「主持人與該玩家」兩人之間的金鑰加密，同房間的其他人也讀不到
(function () {
  const local = ['localhost', '127.0.0.1'].includes(location.hostname);
  const URLS = local ? (window.PARTY_BROKERS || window.QUIZ_BROKERS || ['ws://127.0.0.1:9001', 'ws://127.0.0.1:9002'])
    : ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
  const te = new TextEncoder(), td = new TextDecoder(), S = crypto.subtle, EC = { name: 'ECDH', namedCurve: 'P-256' };
  const b64 = u => btoa(String.fromCharCode(...u)), un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  async function seal(key, o) {
    const iv = crypto.getRandomValues(new Uint8Array(12)), d = new Uint8Array(await S.encrypt({ name: 'AES-GCM', iv }, key, te.encode(JSON.stringify(o))));
    const out = new Uint8Array(12 + d.length); out.set(iv); out.set(d, 12); return out;
  }
  const open = async (key, b) => JSON.parse(td.decode(await S.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, key, b.slice(12))));

  // 一間房的頻道：中繼站（link.js）加直連（direct.js）。salt、top 不同，各種房間互不相通
  window.Chan = async function (salt, top, code, role, onMsg, onLink) {
    const base = await S.importKey('raw', te.encode(code), 'PBKDF2', false, ['deriveBits']);
    const bits = new Uint8Array(await S.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: te.encode(salt), iterations: 100000 }, base, 384));
    const key = await S.importKey('raw', bits.slice(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt']);
    const room = top + [...bits.slice(32)].map(b => b.toString(16).padStart(2, '0')).join(''), host = role === 'host';
    const sub = room + (host ? '/p' : '/h'), pub = room + (host ? '/h' : '/p');
    let got = onMsg, up = onLink, held = null, seen = []; // 換遊戲時連線不斷，只換接收的人；換手期間先留住最新一則
    async function take(b) {
      const k = b.slice(0, 12).join(); if (seen.includes(k)) return; seen.push(k); if (seen.length > 200) seen = seen.slice(100); // 每一則都從幾條路各來一份，只處理先到的
      try { const o = await open(key, b); if (o.rtc) return D.on(o.rtc); if (!host) D.poke(); if (got) got(o); else if (o.v) held = o; } catch (e) {}
    }
    const D = Direct(role, async o => L.send(pub, await seal(key, o)), take, () => L.wake());
    const L = Link(URLS, sub, take, (n, fresh) => { if (fresh) D.again && D.again(); if (up) up(n, fresh); }, () => !host);
    if (host) L.keep(pub, new Uint8Array(0));
    return {
      code, role, direct: D.count,
      async send(o) { const out = await seal(key, o); D.send(out); L.send(pub, out); },
      async keep(o) { L.keep(pub, await seal(key, o)); }, // 晚到的人也收得到，例如「大家去別款了」
      pause() { got = up = null; }, use(m, l) { got = m; up = l; const o = held; held = null; l(L.count(), true); if (o) m(o); },
      close() { D.close(); L.close(); }
    };
  };
  window.Net = (game, code, role, onMsg, onLink) => Chan('hnct-party/1/' + game, 'hnctp1/', code, role, onMsg, onLink);

  // 兩人之間的加密。金鑰存在各自的裝置，重新整理後仍可解開
  window.Pair = async function (load, save) {
    let j = load();
    if (!j) { const k = await S.generateKey(EC, true, ['deriveKey']); j = { d: await S.exportKey('jwk', k.privateKey), p: b64(new Uint8Array(await S.exportKey('raw', k.publicKey))) }; save(j); }
    const priv = await S.importKey('jwk', j.d, EC, false, ['deriveKey']), keys = {};
    const shared = pk => keys[pk] = keys[pk] || S.importKey('raw', un64(pk), EC, false, []).then(k => S.deriveKey({ name: 'ECDH', public: k }, priv, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']));
    return { pk: j.p, seal: async (pk, o) => b64(await seal(await shared(pk), o)), open: async (pk, s) => open(await shared(pk), un64(s)) };
  };
})();
