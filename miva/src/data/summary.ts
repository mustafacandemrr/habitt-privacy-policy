import { EXPENSE_CATEGORIES, type Contribution, type ExpenseCategory, type FinanceData, type Goal, type NotificationKind, type Transaction } from './types';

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
/** Daily Limit = monthly budget ÷ days in this month, rounded to the cent (one rule for Home, Daily Limit and onboarding). */
export function dailyLimitOf(monthlyMinor: number, now = new Date()) {
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  return Math.round(monthlyMinor / daysInMonth);
}

export function summarize(data: FinanceData, now = new Date()): HomeSummary {
  const { currency, monthlyMinor } = data.budget;
  const same = data.transactions.filter((t) => t.currency === currency);
  const spent = (pred: (d: Date) => boolean) => same.filter((t) => t.kind === 'expense' && pred(new Date(t.date))).reduce((s, t) => s + t.amountMinor, 0);
  const spentThisMonthMinor = spent((d) => sameMonth(d, now));
  const spentTodayMinor = spent((d) => sameDay(d, now));
  const availableMinor = monthlyMinor - spentThisMonthMinor;
  const dailyLimitMinor = dailyLimitOf(monthlyMinor, now);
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

/** Preset periods (Select Date Range reference) plus a custom range encoded as "custom:YYYY-MM-DD:YYYY-MM-DD" (end inclusive). */
export type Preset = 'thisWeek' | 'thisMonth' | 'lastMonth' | 'last3Months' | 'thisYear' | 'lastYear';
export type Period = Preset | `custom:${string}:${string}`;
/** Balance Detail segments. */
export const PERIODS = ['thisMonth', 'lastMonth', 'last3Months', 'thisYear'] as const satisfies readonly Preset[];
export const PRESETS: Preset[] = ['thisWeek', 'thisMonth', 'lastMonth', 'last3Months', 'thisYear', 'lastYear'];

const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const parseYmd = (s: string) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
};
export const customPeriod = (from: Date, to: Date): Period => `custom:${ymd(from)}:${ymd(to)}`;
export const isPeriod = (v: unknown): v is Period =>
  typeof v === 'string' && ((PRESETS as string[]).includes(v) || /^custom:\d{4}-\d{2}-\d{2}:\d{4}-\d{2}-\d{2}$/.test(v));
export const isCustom = (p: Period): p is `custom:${string}:${string}` => p.startsWith('custom:');

/** Half-open range [from, to). Weeks start on `weekStart` (0 = Sunday), as in the calendar. */
export function periodRange(p: Period, now = new Date(), weekStart = 1): { from: Date; to: Date } {
  const y = now.getFullYear();
  const m = now.getMonth();
  if (isCustom(p)) {
    const [, a, b] = p.split(':');
    const to = parseYmd(b);
    to.setDate(to.getDate() + 1);
    return { from: parseYmd(a), to };
  }
  if (p === 'thisWeek') {
    const from = new Date(y, m, now.getDate() - ((now.getDay() - weekStart + 7) % 7));
    return { from, to: new Date(from.getFullYear(), from.getMonth(), from.getDate() + 7) };
  }
  if (p === 'thisMonth') return { from: new Date(y, m, 1), to: new Date(y, m + 1, 1) };
  if (p === 'lastMonth') return { from: new Date(y, m - 1, 1), to: new Date(y, m, 1) };
  if (p === 'last3Months') return { from: new Date(y, m - 2, 1), to: new Date(y, m + 1, 1) };
  if (p === 'lastYear') return { from: new Date(y - 1, 0, 1), to: new Date(y, 0, 1) };
  return { from: new Date(y, 0, 1), to: new Date(y + 1, 0, 1) };
}

/** Transactions of one currency inside [from, to). */
export function inRange(txns: Transaction[], currency: string, from: Date, to: Date) {
  return txns.filter((t) => {
    const d = new Date(t.date);
    return t.currency === currency && d >= from && d < to;
  });
}

