/*
 * CONTROLLER: menghubungkan aksi pengguna (klik, isian form, filter)
 * ke Model dan View. Tidak menyusun HTML sendiri.
 */
const Controller = (() => {
  let lastDeleted = null;

  function validate({ tgl, kategori, harga, modal }) {
    if (!tgl) return 'Isi tanggal transaksi.';
    if (!kategori) return 'Pilih kategori dulu.';
    if (!(harga > 0)) return 'Isi nominal lebih dari nol.';
    if (modal > harga) return 'Modal lebih besar dari harga jual. Cek lagi angkanya.';
    return '';
  }

  function onSubmit(e) {
    e.preventDefault();
    const form = document.getElementById('form');
    const f = new FormData(form);
    const jenis = f.get('jenis');
    const entry = {
      tgl: f.get('tgl'),
      jenis,
      kategori: f.get('kategori'),
      ket: String(f.get('ket') || '').trim(),
      harga: Number(f.get('harga')),
      modal: jenis === 'penjualan' ? Number(f.get('modal') || 0) : 0
    };
    const msg = validate(entry);
    if (msg) { View.showError(msg); return; }
    View.clearError();
    Model.add(entry);
    form.reset();
    View.setDefaults();
    View.renderAll();
    View.toast('Transaksi tersimpan.');
  }

  function onDelete(id) {
    const removed = Model.removeById(id);
    if (!removed) return;
    lastDeleted = removed;
    View.renderAll();
    View.toast('Transaksi dihapus.', () => {
      if (lastDeleted) {
        Model.restore(lastDeleted);
        lastDeleted = null;
        View.renderAll();
      }
    });
  }

  function onResetSample() {
    Model.removeSample();
    View.renderAll();
    View.toast('Data contoh dihapus.');
  }

  function onClick(e) {
    const nav = e.target.closest('[data-view],[data-goto]');
    if (nav) { View.showView(nav.dataset.view || nav.dataset.goto); return; }

    const del = e.target.closest('[data-del]');
    if (del) { onDelete(Number(del.dataset.del)); return; }

    const day = e.target.closest('[data-day]');
    if (day) { Model.setCalSel(day.dataset.day); View.renderCal(); return; }

    if (e.target.closest('#prev')) { Model.shiftCalMonth(-1); View.renderCal(); return; }
    if (e.target.closest('#next')) { Model.shiftCalMonth(1); View.renderCal(); return; }
    if (e.target.closest('#reset')) { onResetSample(); return; }

    if (e.target.closest('#catat')) {
      View.setFormDate(Model.ui.calSel);
      View.showView('transaksi');
      View.focusKet();
    }
  }

  function init() {
    const form = document.getElementById('form');
    form.addEventListener('change', e => { if (e.target.name === 'jenis') View.syncJenis(); });
    form.addEventListener('submit', onSubmit);
    document.getElementById('q').addEventListener('input', () => View.renderList());
    document.getElementById('fj').addEventListener('change', () => View.renderList());
    document.getElementById('fd').addEventListener('change', () => View.renderList());
    document.addEventListener('click', onClick);
  }

  return { init };
})();
