export interface TarifTransferBank {
  id: number;
  user_id?: string;
  min_nominal: number;
  max_nominal: number;
  tarif_admin: number;
  modal_admin: number;
  created_at?: string;
}

export interface DefaultTarifTransfer {
  min_nominal: number;
  max_nominal: number;
  tarif_admin: number;
  modal_admin: number;
}

export const DEFAULT_TARIF_TRANSFER: DefaultTarifTransfer[] = [
  { min_nominal: 10000, max_nominal: 100000, tarif_admin: 5000, modal_admin: 2500 },
  { min_nominal: 100001, max_nominal: 500000, tarif_admin: 7000, modal_admin: 2500 },
  { min_nominal: 500001, max_nominal: 1000000, tarif_admin: 10000, modal_admin: 2500 },
  { min_nominal: 1000001, max_nominal: 2500000, tarif_admin: 15000, modal_admin: 2500 },
  { min_nominal: 2500001, max_nominal: 5000000, tarif_admin: 20000, modal_admin: 2500 },
  { min_nominal: 5000001, max_nominal: 10000000, tarif_admin: 25000, modal_admin: 2500 },
];

export const BANK_TUJUAN_STANDAR = [
  'BRI',
  'BCA',
  'BNI',
  'Mandiri',
  'BSI',
  'CIMB Niaga',
  'BTN',
  'SeaBank',
  'Bank Jago',
  'Bank Lainnya',
];

export function matchTarifTransfer(
  nominal: number,
  tiers: ReadonlyArray<{
    min_nominal: number;
    max_nominal: number;
    tarif_admin: number;
    modal_admin: number;
  }>,
) {
  if (!Number.isFinite(nominal) || nominal <= 0 || tiers.length === 0) {
    return null;
  }

  const sorted = [...tiers].sort((a, b) => a.min_nominal - b.min_nominal);
  const exact = sorted.find(
    (t) => nominal >= t.min_nominal && nominal <= t.max_nominal,
  );
  if (exact) {
    return { tier: exact, isFallback: false };
  }

  if (nominal < sorted[0].min_nominal) {
    return { tier: sorted[0], isFallback: true };
  }

  return { tier: sorted[sorted.length - 1], isFallback: true };
}
