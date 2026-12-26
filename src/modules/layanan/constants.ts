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

export interface ServiceInputConfig {
  label: string;
  placeholder: string;
  inputType: 'tel' | 'text';
  detectOperator: boolean;
}

export function getServiceInputConfig(kategori: string): ServiceInputConfig {
  if (PHONE_SERVICES.has(kategori)) {
    return {
      label: 'Nomor HP',
      placeholder: '0812xxxxxxxx',
      inputType: 'tel',
      detectOperator: true,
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
      };
    case 'PDAM':
      return {
        label: 'ID Pelanggan PDAM',
        placeholder: 'Masukkan ID Pelanggan PDAM',
        inputType: 'text',
        detectOperator: false,
      };
    case 'BPJS':
      return {
        label: 'No. VA / Peserta BPJS',
        placeholder: 'Masukkan nomor peserta BPJS',
        inputType: 'tel',
        detectOperator: false,
      };
    case 'Uang Digital':
      return {
        label: 'No. HP / Akun E-Wallet',
        placeholder: '0812xxxxxxxx (DANA/OVO/GoPay)',
        inputType: 'tel',
        detectOperator: false,
      };
    case 'Trf Bank':
      return {
        label: 'No. Rekening Tujuan',
        placeholder: 'Masukkan nomor rekening',
        inputType: 'tel',
        detectOperator: false,
      };
    default:
      return {
        label: 'Nomor Tujuan / ID Pelanggan',
        placeholder: 'Masukkan nomor atau ID pelanggan',
        inputType: 'text',
        detectOperator: false,
      };
  }
}
