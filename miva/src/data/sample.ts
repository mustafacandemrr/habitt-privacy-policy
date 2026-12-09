import type { HomeData } from './types';

/**
 * Local demo data (no real financial data, no network).
 * Dates are generated relative to "now" so Today/Yesterday labels stay correct.
 */
function at(daysAgo: number, h: number, m: number, now = new Date()) {
  const d = new Date(now);
  d.setDate(d.getDate() - daysAgo);
  d.setHours(h, m, 0, 0);
  return d.toISOString();
}

export function sampleHomeData(now = new Date()): HomeData {
  return {
    userName: 'Alex',
    budget: { monthlyMinor: 200000, currency: 'USD' },
    transactions: [
      { id: 't1', title: 'Coffee Shop', category: 'food', amountMinor: -490, currency: 'USD', date: at(0, 10, 24, now) },
      { id: 't2', title: 'Online Shopping', category: 'shopping', amountMinor: -5600, currency: 'USD', date: at(0, 9, 15, now) },
      { id: 't3', title: 'Metro Transit', category: 'transport', amountMinor: -1250, currency: 'USD', date: at(1, 18, 20, now) },
      { id: 't4', title: 'Rent share', category: 'home', amountMinor: -68660, currency: 'USD', date: at(2, 9, 0, now) },
    ],
  };
}

/** Stress data for visual tests: long labels and large values. */
export function stressHomeData(now = new Date()): HomeData {
  return {
    userName: 'Maximiliana-Alexandrina',
    budget: { monthlyMinor: 123456789, currency: 'USD' },
    transactions: [
      { id: 's1', title: 'Weekly groceries at the neighbourhood organic market', category: 'food', amountMinor: -9876543, currency: 'USD', date: at(0, 10, 24, now) },
      { id: 's2', title: 'Refund', category: 'shopping', amountMinor: 120000, currency: 'USD', date: at(0, 9, 15, now) },
      { id: 's3', title: 'Zero-fare ride', category: 'transport', amountMinor: 0, currency: 'USD', date: at(1, 18, 20, now) },
    ],
  };
}
