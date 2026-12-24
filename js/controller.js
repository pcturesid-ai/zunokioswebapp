/*
 * CONTROLLER: menghubungkan aksi pengguna (login, klik, isian form, filter)
 * ke Model dan View. Tidak menyusun HTML sendiri.
 */
const Controller = (() => {
  let lastDeleted = null;
  let inApp = false;

  // Batas waktu untuk permintaan ke server, supaya tombol tidak menunggu selamanya.
  function withTimeout(promise, ms = 15000) {
    let t;
    const limit = new Promise((_, reject) => {
      t = setTimeout(() => reject(new Error('timeout')), ms);
    });
    return Promise.race([promise, limit]).finally(() => clearTimeout(t));
  }

  // Kunci tombol login selagi permintaan berjalan, dan beri teks status.
  function busy(on, which) {
    const form = document.getElementById('login-form');
    const signup = document.getElementById('signup');
    const submit = form.querySelector('button[type="submit"]');
    form.setAttribute('aria-busy', String(on));
    [signup, submit].forEach(b => { b.disabled = on; });
    submit.textContent = on && which === 'masuk' ? 'Memproses…' : 'Masuk';
    signup.textContent = on && which === 'daftar' ? 'Memproses…' : 'Daftar';
  }

  // Pesan kesalahan dalam bahasa Indonesia untuk kesalahan umum dari Supabase.
  function friendly(err) {
    const m = (err && err.message) || '';
    if (m === 'timeout') return 'Server tidak merespons. Periksa koneksi internet, lalu coba lagi.';
    if (/failed to fetch|networkerror|load failed|network request/i.test(m)) return 'Tidak bisa terhubung ke server. Periksa koneksi internet, lalu coba lagi.';
    if (/invalid login/i.test(m)) return 'Email atau kata sandi salah.';
    if (/already registered|already been registered/i.test(m)) return 'Email sudah terdaftar. Coba masuk.';
    if (/email not confirmed/i.test(m)) return 'Email belum dikonfirmasi. Cek kotak masuk kamu.';
    if (/at least 6|least 6/i.test(m)) return 'Kata sandi minimal 6 karakter.';
    return m || 'Terjadi kesalahan. Coba lagi.';
  }

  function validate({ tgl, kategori, harga, modal }) {
    if (!tgl) return 'Isi tanggal transaksi.';
    if (!kategori) return 'Pilih produk dulu. Kalau belum ada, tambah di menu Produk.';
    if (!(harga > 0)) return 'Isi nominal lebih dari nol.';
    if (modal > harga) return 'Modal lebih besar dari harga jual. Cek lagi angkanya.';
    return '';
  }

  // Dipanggil setiap kali status login berubah.
  async function onSession(session) {
    if (!session) {
      inApp = false;
      View.showLogin();
      return;
    }
    View.setEmail(session.user && session.user.email);
    if (inApp) return; // misalnya perpanjangan token: jangan reset form
    inApp = true;
    try {
      await Promise.all([Model.load(), Model.loadProduk(), Model.loadOperator(), Model.loadLayanan()]);
    } catch (err) {
      View.toast('Gagal memuat data: ' + friendly(err));
    }
    View.showApp();
    View.start();
  }

  async function onLogin(e) {
    e.preventDefault();
    const f = new FormData(e.target);
    View.setLoginError('');
    busy(true, 'masuk');
    try {
      await withTimeout(Model.signIn(String(f.get('email')).trim(), String(f.get('password'))));
    } catch (err) {
      View.setLoginError(friendly(err));
    } finally {
      busy(false);
    }
  }

  async function onSignup() {
    const form = document.getElementById('login-form');
    if (!form.reportValidity()) return;
    const f = new FormData(form);
    View.setLoginError('');
    busy(true, 'daftar');
    try {
      const session = await withTimeout(Model.signUp(String(f.get('email')).trim(), String(f.get('password'))));
      if (!session) View.toast('Akun dibuat. Cek email untuk konfirmasi, lalu masuk.');
    } catch (err) {
      View.setLoginError(friendly(err));
    } finally {
      busy(false);
    }
  }

  async function onLogout() {
    try {
      await Model.signOut();
    } catch (err) {
      View.toast('Gagal keluar: ' + friendly(err));
    }
  }

  // Ketuk produk di halaman layanan: langsung dicatat sebagai penjualan hari ini.
  // Nomor tujuan (kalau diisi) ikut dicatat di keterangan. Bisa dibatalkan lewat notifikasi.
  async function onQuickSale(id) {
    const p = Model.allProduk().find(x => String(x.id) === String(id));
    if (!p) return;
    const nomor = (document.getElementById('lnomor').value || '').trim();
    const entry = {
      tgl: Model.iso(Model.today),
      jenis: 'penjualan',
      kategori: p.kategori,
      ket: [p.submenu || p.sub, p.nama].filter(Boolean).join(' · '),
      nomor,
      harga: p.harga_jual,
      modal: p.modal
    };
    let row;
    try {
      row = await Model.add(entry);
    } catch (err) {
      View.toast('Gagal mencatat: ' + friendly(err));
      return;
    }
    document.getElementById('lnomor').value = '';
    View.renderAll();
    View.toast(`${p.nama} tercatat.`, async () => {
      try {
        await Model.removeById(row.id);
        View.renderAll();
      } catch (err) {
        View.toast('Gagal membatalkan: ' + friendly(err));
      }
    });
  }

  async function onSubmit(e) {
    e.preventDefault();
    const form = document.getElementById('form');
    const f = new FormData(form);
    const jenis = f.get('jenis');
    let kategori = String(f.get('kategori') || '');
    let ket = String(f.get('ket') || '').trim();
    if (jenis === 'penjualan') {
      // Pilihan berupa id produk: kategori yang disimpan adalah jenis layanannya (untuk ikon),
      // dan nama produk ikut dicatat di keterangan.
      const p = Model.allProduk().find(x => String(x.id) === kategori);
      kategori = p ? p.kategori : '';
      if (p) ket = [p.nama, ket].filter(Boolean).join(' · ');
    }
    const entry = {
      tgl: f.get('tgl'),
      jenis,
      kategori,
      ket,
      harga: Number(f.get('harga')),
      modal: jenis === 'penjualan' ? Number(f.get('modal') || 0) : 0
    };
    const msg = validate(entry);
    if (msg) { View.showError(msg); return; }
    try {
      await Model.add(entry);
    } catch (err) {
      View.showError('Gagal menyimpan: ' + friendly(err));
      return;
    }
    View.clearError();
    form.reset();
    View.setDefaults();
    View.renderAll();
    View.toast('Transaksi tersimpan.');
  }

  function validateProduk({ nama, kategori, harga_jual, modal }) {
    if (!nama) return 'Isi nama produk.';
    if (!kategori) return 'Pilih jenis layanan.';
    if (!(harga_jual > 0)) return 'Isi harga jual lebih dari nol.';
    if (modal > harga_jual) return 'Modal lebih besar dari harga jual. Cek lagi angkanya.';
    return '';
  }

  async function onSaveProduk(e) {
    e.preventDefault();
    const f = new FormData(e.target);
    const pid = String(f.get('pid') || '');
    const p = {
      id: pid ? Number(pid) : undefined,
      nama: String(f.get('nama') || '').trim(),
      kategori: String(f.get('kategori') || '').trim(),
      operator: String(f.get('operator') || '').trim(),
      sub: String(f.get('sub') || '').trim(),
      submenu: String(f.get('submenu') || '').trim(),
      harga_jual: Number(f.get('harga_jual')),
      modal: Number(f.get('modal') || 0),
      aktif: f.get('aktif') === 'on',
      kode_produk: String(f.get('kode_produk') || '').trim(),
      kode_vendor: String(f.get('kode_vendor') || '').trim(),
      harga_vendor: String(f.get('harga_vendor') || '').trim() === '' ? null : Number(f.get('harga_vendor')),
      markup: String(f.get('markup') || '').trim() === '' ? null : Number(f.get('markup'))
    };
    const msg = validateProduk(p);
    if (msg) { View.setProdukError(msg); return; }
    try {
      await Model.saveProduk(p);
    } catch (err) {
      View.setProdukError('Gagal menyimpan produk: ' + friendly(err));
      return;
    }
    View.resetProdukForm();
    View.renderAll();
    View.toast('Produk tersimpan.');
  }

  // Tambah operator dari dashboard. Nama yang sama tidak boleh dobel.
  async function onAddOperator(e) {
    e.preventDefault();
    const input = e.target.querySelector('input[name=nama]');
    const nama = String(input.value || '').trim();
    if (!nama) { View.toast('Tulis nama operator dulu.'); return; }
    try {
      await Model.addOperator(nama);
      input.value = '';
      View.renderAll();
      View.toast(`Operator ${nama} ditambahkan.`);
    } catch (err) {
      View.toast(err && err.code === '23505' ? `Operator ${nama} sudah ada.` : 'Gagal menambah operator: ' + friendly(err));
    }
  }

  // Tambah layanan dari dashboard. Nama yang sama tidak boleh dobel.
  async function onAddLayanan(e) {
    e.preventDefault();
    const input = e.target.querySelector('input[name=nama]');
    const nama = String(input.value || '').trim();
    if (!nama) { View.toast('Tulis nama layanan dulu.'); return; }
    try {
      await Model.addLayanan(nama);
      input.value = '';
      View.renderAll();
      View.toast(`Layanan ${nama} ditambahkan.`);
    } catch (err) {
      View.toast(err && err.code === '23505' ? `Layanan ${nama} sudah ada.` : 'Gagal menambah layanan: ' + friendly(err));
    }
  }

  async function onRemoveLayanan(id) {
    const l = Model.allLayanan().find(x => String(x.id) === String(id));
    if (!l) return;
    if (!confirm(`Hapus layanan "${l.nama}" dari beranda? Produk di layanan ini tetap ada.`)) return;
    try {
      await Model.removeLayanan(l.id);
      View.renderAll();
      View.toast(`Layanan ${l.nama} dihapus.`);
    } catch (err) {
      View.toast('Gagal menghapus layanan: ' + friendly(err));
    }
  }

  async function onSeedLayanan() {
    try {
      await Model.seedLayanan();
      View.renderAll();
      View.toast('Layanan standar sudah diisi.');
    } catch (err) {
      View.toast('Gagal mengisi layanan: ' + friendly(err));
    }
  }

  async function onRemoveOperator(id) {
    const op = Model.allOperator().find(o => String(o.id) === String(id));
    if (!op) return;
    if (!confirm(`Hapus operator "${op.nama}"? Produk yang memakainya tetap ada, operatornya dikosongkan.`)) return;
    try {
      await Model.removeOperator(op.id);
      View.renderAll();
      View.toast(`Operator ${op.nama} dihapus.`);
    } catch (err) {
      View.toast('Gagal menghapus operator: ' + friendly(err));
    }
  }

  async function onDeleteProduk(id) {
    const p = Model.allProduk().find(x => String(x.id) === String(id));
    if (!p) return;
    if (!confirm(`Hapus produk "${p.nama}"? Riwayat transaksi tidak ikut terhapus.`)) return;
    try {
      await Model.deleteProduk(p.id);
      View.resetProdukForm();
      View.renderAll();
      View.toast('Produk dihapus.');
    } catch (err) {
      View.toast('Gagal menghapus produk: ' + friendly(err));
    }
  }

  async function onToggleProduk(id) {
    const p = Model.allProduk().find(x => x.id === id);
    if (!p) return;
    try {
      await Model.saveProduk({ ...p, aktif: !p.aktif });
    } catch (err) {
      View.toast('Gagal mengubah produk: ' + friendly(err));
      return;
    }
    View.renderAll();
  }

  async function onDelete(id) {
    let removed;
    try {
      removed = await Model.removeById(id);
    } catch (err) {
      View.toast('Gagal menghapus: ' + friendly(err));
      return;
    }
    if (!removed) return;
    lastDeleted = removed;
    View.renderAll();
    View.toast('Transaksi dihapus.', async () => {
      if (!lastDeleted) return;
      try {
        await Model.restore(lastDeleted);
        lastDeleted = null;
        View.renderAll();
      } catch (err) {
        View.toast('Gagal membatalkan: ' + friendly(err));
      }
    });
  }

  async function onResetSample() {
    try {
      await Model.removeSample();
    } catch (err) {
      View.toast('Gagal menghapus data contoh: ' + friendly(err));
      return;
    }
    View.renderAll();
    View.toast('Data contoh dihapus.');
  }

  // Salin ID transaksi dan bagikan detail lewat fitur bagikan HP (kalau ada), atau salin teksnya.
  async function onSalinId() {
    try {
      await navigator.clipboard.writeText(String(View.detailId()));
      View.toast('ID transaksi disalin.');
    } catch (err) {
      View.toast('Tidak bisa menyalin. Pilih angkanya lalu salin manual.');
    }
  }

  async function onBagikan() {
    const text = View.detailText();
    if (!text) return;
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Detail Transaksi', text });
        return;
      }
      await navigator.clipboard.writeText(text);
      View.toast('Detail disalin. Tempel untuk dibagikan.');
    } catch (err) {
      if (err && err.name === 'AbortError') return;
      View.toast('Gagal membagikan. Coba lagi.');
    }
  }

  function onClick(e) {
    const nav = e.target.closest('[data-view],[data-goto]');
    if (nav) { View.showView(nav.dataset.view || nav.dataset.goto); return; }

    const svc = e.target.closest('[data-svc]');
    if (svc) { View.openLayanan(svc.dataset.svc); return; }
    const sale = e.target.closest('[data-sale]');
    if (sale) { onQuickSale(sale.dataset.sale); return; }

    const del = e.target.closest('[data-del]');
    if (del) { onDelete(Number(del.dataset.del)); return; }

    const detail = e.target.closest('[data-detail]');
    if (detail) { View.openDetail(detail.dataset.detail); return; }
    if (e.target.closest('#dsalin')) { onSalinId(); return; }
    if (e.target.closest('#dbagikan')) { onBagikan(); return; }
    if (e.target.closest('#dcetak')) { window.print(); return; }

    const ed = e.target.closest('[data-edit]');
    if (ed) {
      const p = Model.allProduk().find(x => String(x.id) === ed.dataset.edit);
      if (p) View.fillProdukForm(p);
      return;
    }
    if (e.target.closest('#lback')) { View.lBack(); return; }
    const lgo = e.target.closest('[data-lgo]');
    if (lgo) { View.lGo(lgo.dataset.lgo); return; }
    const chip = e.target.closest('[data-chip]');
    if (chip) { View.setKFilter({ chip: chip.dataset.chip }); return; }
    const lydel = e.target.closest('[data-ly-del]');
    if (lydel) { onRemoveLayanan(lydel.dataset.lyDel); return; }
    if (e.target.closest('#lyseed')) { onSeedLayanan(); return; }
    const opdel = e.target.closest('[data-op-del]');
    if (opdel) { onRemoveOperator(opdel.dataset.opDel); return; }
    const hapusProduk = e.target.closest('[data-hapus-produk]');
    if (hapusProduk) { onDeleteProduk(hapusProduk.dataset.hapusProduk); return; }
    const tg = e.target.closest('[data-toggle]');
    if (tg) { onToggleProduk(Number(tg.dataset.toggle)); return; }
    if (e.target.closest('#pbatal')) { View.resetProdukForm(); return; }
    if (e.target.closest('#ptambah')) { View.openProdukForm(); return; }

    const day = e.target.closest('[data-day]');
    if (day) { Model.setCalSel(day.dataset.day); View.renderCal(); return; }

    if (e.target.closest('#prev')) { Model.shiftCalMonth(-1); View.renderCal(); return; }
    if (e.target.closest('#next')) { Model.shiftCalMonth(1); View.renderCal(); return; }
    if (e.target.closest('#reset')) { onResetSample(); return; }
    if (e.target.closest('#alogout')) { onLogout(); return; }
    if (e.target.closest('#eye')) { Model.ui.hideAmt = !Model.ui.hideAmt; View.renderAll(); return; }
    if (e.target.closest('#q-keluar')) {
      document.getElementById('fj').value = 'pengeluaran';
      View.showView('transaksi');
      return;
    }

    if (e.target.closest('#catat')) {
      View.setFormDate(Model.ui.calSel);
      View.showView('transaksi');
      View.focusKet();
    }
  }

  function init() {
    document.getElementById('login-form').addEventListener('submit', onLogin);
    document.getElementById('signup').addEventListener('click', onSignup);

    const form = document.getElementById('form');
    form.addEventListener('change', e => {
      if (e.target.name === 'jenis') View.syncJenis();
      if (e.target.name === 'kategori' && form.jenis.value === 'penjualan') View.fillFromProduk(e.target.value);
      if (e.target.id === 'ksort') View.setKFilter({ sort: e.target.value });
    });
    form.addEventListener('input', e => {
      if (e.target.id === 'ksearch') View.setKFilter({ q: e.target.value });
    });
    document.getElementById('lsearch').addEventListener('input', e => View.setLFilter({ q: e.target.value }));
    document.getElementById('lsort').addEventListener('change', e => View.setLFilter({ sort: e.target.value }));
    document.getElementById('pksearch').addEventListener('input', e => View.setPFilter({ q: e.target.value }));
    document.getElementById('pksort').addEventListener('change', e => View.setPFilter({ sort: e.target.value }));
    form.addEventListener('submit', onSubmit);
    document.getElementById('pform').addEventListener('submit', onSaveProduk);
    document.getElementById('opform').addEventListener('submit', onAddOperator);
    document.getElementById('lyform').addEventListener('submit', onAddLayanan);
    document.getElementById('q').addEventListener('input', () => View.renderList());
    document.getElementById('fj').addEventListener('change', () => View.renderList());
    document.getElementById('fd').addEventListener('change', () => View.renderList());
    document.addEventListener('click', onClick);
  }

  return { init, onSession };
})();
