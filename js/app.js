// Titik masuk aplikasi: pasang handler, lalu ikuti status login dari Supabase.
// Layar tidak boleh kosong: kalau ada yang gagal, tampilkan layar login dengan pesan.

// Error yang tak tertangkap saat memuat (mis. script gagal) ditampilkan, bukan dibiarkan putih.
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

try {
  Controller.init();
  if (!Model.ready) {
    fail('Layanan login belum termuat. Periksa koneksi internet, lalu muat ulang halaman.');
  } else {
    // Jika server tidak menjawab dalam 10 detik, jangan biarkan layar memuat terus.
    timer = setTimeout(() => fail('Belum bisa terhubung ke server. Periksa koneksi internet, lalu muat ulang halaman.'), 10000);
    Model.onAuthChange(session => { clearTimeout(timer); Controller.onSession(session); });
    Model.getSession()
      .then(session => { clearTimeout(timer); return Controller.onSession(session); })
      .catch(err => fail('Gagal memeriksa login: ' + (err && err.message ? err.message : 'kesalahan tidak diketahui')));
  }
} catch (err) {
  fail('Aplikasi gagal dibuka: ' + (err && err.message ? err.message : 'kesalahan tidak diketahui'));
}
