// 即時連線：同時接兩個公開 MQTT 中繼站，內容以房號衍生的金鑰加密，任一站斷線仍可玩。
// 祕密（身分、詞、投票）另外用「主持人與該玩家」兩人之間的金鑰加密，同房間的其他人也讀不到
(function () {
  const local = ['localhost', '127.0.0.1'].includes(location.hostname);
  const URLS = local ? (window.PARTY_BROKERS || ['ws://127.0.0.1:9001', 'ws://127.0.0.1:9002'])
    : ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
  const te = new TextEncoder(), td = new TextDecoder(), S = crypto.subtle, EC = { name: 'ECDH', namedCurve: 'P-256' };
  const b64 = u => btoa(String.fromCharCode(...u)), un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  async function seal(key, o) {
    const iv = crypto.getRandomValues(new Uint8Array(12)), d = new Uint8Array(await S.encrypt({ name: 'AES-GCM', iv }, key, te.encode(JSON.stringify(o))));
    const out = new Uint8Array(12 + d.length); out.set(iv); out.set(d, 12); return out;
  }
  const open = async (key, b) => JSON.parse(td.decode(await S.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, key, b.slice(12))));

  window.Net = async function (game, code, role, onMsg, onLink) {
    const base = await S.importKey('raw', te.encode(code), 'PBKDF2', false, ['deriveBits']);
    const bits = new Uint8Array(await S.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: te.encode('hnct-party/1/' + game), iterations: 100000 }, base, 384));
    const key = await S.importKey('raw', bits.slice(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt']);
    const room = 'hnctp1/' + [...bits.slice(32)].map(b => b.toString(16).padStart(2, '0')).join('');
    const sub = room + (role === 'host' ? '/p' : '/h'), pub = room + (role === 'host' ? '/h' : '/p');
    const cs = URLS.map(u => mqtt.connect(u, { clean: true, keepalive: 20, reconnectPeriod: 2000, connectTimeout: 8000, queueQoSZero: false }));
    const link = () => onLink(cs.filter(c => c.connected).length);
    cs.forEach(c => {
      c.on('connect', () => { c.subscribe(sub); link(); });
      c.on('close', link); c.on('error', () => {});
      c.on('message', async (_, b) => { try { b = new Uint8Array(b); if (b.length <= 200000) onMsg(await open(key, b)); } catch (e) {} });
    });
    return {
      async send(o) { const out = await seal(key, o); cs.forEach(c => { if (c.connected) c.publish(pub, out); }); },
      close() { cs.forEach(c => c.end(true)); }
    };
  };

  // 兩人之間的加密。金鑰存在各自的裝置，重新整理後仍可解開
  window.Pair = async function (load, save) {
    let j = load();
    if (!j) { const k = await S.generateKey(EC, true, ['deriveKey']); j = { d: await S.exportKey('jwk', k.privateKey), p: b64(new Uint8Array(await S.exportKey('raw', k.publicKey))) }; save(j); }
    const priv = await S.importKey('jwk', j.d, EC, false, ['deriveKey']), keys = {};
    const shared = pk => keys[pk] = keys[pk] || S.importKey('raw', un64(pk), EC, false, []).then(k => S.deriveKey({ name: 'ECDH', public: k }, priv, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']));
    return { pk: j.p, seal: async (pk, o) => b64(await seal(await shared(pk), o)), open: async (pk, s) => open(await shared(pk), un64(s)) };
  };
})();
