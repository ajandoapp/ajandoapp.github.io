// Uygulama kabuğunu önbelleğe alır. Önce ağ: yeni sürüm her zaman hemen gelir; internet yoksa önbellek.
const CACHE = 'ayirtsana-v30';
const SHELL = ['./', './index.html', './app.css', './app.js', './config.js', './izleme.js', './manifest.webmanifest',
  './icons/icon-192.png', './icons/icon-512.png', './gizlilik.html', './kosullar.html', './hesap-silme.html',
  './isletme/', './isletme/index.html', './isletme/manifest.webmanifest', './icons/isletme-icon-192.png', './icons/isletme-icon-512.png'];
const CDN = ['https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then(async (c) => {
    await c.addAll(SHELL);
    await Promise.all(CDN.map((u) => c.add(u).catch(() => {})));
  }).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Veritabanı ve fotoğraf istekleri hiç önbelleğe alınmaz
  if (url.hostname.endsWith('.supabase.co') || url.pathname.includes('/rest/v1/') || url.pathname.includes('/auth/v1/') || url.pathname.includes('/storage/v1/')) return;
  const sameOrigin = url.origin === self.location.origin;
  if (sameOrigin) {
    // Tarayıcı önbelleğini atla, sunucuya sor (değişmediyse 304 ile hızlı döner): yeni sürüm hemen gelir
    const fresh = req.mode === 'navigate' ? new Request(req.url, { cache: 'no-cache', credentials: 'same-origin' }) : new Request(req, { cache: 'no-cache' });
    e.respondWith(fetch(fresh).then((res) => {
      // Yönlendirilmiş cevap sayfa açılışında kullanılamaz (ERR_FAILED): tarayıcıya yeni adresi söyle
      if (res.redirected) return Response.redirect(res.url, 302);
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then((r) => r || caches.match(url.pathname.includes('/isletme/') ? './isletme/index.html' : './index.html'))));
    return;
  }
  if (url.hostname === 'cdnjs.cloudflare.com' || url.hostname.endsWith('fonts.googleapis.com') || url.hostname.endsWith('fonts.gstatic.com')) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    })));
  }
});

// Anında bildirim: yeni online randevu / iptal
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Ayırtsana İşletme', {
    body: d.body || '',
    tag: d.tag || 'ayirtsana',
    icon: String(d.url || '').includes('isletme') ? './icons/isletme-icon-192.png' : './icons/icon-192.png',
    badge: String(d.url || '').includes('isletme') ? './icons/isletme-icon-192.png' : './icons/icon-192.png',
    lang: 'tr',
    renotify: true,
    requireInteraction: true,
    vibrate: [300, 120, 300, 120, 300],
    timestamp: Date.now(),
    data: { url: d.url || './isletme/#/berber' },
  }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const target = new URL((e.notification.data && e.notification.data.url) || './isletme/#/berber', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    const biz = target.includes('/isletme/');
    const open = list.find((c) => (biz ? c.url.includes('/isletme/') : !c.url.includes('/isletme/')));
    if (open) { open.focus(); return open.navigate ? open.navigate(target).catch(() => {}) : undefined; }
    return self.clients.openWindow(target);
  }));
});
