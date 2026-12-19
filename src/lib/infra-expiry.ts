import type { InfraExpiry } from '@/types/system-admin';

/** YYYY-MM-DD → dd/mm/yyyy, without going through Date (no time-zone shift). */
export function formatIsoDate(iso: string): string {
  const [y, m, d] = iso.split('-');
  return y && m && d ? `${d}/${m}/${y}` : iso;
}

/** Short status line, e.g. "Còn 103 ngày" or "Đã hết hạn 2 ngày". */
export function expiryLabel(e: Pick<InfraExpiry, 'daysLeft' | 'level'>): string {
  if (e.level === 'expired') return `Đã hết hạn ${Math.abs(e.daysLeft)} ngày`;
  if (e.daysLeft === 0) return 'Hết hạn hôm nay';
  return `Còn ${e.daysLeft.toLocaleString('vi-VN')} ngày`;
}

/** Day after `today` (YYYY-MM-DD), the earliest date the API accepts. */
export function nextDay(today: string): string {
  const [y, m, d] = today.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + 1)).toISOString().slice(0, 10);
}
