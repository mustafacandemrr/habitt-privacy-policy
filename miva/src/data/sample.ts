import { challengeUnit, dayKey } from './challenges';
import type { ChallengeRun, Contribution, FinanceData, Goal, Transaction, Vault, VaultMove } from './types';

/**
 * Local demo data (no real financial data, no network). Used on first launch until onboarding exists.
 * Dates are relative to "now" so Today/Yesterday labels stay correct.
 */
function at(daysAgo: number, h: number, m: number, now: Date) {
  const d = new Date(now);
  d.setDate(d.getDate() - daysAgo);
  d.setHours(h, m, 0, 0);
  return d.toISOString();
}

export function sampleData(currency: string, now = new Date()): FinanceData {
  const t = (id: string, kind: Transaction['kind'], category: Transaction['category'], amountMinor: number, date: string, note?: string, paymentMethod?: Transaction['paymentMethod']): Transaction => ({
    id, kind, category, amountMinor, currency, date, note, paymentMethod,
  });
  return {
    userName: 'Alex',
    budget: { monthlyMinor: 200000, currency, categoryLimits: { food: 30000, shopping: 25000, home: 40000, transport: 15000, health: 10000, otherExpense: 10000 } },
    transactions: [
      // This month: 760.00 spent of 2,000.00 → 1,240.00 available (62 %), as in the Home reference.
      t('t1', 'expense', 'food', 490, at(0, 10, 24, now), 'Coffee Shop', 'card'),
      t('t2', 'expense', 'shopping', 5600, at(0, 9, 15, now), 'Online Shopping', 'card'),
      t('t3', 'expense', 'transport', 1250, at(1, 18, 20, now), 'Metro Transit', 'card'),
      t('t4', 'expense', 'food', 16900, at(1, 12, 40, now), 'Groceries', 'card'),
      t('t5', 'expense', 'home', 4000, at(2, 9, 0, now), 'Internet', 'bank'),
      t('t6', 'income', 'salary', 250000, at(3, 9, 0, now), 'December salary', 'bank'),
      t('t7', 'expense', 'health', 6080, at(3, 13, 10, now), 'Pharmacy', 'cash'),
      t('t8', 'expense', 'shopping', 12640, at(4, 16, 40, now), 'Clothes', 'card'),
      t('t9', 'expense', 'transport', 6350, at(5, 22, 5, now), 'Taxi', 'card'),
      t('t10', 'expense', 'food', 3890, at(5, 19, 30, now), 'Restaurant', 'card'),
      t('t11', 'expense', 'home', 11200, at(6, 8, 30, now), 'Electricity', 'bank'),
      t('t12', 'expense', 'otherExpense', 7600, at(7, 17, 0, now), 'Gift for a friend', 'card'),
      // Last month
      t('t13', 'income', 'freelance', 40000, at(35, 11, 0, now), 'Logo project', 'bank'),
      t('t14', 'expense', 'entertainment', 1299, at(38, 20, 0, now), 'Streaming', 'card'),
    ],
    goals: sampleGoals(currency, now),
    contributions: sampleContributions(currency, now),
    vaults: sampleVaults(currency, now),
    vaultMoves: sampleVaultMoves(currency, now),
    challenges: sampleChallenges(currency, now),
    memberSince: at(127, 9, 0, now),
  };
}

/** Deposits that add up to each sample goal's saved amount (Contribution History reference). */
export function sampleContributions(currency: string, now = new Date()): Contribution[] {
  const c = (id: string, goalId: string, amountMinor: number, daysAgo: number, note: string): Contribution => ({ id, goalId, kind: 'deposit', amountMinor, currency, date: at(daysAgo, 9, 41, now), note });
  return [
    c('c1', 'g1', 20000, 0, 'Freelance income'),
    c('c2', 'g1', 15000, 14, 'Monthly saving'),
    c('c3', 'g1', 10000, 29, 'Side project'),
    c('c4', 'g2', 30000, 20, 'Monthly saving'),
    c('c5', 'g1', 15000, 42, 'Gift money'),
    c('c6', 'g1', 20000, 55, 'Monthly saving'),
    c('c7', 'g2', 75000, 58, 'Bonus'),
    c('c8', 'g3', 50000, 70, 'Monthly saving'),
    c('c9', 'g3', 150000, 118, 'Starting amount'),
  ];
}

