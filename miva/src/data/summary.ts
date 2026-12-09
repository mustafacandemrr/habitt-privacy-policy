import type { Goal, FinanceData, Transaction } from './types';

export type HomeSummary = {
  currency: string;
  budgetMinor: number;
  spentThisMonthMinor: number;
  availableMinor: number;
  availableRatio: number;
  dailyLimitMinor: number;
  spentTodayMinor: number;
  leftTodayMinor: number;
  recent: Transaction[];
};

export const sameMonth = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();
export const sameDay = (a: Date, b: Date) => sameMonth(a, b) && a.getDate() === b.getDate();

export const byDateDesc = (a: Transaction, b: Transaction) => b.date.localeCompare(a.date);

/**
 * Only transactions in the budget currency are summed; other currencies are
 * excluded because no conversion rules exist yet.
 */
export function summarize(data: FinanceData, now = new Date()): HomeSummary {
  const { currency, monthlyMinor } = data.budget;
  const same = data.transactions.filter((t) => t.currency === currency);
  const spent = (pred: (d: Date) => boolean) => same.filter((t) => t.kind === 'expense' && pred(new Date(t.date))).reduce((s, t) => s + t.amountMinor, 0);
  const spentThisMonthMinor = spent((d) => sameMonth(d, now));
  const spentTodayMinor = spent((d) => sameDay(d, now));
  const availableMinor = monthlyMinor - spentThisMonthMinor;
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const dailyLimitMinor = Math.round(monthlyMinor / daysInMonth);
  return {
    currency,
    budgetMinor: monthlyMinor,
    spentThisMonthMinor,
    availableMinor,
    availableRatio: monthlyMinor > 0 ? Math.min(1, Math.max(0, availableMinor / monthlyMinor)) : 0,
    dailyLimitMinor,
    spentTodayMinor,
    leftTodayMinor: dailyLimitMinor - spentTodayMinor,
    recent: [...data.transactions].sort(byDateDesc).slice(0, 3),
  };
}

export type MonthView = {
  incomeMinor: number;
  expenseMinor: number;
  breakdown: { category: Transaction['category']; minor: number; ratio: number }[];
  days: { key: string; date: Date; netMinor: number; items: Transaction[] }[];
};

/** History view for one month, one kind filter and an optional category filter. */
export function monthView(txns: Transaction[], currency: string, month: Date, kind: 'all' | 'expense' | 'income', cats: Set<string>): MonthView {
  const inMonth = txns.filter((t) => t.currency === currency && sameMonth(new Date(t.date), month));
  const incomeMinor = inMonth.filter((t) => t.kind === 'income').reduce((s, t) => s + t.amountMinor, 0);
  const expenseMinor = inMonth.filter((t) => t.kind === 'expense').reduce((s, t) => s + t.amountMinor, 0);

  const breakdownKind = kind === 'income' ? 'income' : 'expense';
  const totals = new Map<Transaction['category'], number>();
  for (const t of inMonth) if (t.kind === breakdownKind) totals.set(t.category, (totals.get(t.category) ?? 0) + t.amountMinor);
  const totalB = breakdownKind === 'income' ? incomeMinor : expenseMinor;
  const breakdown = [...totals.entries()]
    .map(([category, minor]) => ({ category, minor, ratio: totalB > 0 ? minor / totalB : 0 }))
    .filter((b) => b.minor > 0)
    .sort((a, b) => b.minor - a.minor);

  const visible = inMonth.filter((t) => (kind === 'all' || t.kind === kind) && (cats.size === 0 || cats.has(t.category))).sort(byDateDesc);
  const map = new Map<string, MonthView['days'][number]>();
  for (const t of visible) {
    const d = new Date(t.date);
    const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
    let g = map.get(key);
    if (!g) {
      g = { key, date: new Date(d.getFullYear(), d.getMonth(), d.getDate()), netMinor: 0, items: [] };
      map.set(key, g);
    }
    g.items.push(t);
    g.netMinor += t.kind === 'expense' ? -t.amountMinor : t.amountMinor;
  }
  return { incomeMinor, expenseMinor, breakdown, days: [...map.values()] };
}

export type Period = 'thisMonth' | 'lastMonth' | 'last3Months' | 'thisYear';
export const PERIODS: Period[] = ['thisMonth', 'lastMonth', 'last3Months', 'thisYear'];

export function periodRange(p: Period, now = new Date()): { from: Date; to: Date } {
  const y = now.getFullYear();
  const m = now.getMonth();
  if (p === 'thisMonth') return { from: new Date(y, m, 1), to: new Date(y, m + 1, 1) };
  if (p === 'lastMonth') return { from: new Date(y, m - 1, 1), to: new Date(y, m, 1) };
  if (p === 'last3Months') return { from: new Date(y, m - 2, 1), to: new Date(y, m + 1, 1) };
  return { from: new Date(y, 0, 1), to: new Date(y + 1, 0, 1) };
}

export type PeriodStats = {
  incomeMinor: number;
  expenseMinor: number;
  /** Income minus expenses; negative when spending exceeded income. */
  savedMinor: number;
  /** savedMinor / incomeMinor, or null without income. */
  savingsRate: number | null;
  breakdown: { category: Transaction['category']; minor: number; ratio: number }[];
};

/** Stats overview for one currency (different currencies are never summed). */
export function periodStats(txns: Transaction[], currency: string, p: Period, now = new Date()): PeriodStats {
  const { from, to } = periodRange(p, now);
  const inRange = txns.filter((t) => {
    const d = new Date(t.date);
    return t.currency === currency && d >= from && d < to;
  });
  const incomeMinor = inRange.filter((t) => t.kind === 'income').reduce((a, t) => a + t.amountMinor, 0);
  const expenseMinor = inRange.filter((t) => t.kind === 'expense').reduce((a, t) => a + t.amountMinor, 0);
  const totals = new Map<Transaction['category'], number>();
  for (const t of inRange) if (t.kind === 'expense') totals.set(t.category, (totals.get(t.category) ?? 0) + t.amountMinor);
  const breakdown = [...totals.entries()]
    .map(([category, minor]) => ({ category, minor, ratio: expenseMinor > 0 ? minor / expenseMinor : 0 }))
    .filter((b) => b.minor > 0)
    .sort((a, b) => b.minor - a.minor);
  const savedMinor = incomeMinor - expenseMinor;
  return { incomeMinor, expenseMinor, savedMinor, savingsRate: incomeMinor > 0 ? savedMinor / incomeMinor : null, breakdown };
}

export function goalsSummary(goals: Goal[], currency: string) {
  const mine = goals.filter((g) => g.currency === currency);
  const savedMinor = mine.reduce((a, g) => a + g.savedMinor, 0);
  const targetMinor = mine.reduce((a, g) => a + g.targetMinor, 0);
  return { count: mine.length, savedMinor, targetMinor, ratio: targetMinor > 0 ? savedMinor / targetMinor : 0 };
}

export const goalRatio = (g: Goal) => (g.targetMinor > 0 ? g.savedMinor / g.targetMinor : 0);
