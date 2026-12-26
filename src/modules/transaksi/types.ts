export type JenisTransaksi = 'penjualan' | 'pengeluaran';

export interface Transaksi {
  id: number;
  user_id: string;
  kios_id?: string | null;
  tgl: string;
  jenis: JenisTransaksi;
  kategori: string;
  ket: string;
  harga: number;
  modal: number;
  contoh: boolean;
  nomor: string | null;
  created_at: string;
}

export interface CreateTransaksiInput {
  tgl: string;
  jenis: JenisTransaksi;
  kategori: string;
  ket?: string;
  harga: number;
  modal?: number;
  nomor?: string | null;
}