export type PeriodStats = {
  incomeMinor: number;
  expenseMinor: number;
  /** Income minus expenses; negative when spending exceeded income. */
  savedMinor: number;
  /** savedMinor / incomeMinor, or null without income. */
  savingsRate: number | null;
  breakdown: { category: Transaction['category']; minor: number; ratio: number }[];
  incomeBreakdown: { category: Transaction['category']; minor: number; ratio: number }[];
};

function breakdownOf(txns: Transaction[], kind: Transaction['kind'], total: number) {
  const totals = new Map<Transaction['category'], number>();
  for (const t of txns) if (t.kind === kind) totals.set(t.category, (totals.get(t.category) ?? 0) + t.amountMinor);
  return [...totals.entries()]
    .map(([category, minor]) => ({ category, minor, ratio: total > 0 ? minor / total : 0 }))
    .filter((b) => b.minor > 0)
    .sort((a, b) => b.minor - a.minor);
}

/** Stats overview for one currency (different currencies are never summed). */
export function periodStats(txns: Transaction[], currency: string, p: Period, now = new Date(), weekStart = 1): PeriodStats {
  const { from, to } = periodRange(p, now, weekStart);
  return statsOf(inRange(txns, currency, from, to));
}

function statsOf(list: Transaction[]): PeriodStats {
  const incomeMinor = list.filter((t) => t.kind === 'income').reduce((a, t) => a + t.amountMinor, 0);
  const expenseMinor = list.filter((t) => t.kind === 'expense').reduce((a, t) => a + t.amountMinor, 0);
  const savedMinor = incomeMinor - expenseMinor;
  return {
    incomeMinor,
    expenseMinor,
    savedMinor,
    savingsRate: incomeMinor > 0 ? savedMinor / incomeMinor : null,
    breakdown: breakdownOf(list, 'expense', expenseMinor),
    incomeBreakdown: breakdownOf(list, 'income', incomeMinor),
  };
}

/**
 * Chart buckets for a range: days (≤ 8 days), weeks of 7 days from the start (≤ 31 days: "W1…W5"),
 * otherwise calendar months. The last bucket is cut at `to`.
 */
export type Bucket = { key: string; from: Date; to: Date; kind: 'day' | 'week' | 'month'; index: number };
export function buckets(from: Date, to: Date): Bucket[] {
  const days = Math.round((to.getTime() - from.getTime()) / 86400000);
  const out: Bucket[] = [];
  if (days <= 31) {
    const step = days <= 8 ? 1 : 7;
    for (let d = new Date(from), i = 0; d < to; i++) {
      const next = new Date(d.getFullYear(), d.getMonth(), d.getDate() + step);
      out.push({ key: ymd(d), from: new Date(d), to: next < to ? next : new Date(to), kind: step === 1 ? 'day' : 'week', index: i });
      d = next;
    }
    return out;
  }
  for (let d = new Date(from.getFullYear(), from.getMonth(), 1), i = 0; d < to; i++) {
    const next = new Date(d.getFullYear(), d.getMonth() + 1, 1);
    out.push({ key: ymd(d), from: d < from ? new Date(from) : new Date(d), to: next < to ? next : new Date(to), kind: 'month', index: i });
    d = next;
  }
  return out;
}

/** One category over a period: total, its share of all expenses (or income) and per-bucket totals. */
export function categoryDetail(txns: Transaction[], currency: string, category: Transaction['category'], p: Period, now = new Date(), weekStart = 1) {
  const { from, to } = periodRange(p, now, weekStart);
  const list = inRange(txns, currency, from, to);
  const mine = list.filter((t) => t.category === category).sort(byDateDesc);
  const kind: Transaction['kind'] = mine[0]?.kind ?? ((EXPENSE_CATEGORIES as readonly string[]).includes(category) ? 'expense' : 'income');
  const totalMinor = mine.reduce((a, t) => a + t.amountMinor, 0);
  const allMinor = list.filter((t) => t.kind === kind).reduce((a, t) => a + t.amountMinor, 0);
  const bars = buckets(from, to).map((b) => ({ ...b, minor: mine.filter((t) => { const d = new Date(t.date); return d >= b.from && d < b.to; }).reduce((a, t) => a + t.amountMinor, 0) }));
  return { kind, totalMinor, share: allMinor > 0 ? totalMinor / allMinor : 0, txns: mine, bars };
}

