import type { SubscriptionStatus } from '@/modules/admin/types';

export function formatShortIdDate(iso?: string | null): string {
  if (!iso) return '-';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  return dt.toLocaleDateString('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDayMonthWib(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  return `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}`;
}

export function toWaNumber(raw?: string | null): string | null {
  const digits = String(raw ?? '').replace(/[^0-9]/g, '');
  if (!digits) return null;
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  return digits;
}

export function getTenantBadge(opts: {
  isSuspended: boolean;
  status: SubscriptionStatus;
  daysLeft: number;
  currentPeriodEnd: string | null;
}): { label: string; tone: string; category: 'active' | 'trial' | 'expired' | 'suspended' } {
  if (opts.isSuspended) {
    return {
      label: 'Disuspend',
      tone: 'bg-rose-100 text-rose-700 border border-rose-200',
      category: 'suspended',
    };
  }
  const expired =
    !opts.currentPeriodEnd ||
    opts.status === 'past_due' ||
    opts.status === 'canceled' ||
    new Date(opts.currentPeriodEnd).getTime() <= Date.now();
  if (expired) {
    return {
      label: 'Kedaluwarsa',
      tone: 'bg-amber-100 text-amber-800 border border-amber-200',
      category: 'expired',
    };
  }
  if (opts.status === 'trialing') {
    return {
      label: `Trial (${Math.max(0, opts.daysLeft)} hr)`,
      tone: 'bg-sky-100 text-sky-700 border border-sky-200',
      category: 'trial',
    };
  }
  return {
    label: `Aktif (${Math.max(0, opts.daysLeft)} hr)`,
    tone: 'bg-emerald-100 text-emerald-700 border border-emerald-200',
    category: 'active',
  };
}

export function downloadCsvFile(filename: string, headers: string[], rows: (string | number | null | undefined)[][]) {
  const escape = (val: string | number | null | undefined) => {
    const s = String(val ?? '').replace(/\r?\n/g, ' ');
    if (/[",;]/.test(s)) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
