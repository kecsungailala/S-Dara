/* S-DaRa — service worker: membuat aplikasi bisa dibuka & dipakai tanpa sinyal.
   Hanya menyimpan file aplikasi & pustaka. Data KPM TIDAK pernah lewat sini (tersimpan terenkripsi di IndexedDB). */
const VERSI = 'sdara-v1.4.0';
// semua file aplikasi & pustaka ikut di paket ini — tidak ada unduhan dari server luar
const INTI = ['./', './index.html', './manifest.webmanifest', './tessdata/ind.js',
  './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png',
  './lib/tesseract.min.js', './lib/worker.min.js', './lib/xlsx.full.min.js',
  './lib/core/tesseract-core-simd-lstm.wasm.js', './lib/core/tesseract-core-lstm.wasm.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSI).then(c => c.addAll(INTI)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== VERSI) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url); if (url.origin !== location.origin) return;
  // halaman utama: coba internet dulu (agar pembaruan cepat sampai), jika gagal pakai salinan
  if (req.mode === 'navigate' || url.pathname.endsWith('/index.html')) {
    e.respondWith(fetch(req).then(r => { const k = r.clone(); caches.open(VERSI).then(c => c.put('./index.html', k)); return r; })
      .catch(() => caches.match('./index.html').then(r => r || caches.match('./'))));
    return;
  }
  // file lain: pakai salinan dulu, ambil dari internet bila belum ada
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req).then(r => {
    if (r && r.ok) { const k = r.clone(); caches.open(VERSI).then(c => c.put(req, k)); }
    return r;
  })));
});
