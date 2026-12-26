export interface OperatorPreset {
  nama: string;
  prefix: string;
}

/**
 * Daftar prefix nomor operator standar (mengikuti referensi Serpul).
 * Format: dipisah tanda koma tanpa spasi, mis. "0811,0812,0813".
 */
export const OPERATOR_STANDAR_SERPUL: OperatorPreset[] = [
  { nama: 'Telkomsel', prefix: '0811,0812,0813,0821,0822,0823,0851,0852,0853' },
  { nama: 'By.U', prefix: '0851' },
  { nama: 'Indosat', prefix: '0814,0815,0816,0855,0856,0857,0858' },
  { nama: 'XL', prefix: '0817,0818,0819,0859,0877,0878' },
  { nama: 'Axis', prefix: '0831,0832,0833,0838' },
  { nama: 'Tri', prefix: '0895,0896,0897,0898,0899' },
  { nama: 'Smartfren', prefix: '0881,0882,0883,0884,0885,0886,0887,0888,0889' },
];

export function normalizePrefixInput(raw: string): string {
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .join(',');
}

export function normalizePhoneDigits(raw: string): string {
  let digits = raw.replace(/\D/g, '');
  if (digits.startsWith('62')) {
    digits = '0' + digits.slice(2);
  }
  return digits;
}

export function detectOperatorsFromPhone(
  raw: string,
  customOperators?: { nama: string; prefix?: string | null }[],
): string[] {
  const digits = normalizePhoneDigits(raw);
  if (digits.length < 4) return [];

  const source: { nama: string; prefix?: string | null }[] =
    customOperators && customOperators.some((op) => op.prefix)
      ? customOperators
      : OPERATOR_STANDAR_SERPUL;

  const matched: string[] = [];
  for (const op of source) {
    if (!op.prefix) continue;
    const prefixes = op.prefix
      .split(',')
      .map((p) => p.trim())
      .filter(Boolean);
    if (prefixes.some((p) => digits.startsWith(p))) {
      matched.push(op.nama);
    }
  }
  return matched;
}

export function detectOperatorFromPhone(
  raw: string,
  customOperators?: { nama: string; prefix?: string | null }[],
): string | null {
  const matches = detectOperatorsFromPhone(raw, customOperators);
  return matches.length > 0 ? matches[0] : null;
}
