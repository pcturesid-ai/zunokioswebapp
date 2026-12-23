/*
 * MODEL: data transaksi, penyimpanan lokal, dan perhitungan.
 * Tidak menyentuh DOM. View dan Controller memakai API di bawah ini.
 */
const Model = (() => {
  const KEY = 'zuno-kios-pembukuan-v1';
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

  function sample() {
    const out = [];
    let id = 1;
    const jual = [
      ['Pulsa Reguler', 'Telkomsel 50rb', 50000, 47500],
      ['Paket Data', 'XL 10GB', 75000, 71000],
      ['Token Listrik', 'PLN 100rb', 102000, 100000],
      ['Pulsa Reguler', 'Indosat 20rb', 21000, 19200],
      ['Telkom', 'Indihome', 350000, 348500],
      ['Paket Data', 'Tri 5GB', 45000, 42000]
    ];
    for (let k = 0; k < 14; k++) {
      const d = addDays(today, -k);
      const n = k % 3 === 0 ? 4 : 2 + (k % 3);
      for (let j = 0; j < n; j++) {
        const t = jual[(k * 3 + j) % jual.length];
        out.push({ id: id++, tgl: iso(d), jenis: 'penjualan', kategori: t[0], ket: t[1], harga: t[2], modal: t[3], contoh: true });
      }
    }
    out.push({ id: id++, tgl: iso(today), jenis: 'pengeluaran', kategori: 'Stok', ket: 'Beli stok voucher', harga: 500000, modal: 0, contoh: true });
    out.push({ id: id++, tgl: iso(addDays(today, -5)), jenis: 'pengeluaran', kategori: 'Listrik', ket: 'Listrik konter', harga: 150000, modal: 0, contoh: true });
    return out;
  }

  function load() {
    try { const s = localStorage.getItem(KEY); if (s) return JSON.parse(s); } catch (e) {}
    return sample();
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {} }

  let data = load();

  // Keadaan kalender (bulan yang tampil dan tanggal yang dipilih).
  const ui = {
    calRef: new Date(today.getFullYear(), today.getMonth(), 1),
    calSel: iso(today)
  };

  function all() { return data; }

  function add({ tgl, jenis, kategori, ket, harga, modal }) {
    const id = data.reduce((m, t) => Math.max(m, t.id), 0) + 1;
    const item = { id, tgl, jenis, kategori, ket, harga, modal, contoh: false };
    data.push(item);
    save();
    return item;
  }

  // Mengembalikan { item, index } agar bisa dibatalkan, atau null kalau tidak ketemu.
  function removeById(id) {
    const index = data.findIndex(t => t.id === id);
    if (index < 0) return null;
    const [item] = data.splice(index, 1);
    save();
    return { item, index };
  }

  function restore({ item, index }) {
    data.splice(Math.min(index, data.length), 0, item);
    save();
  }

  function hasSample() { return data.some(t => t.contoh); }

  function removeSample() {
    data = data.filter(t => !t.contoh);
    save();
  }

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
    ui, all, add, removeById, restore, hasSample, removeSample,
    forDay, forMonth, recent, sumFor, setCalSel, shiftCalMonth
  };
})();