export type Totals = { incomeMinor: number; expenseMinor: number; savedMinor: number; savingsRate: number | null };
const totals = (list: Transaction[]): Totals => {
  const s = statsOf(list);
  return { incomeMinor: s.incomeMinor, expenseMinor: s.expenseMinor, savedMinor: s.savedMinor, savingsRate: s.savingsRate };
};

/**
 * This month (or year) against the previous one. While the period is still running, both sides cover the same
 * number of days (Dec 1–11 vs Nov 1–11), so a half month is never compared with a full one.
 */
export function compare(txns: Transaction[], currency: string, unit: 'month' | 'year', anchor: Date, now = new Date()) {
  const y = anchor.getFullYear();
  const m = anchor.getMonth();
  const curFrom = unit === 'month' ? new Date(y, m, 1) : new Date(y, 0, 1);
  const curEnd = unit === 'month' ? new Date(y, m + 1, 1) : new Date(y + 1, 0, 1);
  const prevFrom = unit === 'month' ? new Date(y, m - 1, 1) : new Date(y - 1, 0, 1);
  const running = now >= curFrom && now < curEnd;
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const curTo = running ? tomorrow : curEnd;
  let prevTo: Date;
  if (!running) prevTo = curFrom;
  else if (unit === 'month') {
    const last = new Date(y, m, 0).getDate();
    prevTo = new Date(y, m - 1, Math.min(now.getDate(), last) + 1);
  } else prevTo = new Date(y - 1, now.getMonth(), now.getDate() + 1);
  const cur = totals(inRange(txns, currency, curFrom, curTo));
  const prev = totals(inRange(txns, currency, prevFrom, prevTo));
  return { cur, prev, running, curFrom, curTo, prevFrom, prevTo };
}

/** Relative change, or null when there is nothing to compare with. */
export const change = (cur: number, prev: number) => (prev === 0 ? null : (cur - prev) / Math.abs(prev));

/** Monthly series for Trends (spending, income or saved = income − expenses), oldest first, ending this month. */
export function trendSeries(txns: Transaction[], currency: string, kind: 'expense' | 'income' | 'saved', count: number, now = new Date()) {
  const months = Array.from({ length: count }, (_, i) => new Date(now.getFullYear(), now.getMonth() - (count - 1 - i), 1));
  return months.map((month) => {
    const list = txns.filter((t) => t.currency === currency && sameMonth(new Date(t.date), month));
    const inc = list.filter((t) => t.kind === 'income').reduce((a, t) => a + t.amountMinor, 0);
    const exp = list.filter((t) => t.kind === 'expense').reduce((a, t) => a + t.amountMinor, 0);
    return { month, minor: kind === 'income' ? inc : kind === 'expense' ? exp : inc - exp, hasData: list.length > 0 };
  });
}

/**
 * Highest / average / lowest over the months that have any data, and last full month against the average of the
 * full months before it (the running month is left out of the comparison).
 */
export function trendStats(series: { month: Date; minor: number; hasData: boolean }[]) {
  const withData = series.filter((p) => p.hasData);
  if (!withData.length) return null;
  const highest = withData.reduce((a, p) => (p.minor > a.minor ? p : a));
  const lowest = withData.reduce((a, p) => (p.minor < a.minor ? p : a));
  const averageMinor = Math.round(withData.reduce((a, p) => a + p.minor, 0) / withData.length);
  const full = series.slice(0, -1);
  const last = full[full.length - 1];
  const before = full.slice(0, -1).filter((p) => p.hasData);
  let vsAverage: number | null = null;
  if (last?.hasData && before.length >= 1) {
    const avg = before.reduce((a, p) => a + p.minor, 0) / before.length;
    vsAverage = avg === 0 ? null : (last.minor - avg) / Math.abs(avg);
  }
  return { highest, lowest, averageMinor, vsAverage, months: before.length };
}