/** Savings goals from the Savings reference: 3,850.00 saved of 7,500.00 (51 %). */
export function sampleGoals(currency: string, now = new Date()): Goal[] {
  const target = new Date(now.getFullYear() + 1, 3, 15).toISOString();
  return [
    { id: 'g1', name: 'Travel to Japan', emoji: '✈️', note: 'My dream trip to Japan', icon: 'travel', targetMinor: 150000, savedMinor: 80000, currency, targetDate: target, createdAt: at(90, 9, 0, now) },
    { id: 'g2', name: 'New Laptop', emoji: '💻', icon: 'laptop', targetMinor: 200000, savedMinor: 105000, currency, createdAt: at(60, 9, 0, now) },
    { id: 'g3', name: 'Emergency Fund', emoji: '🛡️', icon: 'shield', targetMinor: 400000, savedMinor: 200000, currency, createdAt: at(120, 9, 0, now) },
  ];
}

/** Stress data for visual tests: long labels, large and zero values. */
export function stressData(currency: string, now = new Date()): FinanceData {
  return {
    userName: 'Maximiliana-Alexandrina',
    budget: { monthlyMinor: 123456789, currency },
    transactions: [
      { id: 's1', kind: 'expense', category: 'food', amountMinor: 9876543, currency, date: at(0, 10, 24, now), note: 'Weekly groceries at the neighbourhood organic market and bakery' },
      { id: 's2', kind: 'income', category: 'refund', amountMinor: 120000, currency, date: at(0, 9, 15, now), note: 'Refund' },
      { id: 's3', kind: 'expense', category: 'transport', amountMinor: 0, currency, date: at(1, 18, 20, now), note: 'Zero-fare ride' },
    ],
    goals: [
      { id: 'sg1', name: 'A very long goal name for a once-in-a-lifetime trip around the world', emoji: '🌍', icon: 'travel', targetMinor: 999999999, savedMinor: 123456789, currency, createdAt: at(10, 9, 0, now) },
      { id: 'sg2', name: 'Done', icon: 'gift', targetMinor: 5000, savedMinor: 7000, currency, createdAt: at(10, 9, 0, now) },
      { id: 'sg3', name: 'Zero', icon: 'heart', targetMinor: 0, savedMinor: 0, currency, createdAt: at(10, 9, 0, now) },
    ],
    memberSince: at(1200, 9, 0, now),
  };
}

/** Vaults from the "My Vaults" reference: 4,500.00 in three vaults, the first linked to Travel to Japan. */
export function sampleVaults(currency: string, now = new Date()): Vault[] {
  return [
    { id: 'v1', name: 'Vacation Fund', emoji: '✈️', icon: 'travel', balanceMinor: 120000, currency, goalId: 'g1', createdAt: at(80, 9, 0, now) },
    { id: 'v2', name: 'Home Renovation', emoji: '🏠', icon: 'home', balanceMinor: 300000, currency, createdAt: at(100, 9, 0, now) },
    { id: 'v3', name: 'New Car', emoji: '🚗', icon: 'car', balanceMinor: 30000, currency, createdAt: at(30, 9, 0, now) },
  ];
}

export function sampleVaultMoves(currency: string, now = new Date()): VaultMove[] {
  const m = (id: string, vaultId: string, amountMinor: number, daysAgo: number): VaultMove => ({ id, vaultId, kind: 'deposit', amountMinor, currency, date: at(daysAgo, 9, 30, now) });
  return [m('m1', 'v1', 20000, 2), m('m2', 'v1', 10000, 10), m('m3', 'v1', 30000, 17), m('m4', 'v3', 30000, 25), m('m5', 'v1', 60000, 60), m('m6', 'v2', 300000, 90)];
}

/** "30 Day Savings Challenge, Day 12 of 30": eleven days done, today still open; a finished no-spend week earlier. */
export function sampleChallenges(currency: string, now = new Date()): ChallengeRun[] {
  const unit = challengeUnit(currency);
  const day = (n: number) => {
    const d = new Date(now);
    d.setDate(d.getDate() - n);
    return dayKey(d);
  };
  return [
    { id: 'ch1', type: 'daily30', startedAt: at(11, 8, 0, now), checkIns: Array.from({ length: 11 }, (_, i) => ({ day: day(11 - i), amountMinor: unit })) },
    { id: 'ch2', type: 'noSpend7', startedAt: at(40, 8, 0, now), checkIns: Array.from({ length: 7 }, (_, i) => ({ day: day(40 - i), amountMinor: 0 })), completedAt: at(34, 21, 0, now) },
  ];
}
