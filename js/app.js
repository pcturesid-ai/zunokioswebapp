// Titik masuk aplikasi: pasang handler, lalu ikuti status login dari Supabase.
Controller.init();
if (!Model.ready) {
  // Script Supabase tidak termuat: tampilkan layar login dengan pesan, bukan halaman kosong.
  View.showLogin();
  View.setLoginError('Layanan login belum termuat. Periksa koneksi internet, lalu muat ulang halaman.');
} else {
  Model.onAuthChange(session => Controller.onSession(session));
  Model.getSession().then(session => Controller.onSession(session));
}