export function goalsSummary(goals: Goal[], currency: string) {
  const mine = goals.filter((g) => g.currency === currency);
  const savedMinor = mine.reduce((a, g) => a + g.savedMinor, 0);
  const targetMinor = mine.reduce((a, g) => a + g.targetMinor, 0);
  return { count: mine.length, savedMinor, targetMinor, ratio: targetMinor > 0 ? savedMinor / targetMinor : 0 };
}

export const goalRatio = (g: Goal) => (g.targetMinor > 0 ? g.savedMinor / g.targetMinor : 0);

/** Totals per calendar month, oldest first, ending with the month of `now` (Gelirler "Aylık Gelir Trendi"). */
export function monthlyTrend(txns: Transaction[], currency: string, kind: Transaction['kind'], count = 6, now = new Date()) {
  const months = Array.from({ length: count }, (_, i) => new Date(now.getFullYear(), now.getMonth() - (count - 1 - i), 1));
  return months.map((month) => ({
    month,
    minor: txns.filter((t) => t.kind === kind && t.currency === currency && sameMonth(new Date(t.date), month)).reduce((a, t) => a + t.amountMinor, 0),
  }));
}

export type BudgetRow = { category: ExpenseCategory; spentMinor: number; limitMinor?: number; ratio?: number };

export type BudgetView = {
  budgetMinor: number;
  spentMinor: number;
  remainingMinor: number;
  /** spent ÷ budget, or null without a budget. */
  usage: number | null;
  /** Every expense category, in category order (limit and ratio only where a limit is set). */
  rows: BudgetRow[];
};

/** Monthly Budget (tr-finance-collage "Aylık Bütçe") for one month in the budget currency. */
export function budgetView(data: FinanceData, month: Date): BudgetView {
  const { currency, monthlyMinor, categoryLimits = {} } = data.budget;
  const inMonth = data.transactions.filter((t) => t.kind === 'expense' && t.currency === currency && sameMonth(new Date(t.date), month));
  const spentBy = new Map<string, number>();
  for (const t of inMonth) spentBy.set(t.category, (spentBy.get(t.category) ?? 0) + t.amountMinor);
  const spentMinor = inMonth.reduce((a, t) => a + t.amountMinor, 0);
  const rows: BudgetRow[] = EXPENSE_CATEGORIES.flatMap((category) => {
    const spent = spentBy.get(category) ?? 0;
    const limit = categoryLimits[category];
    return [{ category, spentMinor: spent, limitMinor: limit || undefined, ratio: limit ? spent / limit : undefined }];
  });
  return { budgetMinor: monthlyMinor, spentMinor, remainingMinor: monthlyMinor - spentMinor, usage: monthlyMinor > 0 ? spentMinor / monthlyMinor : null, rows };
}

export type DailyView = {
  limitMinor: number;
  spentTodayMinor: number;
  leftMinor: number;
  today: Transaction[];
  /** Last 7 days of spending, oldest first, today last. */
  week: { date: Date; minor: number }[];
  daysLeft: number;
  /** Remaining monthly budget spread over the days left (today included); null when the budget is used up. */
  perDayToStayMinor: number | null;
};

/** Daily Limit = monthly budget ÷ days in the month (same rule as the Home card). */
export function dailyView(data: FinanceData, now = new Date()): DailyView {
  const sum = summarize(data, now);
  const exp = data.transactions.filter((t) => t.kind === 'expense' && t.currency === sum.currency);
  const week = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (6 - i));
    return { date, minor: exp.filter((t) => sameDay(new Date(t.date), date)).reduce((a, t) => a + t.amountMinor, 0) };
  });
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const daysLeft = daysInMonth - now.getDate() + 1;
  const remainingBeforeToday = sum.availableMinor + sum.spentTodayMinor;
  return {
    limitMinor: sum.dailyLimitMinor,
    spentTodayMinor: sum.spentTodayMinor,
    leftMinor: sum.leftTodayMinor,
    today: exp.filter((t) => sameDay(new Date(t.date), now)).sort(byDateDesc),
    week,
    daysLeft,
    perDayToStayMinor: remainingBeforeToday > 0 ? Math.floor(remainingBeforeToday / daysLeft) : null,
  };
}

