// Titik masuk aplikasi. Script Supabase dimuat di sini (bukan di HTML) supaya
// CDN yang lambat atau diblokir tidak menahan seluruh halaman. Ada sumber cadangan
// dan batas waktu; kalau tetap gagal, layar login menampilkan pesannya.
// Layar tidak boleh kosong.

// Daftarkan service worker (agar bisa di-install sebagai aplikasi tanpa bar alamat).
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}

const SUPABASE_SOURCES = [
  'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js',
  'https://fastly.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js',
  'https://unpkg.com/@supabase/supabase-js@2.45.4/dist/umd/supabase.js'
];

// Error yang tak tertangkap saat memuat ditampilkan, bukan dibiarkan putih.
window.addEventListener('error', e => {
  const boot = document.getElementById('boot');
  if (boot && !boot.hidden) fail('Aplikasi gagal dibuka (' + (e.message || 'kesalahan tidak diketahui') + '). Muat ulang halaman.');
});

let timer = null;
function fail(msg) {
  clearTimeout(timer);
  View.showLogin();
  View.setLoginError(msg);
}

// Memuat satu sumber dengan batas waktu 8 detik.
function loadScript(src) {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    const t = setTimeout(() => { s.remove(); reject(new Error('lambat')); }, 8000);
    s.onload = () => { clearTimeout(t); resolve(); };
    s.onerror = () => { clearTimeout(t); s.remove(); reject(new Error('gagal')); };
    s.src = src;
    document.head.appendChild(s);
  });
}

async function loadSupabase() {
  if (typeof supabase !== 'undefined') return;
  for (const src of SUPABASE_SOURCES) {
    try { await loadScript(src); if (typeof supabase !== 'undefined') return; } catch (_) { /* coba sumber berikutnya */ }
  }
  throw new Error('Layanan login belum termuat. Periksa koneksi internet, lalu muat ulang halaman.');
}

Controller.init();
loadSupabase()
  .then(() => {
    if (!Model.connect()) throw new Error('Layanan login belum siap. Muat ulang halaman.');
    // Jika pemeriksaan sesi belum selesai dalam 10 detik, tampilkan form login saja.
    // Form tetap bisa dipakai; kalau sesi ternyata ada, aplikasi tampil begitu selesai.
    timer = setTimeout(() => View.showLogin(), 10000);
    Model.onAuthChange(session => { clearTimeout(timer); Controller.onSession(session); });
    return Model.getSession().then(session => { clearTimeout(timer); return Controller.onSession(session); });
  })
  .catch(err => fail(err && err.message ? err.message : 'Aplikasi gagal dibuka. Muat ulang halaman.'));
