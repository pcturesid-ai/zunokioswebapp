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