export type Alert =
  | { id: string; kind: 'budgetAlerts'; type: 'budgetOver' | 'budgetNear'; ratio: number }
  | { id: string; kind: 'budgetAlerts'; type: 'categoryOver' | 'categoryNear'; category: ExpenseCategory; ratio: number }
  | { id: string; kind: 'dailyLimit'; type: 'dailyOver'; overMinor: number }
  | { id: string; kind: 'goalUpdates'; type: 'goalReached' | 'goalHalf'; goal: Goal }
  | { id: string; kind: 'expenseReminders'; type: 'noExpenseToday' };

/** Near a limit = 80 % used. */
export const NEAR_LIMIT = 0.8;

/**
 * In-app notifications derived from the data (nothing is sent off the device).
 * Kinds switched off in notificationPrefs are left out.
 */
export function alerts(data: FinanceData, now = new Date()): Alert[] {
  const on = (k: NotificationKind) => data.notificationPrefs?.[k] !== false;
  const out: Alert[] = [];
  const bv = budgetView(data, now);
  if (on('budgetAlerts')) {
    if (bv.usage != null && bv.usage >= NEAR_LIMIT) out.push({ id: 'budget', kind: 'budgetAlerts', type: bv.usage > 1 ? 'budgetOver' : 'budgetNear', ratio: bv.usage });
    for (const r of bv.rows)
      if (r.ratio != null && r.ratio >= NEAR_LIMIT) out.push({ id: `cat-${r.category}`, kind: 'budgetAlerts', type: r.ratio > 1 ? 'categoryOver' : 'categoryNear', category: r.category, ratio: r.ratio });
  }
  const sum = summarize(data, now);
  if (on('dailyLimit') && sum.leftTodayMinor < 0) out.push({ id: 'daily', kind: 'dailyLimit', type: 'dailyOver', overMinor: -sum.leftTodayMinor });
  if (on('goalUpdates'))
    for (const g of data.goals.filter((x) => x.currency === sum.currency)) {
      const r = goalRatio(g);
      if (r >= 1) out.push({ id: `goal-${g.id}`, kind: 'goalUpdates', type: 'goalReached', goal: g });
      else if (r >= 0.5) out.push({ id: `goal-${g.id}`, kind: 'goalUpdates', type: 'goalHalf', goal: g });
    }
  if (on('expenseReminders') && sum.spentTodayMinor === 0) out.push({ id: 'remind', kind: 'expenseReminders', type: 'noExpenseToday' });
  return out;
}

export type BudgetTip = { type: 'over'; category: ExpenseCategory; overMinor: number } | { type: 'near'; category: ExpenseCategory; perDayMinor: number };

/**
 * Budget Analysis tip: the category furthest over its limit, otherwise (current month only) the category closest
 * to its limit with what is left per day until the month ends, today included.
 */
export function budgetTip(bv: BudgetView, month: Date, now = new Date()): BudgetTip | null {
  const limited = bv.rows.filter((r): r is BudgetRow & { limitMinor: number; ratio: number } => r.limitMinor != null && r.ratio != null);
  const over = limited.filter((r) => r.ratio > 1).sort((a, b) => b.spentMinor - b.limitMinor - (a.spentMinor - a.limitMinor))[0];
  if (over) return { type: 'over', category: over.category, overMinor: over.spentMinor - over.limitMinor };
  if (!sameMonth(month, now)) return null;
  const near = limited.filter((r) => r.ratio >= NEAR_LIMIT).sort((a, b) => b.ratio - a.ratio)[0];
  if (!near) return null;
  const daysLeft = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() - now.getDate() + 1;
  return { type: 'near', category: near.category, perDayMinor: Math.floor((near.limitMinor - near.spentMinor) / daysLeft) };
}

