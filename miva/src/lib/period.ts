import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { isCustom, isPeriod, periodRange, type Bucket, type Period } from '../data/summary';
import { fill } from '../i18n';
import type { Strings } from '../i18n/strings';

/** "This Month", or "Dec 1 – Dec 31, 2026" for a custom range. */
export function periodLabel(p: Period, s: Strings, locale: string) {
  if (!isCustom(p)) return s.periods[p];
  const { from, to } = periodRange(p);
  const end = new Date(to.getFullYear(), to.getMonth(), to.getDate() - 1);
  const same = from.getFullYear() === end.getFullYear();
  const f = (d: Date, year: boolean) => d.toLocaleDateString(locale, { day: 'numeric', month: 'short', ...(year ? { year: 'numeric' } : {}) });
  return `${f(from, !same)} – ${f(end, true)}`;
}

/**
 * Select Date Range is its own screen (reference), so the picker that opened it waits for the answer here.
 * Only one request is open at a time; opening another replaces it.
 */
let pending: ((p: Period) => void) | null = null;
export function pickPeriod(current: Period, onPick: (p: Period) => void) {
  pending = onPick;
  router.push({ pathname: '/date-range', params: { value: current } });
}
export function resolvePeriod(p: Period) {
  const cb = pending;
  pending = null;
  cb?.(p);
}

/** `?period=` from the route (Stats passes its current period on), falling back to this month. */
export function usePeriodParam() {
  const { period } = useLocalSearchParams<{ period?: string }>();
  return useState<Period>(isPeriod(period) ? period : 'thisMonth');
}

/** Short label for a chart bucket: weekday, "W2" or month. */
export function bucketLabel(b: Bucket, s: Strings, locale: string) {
  if (b.kind === 'day') return b.from.toLocaleDateString(locale, { weekday: 'short' });
  if (b.kind === 'week') return fill(s.statsx.week, { n: String(b.index + 1) });
  return b.from.toLocaleDateString(locale, { month: 'short' });
}

/** Month query for the history screen when the period is exactly one calendar month ("2026-11"). */
export function monthParam(p: Period, weekStart: number) {
  const { from, to } = periodRange(p, new Date(), weekStart);
  const next = new Date(from.getFullYear(), from.getMonth() + 1, 1);
  const oneMonth = from.getDate() === 1 && to.getTime() === next.getTime();
  return oneMonth ? `${from.getFullYear()}-${from.getMonth() + 1}` : undefined;
}
