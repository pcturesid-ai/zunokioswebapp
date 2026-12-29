export interface DefaultProdukItem {
  kategori: string;
  operator: string;
  nama: string;
  varian: string;
  modal: number;
  harga_jual: number;
}

export const PRODUK_STANDAR: DefaultProdukItem[] = [
  // Pulsa Telkomsel
  { kategori: 'Pulsa Reguler', operator: 'Telkomsel', nama: 'Pulsa Telkomsel', varian: '5.000', modal: 5300, harga_jual: 7000 },
  { kategori: 'Pulsa Reguler', operator: 'Telkomsel', nama: 'Pulsa Telkomsel', varian: '10.000', modal: 10200, harga_jual: 12000 },
  { kategori: 'Pulsa Reguler', operator: 'Telkomsel', nama: 'Pulsa Telkomsel', varian: '15.000', modal: 15100, harga_jual: 17000 },
  { kategori: 'Pulsa Reguler', operator: 'Telkomsel', nama: 'Pulsa Telkomsel', varian: '20.000', modal: 20100, harga_jual: 22000 },
  { kategori: 'Pulsa Reguler', operator: 'Telkomsel', nama: 'Pulsa Telkomsel', varian: '25.000', modal: 25000, harga_jual: 27000 },
  { kategori: 'Pulsa Reguler', operator: 'Telkomsel', nama: 'Pulsa Telkomsel', varian: '50.000', modal: 49800, harga_jual: 52000 },
  { kategori: 'Pulsa Reguler', operator: 'Telkomsel', nama: 'Pulsa Telkomsel', varian: '100.000', modal: 99200, harga_jual: 102000 },

  // Pulsa By.U
  { kategori: 'Pulsa Reguler', operator: 'By.U', nama: 'Pulsa By.U', varian: '5.000', modal: 5200, harga_jual: 7000 },
  { kategori: 'Pulsa Reguler', operator: 'By.U', nama: 'Pulsa By.U', varian: '10.000', modal: 10150, harga_jual: 12000 },
  { kategori: 'Pulsa Reguler', operator: 'By.U', nama: 'Pulsa By.U', varian: '20.000', modal: 20100, harga_jual: 22000 },
  { kategori: 'Pulsa Reguler', operator: 'By.U', nama: 'Pulsa By.U', varian: '50.000', modal: 49700, harga_jual: 52000 },

  // Pulsa Indosat
  { kategori: 'Pulsa Reguler', operator: 'Indosat', nama: 'Pulsa Indosat', varian: '5.000', modal: 5400, harga_jual: 7000 },
  { kategori: 'Pulsa Reguler', operator: 'Indosat', nama: 'Pulsa Indosat', varian: '10.000', modal: 10300, harga_jual: 12000 },
  { kategori: 'Pulsa Reguler', operator: 'Indosat', nama: 'Pulsa Indosat', varian: '15.000', modal: 15200, harga_jual: 17000 },
  { kategori: 'Pulsa Reguler', operator: 'Indosat', nama: 'Pulsa Indosat', varian: '20.000', modal: 20150, harga_jual: 22000 },
  { kategori: 'Pulsa Reguler', operator: 'Indosat', nama: 'Pulsa Indosat', varian: '25.000', modal: 25100, harga_jual: 27000 },
  { kategori: 'Pulsa Reguler', operator: 'Indosat', nama: 'Pulsa Indosat', varian: '50.000', modal: 49700, harga_jual: 52000 },
  { kategori: 'Pulsa Reguler', operator: 'Indosat', nama: 'Pulsa Indosat', varian: '100.000', modal: 98900, harga_jual: 102000 },

  // Pulsa XL
  { kategori: 'Pulsa Reguler', operator: 'XL', nama: 'Pulsa XL', varian: '5.000', modal: 5400, harga_jual: 7000 },
  { kategori: 'Pulsa Reguler', operator: 'XL', nama: 'Pulsa XL', varian: '10.000', modal: 10300, harga_jual: 12000 },
  { kategori: 'Pulsa Reguler', operator: 'XL', nama: 'Pulsa XL', varian: '15.000', modal: 15200, harga_jual: 17000 },
  { kategori: 'Pulsa Reguler', operator: 'XL', nama: 'Pulsa XL', varian: '25.000', modal: 25000, harga_jual: 27000 },
  { kategori: 'Pulsa Reguler', operator: 'XL', nama: 'Pulsa XL', varian: '50.000', modal: 49700, harga_jual: 52000 },
  { kategori: 'Pulsa Reguler', operator: 'XL', nama: 'Pulsa XL', varian: '100.000', modal: 99000, harga_jual: 102000 },

  // Pulsa Axis
  { kategori: 'Pulsa Reguler', operator: 'Axis', nama: 'Pulsa Axis', varian: '5.000', modal: 5400, harga_jual: 7000 },
  { kategori: 'Pulsa Reguler', operator: 'Axis', nama: 'Pulsa Axis', varian: '10.000', modal: 10300, harga_jual: 12000 },
  { kategori: 'Pulsa Reguler', operator: 'Axis', nama: 'Pulsa Axis', varian: '15.000', modal: 15200, harga_jual: 17000 },
  { kategori: 'Pulsa Reguler', operator: 'Axis', nama: 'Pulsa Axis', varian: '25.000', modal: 25000, harga_jual: 27000 },
  { kategori: 'Pulsa Reguler', operator: 'Axis', nama: 'Pulsa Axis', varian: '50.000', modal: 49700, harga_jual: 52000 },

  // Pulsa Tri
  { kategori: 'Pulsa Reguler', operator: 'Tri', nama: 'Pulsa Tri', varian: '5.000', modal: 5300, harga_jual: 7000 },
  { kategori: 'Pulsa Reguler', operator: 'Tri', nama: 'Pulsa Tri', varian: '10.000', modal: 10200, harga_jual: 12000 },
  { kategori: 'Pulsa Reguler', operator: 'Tri', nama: 'Pulsa Tri', varian: '20.000', modal: 20000, harga_jual: 22000 },
  { kategori: 'Pulsa Reguler', operator: 'Tri', nama: 'Pulsa Tri', varian: '25.000', modal: 24900, harga_jual: 27000 },
  { kategori: 'Pulsa Reguler', operator: 'Tri', nama: 'Pulsa Tri', varian: '50.000', modal: 49500, harga_jual: 52000 },

  // Pulsa Smartfren
  { kategori: 'Pulsa Reguler', operator: 'Smartfren', nama: 'Pulsa Smartfren', varian: '5.000', modal: 5150, harga_jual: 7000 },
  { kategori: 'Pulsa Reguler', operator: 'Smartfren', nama: 'Pulsa Smartfren', varian: '10.000', modal: 10100, harga_jual: 12000 },
  { kategori: 'Pulsa Reguler', operator: 'Smartfren', nama: 'Pulsa Smartfren', varian: '20.000', modal: 20000, harga_jual: 22000 },
  { kategori: 'Pulsa Reguler', operator: 'Smartfren', nama: 'Pulsa Smartfren', varian: '25.000', modal: 24900, harga_jual: 27000 },
  { kategori: 'Pulsa Reguler', operator: 'Smartfren', nama: 'Pulsa Smartfren', varian: '50.000', modal: 49500, harga_jual: 52000 },

  // Paket Data Populer
  { kategori: 'Paket Data', operator: 'Telkomsel', nama: 'Kuota Telkomsel', varian: '3 GB 7 Hari', modal: 16500, harga_jual: 20000 },
  { kategori: 'Paket Data', operator: 'Telkomsel', nama: 'Kuota Telkomsel', varian: '5 GB 30 Hari', modal: 28000, harga_jual: 32000 },
  { kategori: 'Paket Data', operator: 'Telkomsel', nama: 'Kuota Telkomsel', varian: '10 GB 30 Hari', modal: 45000, harga_jual: 50000 },
  { kategori: 'Paket Data', operator: 'Indosat', nama: 'Freedom Internet', varian: '3 GB 30 Hari', modal: 15500, harga_jual: 19000 },
  { kategori: 'Paket Data', operator: 'Indosat', nama: 'Freedom Internet', varian: '6 GB 30 Hari', modal: 25500, harga_jual: 30000 },
  { kategori: 'Paket Data', operator: 'Indosat', nama: 'Freedom Internet', varian: '10 GB 30 Hari', modal: 37500, harga_jual: 42000 },
  { kategori: 'Paket Data', operator: 'XL', nama: 'XL Xtra Combo', varian: '5 GB 30 Hari', modal: 24000, harga_jual: 28000 },
  { kategori: 'Paket Data', operator: 'XL', nama: 'XL Xtra Combo', varian: '10 GB 30 Hari', modal: 38000, harga_jual: 43000 },
  { kategori: 'Paket Data', operator: 'Axis', nama: 'Axis Bronet', varian: '3 GB 7 Hari', modal: 13500, harga_jual: 17000 },
  { kategori: 'Paket Data', operator: 'Axis', nama: 'Axis Bronet', varian: '5 GB 30 Hari', modal: 23000, harga_jual: 27000 },

  // Token Listrik PLN
  { kategori: 'Token Listrik', operator: 'PLN', nama: 'Token PLN', varian: '20.000', modal: 20150, harga_jual: 22500 },
  { kategori: 'Token Listrik', operator: 'PLN', nama: 'Token PLN', varian: '50.000', modal: 50150, harga_jual: 52500 },
  { kategori: 'Token Listrik', operator: 'PLN', nama: 'Token PLN', varian: '100.000', modal: 100150, harga_jual: 102500 },
  { kategori: 'Token Listrik', operator: 'PLN', nama: 'Token PLN', varian: '200.000', modal: 200150, harga_jual: 202500 },
  { kategori: 'Token Listrik', operator: 'PLN', nama: 'Token PLN', varian: '500.000', modal: 500150, harga_jual: 502500 },

  // Uang Digital (E-Wallet)
  { kategori: 'Uang Digital', operator: 'Umum', nama: 'Top Up DANA', varian: '20.000', modal: 20500, harga_jual: 22500 },
  { kategori: 'Uang Digital', operator: 'Umum', nama: 'Top Up DANA', varian: '50.000', modal: 50500, harga_jual: 52500 },
  { kategori: 'Uang Digital', operator: 'Umum', nama: 'Top Up DANA', varian: '100.000', modal: 100500, harga_jual: 102500 },
  { kategori: 'Uang Digital', operator: 'Umum', nama: 'Top Up GoPay', varian: '20.000', modal: 21000, harga_jual: 23000 },
  { kategori: 'Uang Digital', operator: 'Umum', nama: 'Top Up GoPay', varian: '50.000', modal: 51000, harga_jual: 53000 },
  { kategori: 'Uang Digital', operator: 'Umum', nama: 'Top Up OVO', varian: '20.000', modal: 21000, harga_jual: 23000 },
  { kategori: 'Uang Digital', operator: 'Umum', nama: 'Top Up OVO', varian: '50.000', modal: 51000, harga_jual: 53000 },

  // Voucher Internet Fisik (Voucher Gosok)
  { kategori: 'Voucher Gosok', operator: 'Axis', nama: 'Voucher Axis AIGO', varian: '2 GB 5 Hari', modal: 9500, harga_jual: 12000 },
  { kategori: 'Voucher Gosok', operator: 'Axis', nama: 'Voucher Axis AIGO', varian: '5 GB 30 Hari', modal: 22500, harga_jual: 26000 },
  { kategori: 'Voucher Gosok', operator: 'Tri', nama: 'Voucher Tri Happy', varian: '3 GB 30 Hari', modal: 16500, harga_jual: 20000 },
  { kategori: 'Voucher Gosok', operator: 'Tri', nama: 'Voucher Tri Happy', varian: '6 GB 30 Hari', modal: 27000, harga_jual: 31000 },
  { kategori: 'Voucher Gosok', operator: 'Indosat', nama: 'Voucher Indosat Freedom', varian: '3 GB 30 Hari', modal: 16000, harga_jual: 19500 },
  { kategori: 'Voucher Gosok', operator: 'Indosat', nama: 'Voucher Indosat Freedom', varian: '6 GB 30 Hari', modal: 26000, harga_jual: 30000 },
  { kategori: 'Voucher Gosok', operator: 'Telkomsel', nama: 'Voucher Telkomsel Fisik', varian: '3 GB 7 Hari', modal: 17000, harga_jual: 20000 },
  { kategori: 'Voucher Gosok', operator: 'Telkomsel', nama: 'Voucher Telkomsel Fisik', varian: '7 GB 30 Hari', modal: 33000, harga_jual: 38000 },
  { kategori: 'Voucher Gosok', operator: 'XL', nama: 'Voucher XL Xtra', varian: '4 GB 30 Hari', modal: 21500, harga_jual: 25000 },
  { kategori: 'Voucher Gosok', operator: 'XL', nama: 'Voucher XL Xtra', varian: '8 GB 30 Hari', modal: 34000, harga_jual: 39000 },
  { kategori: 'Voucher Gosok', operator: 'Smartfren', nama: 'Voucher Smartfren Kuota', varian: '4 GB 14 Hari', modal: 14500, harga_jual: 18000 },
  { kategori: 'Voucher Gosok', operator: 'Smartfren', nama: 'Voucher Smartfren Kuota', varian: '10 GB 30 Hari', modal: 31000, harga_jual: 36000 },
];
