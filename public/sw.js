// Service worker minimal: diperlukan agar aplikasi bisa di-install.
// Tidak menyimpan cache, sehingga data dan tampilan selalu dari server.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', () => {});
