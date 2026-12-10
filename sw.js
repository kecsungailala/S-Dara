/* S-DaRa — service worker: membuat aplikasi bisa dibuka & dipakai tanpa sinyal.
   Hanya menyimpan file aplikasi & pustaka. Data KPM TIDAK pernah lewat sini (tersimpan terenkripsi di IndexedDB). */
const VERSI = 'sdara-v1.0.0';
const INTI = ['./', './index.html', './manifest.webmanifest', './tessdata/ind.js', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png'];
const PUSTAKA = [
  'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js',
  'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/worker.min.js',
  'https://cdn.jsdelivr.net/npm/tesseract.js-core@5/tesseract-core-simd-lstm.wasm.js',
  'https://cdn.jsdelivr.net/npm/tesseract.js-core@5/tesseract-core-lstm.wasm.js',
  'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'
];
const HOST_PUSTAKA = ['cdn.jsdelivr.net', 'cdnjs.cloudflare.com'];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(VERSI);
    await c.addAll(INTI);
    // pustaka diunduh di latar; jika gagal (sinyal lemah) akan disimpan saat pertama dipakai
    await Promise.all(PUSTAKA.map(u => fetch(u, { mode: 'cors' }).then(r => r.ok && c.put(u, r)).catch(() => {})));
    self.skipWaiting();
  })());
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== VERSI) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // halaman utama: coba internet dulu (agar pembaruan cepat sampai), jika gagal pakai salinan
  if (req.mode === 'navigate' || (url.origin === location.origin && url.pathname.endsWith('/index.html'))) {
    e.respondWith(fetch(req).then(r => { const k = r.clone(); caches.open(VERSI).then(c => c.put('./index.html', k)); return r; })
      .catch(() => caches.match('./index.html').then(r => r || caches.match('./'))));
    return;
  }
  // file aplikasi & pustaka: pakai salinan dulu, ambil dari internet bila belum ada
  if (url.origin === location.origin || HOST_PUSTAKA.includes(url.hostname)) {
    e.respondWith(caches.match(req.url).then(hit => hit || fetch(req).then(r => {
      if (r && (r.ok || r.type === 'opaque')) { const k = r.clone(); caches.open(VERSI).then(c => c.put(req.url, k)); }
      return r;
    })));
  }
});
