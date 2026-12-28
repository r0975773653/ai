// 即時連線：同時接兩個公開 MQTT 中繼站，內容以房號衍生的金鑰加密，任一站斷線仍可玩
(function () {
  const local = ['localhost', '127.0.0.1'].includes(location.hostname);
  const URLS = local ? (window.QUIZ_BROKERS || ['ws://127.0.0.1:9001', 'ws://127.0.0.1:9002'])
    : ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
  const te = new TextEncoder(), td = new TextDecoder();
  window.Net = async function (code, role, onMsg, onLink) {
    const base = await crypto.subtle.importKey('raw', te.encode(code), 'PBKDF2', false, ['deriveBits']);
    const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: te.encode('huan-ni-chu-ti/1'), iterations: 100000 }, base, 384));
    const key = await crypto.subtle.importKey('raw', bits.slice(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt']);
    const room = 'hnct1/' + [...bits.slice(32)].map(b => b.toString(16).padStart(2, '0')).join('');
    const sub = room + (role === 'host' ? '/p' : '/h'), pub = room + (role === 'host' ? '/h' : '/p');
    const cs = URLS.map(u => mqtt.connect(u, { clean: true, keepalive: 20, reconnectPeriod: 2000, connectTimeout: 8000, queueQoSZero: false }));
    const link = () => onLink(cs.filter(c => c.connected).length);
    cs.forEach(c => {
      c.on('connect', () => { c.subscribe(sub); link(); });
      c.on('close', link); c.on('error', () => {});
      c.on('message', async (_, b) => {
        try {
          b = new Uint8Array(b); if (b.length > 200000) return;
          onMsg(JSON.parse(td.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, key, b.slice(12)))));
        } catch (e) {}
      });
    });
    return {
      async send(o) {
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const d = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, te.encode(JSON.stringify(o))));
        const out = new Uint8Array(12 + d.length); out.set(iv); out.set(d, 12);
        cs.forEach(c => { if (c.connected) c.publish(pub, out); });
      },
      close() { cs.forEach(c => c.end(true)); }
    };
  };
})();
