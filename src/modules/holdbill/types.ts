export interface NotaCartItem {
  clientId: string;
  kategori: string;
  ket: string;
  nomor: string | null;
  harga: number;
  modal: number;
  dompetModalId: number | null;
  stokUnitId?: number | null;
}

export interface HoldBill {
  id: number;
  user_id: string;
  nama_pelanggan: string;
  catatan: string;
  items: NotaCartItem[];
  created_at: string;
  updated_at: string;
}
