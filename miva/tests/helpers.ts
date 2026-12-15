import type { FinanceData, Transaction } from '../src/data/types';

export const iso = (y: number, m: number, d: number, h = 9) => new Date(y, m - 1, d, h).toISOString();

export function txn(p: Partial<Transaction> & Pick<Transaction, 'id' | 'date'>): Transaction {
  return { kind: 'expense', category: 'food', amountMinor: 1000, currency: 'USD', ...p };
}

export function data(p: Partial<FinanceData> = {}): FinanceData {
  return { userName: 'Test', memberSince: iso(2026, 1, 1), budget: { monthlyMinor: 100000, currency: 'USD' }, transactions: [], goals: [], contributions: [], ...p };
}
