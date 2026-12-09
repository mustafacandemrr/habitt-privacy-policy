import type { HomeData, Transaction } from './types';

export type HomeSummary = {
  currency: string;
  budgetMinor: number;
  spentThisMonthMinor: number;
  /** Budget minus this month's expenses; may be negative when over budget. */
  availableMinor: number;
  /** available / budget, clamped to 0..1 for the bar. */
  availableRatio: number;
  dailyLimitMinor: number;
  spentTodayMinor: number;
  leftTodayMinor: number;
  recent: Transaction[];
};

const sameMonth = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();
const sameDay = (a: Date, b: Date) => sameMonth(a, b) && a.getDate() === b.getDate();

/**
 * Pure summary used by Home. Only transactions in the budget currency are summed;
 * other currencies are excluded because no conversion rules exist yet.
 */
export function summarize(data: HomeData, now = new Date()): HomeSummary {
  const { currency, monthlyMinor } = data.budget;
  const same = data.transactions.filter((t) => t.currency === currency);
  const expensesIn = (pred: (d: Date) => boolean) =>
    same.filter((t) => t.amountMinor < 0 && pred(new Date(t.date))).reduce((s, t) => s - t.amountMinor, 0);

  const spentThisMonthMinor = expensesIn((d) => sameMonth(d, now));
  const spentTodayMinor = expensesIn((d) => sameDay(d, now));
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
    recent: [...data.transactions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3),
  };
}
