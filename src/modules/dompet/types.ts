export type TipeDompet = 'tunai' | 'server' | 'bank' | 'ewallet';

export interface Dompet {
  id: number;
  user_id: string;
  nama: string;
  tipe: TipeDompet;
  saldo: number;
  is_default_terima: boolean;
  is_default_modal: boolean;
  aktif: boolean;
  urutan: number;
  created_at: string;
}

export type JenisMutasiDompet =
  | 'pindah_saldo'
  | 'tambah_modal'
  | 'tarik_pribadi'
  | 'penyesuaian'
  | 'transaksi'
  | 'hapus_transaksi';

export interface DompetMutasi {
  id: number;
  user_id: string;
  tgl: string;
  jenis: JenisMutasiDompet;
  dari_dompet_id: number | null;
  ke_dompet_id: number | null;
  nominal: number;
  biaya_admin: number;
  transaksi_id: number | null;
  kode_nota: string | null;
  ket: string;
  created_at: string;
  dari_dompet?: { nama: string } | null;
  ke_dompet?: { nama: string } | null;
}

export const TIPE_DOMPET_LABEL: Record<TipeDompet, string> = {
  tunai: 'Tunai',
  server: 'Server Pulsa',
  bank: 'Bank',
  ewallet: 'E-Wallet',
};

export const JENIS_MUTASI_LABEL: Record<JenisMutasiDompet, string> = {
  pindah_saldo: 'Pindah Saldo',
  tambah_modal: 'Tambah Modal',
  tarik_pribadi: 'Tarik Pribadi',
  penyesuaian: 'Opname / Koreksi',
  transaksi: 'Transaksi Nota',
  hapus_transaksi: 'Batal / Hapus Trx',
};

export interface DompetPreset {
  nama: string;
  tipe: TipeDompet;
  is_default_terima: boolean;
  is_default_modal: boolean;
  urutan: number;
}

export const DOMPET_STANDAR: DompetPreset[] = [
  {
    nama: 'Laci Tunai',
    tipe: 'tunai',
    is_default_terima: true,
    is_default_modal: false,
    urutan: 1,
  },
  {
    nama: 'Server Pulsa / Mitra',
    tipe: 'server',
    is_default_terima: false,
    is_default_modal: true,
    urutan: 2,
  },
  {
    nama: 'Rekening BRI',
    tipe: 'bank',
    is_default_terima: false,
    is_default_modal: false,
    urutan: 3,
  },
  {
    nama: 'Rekening BCA',
    tipe: 'bank',
    is_default_terima: false,
    is_default_modal: false,
    urutan: 4,
  },
  {
    nama: 'DANA / E-Wallet',
    tipe: 'ewallet',
    is_default_terima: false,
    is_default_modal: false,
    urutan: 5,
  },
];

/**
 * Memilih dompet sumber modal default secara cerdas berdasarkan layanan, nama produk, atau bank.
 * Mengembalikan null bila produk berasal dari stok fisik (sudah dibeli sebelumnya).
 */
export function pickDefaultDompetModal(params: {
  dompetList: Dompet[];
  kategori: string;
  produkNama?: string;
  trfBank?: string;
  hasPhysicalStok?: boolean;
}): number | null {
  if (params.hasPhysicalStok) return null;

  const active = params.dompetList.filter((d) => d.aktif);
  if (active.length === 0) return null;

  const kat = params.kategori.trim();

  if (kat === 'Trf Bank') {
    const banks = active.filter((d) => d.tipe === 'bank');
    if (params.trfBank) {
      const target = params.trfBank.trim().toLowerCase();
      const matched = banks.find((d) => d.nama.toLowerCase().includes(target));
      if (matched) return matched.id;
    }
    if (banks.length > 0) return banks[0].id;
  }

  if (kat === 'Uang Digital') {
    const ewallets = active.filter((d) => d.tipe === 'ewallet');
    if (params.produkNama) {
      const pLower = params.produkNama.toLowerCase();
      const matched = ewallets.find((d) => {
        const keywords = ['dana', 'ovo', 'gopay', 'shopee', 'linkaja'];
        return keywords.some(
          (kw) => pLower.includes(kw) && d.nama.toLowerCase().includes(kw),
        );
      });
      if (matched) return matched.id;
    }
    if (ewallets.length > 0) return ewallets[0].id;
  }

  const defaultModal = active.find((d) => d.is_default_modal);
  if (defaultModal) return defaultModal.id;

  const firstServer = active.find((d) => d.tipe === 'server');
  if (firstServer) return firstServer.id;

  return active[0].id;
}

/**
 * Memilih dompet penerima pembayaran default (biasanya Laci Tunai).
 */
export function pickDefaultDompetTerima(dompetList: Dompet[]): number | null {
  const active = dompetList.filter((d) => d.aktif);
  if (active.length === 0) return null;

  const defaultTerima = active.find((d) => d.is_default_terima);
  if (defaultTerima) return defaultTerima.id;

  const firstTunai = active.find((d) => d.tipe === 'tunai');
  if (firstTunai) return firstTunai.id;

  return active[0].id;
}