/**
 * Goal Progress: the saved amount at the end of each week / month / year, worked back from today's saved amount
 * through the goal's contributions; the average saved per month since the first contribution; and an estimated
 * finish date at that pace (null when nothing is being saved).
 */
export function goalProgress(goal: Goal, contributions: Contribution[], unit: 'week' | 'month' | 'year', now = new Date(), weekStart = 1) {
  const mine = contributions.filter((c) => c.goalId === goal.id);
  const net = (c: Contribution) => (c.kind === 'deposit' ? c.amountMinor : -c.amountMinor);
  const count = unit === 'week' ? 8 : unit === 'month' ? 6 : 4;
  const ends: { start: Date; end: Date }[] = [];
  for (let i = count - 1; i >= 0; i--) {
    if (unit === 'week') {
      const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() - weekStart + 7) % 7) - 7 * i);
      ends.push({ start, end: new Date(start.getFullYear(), start.getMonth(), start.getDate() + 7) });
    } else if (unit === 'month') ends.push({ start: new Date(now.getFullYear(), now.getMonth() - i, 1), end: new Date(now.getFullYear(), now.getMonth() - i + 1, 1) });
    else ends.push({ start: new Date(now.getFullYear() - i, 0, 1), end: new Date(now.getFullYear() - i + 1, 0, 1) });
  }
  const points = ends.map(({ start, end }) => {
    const until = end < now ? end : now;
    const after = mine.filter((c) => new Date(c.date) >= until).reduce((a, c) => a + net(c), 0);
    return { start, minor: Math.max(0, goal.savedMinor - after) };
  });
  const first = mine.reduce<Date | null>((a, c) => (!a || new Date(c.date) < a ? new Date(c.date) : a), null);
  const months = first ? Math.max(1, (now.getTime() - first.getTime()) / (30.44 * 86400000)) : 0;
  const total = mine.reduce((a, c) => a + net(c), 0);
  const avgMonthlyMinor = months ? Math.round(total / months) : 0;
  const remaining = goal.targetMinor - goal.savedMinor;
  let estimate: Date | null = null;
  if (remaining <= 0) estimate = now;
  else if (avgMonthlyMinor > 0) estimate = new Date(now.getTime() + (remaining / avgMonthlyMinor) * 30.44 * 86400000);
  return { points, avgMonthlyMinor, estimate };
}

/** Savings Statistics: totals over goals in one currency and the saved total at the end of each of the last months. */
export function savingsStats(goals: Goal[], contributions: Contribution[], currency: string, months = 6, now = new Date()) {
  const list = goals.filter((g) => g.currency === currency);
  const savedMinor = list.reduce((a, g) => a + g.savedMinor, 0);
  const targetMinor = list.reduce((a, g) => a + g.targetMinor, 0);
  const ids = new Set(list.map((g) => g.id));
  const mine = contributions.filter((c) => ids.has(c.goalId));
  const growth = Array.from({ length: months }, (_, i) => {
    const month = new Date(now.getFullYear(), now.getMonth() - (months - 1 - i), 1);
    const end = new Date(month.getFullYear(), month.getMonth() + 1, 1);
    const until = end < now ? end : now;
    const after = mine.filter((c) => new Date(c.date) >= until).reduce((a, c) => a + (c.kind === 'deposit' ? c.amountMinor : -c.amountMinor), 0);
    return { month, minor: Math.max(0, savedMinor - after) };
  });
  return {
    goals: list,
    savedMinor,
    targetMinor,
    ratio: targetMinor > 0 ? savedMinor / targetMinor : 0,
    completed: list.filter((g) => g.targetMinor > 0 && g.savedMinor >= g.targetMinor).length,
    growth,
  };
}
