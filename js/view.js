/*
 * VIEW: menyusun dan menampilkan HTML dari data Model.
 * Tidak mengubah data sendiri. Perubahan data dilakukan lewat Controller.
 */
const View = (() => {
  const { today, iso, addDays, pad, ICON, LAYANAN, KAT_PENGELUARAN, sortFn } = Model;

  const rp = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 });
  const fmt = n => rp.format(n || 0);
  const short = n => n >= 1e6 ? (n / 1e6).toFixed(1).replace('.0', '') + ' jt' : n >= 1e3 ? Math.round(n / 1e3) + ' rb' : String(Math.round(n));
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fdate = t => new Date(t + 'T00:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });

  const $ = id => document.getElementById(id);
  const form = () => $('form');

  // Keadaan daftar produk: pilihan jenis, kata cari, urutan, dan produk yang sedang dipilih.
  let kSel = null;
  const kFilter = { chip: '', q: '', sort: 'murah' };
  const pFilter = { q: '', sort: 'nama' };
  const sortProduk = (list, sort) => {
    const arr = [...list];
    if (sort === 'mahal') arr.sort((a, b) => b.harga_jual - a.harga_jual);
    else if (sort === 'nama') arr.sort((a, b) => a.nama.localeCompare(b.nama, 'id'));
    else arr.sort((a, b) => a.harga_jual - b.harga_jual);
    return arr;
  };

  function iconHtml(kategori) {
    const f = ICON[kategori];
    return f ? `<img class="ico" src="assets/icons/${f}.png" alt="">` : '<span class="ico-empty" aria-hidden="true"></span>';
  }

  function rowHtml(t) {
    const pj = t.jenis === 'penjualan';
    return `<li class="row row-link" data-detail="${t.id}">
      ${iconHtml(t.kategori)}
      <div class="row-main">
        <p class="row-t">${esc(t.kategori)}${t.ket ? ' · ' + esc(t.ket) : ''}${t.contoh ? '<span class="tag">contoh</span>' : ''}</p>
        <p class="row-s">${fdate(t.tgl)}${pj ? ' · laba ' + fmt(t.harga - t.modal) : ''}</p>
      </div>
      <p class="row-n ${pj ? 'pos' : 'neg'}">${pj ? '+' : '−'}${fmt(t.harga)}</p>
      <button class="icon-btn" data-del="${t.id}" aria-label="Hapus transaksi ${esc(t.kategori)}">✕</button>
    </li>`;
  }

  function renderBanner() {
    const adaContoh = Model.hasSample();
    $('banner').hidden = !adaContoh;
    $('reset').hidden = !adaContoh;
  }

  function renderCards() {
    const t0 = iso(today), m = t0.slice(0, 7);
    const dHari = Model.forDay(t0);
    const dBulan = Model.forMonth(m);
    const a = Model.sumFor(dHari), b = Model.sumFor(dBulan);
    const cards = [
      ['Omzet hari ini', fmt(a.omzet), `${dHari.filter(t => t.jenis === 'penjualan').length} transaksi penjualan`, ''],
      ['Laba hari ini', fmt(a.laba), 'Harga jual dikurangi modal', a.laba < 0 ? 'bad' : 'good'],
      ['Pengeluaran bulan ini', fmt(b.keluar), 'Stok, sewa, listrik, dan lainnya', ''],
      ['Laba bersih bulan ini', fmt(b.bersih), 'Laba penjualan dikurangi pengeluaran', b.bersih < 0 ? 'bad' : 'good']
    ];
    $('cards').innerHTML = cards.map(([l, v, s, c]) =>
      `<article class="card ${c}"><p class="k">${l}</p><p class="v">${v}</p><p class="s">${s}</p></article>`
    ).join('');
  }

  function renderChart() {
    const svg = $('chart');
    // Lebar mengikuti kartu agar grafik memenuhi ruang dan teks tetap ukuran asli.
    const W = Math.max(300, svg.clientWidth || 520), H = 240, L = 60, R = 10, T = 10, B = 30;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const vals = [...Array(7)].map((_, i) => {
      const d = addDays(today, i - 6);
      const s = Model.sumFor(Model.forDay(iso(d)));
      return { o: s.omzet, l: s.laba, lab: d.toLocaleDateString('id-ID', { weekday: 'short' }) };
    });
    // Skala sumbu dibulatkan ke angka yang rapi (mis. 25 rb, 50 rb, 100 rb).
    const niceMax = m => {
      if (m <= 0) return 100000;
      const p = Math.pow(10, Math.floor(Math.log10(m)));
      const n = m / p;
      return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p;
    };
    const max = niceMax(Math.max(0, ...vals.map(v => v.o)));
    const y = v => T + (H - T - B) * (1 - v / max);
    let g = '';
    for (let k = 0; k <= 4; k++) {
      const v = max * k / 4, yy = y(v);
      g += `<line x1="${L}" x2="${W - R}" y1="${yy}" y2="${yy}" class="grid"/><text x="${L - 8}" y="${yy + 5}" text-anchor="end" class="ax">${short(v)}</text>`;
    }
    const gw = (W - L - R) / 7, bw = Math.min(20, gw * 0.32);
    vals.forEach((v, i) => {
      const cx = L + gw * i + gw / 2;
      const ho = (H - B) - y(v.o);
      const hl = Math.max(0, (H - B) - y(Math.max(0, v.l)));
      g += `<rect x="${cx - bw - 2}" y="${y(v.o)}" width="${bw}" height="${ho}" rx="4" class="bar-o"><title>Omzet ${fmt(v.o)}</title></rect>`;
      g += `<rect x="${cx + 2}" y="${(H - B) - hl}" width="${bw}" height="${hl}" rx="4" class="bar-l"><title>Laba ${fmt(v.l)}</title></rect>`;
      g += `<text x="${cx}" y="${H - 8}" text-anchor="middle" class="ax">${v.lab}</text>`;
    });
    svg.innerHTML = g;
  }

  function renderRecent() {
    const recent = Model.recent(6);
    $('recent').innerHTML = recent.length
      ? `<ul class="rows">${recent.map(rowHtml).join('')}</ul>`
      : '<p class="empty">Belum ada transaksi. Tambah transaksi pertama di menu Transaksi.</p>';
  }

  // Membaca nilai filter dari layar lalu menampilkan daftar yang cocok.
  function renderList() {
    const q = $('q').value.trim().toLowerCase();
    const j = $('fj').value;
    const d = $('fd').value;
    const list = Model.all()
      .filter(t => (!j || t.jenis === j) && (!d || t.tgl === d) && (!q || (t.kategori + ' ' + t.ket).toLowerCase().includes(q)))
      .sort(sortFn);
    const el = $('list');
    if (!list.length) {
      el.innerHTML = '<p class="empty">Tidak ada transaksi yang cocok.</p>';
    } else {
      el.innerHTML = `<ul class="rows">${list.slice(0, 200).map(rowHtml).join('')}</ul>` +
        (list.length > 200 ? `<p class="muted">Menampilkan 200 dari ${list.length} transaksi. Pakai filter untuk mempersempit.</p>` : '');
    }
    const s = Model.sumFor(list);
    $('sumbar').innerHTML =
      `<span>${list.length} transaksi</span><span>Omzet ${fmt(s.omzet)}</span><span>Laba ${fmt(s.laba)}</span><span>Pengeluaran ${fmt(s.keluar)}</span>`;
  }

  function renderCal() {
    const { calRef, calSel } = Model.ui;
    const y = calRef.getFullYear(), m = calRef.getMonth();
    $('cal-title').textContent = calRef.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
    const first = (new Date(y, m, 1).getDay() + 6) % 7;
    const n = new Date(y, m + 1, 0).getDate();
    const names = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
    let h = names.map(x => `<div class="dow">${x}</div>`).join('');
    for (let i = 0; i < first; i++) h += '<div class="cell empty" aria-hidden="true"></div>';
    for (let d = 1; d <= n; d++) {
      const key = `${y}-${pad(m + 1)}-${pad(d)}`;
      const list = Model.forDay(key);
      const s = Model.sumFor(list);
      const cls = ['cell', key === iso(today) ? 'is-today' : '', key === calSel ? 'is-sel' : ''].join(' ');
      h += `<button class="${cls}" data-day="${key}" aria-label="${d}, ${list.length} transaksi">
        <span class="dn">${d}</span>${list.length ? `<span class="dm">${s.omzet ? short(s.omzet) : list.length + ' catatan'}</span>` : ''}
      </button>`;
    }
    $('cal').innerHTML = h;
    renderCalDetail();
  }

  function renderCalDetail() {
    const calSel = Model.ui.calSel;
    const list = Model.forDay(calSel);
    const s = Model.sumFor(list);
    const lbl = new Date(calSel + 'T00:00:00').toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    $('cal-detail').innerHTML =
      `<div class="panel-head"><div><h2>${lbl}</h2><p class="muted">Omzet ${fmt(s.omzet)} · Laba ${fmt(s.laba)} · Pengeluaran ${fmt(s.keluar)}</p></div><button class="btn ghost" id="catat">Catat di tanggal ini</button></div>` +
      (list.length ? `<ul class="rows">${list.map(rowHtml).join('')}</ul>` : '<p class="empty">Belum ada transaksi di tanggal ini.</p>');
  }

  // Header ringkasan: sapaan sesuai jam, omzet hari ini, dan laba bulan ini.
  function greeting() {
    const h = new Date().getHours();
    if (h < 11) return 'Selamat Pagi';
    if (h < 15) return 'Selamat Siang';
    if (h < 18) return 'Selamat Sore';
    return 'Selamat Malam';
  }

  function renderHero() {
    const t0 = iso(today), m = t0.slice(0, 7);
    const hide = Model.ui.hideAmt;
    const money = n => hide ? 'Rp ••••••' : fmt(n);
    $('greet').textContent = greeting() + ', Zuno Kios';
    $('stat-omzet').textContent = money(Model.sumFor(Model.forDay(t0)).omzet);
    $('stat-laba').textContent = money(Model.sumFor(Model.forMonth(m)).laba);
    const eye = $('eye');
    eye.setAttribute('aria-pressed', String(hide));
    eye.style.opacity = hide ? '.5' : '1';
  }

  // ---- Beranda: grid layanan seperti menu Best Seller ----
  function renderGrid() {
    const list = Model.allLayanan();
    $('grid-layanan').innerHTML = list.length
      ? list.map(({ nama }) =>
        `<button type="button" class="lay" data-svc="${esc(nama)}">${layIco(nama)}<span>${esc(nama)}</span></button>`
      ).join('')
      : '<p class="empty lay-kosong">Belum ada layanan. Tambah di Produk › Layanan.</p>';
  }

  // ---- Halaman layanan: header, kolom nomor tujuan, dan produk jenis itu ----
  let curSvc = null;
  const lFilter = { q: '', sort: 'murah' };
  // Pilihan menu yang sudah dibuka, mis. ['Indosat', 'Isi Ulang Kuota', 'Freedom Internet Harian'].
  const lPath = [];
  const LEVELS = ['operator', 'sub', 'submenu'];

  function openLayanan(nama) {
    curSvc = nama;
    lPath.length = 0;
    lFilter.q = '';
    $('lsearch').value = '';
    $('lnomor').value = '';
    showView('layanan');
  }

  function renderLayanan() {
    if (!curSvc || $('v-layanan').hidden) return;
    const ico = $('lhead-ico');
    const f = ICON[curSvc];
    ico.hidden = !f;
    if (f) ico.src = `assets/icons/${f}.png`;
    $('lhead-nama').textContent = curSvc;
    const semua = Model.produkAktif().filter(p => p.kategori === curSvc);
    const prodBtn = p => `<button type="button" class="prod prod-btn" data-sale="${p.id}">
          <span class="prod-txt"><span class="prod-n">${esc(p.nama)}</span><small>Ketuk untuk mencatat</small></span>
          <span class="prod-p">${fmt(p.harga_jual)}</span>
        </button>`;
    const q = lFilter.q.trim().toLowerCase();
    // Pencarian: semua paket layanan ini dalam satu daftar, lengkap dengan jalurnya.
    if (q) {
      const hasil = sortProduk(semua.filter(p =>
        (p.nama + ' ' + (p.operator || '') + ' ' + (p.sub || '') + ' ' + (p.submenu || '')).toLowerCase().includes(q)), lFilter.sort);
      $('lcrumb').textContent = curSvc;
      $('llist').innerHTML = hasil.length ? hasil.map(prodBtn).join('') : '<p class="empty">Tidak ada paket yang cocok.</p>';
      return;
    }
    // Menu bertingkat: hanya paket yang cocok dengan pilihan yang sudah dibuka.
    const dalam = semua.filter(p => lPath.every((v, i) => p[LEVELS[i]] === v));
    $('lcrumb').textContent = [curSvc, ...lPath].join(' › ');
    const kunci = LEVELS[lPath.length];
    // Paket yang punya level berikutnya jadi menu; yang tidak punya langsung jadi produk.
    const menu = new Map();
    const langsung = [];
    dalam.forEach(p => {
      const v = kunci ? p[kunci] : null;
      if (v) menu.set(v, (menu.get(v) || 0) + 1);
      else langsung.push(p);
    });
    const menuHtml = [...menu.keys()].sort((a, b) => a.localeCompare(b, 'id')).map(v =>
      `<button type="button" class="mrow" data-lgo="${esc(v)}"><span class="mrow-t">${esc(v)}</span><span class="mrow-n">${menu.get(v)} paket</span><span class="akun-chev" aria-hidden="true">›</span></button>`
    ).join('');
    const produkHtml = sortProduk(langsung, lFilter.sort).map(prodBtn).join('');
    $('llist').innerHTML = (menuHtml || produkHtml)
      ? menuHtml + produkHtml
      : `<p class="empty">Belum ada produk ${esc(curSvc)}. Tambah di menu Produk.</p>`;
  }

  // Masuk ke menu berikutnya, atau kembali satu tingkat. Kalau sudah di paling atas, kembali ke Beranda.
  function lGo(nilai) {
    lPath.push(nilai);
    renderLayanan();
  }
  function lBack() {
    if (lPath.length) { lPath.pop(); renderLayanan(); }
    else showView('ringkasan');
  }

  // ---- Detail transaksi: tampilan struk untuk setiap transaksi yang sudah tercatat ----
  let curDetail = null;
  const WIB = { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' };

  function openDetail(id) {
    curDetail = Number(id);
    showView('detail');
  }

  function detailId() { return curDetail; }

  function findDetail() {
    return curDetail == null ? null : Model.all().find(t => t.id === curDetail) || null;
  }

  function waktuOf(t) {
    return t.created_at ? new Date(t.created_at).toLocaleString('id-ID', WIB) + ' WIB' : fdate(t.tgl);
  }

  function renderDetail() {
    if (curDetail == null || $('v-detail').hidden) return;
    const t = findDetail();
    if (!t) { $('detail-card').innerHTML = '<p class="empty">Transaksi tidak ditemukan.</p>'; return; }
    const pj = t.jenis === 'penjualan';
    const baris = (k, v) => `<div class="rrow"><span>${k}</span><span>${v}</span></div>`;
    const info = [
      baris('Tanggal', esc(waktuOf(t))),
      baris('Jenis', pj ? 'Penjualan' : 'Pengeluaran'),
      baris('Layanan', esc(t.kategori)),
      pj ? baris('Nomor tujuan', t.nomor ? esc(t.nomor) : '—') : baris('Keterangan', t.ket ? esc(t.ket) : '—')
    ].join('');
    const harga = pj
      ? baris('Harga jual', fmt(t.harga)) + baris('Modal', fmt(t.modal)) + baris('Laba', fmt(t.harga - t.modal))
      : baris('Nominal', fmt(t.harga));
    $('detail-card').innerHTML = `
      <div class="rstatus">
        <span class="rstatus-ico" aria-hidden="true"><svg viewBox="0 0 24 24" width="24" height="24"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 12.5l2.7 2.6L16 9.6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
        <div><strong>Transaksi Berhasil</strong><small>${esc(t.kategori)} berhasil dicatat</small></div>
      </div>
      <p class="rtitle">${esc(pj ? (t.ket || t.kategori) : t.kategori)}</p>
      <div class="rbox">
        <div><small>ID transaksi</small><strong>${t.id}</strong></div>
        <button class="btn ghost" type="button" id="dsalin">Salin</button>
      </div>
      <div class="rrows">${info}</div>
      <p class="rsec">Rincian harga</p>
      <div class="rrows">${harga}</div>`;
  }

  // Teks ringkas untuk dibagikan.
  function detailText() {
    const t = findDetail();
    if (!t) return '';
    const pj = t.jenis === 'penjualan';
    return [
      'Transaksi Berhasil',
      pj ? (t.ket || t.kategori) : t.kategori,
      `Tanggal: ${waktuOf(t)}`,
      `ID transaksi: ${t.id}`,
      `Layanan: ${t.kategori}`,
      pj && t.nomor ? `Nomor tujuan: ${t.nomor}` : null,
      pj ? `Harga jual: ${fmt(t.harga)}` : `Nominal: ${fmt(t.harga)}`,
      pj ? `Laba: ${fmt(t.harga - t.modal)}` : null,
      '— Zuno Kios'
    ].filter(Boolean).join('\n');
  }

  // Saran submenu hanya dari data produk.
  function fillSubmenuList() {
    const subs = new Set(Model.allProduk().map(p => p.submenu).filter(Boolean));
    $('submenus').innerHTML = [...subs].sort((a, b) => a.localeCompare(b, 'id'))
      .map(s => `<option value="${esc(s)}"></option>`).join('');
  }

  // Daftar operator milik pengguna, dengan tombol hapus.
  function renderOperatorList() {
    const ops = Model.allOperator();
    $('opcount').textContent = ops.length;
    $('oplist').innerHTML = ops.length
      ? ops.map(o => `<span class="opchip">${esc(o.nama)}<button type="button" data-op-del="${o.id}" aria-label="Hapus ${esc(o.nama)}">×</button></span>`).join('')
      : '<p class="empty">Belum ada operator. Tambah di atas.</p>';
  }

  // Ikon layanan: gambar bawaan kalau ada, kalau tidak huruf pertama namanya.
  function layIco(nama) {
    return imgHtml(nama) || `<span class="lay-init" aria-hidden="true">${esc(nama.charAt(0).toUpperCase())}</span>`;
  }

  // Daftar layanan di panel Produk › Layanan.
  function renderLayananList() {
    const list = Model.allLayanan();
    $('lycount').textContent = list.length;
    $('lylist').innerHTML = (list.length
      ? list.map(l => `<span class="opchip">${esc(l.nama)}<button type="button" data-ly-del="${l.id}" aria-label="Hapus ${esc(l.nama)}">×</button></span>`).join('')
      : '<p class="empty">Belum ada layanan.</p>')
      + '<button type="button" class="btn" id="lyseed" style="width:100%;margin-top:12px">Isi layanan standar (yang belum ada)</button>';
  }

  function setLFilter(patch) {
    Object.assign(lFilter, patch);
    renderLayanan();
  }

  // Saran isian hanya dari data sendiri: operator yang dibuat di dashboard dan yang dipakai produk.
  function fillOperatorList() {
    const ops = new Set([...Model.allOperator().map(o => o.nama), ...Model.allProduk().map(p => p.operator).filter(Boolean)]);
    $('operators').innerHTML = [...ops].sort((a, b) => a.localeCompare(b, 'id'))
      .map(o => `<option value="${esc(o)}"></option>`).join('');
  }

  // Saran kategori paket hanya dari data produk.
  function fillSubList() {
    const subs = new Set(Model.allProduk().map(p => p.sub).filter(Boolean));
    $('subs').innerHTML = [...subs].sort((a, b) => a.localeCompare(b, 'id'))
      .map(s => `<option value="${esc(s)}"></option>`).join('');
  }

  function setEmail(email) {
    $('aemail').textContent = email || '-';
    $('aavatar').textContent = (email || 'Z').charAt(0).toUpperCase();
  }

  let chartResizeBound = false;

  function renderAll() {
    if (!chartResizeBound) {
      chartResizeBound = true;
      window.addEventListener('resize', () => { if (!$('v-ringkasan').hidden) renderChart(); });
    }
    renderHero();
    renderBanner();
    renderGrid();
    renderCards();
    renderChart();
    renderRecent();
    renderList();
    renderCal();
    renderProdukList();
    renderLayanan();
    renderDetail();
    fillOperatorList();
    fillSubList();
    renderOperatorList();
    renderLayananList();
    fillSubmenuList();
    fillJenisOptions();
  }

  function showView(name) {
    document.querySelectorAll('.view').forEach(s => { s.hidden = s.id !== 'v-' + name; });
    // Halaman layanan adalah turunan Beranda, jadi menu Beranda tetap menyala.
    const navName = { layanan: 'ringkasan', detail: 'transaksi' }[name] || name;
    document.querySelectorAll('.nav-btn').forEach(b => {
      const on = b.dataset.view === navName;
      b.classList.toggle('is-on', on);
      if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    // Daftar produk di form Transaksi ikut diperbarui setiap form dibuka.
    if (name === 'transaksi') syncJenis();
    renderAll();
  }

  // Form: penjualan memilih dari produk yang aktif, pengeluaran memakai daftar kategori biasa.
  function syncJenis() {
    const j = form().jenis.value;
    const pj = j === 'penjualan';
    const kat = $('kat');
    if (pj) {
      const list = Model.produkAktif();
      if (!list.length) {
        kat.className = '';
        kat.innerHTML = '<p class="empty">Belum ada produk. <button class="btn ghost" type="button" data-goto="produk">Tambah produk</button></p>';
      } else {
        kat.className = 'kat-wrap';
        kat.innerHTML = `<div class="kchips" id="kchips"></div>
          <div class="kbar"><input type="search" id="ksearch" placeholder="Cari produk" aria-label="Cari produk"><select id="ksort" aria-label="Urutkan"><option value="murah">Termurah</option><option value="mahal">Termahal</option><option value="nama">Nama</option></select></div>
          <div id="kheader"></div><div id="klist" class="prod-list"></div>`;
        kSel = null;
        renderKList();
      }
    } else {
      kat.className = '';
      kat.innerHTML = `<label class="kat-sel"><span>Kategori</span><select name="kategori">${KAT_PENGELUARAN.map(x => `<option>${x}</option>`).join('')}</select></label>`;
    }
    $('lbl-modal').hidden = !pj;
    document.querySelector('#lbl-harga span').textContent = pj ? 'Harga jual' : 'Nominal';
  }

  // Mengisi harga jual dan modal sesuai produk yang dipilih; tetap bisa diubah.
  function fillFromProduk(id) {
    const p = Model.allProduk().find(x => String(x.id) === String(id));
    if (!p) return;
    kSel = String(p.id);
    form().harga.value = p.harga_jual;
    form().modal.value = p.modal;
  }

  // Daftar produk di Transaksi: pilihan jenis, kata cari, dan urutan.
  function renderKList() {
    const all = Model.produkAktif();
    const jenis = [...new Set(all.map(p => p.kategori))];
    if (kFilter.chip && !jenis.includes(kFilter.chip)) kFilter.chip = '';
    $('kchips').innerHTML = ['', ...jenis].map(j =>
      `<button type="button" class="chip${kFilter.chip === j ? ' is-on' : ''}" data-chip="${esc(j)}">${j ? esc(j) : 'Semua'}</button>`
    ).join('');
    const q = kFilter.q.trim().toLowerCase();
    const list = sortProduk(
      all.filter(p => (!kFilter.chip || p.kategori === kFilter.chip) && (!q || (p.nama + ' ' + p.kategori).toLowerCase().includes(q))),
      kFilter.sort
    );
    $('kheader').innerHTML = kFilter.chip
      ? `<div class="kheader">${imgHtml(kFilter.chip)}<div><strong>${esc(kFilter.chip)}</strong><small>Pilih nominal di bawah</small></div></div>`
      : '';
    const klist = $('klist');
    klist.innerHTML = list.length
      ? list.map(p => `<label class="prod"><input type="radio" name="kategori" value="${p.id}"${String(p.id) === kSel ? ' checked' : ''}><span class="prod-main">${imgHtml(p.kategori)}<span class="prod-txt"><span class="prod-n">${esc(p.nama)}</span><small>${esc(p.kategori)}</small></span></span><span class="prod-p">${fmt(p.harga_jual)}</span></label>`).join('')
      : '<p class="empty">Tidak ada produk yang cocok.</p>';
    // Kalau belum ada yang dipilih di daftar ini, pilih yang pertama dan isi harganya.
    let sel = klist.querySelector('input:checked');
    if (!sel && list.length) { klist.querySelector('input').checked = true; sel = klist.querySelector('input:checked'); }
    if (sel && sel.value !== kSel) fillFromProduk(sel.value);
  }

  function setKFilter(patch) {
    Object.assign(kFilter, patch);
    renderKList();
  }

  function setPFilter(patch) {
    Object.assign(pFilter, patch);
    renderProdukList();
  }

  // ---- Halaman Produk ----
  // Gambar ikon untuk jenis layanan (kosong kalau jenisnya tidak punya ikon).
  function imgHtml(jenis) {
    const f = ICON[jenis];
    return f ? `<img src="assets/icons/${f}.png" alt="">` : '';
  }

  // Pilihan jenis layanan di form produk diisi dari daftar layanan yang punya ikon.
  function fillJenisOptions() {
    $('pkat').innerHTML = Model.allLayanan().map(({ nama }) => `<option>${esc(nama)}</option>`).join('');
  }

  function renderProdukList() {
    const q = pFilter.q.trim().toLowerCase();
    const list = sortProduk(
      Model.allProduk().filter(p => !q || (p.nama + ' ' + p.kategori + ' ' + (p.operator || '')).toLowerCase().includes(q)),
      pFilter.sort
    );
    $('plist').innerHTML = list.length
      ? `<ul class="rows">${list.map(p => `<li class="row">
          ${iconHtml(p.kategori)}
          <div class="row-main">
            <p class="row-t">${esc(p.nama)}${p.aktif ? '' : '<span class="tag">nonaktif</span>'}</p>
            <p class="row-s">${esc(p.kategori)}${p.operator ? ' · ' + esc(p.operator) : ''}${p.sub ? ' · ' + esc(p.sub) : ''}${p.submenu ? ' · ' + esc(p.submenu) : ''}${p.kode_produk ? ' · kode ' + esc(p.kode_produk) : ''} · jual ${fmt(p.harga_jual)} · modal ${fmt(p.modal)} · laba ${fmt(p.harga_jual - p.modal)}</p>
          </div>
          <button class="btn ghost" type="button" data-edit="${p.id}">Ubah</button>
          <button class="btn ghost" type="button" data-toggle="${p.id}">${p.aktif ? 'Nonaktifkan' : 'Aktifkan'}</button>
          <button class="btn ghost" type="button" data-hapus-produk="${p.id}">Hapus</button>
        </li>`).join('')}</ul>`
      : Model.allProduk().length
        ? '<p class="empty">Tidak ada produk yang cocok.</p>'
        : '<p class="empty">Belum ada produk. Isi form di atas untuk menambah produk pertama.</p>';
  }

  function fillProdukForm(p) {
    const f = $('pform');
    f.hidden = false;
    f.scrollIntoView({ behavior: 'smooth', block: 'start' });
    f.pid.value = p.id;
    f.nama.value = p.nama;
    f.kategori.value = p.kategori;
    f.operator.value = p.operator || '';
    f.sub.value = p.sub || '';
    f.submenu.value = p.submenu || '';
    f.harga_jual.value = p.harga_jual;
    f.modal.value = p.modal;
    f.aktif.checked = p.aktif;
    f.kode_produk.value = p.kode_produk || '';
    f.kode_vendor.value = p.kode_vendor || '';
    f.harga_vendor.value = p.harga_vendor ?? '';
    f.markup.value = p.markup ?? '';
    if (p.kode_produk || p.kode_vendor || p.harga_vendor != null || p.markup != null) {
      f.querySelector('details.more').open = true;
    }
    $('ptitle').textContent = 'Ubah produk';
    setProdukError('');
    f.nama.focus();
  }

  // Form produk hanya tampil saat Tambah atau Ubah ditekan, supaya daftar tidak tertutup.
  function resetProdukForm() {
    const f = $('pform');
    f.reset();
    f.pid.value = '';
    f.aktif.checked = true;
    $('ptitle').textContent = 'Tambah produk';
    setProdukError('');
    f.hidden = true;
  }

  function openProdukForm() {
    resetProdukForm();
    const f = $('pform');
    f.hidden = false;
    f.scrollIntoView({ behavior: 'smooth', block: 'start' });
    f.nama.focus({ preventScroll: true });
  }

  function setProdukError(msg) {
    const e = $('perr');
    e.textContent = msg || '';
    e.hidden = !msg;
  }

  function setDefaults() {
    form().tgl.value = iso(today);
    syncJenis();
  }

  function setFormDate(key) { form().tgl.value = key; }
  function focusKet() { form().ket.focus(); }

  function showError(msg) { const e = $('err'); e.textContent = msg; e.hidden = false; }
  function clearError() { $('err').hidden = true; }

  let tt;
  // Notifikasi singkat. Kalau onUndo diberikan, muncul tombol Batalkan.
  function toast(msg, onUndo) {
    const t = $('toast');
    t.innerHTML = '';
    const s = document.createElement('span');
    s.textContent = msg;
    t.appendChild(s);
    if (onUndo) {
      const b = document.createElement('button');
      b.textContent = 'Batalkan';
      b.onclick = () => { onUndo(); t.hidden = true; };
      t.appendChild(b);
    }
    t.hidden = false;
    clearTimeout(tt);
    tt = setTimeout(() => { t.hidden = true; }, 5000);
  }

  // Layar login dan layar aplikasi tidak tampil bersamaan.
  function showLogin() {
    $('boot').hidden = true;
    $('login').hidden = false;
    document.querySelector('.app').hidden = true;
  }
  function showApp() {
    $('boot').hidden = true;
    $('login').hidden = true;
    document.querySelector('.app').hidden = false;
  }
  function setLoginError(msg) {
    const e = $('login-err');
    e.textContent = msg || '';
    e.hidden = !msg;
  }

  function start() {
    fillJenisOptions();
    setDefaults();
    renderAll();
  }

  return {
    fmt, esc,
    start, renderAll, renderList, renderCal, renderCalDetail, showView,
    syncJenis, setDefaults, setFormDate, focusKet, fillFromProduk, setKFilter, setPFilter,
    renderProdukList, fillProdukForm, resetProdukForm, setProdukError,
    openLayanan, setEmail, openDetail, detailId, detailText, setLFilter, lGo, lBack, openProdukForm,
    showError, clearError, toast,
    showLogin, showApp, setLoginError
  };
})();
