import { isSerialReceiptCategory } from '@/modules/layanan/constants';

export interface StrukSettings {
  headerName: string;
  alamat: string;
  footer: string;
}

const STORAGE_KEY = 'zunokios_struk_settings_v1';

export const DEFAULT_STRUK_SETTINGS: StrukSettings = {
  headerName: 'Zuno Kios',
  alamat: '',
  footer: 'Terima kasih telah bertransaksi!',
};

export function loadStrukSettings(fallbackName?: string | null): StrukSettings {
  if (typeof window === 'undefined') {
    return {
      ...DEFAULT_STRUK_SETTINGS,
      headerName: fallbackName || DEFAULT_STRUK_SETTINGS.headerName,
    };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        ...DEFAULT_STRUK_SETTINGS,
        headerName: fallbackName || DEFAULT_STRUK_SETTINGS.headerName,
      };
    }
    const parsed = JSON.parse(raw) as Partial<StrukSettings>;
    return {
      headerName: parsed.headerName || fallbackName || DEFAULT_STRUK_SETTINGS.headerName,
      alamat: parsed.alamat ?? '',
      footer: parsed.footer || DEFAULT_STRUK_SETTINGS.footer,
    };
  } catch {
    return {
      ...DEFAULT_STRUK_SETTINGS,
      headerName: fallbackName || DEFAULT_STRUK_SETTINGS.headerName,
    };
  }
}

export function saveStrukSettings(settings: StrukSettings): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
}

export function buildWhatsAppReceiptText(params: {
  kiosNama: string;
  alamat?: string;
  footer?: string;
  tgl: string;
  kategori: string;
  produk: string;
  nomor?: string | null;
  harga: number;
}): string {
  const targetLabel = isSerialReceiptCategory(params.kategori, params.produk)
    ? 'SN/IMEI '
    : 'Tujuan  ';
  const lines = [
    `*${params.kiosNama}*`,
    ...(params.alamat ? [params.alamat] : []),
    '------------------------',
    `Tanggal : ${params.tgl}`,
    `Layanan : ${params.kategori}`,
    `Produk  : ${params.produk}`,
    ...(params.nomor ? [`${targetLabel}: ${params.nomor}`] : []),
    `Total   : Rp ${params.harga.toLocaleString('id-ID')}`,
    `Status  : LUNAS`,
    '------------------------',
    params.footer || 'Terima kasih telah bertransaksi!',
  ];
  return lines.join('\n');
}

export interface CombinedReceiptItem {
  kategori: string;
  ket: string;
  nomor?: string | null;
  harga: number;
}

export function buildWhatsAppCombinedReceiptText(params: {
  kiosNama: string;
  alamat?: string;
  footer?: string;
  tgl: string;
  kodeNota: string;
  namaPelanggan?: string | null;
  dompetTerimaNama?: string | null;
  items: CombinedReceiptItem[];
  totalHarga: number;
  uangDiterima?: number | null;
  kembalian?: number | null;
}): string {
  const itemLines = params.items.flatMap((item, idx) => {
    const label = isSerialReceiptCategory(item.kategori, item.ket) ? 'SN/IMEI' : 'Tujuan';
    const parts = [
      `${idx + 1}. ${item.ket || item.kategori}`,
      ...(item.nomor ? [`   ${label}: ${item.nomor}`] : []),
      `   Rp ${item.harga.toLocaleString('id-ID')}`,
    ];
    return parts;
  });

  const lines = [
    `*${params.kiosNama}*`,
    ...(params.alamat ? [params.alamat] : []),
    '========================',
    `Nota    : ${params.kodeNota}`,
    `Tanggal : ${params.tgl}`,
    ...(params.namaPelanggan ? [`Pelanggan: ${params.namaPelanggan}`] : []),
    '------------------------',
    ...itemLines,
    '------------------------',
    `*TOTAL  : Rp ${params.totalHarga.toLocaleString('id-ID')}*`,
    ...(params.dompetTerimaNama ? [`Bayar via: ${params.dompetTerimaNama}`] : []),
    ...(params.uangDiterima != null && params.uangDiterima > 0
      ? [
          `Diterima: Rp ${params.uangDiterima.toLocaleString('id-ID')}`,
          `Kembali : Rp ${(params.kembalian ?? Math.max(0, params.uangDiterima - params.totalHarga)).toLocaleString('id-ID')}`,
        ]
      : []),
    `Status  : LUNAS (${params.items.length} item)`,
    '========================',
    params.footer || 'Terima kasih telah bertransaksi!',
  ];
  return lines.join('\n');
}
