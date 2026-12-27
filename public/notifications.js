// Admin → Notifications: set up order notifications on this phone, and make the app icon.
(function () {
  const NP = window.NP || {};
  const $ = (id) => document.getElementById(id);
  const statusEl = $('np-status');
  const setStatus = (text, cls) => { statusEl.textContent = text; statusEl.className = 'np-status' + (cls ? ' ' + cls : ''); };

  const isStandalone = () => window.navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches;
  const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const supported = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

  function keyBytes(b64) {
    const pad = '='.repeat((4 - (b64.length % 4)) % 4);
    const raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'));
    return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
  }

  async function post(url, body) {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}), credentials: 'same-origin' });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || 'Request failed');
    return j;
  }

  // ---- app icon: your logo on black, with the dark parts turned white so they show ----
  async function makeIcon() {
    if (!NP.logo) throw new Error('No store logo set');
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = NP.logo;
    await img.decode();
    const t = document.createElement('canvas'); t.width = img.naturalWidth; t.height = img.naturalHeight;
    const tg = t.getContext('2d'); tg.drawImage(img, 0, 0);
    const id = tg.getImageData(0, 0, t.width, t.height), d = id.data;
    let x0 = t.width, y0 = t.height, x1 = 0, y1 = 0;
    for (let y = 0; y < t.height; y++) for (let x = 0; x < t.width; x++) {
      const i = (y * t.width + x) * 4;
      if (d[i + 3] > 10) {
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        const lum = (d[i] + d[i + 1] + d[i + 2]) / 3;
        if (lum < 90 && Math.abs(d[i] - d[i + 2]) < 40) { d[i] = d[i + 1] = d[i + 2] = 255; }
      }
    }
    tg.putImageData(id, 0, 0);
    if (x1 <= x0) { x0 = 0; y0 = 0; x1 = t.width - 1; y1 = t.height - 1; }
    const S = 512, c = document.createElement('canvas'); c.width = S; c.height = S;
    const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, S, S);
    const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
    const scale = Math.min((S * 0.84) / bw, (S * 0.7) / bh);
    const w = bw * scale, h = bh * scale;
    g.imageSmoothingQuality = 'high';
    g.drawImage(t, x0, y0, bw, bh, (S - w) / 2, (S - h) / 2, w, h);
    await post('/admin/notifications/icon', { png: c.toDataURL('image/png') });
    $('np-icon').src = '/app-icon.png?t=' + Date.now();
  }

  // ---- notifications ----
  async function currentSub() {
    if (!supported) return null;
    const reg = await navigator.serviceWorker.getRegistration('/');
    return reg ? reg.pushManager.getSubscription() : null;
  }

  async function refresh() {
    if (!supported) {
      if (isIOS && !isStandalone()) return setStatus('Follow the steps below: add this page to your Home Screen, then open it from there.', 'warn');
      return setStatus('This browser can’t get notifications. On iPhone, use Safari and add this page to your Home Screen (iOS 16.4 or newer).', 'warn');
    }
    if (isIOS && !isStandalone()) return setStatus('Almost there: add this page to your Home Screen (steps below), then open it from the new icon.', 'warn');
    if (Notification.permission === 'denied') return setStatus('Notifications are blocked. Turn them on in iPhone Settings → Notifications → ' + document.title.split(' · ')[1].replace(' Admin', '') + '.', 'warn');
    const sub = await currentSub();
    if (sub && Notification.permission === 'granted') {
      setStatus('✓ Notifications are on for this device. You’ll get one for every new order.', 'ok');
      $('np-steps').style.display = 'none';
      $('np-enable').textContent = 'Turn on again';
    } else {
      setStatus('Notifications are not on yet for this device. Tap “Turn on notifications”.');
    }
  }

  $('np-enable').addEventListener('click', async () => {
    try {
      if (!supported || (isIOS && !isStandalone())) { await refresh(); return; }
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') { await refresh(); return; }
      const reg = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
      await navigator.serviceWorker.ready;
      let sub = await reg.pushManager.getSubscription();
      if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(NP.publicKey) });
      const r = await post('/admin/notifications/subscribe', sub.toJSON());
      $('np-count').textContent = r.count + ' device' + (r.count === 1 ? '' : 's') + ' set up for notifications.';
      await refresh();
      await post('/admin/notifications/test', {});
    } catch (e) {
      setStatus('Couldn’t turn on notifications: ' + e.message, 'warn');
    }
  });

  $('np-test').addEventListener('click', async () => {
    try {
      const r = await post('/admin/notifications/test', {});
      setStatus(r.sent ? `Test sent to ${r.sent} device${r.sent === 1 ? '' : 's'}. It should pop up in a few seconds.` : 'No devices are set up yet. Turn on notifications first.', r.sent ? 'ok' : 'warn');
    } catch (e) { setStatus('Test failed: ' + e.message, 'warn'); }
  });

  $('np-remake').addEventListener('click', async () => {
    try { await makeIcon(); setStatus('App icon updated. If it’s already on your Home Screen, remove it and add it again to see the new icon.', 'ok'); }
    catch (e) { setStatus('Couldn’t make the icon: ' + e.message, 'warn'); }
  });

  if (!NP.hasIcon) makeIcon().catch(() => {});
  refresh();
})();
