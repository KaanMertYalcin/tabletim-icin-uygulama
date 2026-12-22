/* Önce ağ (güncel sürüm), ağ yoksa ya da yavaşsa saklanan kopya */
const DEPO = 'tugra-taslari-onbellek-1';
const DOSYALAR = ['./', 'manifest.webmanifest', 'ikon-192.png', 'ikon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(DEPO).then(d => d.addAll(DOSYALAR)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(a => Promise.all(a.filter(k => k.startsWith('tugra-taslari-') && k !== DEPO).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const anahtar = e.request.mode === 'navigate' ? './' : e.request;
  const ag = fetch(e.request);
  /* Kopyayı güncelleme işi yanıttan bağımsız sürer; hatası oyunu etkilemez */
  e.waitUntil(ag.then(y => {
    if (!y.ok) return;
    const kopya = y.clone();
    return caches.open(DEPO).then(d => d.put(anahtar, kopya));
  }).catch(() => {}));
  e.respondWith((async () => {
    const sakli = await caches.open(DEPO).then(d => d.match(anahtar)).catch(() => undefined);
    if (!sakli) return ag;
    const bekle = new Promise(t => setTimeout(() => t(sakli), 3000));
    return Promise.race([ag.then(y => y.ok ? y : sakli, () => sakli), bekle]);
  })());
});
