export type JenisKodeStok = 'sn_voucher' | 'kartu_perdana' | 'imei';
export type StatusStokUnit = 'blank' | 'ready' | 'sold';

export interface StokUnitProdukInfo {
  id: number;
  nama: string;
  varian: string | null;
  kategori: string;
  operator: string | null;
  harga_jual: number;
  modal: number;
}

export interface StokUnit {
  id: number;
  user_id: string;
  produk_id: number;
  kode_sn: string;
  jenis_kode: JenisKodeStok;
  status: StatusStokUnit;
  modal_unit: number;
  harga_jual_unit: number | null;
  catatan: string;
  injected_at: string | null;
  sold_at: string | null;
  transaksi_id: number | null;
  created_at: string;
  produk?: StokUnitProdukInfo | null;
}

export interface ProdukStokSummary {
  produk_id: number;
  ready: number;
  blank: number;
  sold: number;
}

export const JENIS_KODE_LABEL: Record<JenisKodeStok, string> = {
  sn_voucher: 'SN Voucher',
  kartu_perdana: 'Kartu Perdana',
  imei: 'IMEI HP',
};

export const STATUS_STOK_LABEL: Record<StatusStokUnit, string> = {
  blank: 'Kosong (Blank)',
  ready: 'Siap Jual',
  sold: 'Terjual',
};
