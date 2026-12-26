export interface Produk {
  id: number;
  user_id: string;
  kios_id?: string | null;
  nama: string;
  varian: string | null;
  kategori: string;
  operator: string | null;
  sub: string | null;
  submenu: string | null;
  harga_jual: number;
  modal: number;
  aktif: boolean;
  kode_produk: string | null;
  kode_vendor: string | null;
  harga_vendor: number | null;
  markup: number | null;
  created_at: string;
}
