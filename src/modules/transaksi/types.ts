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
  kode_nota?: string | null;
  nama_pelanggan?: string | null;
  dompet_modal_id?: number | null;
  dompet_terima_id?: number | null;
  dompet_modal_nama?: string | null;
  dompet_terima_nama?: string | null;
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
