/*
 * MODEL: data transaksi di Supabase, sesi login, dan perhitungan.
 * Tidak menyentuh DOM. Data dimuat ke cache `data` supaya perhitungan
 * di View tetap bisa berjalan sinkron.
 */
const Model = (() => {
  // Kunci anon publik (format JWT). Format sb_publishable_ tidak didukung supabase-js 2.45,
  // jadi pakai kunci anon lama. Keamanan data dijaga oleh Row Level Security di database.
  const SUPABASE_URL = 'https://rzspnrhgmsngnptboibf.supabase.co';
  const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJ6c3BucmhnbXNuZ25wdGJvaWJmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc5OTAxODQsImV4cCI6MjExMzU2NjE4NH0.6o8sc0Pe-JAhkRemhmtHga7bQUez8BCCWGoGmLYiIDU';
  // Klien dibuat setelah script Supabase berhasil dimuat (lihat connect).
  let sb = null;
  function connect() {
    if (!sb && typeof supabase !== 'undefined') sb = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
    return !!sb;
  }

  const today = new Date();
  const pad = n => String(n).padStart(2, '0');
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const addDays = (d, k) => { const x = new Date(d); x.setDate(x.getDate() + k); return x; };
  const sortFn = (a, b) => b.tgl.localeCompare(a.tgl) || b.id - a.id;

  // Layanan yang dijual konter, dipasangkan dengan nama file ikonnya di assets/icons.
  const LAYANAN = [
    ['Pulsa Reguler', 'pulsa-reguler'], ['Pulsa Pascabayar', 'pulsa-pascabayar'], ['Pulsa Transfer', 'pulsa-trf'],
    ['Paket Data', 'paket-data'], ['Paket SMS', 'paket-sms'], ['Paket Telepon', 'paket-telepon'],
    ['Token Listrik', 'token-listrik'], ['PLN Pascabayar', 'pln-pascabayar'], ['PDAM', 'pdam'], ['PGN', 'pgn'],
    ['BPJS', 'bpjs'], ['TV Kabel', 'tv-kabel'], ['TV Pascabayar', 'tv-pascabayar'], ['Telkom', 'telkom'],
    ['WiFi ID', 'wifi-id'], ['Digipos', 'digipos'], ['Aktivasi Kartu Perdana', 'aktivasi-kartu-perdana'],
    ['Aktivasi Voucher', 'aktivasi-voucher'], ['Voucher Gosok', 'voucher-gosok'], ['Masa Aktif', 'masa-aktif'],
    ['Higgs Domino', 'higgs-domino'], ['Trf Bank', 'trf-bank'], ['Uang Digital', 'uang-digital'], ['Finance', 'finance']
  ];
  const ICON = Object.fromEntries(LAYANAN);
  const KAT_PENGELUARAN = ['Stok', 'Sewa', 'Listrik', 'Gaji', 'Transport', 'Lainnya'];

  let data = [];

  // Keadaan kalender (bulan yang tampil dan tanggal yang dipilih).
  const ui = {
    calRef: new Date(today.getFullYear(), today.getMonth(), 1),
    calSel: iso(today),
    hideAmt: false
  };

  // ---- Sesi login ----
  async function getSession() {
    const { data: { session } } = await sb.auth.getSession();
    return session;
  }
  function onAuthChange(cb) {
    sb.auth.onAuthStateChange((_event, session) => cb(session));
  }
  async function signIn(email, password) {
    const { error } = await sb.auth.signInWithPassword({ email, password });
    if (error) throw error;
  }
  // Mengembalikan sesi kalau email langsung aktif; null kalau perlu konfirmasi email dulu.
  async function signUp(email, password) {
    const { data: res, error } = await sb.auth.signUp({ email, password });
    if (error) throw error;
    return res.session;
  }
  async function signOut() {
    const { error } = await sb.auth.signOut();
    if (error) throw error;
    data = [];
    produk = [];
    operators = [];
    layanan = [];
  }

  // ---- Data transaksi ----
  const COLS = 'id,tgl,jenis,kategori,ket,harga,modal,contoh,nomor,created_at';
  const normalize = r => ({ ...r, harga: Number(r.harga), modal: Number(r.modal) });

  async function load() {
    const { data: rows, error } = await sb.from('transaksi')
      .select(COLS)
      .order('tgl', { ascending: false })
      .order('id', { ascending: false });
    if (error) throw error;
    data = rows.map(normalize);
    return data;
  }

  async function add({ tgl, jenis, kategori, ket, harga, modal, nomor }) {
    const { data: row, error } = await sb.from('transaksi')
      .insert({ tgl, jenis, kategori, ket, harga, modal, nomor: nomor || null })
      .select(COLS)
      .single();
    if (error) throw error;
    data.push(normalize(row));
    return row;
  }

  // ---- Data produk (daftar layanan yang dijual konter) ----
  const PCOLS = 'id,nama,kategori,operator,sub,submenu,harga_jual,modal,aktif,kode_produk,kode_vendor,harga_vendor,markup';
  let produk = [];
  const normProduk = r => ({
    ...r,
    harga_jual: Number(r.harga_jual),
    modal: Number(r.modal),
    aktif: !!r.aktif,
    harga_vendor: r.harga_vendor == null ? null : Number(r.harga_vendor),
    markup: r.markup == null ? null : Number(r.markup)
  });

  async function loadProduk() {
    const { data: rows, error } = await sb.from('produk')
      .select(PCOLS)
      .order('kategori', { ascending: true })
      .order('nama', { ascending: true });
    if (error) throw error;
    produk = rows.map(normProduk);
    return produk;
  }
  function allProduk() { return produk; }
  function produkAktif() { return produk.filter(p => p.aktif); }

  // Hapus satu produk. Riwayat transaksi tidak ikut terhapus (transaksi menyimpan namanya sendiri).
  async function deleteProduk(id) {
    const { error } = await sb.from('produk').delete().eq('id', id);
    if (error) throw error;
    produk = produk.filter(p => p.id !== id);
  }

  // ---- Data operator (diisi manual dari dashboard, tidak ada daftar bawaan) ----
  let operators = [];
  async function loadOperator() {
    const { data: rows, error } = await sb.from('operator').select('id,nama').order('nama', { ascending: true });
    if (error) throw error;
    operators = rows;
    return operators;
  }
  function allOperator() { return operators; }
  async function addOperator(nama) {
    const { data: row, error } = await sb.from('operator').insert({ nama }).select('id,nama').single();
    if (error) throw error;
    operators = [...operators, row].sort((a, b) => a.nama.localeCompare(b.nama, 'id'));
    return row;
  }
  // Hapus operator dari daftar. Produk yang memakainya tetap ada, operatornya dikosongkan.
  async function removeOperator(id) {
    const op = operators.find(o => o.id === id);
    if (!op) return;
    const { error: e1 } = await sb.from('produk').update({ operator: null }).eq('operator', op.nama);
    if (e1) throw e1;
    const { error: e2 } = await sb.from('operator').delete().eq('id', id);
    if (e2) throw e2;
    operators = operators.filter(o => o.id !== id);
    produk = produk.map(p => p.operator === op.nama ? { ...p, operator: null } : p);
  }

  // ---- Data layanan (diisi manual dari dashboard). Daftar standar hanya masuk kalau tombol "Isi layanan standar" ditekan. ----
  let layanan = [];
  async function loadLayanan() {
    const { data: rows, error } = await sb.from('layanan').select('id,nama')
      .order('created_at', { ascending: true }).order('id', { ascending: true });
    if (error) throw error;
    layanan = rows;
    return layanan;
  }
  function allLayanan() { return layanan; }
  async function addLayanan(nama) {
    const { data: row, error } = await sb.from('layanan').insert({ nama }).select('id,nama').single();
    if (error) throw error;
    layanan = [...layanan, row];
    return row;
  }
  // Hapus layanan dari beranda. Produk di layanan itu tetap ada.
  async function removeLayanan(id) {
    const { error } = await sb.from('layanan').delete().eq('id', id);
    if (error) throw error;
    layanan = layanan.filter(l => l.id !== id);
  }
  // Isi dengan layanan standar, hanya yang belum ada.
  async function seedLayanan() {
    const ada = new Set(layanan.map(l => l.nama));
    const rows = LAYANAN.filter(([nama]) => !ada.has(nama)).map(([nama]) => ({ nama }));
    if (rows.length) {
      const { error } = await sb.from('layanan').insert(rows);
      if (error) throw error;
    }
    return loadLayanan();
  }

  // Tambah (tanpa id) atau ubah (dengan id) satu produk.
  async function saveProduk({ id, nama, kategori, operator, sub, submenu, harga_jual, modal, aktif, kode_produk, kode_vendor, harga_vendor, markup }) {
    const payload = {
      nama, kategori, operator: operator || null, sub: sub || null, submenu: submenu || null, harga_jual, modal, aktif,
      kode_produk: kode_produk || null, kode_vendor: kode_vendor || null,
      harga_vendor: harga_vendor ?? null, markup: markup ?? null
    };
    if (id) {
      const { data: row, error } = await sb.from('produk').update(payload).eq('id', id).select(PCOLS).single();
      if (error) throw error;
      produk = produk.map(p => p.id === id ? normProduk(row) : p);
      return normProduk(row);
    }
    const { data: row, error } = await sb.from('produk').insert(payload).select(PCOLS).single();
    if (error) throw error;
    produk.push(normProduk(row));
    return normProduk(row);
  }

  // Mengembalikan { item, index } agar bisa dibatalkan, atau null kalau tidak ketemu.
  async function removeById(id) {
    const index = data.findIndex(t => t.id === id);
    if (index < 0) return null;
    const { error } = await sb.from('transaksi').delete().eq('id', id);
    if (error) throw error;
    const [item] = data.splice(index, 1);
    return { item, index };
  }

  // Batalkan hapus: id baru dibuat database, jadi baris dimasukkan ulang.
  async function restore({ item, index }) {
    const { tgl, jenis, kategori, ket, harga, modal, contoh, nomor } = item;
    const { data: row, error } = await sb.from('transaksi')
      .insert({ tgl, jenis, kategori, ket, harga, modal, contoh, nomor: nomor || null })
      .select(COLS)
      .single();
    if (error) throw error;
    data.splice(Math.min(index, data.length), 0, normalize(row));
  }

  async function removeSample() {
    const { error } = await sb.from('transaksi').delete().eq('contoh', true);
    if (error) throw error;
    data = data.filter(t => !t.contoh);
  }

  // ---- Pembacaan dan perhitungan (dari cache) ----
  function all() { return data; }
  function hasSample() { return data.some(t => t.contoh); }
  function forDay(key) { return data.filter(t => t.tgl === key).sort(sortFn); }
  function forMonth(prefix) { return data.filter(t => t.tgl.startsWith(prefix)); }
  function recent(n) { return [...data].sort(sortFn).slice(0, n); }

  function sumFor(list) {
    const jual = list.filter(t => t.jenis === 'penjualan');
    const omzet = jual.reduce((a, t) => a + t.harga, 0);
    const laba = jual.reduce((a, t) => a + t.harga - t.modal, 0);
    const keluar = list.filter(t => t.jenis === 'pengeluaran').reduce((a, t) => a + t.harga, 0);
    return { omzet, laba, keluar, bersih: laba - keluar };
  }

  function setCalSel(key) { ui.calSel = key; }
  function shiftCalMonth(delta) {
    ui.calRef = new Date(ui.calRef.getFullYear(), ui.calRef.getMonth() + delta, 1);
  }

  return {
    LAYANAN, ICON, KAT_PENGELUARAN,
    today, pad, iso, addDays, sortFn,
    ui, connect,
    getSession, onAuthChange, signIn, signUp, signOut,
    load, add, removeById, restore, removeSample,
    loadProduk, allProduk, produkAktif, saveProduk, deleteProduk,
    loadOperator, allOperator, addOperator, removeOperator,
    loadLayanan, allLayanan, addLayanan, removeLayanan, seedLayanan,
    all, hasSample, forDay, forMonth, recent, sumFor, setCalSel, shiftCalMonth
  };
})();
