import type { FinanceData, Repeat, Transaction } from './types';

const pad = (n: number) => String(n).padStart(2, '0');

/** The n-th repeat of `iso`: n weeks later, or the same day n months / years later (the 31st or 29 Feb becomes the month's last day). */
export function nthRepeat(iso: string, n: number, repeat: Repeat) {
  const d = new Date(iso);
  if (repeat === 'weekly') return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 7 * n, d.getHours(), d.getMinutes());
  const months = repeat === 'yearly' ? 12 * n : n;
  const last = new Date(d.getFullYear(), d.getMonth() + months + 1, 0).getDate();
  return new Date(d.getFullYear(), d.getMonth() + months, Math.min(d.getDate(), last), d.getHours(), d.getMinutes());
}

/** Key of the period a copy belongs to, stored in `recurringDone` so a deleted copy is not made again. */
export function periodKey(d: Date, repeat: Repeat) {
  if (repeat === 'weekly') return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  if (repeat === 'yearly') return String(d.getFullYear());
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}

/**
 * Recurring transactions repeat weekly, monthly (default) or yearly. The original remembers which periods it has
 * already produced (`recurringDone`), so a copy the user deletes does not come back. Copies are ordinary
 * transactions (editable, deletable, not recurring themselves) that point back with `recurringFrom`. Turning
 * "Recurring" off on the original stops further copies. Returns the same object when nothing changed.
 */
export function applyRecurring(data: FinanceData, now = new Date()): FinanceData {
  const added: Transaction[] = [];
  const updated = new Map<string, string[]>();
  for (const t of data.transactions) {
    if (!t.recurring || t.recurringFrom) continue;
    const repeat = t.repeat ?? 'monthly';
    const done = new Set(t.recurringDone ?? []);
    const fresh: string[] = [];
    for (let n = 1; n <= 520; n++) {
      const date = nthRepeat(t.date, n, repeat);
      if (date > now) break;
      const key = periodKey(date, repeat);
      if (done.has(key)) continue;
      fresh.push(key);
      added.push({ ...t, id: `${t.id}-r${key}`, date: date.toISOString(), recurring: false, repeat: undefined, recurringDone: undefined, recurringFrom: t.id });
    }
    if (fresh.length) updated.set(t.id, [...done, ...fresh]);
  }
  if (!added.length) return data;
  const transactions = data.transactions.map((t) => (updated.has(t.id) ? { ...t, recurringDone: updated.get(t.id) } : t));
  return { ...data, transactions: [...added, ...transactions].sort((a, b) => b.date.localeCompare(a.date)) };
}
