import type { FinanceData, Transaction } from './types';

/** Same day of month `n` months after `iso` (the 31st becomes the month's last day), same time of day. */
function addMonths(iso: string, n: number) {
  const d = new Date(iso);
  const last = new Date(d.getFullYear(), d.getMonth() + n + 1, 0).getDate();
  return new Date(d.getFullYear(), d.getMonth() + n, Math.min(d.getDate(), last), d.getHours(), d.getMinutes());
}

/**
 * Recurring transactions repeat monthly on the same day. The original remembers which months it has already
 * produced (`recurringDone`), so a copy the user deletes does not come back. Copies are ordinary transactions
 * (editable, deletable, not recurring themselves) that point back with `recurringFrom`. Turning "Recurring" off on
 * the original stops further copies. Returns the same object when nothing changed.
 */
export function applyRecurring(data: FinanceData, now = new Date()): FinanceData {
  const added: Transaction[] = [];
  const updated = new Map<string, string[]>();
  for (const t of data.transactions) {
    if (!t.recurring || t.recurringFrom) continue;
    const done = new Set(t.recurringDone ?? []);
    const fresh: string[] = [];
    for (let n = 1; n <= 240; n++) {
      const date = addMonths(t.date, n);
      if (date > now) break;
      const month = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      if (done.has(month)) continue;
      fresh.push(month);
      added.push({ ...t, id: `${t.id}-r${month}`, date: date.toISOString(), recurring: false, recurringDone: undefined, recurringFrom: t.id });
    }
    if (fresh.length) updated.set(t.id, [...done, ...fresh]);
  }
  if (!added.length) return data;
  const transactions = data.transactions.map((t) => (updated.has(t.id) ? { ...t, recurringDone: updated.get(t.id) } : t));
  return { ...data, transactions: [...added, ...transactions].sort((a, b) => b.date.localeCompare(a.date)) };
}
