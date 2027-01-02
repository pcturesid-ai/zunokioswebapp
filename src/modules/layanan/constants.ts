export interface LayananPreset {
  nama: string;
  icon: string;
}

export const LAYANAN_STANDAR: LayananPreset[] = [
  { nama: 'Pulsa Reguler', icon: 'pulsa-reguler' },
  { nama: 'Pulsa Pascabayar', icon: 'pulsa-pascabayar' },
  { nama: 'Pulsa Transfer', icon: 'pulsa-trf' },
  { nama: 'Paket Data', icon: 'paket-data' },
  { nama: 'Paket SMS', icon: 'paket-sms' },
  { nama: 'Paket Telepon', icon: 'paket-telepon' },
  { nama: 'Token Listrik', icon: 'token-listrik' },
  { nama: 'PLN Pascabayar', icon: 'pln-pascabayar' },
  { nama: 'PDAM', icon: 'pdam' },
  { nama: 'PGN', icon: 'pgn' },
  { nama: 'BPJS', icon: 'bpjs' },
  { nama: 'TV Kabel', icon: 'tv-kabel' },
  { nama: 'TV Pascabayar', icon: 'tv-pascabayar' },
  { nama: 'Telkom', icon: 'telkom' },
  { nama: 'WiFi ID', icon: 'wifi-id' },
  { nama: 'Digipos', icon: 'digipos' },
  { nama: 'Aktivasi Kartu Perdana', icon: 'aktivasi-kartu-perdana' },
  { nama: 'Aktivasi Voucher', icon: 'aktivasi-voucher' },
  { nama: 'Voucher Gosok', icon: 'voucher-gosok' },
  { nama: 'Masa Aktif', icon: 'masa-aktif' },
  { nama: 'Higgs Domino', icon: 'higgs-domino' },
  { nama: 'Trf Bank', icon: 'trf-bank' },
  { nama: 'Uang Digital', icon: 'uang-digital' },
  { nama: 'Finance', icon: 'finance' },
];

const ICON_MAP = new Map(LAYANAN_STANDAR.map((l) => [l.nama, l.icon]));

export function getLayananIcon(kategori: string): string | null {
  const icon = ICON_MAP.get(kategori);
  return icon ? `/assets/icons/${icon}.png` : null;
}

export const LAYANAN_PERLU_NOMOR = new Set([
  'Pulsa Reguler',
  'Pulsa Pascabayar',
  'Pulsa Transfer',
  'Paket Data',
  'Paket SMS',
  'Paket Telepon',
  'Token Listrik',
  'PLN Pascabayar',
  'PDAM',
  'PGN',
  'BPJS',
  'TV Kabel',
  'TV Pascabayar',
  'Telkom',
  'WiFi ID',
  'Masa Aktif',
  'Trf Bank',
  'Uang Digital',
  'Finance',
]);

const PHONE_SERVICES = new Set([
  'Pulsa Reguler',
  'Pulsa Pascabayar',
  'Pulsa Transfer',
  'Paket Data',
  'Paket SMS',
  'Paket Telepon',
  'Masa Aktif',
  'Digipos',
  'Aktivasi Kartu Perdana',
]);

export const SERIALIZED_CATEGORIES = new Set([
  'Voucher Gosok',
  'Aktivasi Voucher',
  'Aktivasi Kartu Perdana',
]);

/** Kategori yang boleh input Nominal Bebas di Kasir (Trf Bank punya form sendiri). */
export const NOMINAL_BEBAS_EWALLET_CATEGORIES = new Set(['Uang Digital']);

export const EWALLET_PROVIDERS = ['DANA', 'OVO', 'GoPay', 'ShopeePay', 'LinkAja'] as const;

export function isSerialReceiptCategory(kategori: string, ket?: string | null): boolean {
  if (SERIALIZED_CATEGORIES.has(kategori)) return true;
  const text = `${kategori} ${ket ?? ''}`.toLowerCase();
  return (
    text.includes('imei') ||
    text.includes('voucher') ||
    text.includes('perdana')
  );
}

export interface ServiceInputConfig {
  label: string;
  placeholder: string;
  inputType: 'tel' | 'text';
  detectOperator: boolean;
  requireTarget: boolean;
  supportsBarcode?: boolean;
}

export function getServiceInputConfig(kategori: string): ServiceInputConfig {
  const requireTarget = LAYANAN_PERLU_NOMOR.has(kategori);
  if (kategori === 'Voucher Gosok') {
    return {
      label: 'SN / Barcode Voucher (Opsional / Scan)',
      placeholder: 'Scan barcode atau ketik SN voucher',
      inputType: 'text',
      detectOperator: false,
      requireTarget: false,
      supportsBarcode: true,
    };
  }
  if (kategori === 'Aktivasi Voucher') {
    return {
      label: 'SN / Barcode Voucher',
      placeholder: 'Scan barcode atau ketik SN voucher',
      inputType: 'text',
      detectOperator: false,
      requireTarget: true,
      supportsBarcode: true,
    };
  }
  if (kategori === 'Aktivasi Kartu Perdana') {
    return {
      label: 'No. Perdana / SN Kartu',
      placeholder: 'Scan barcode atau ketik nomor perdana',
      inputType: 'text',
      detectOperator: true,
      requireTarget: true,
      supportsBarcode: true,
    };
  }
  if (PHONE_SERVICES.has(kategori)) {
    return {
      label: 'Nomor HP',
      placeholder: '0812xxxxxxxx',
      inputType: 'tel',
      detectOperator: true,
      requireTarget,
    };
  }
  switch (kategori) {
    case 'Token Listrik':
    case 'PLN Pascabayar':
      return {
        label: 'No. Meter / ID Pelanggan PLN',
        placeholder: 'Contoh: 14123456789',
        inputType: 'tel',
        detectOperator: false,
        requireTarget,
      };
    case 'PDAM':
      return {
        label: 'ID Pelanggan PDAM',
        placeholder: 'Masukkan ID Pelanggan PDAM',
        inputType: 'text',
        detectOperator: false,
        requireTarget,
      };
    case 'BPJS':
      return {
        label: 'No. VA / Peserta BPJS',
        placeholder: 'Masukkan nomor peserta BPJS',
        inputType: 'tel',
        detectOperator: false,
        requireTarget,
      };
    case 'Uang Digital':
      return {
        label: 'No. HP / Akun E-Wallet',
        placeholder: '0812xxxxxxxx (DANA/OVO/GoPay)',
        inputType: 'tel',
        detectOperator: false,
        requireTarget,
      };
    case 'Trf Bank':
      return {
        label: 'No. Rekening Tujuan',
        placeholder: 'Masukkan nomor rekening',
        inputType: 'tel',
        detectOperator: false,
        requireTarget,
      };
    default:
      return {
        label: requireTarget ? 'Nomor Tujuan / ID Pelanggan' : 'Nomor / Catatan (Opsional)',
        placeholder: requireTarget
          ? 'Masukkan nomor atau ID pelanggan'
          : 'Opsional: nomor atau kode voucher',
        inputType: 'text',
        detectOperator: false,
        requireTarget,
      };
  }
}
