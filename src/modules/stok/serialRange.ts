export interface SerialRangeResult {
  codes?: string[];
  error?: string;
}

const SERIAL_PARTS_RE = /^(.*?)(\d+)$/;

/**
 * Menghasilkan daftar kode SN / barcode / ICCID berurutan dari snAwal hingga snAkhir.
 * Menggunakan BigInt agar nomor seri 15-20 digit tidak kehilangan presisi angka.
 */
export function generateSerialRange(
  startRaw: string,
  endRaw: string,
  maxItems = 500,
): SerialRangeResult {
  const start = startRaw.trim();
  const end = endRaw.trim();

  if (!start || !end) {
    return { error: 'SN Awal dan SN Akhir wajib diisi.' };
  }

  const startMatch = SERIAL_PARTS_RE.exec(start);
  const endMatch = SERIAL_PARTS_RE.exec(end);

  if (!startMatch || !endMatch) {
    return { error: 'SN Awal dan SN Akhir harus diakhiri angka.' };
  }

  const [, startPrefix, startDigits] = startMatch;
  const [, endPrefix, endDigits] = endMatch;

  if (startPrefix.toUpperCase() !== endPrefix.toUpperCase()) {
    return {
      error: `Awalan kode tidak sama ("${startPrefix || '(kosong)'}" vs "${endPrefix || '(kosong)'}").`,
    };
  }

  const startNum = BigInt(startDigits);
  const endNum = BigInt(endDigits);

  if (endNum < startNum) {
    return { error: 'SN Akhir harus lebih besar atau sama dengan SN Awal.' };
  }

  const totalCount = endNum - startNum + BigInt(1);
  if (totalCount > BigInt(maxItems)) {
    return {
      error: `Jumlah rentang (${totalCount.toString()} pcs) melebihi batas maksimal ${maxItems} pcs per batch.`,
    };
  }

  const padLen = Math.max(startDigits.length, endDigits.length);
  const prefix = startPrefix;
  const codes: string[] = [];

  for (let current = startNum; current <= endNum; current += BigInt(1)) {
    const code = `${prefix}${current.toString().padStart(padLen, '0')}`;
    if (code.length < 3 || code.length > 50) {
      return {
        error: `Panjang kode "${code}" harus antara 3 hingga 50 karakter.`,
      };
    }
    codes.push(code);
  }

  return { codes };
}

/**
 * Memecah teks berisi banyak kode SN/IMEI (dipisah baris baru, koma, titik koma, atau spasi),
 * membersihkan spasi berlebih, dan menghapus duplikat sambil menjaga urutan input.
 */
export function parseBulkSerialCodes(rawText: string, maxItems = 500): string[] {
  if (!rawText) return [];
  const tokens = rawText.split(/[\r\n,;\t ]+/);
  const seen = new Set<string>();
  const result: string[] = [];

  for (const token of tokens) {
    const code = token.trim();
    if (!code) continue;
    const key = code.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(code);
    if (result.length >= maxItems) break;
  }

  return result;
}
