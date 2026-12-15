import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { budgetView, change, compare, periodRange, summarize } from '../src/data/summary';
import { formatHour } from '../src/lib/format';
import { data, iso, txn } from './helpers';

describe('summary', () => {
  const now = new Date(2026, 11, 11, 15);
  const d = data({
    budget: { monthlyMinor: 310000, currency: 'USD', categoryLimits: { food: 10000 } },
    transactions: [
      txn({ id: 'a', date: iso(2026, 12, 11), amountMinor: 2000 }),
      txn({ id: 'b', date: iso(2026, 12, 2), amountMinor: 9000 }),
      txn({ id: 'c', date: iso(2026, 11, 20), amountMinor: 5000 }),
      txn({ id: 'eur', date: iso(2026, 12, 3), amountMinor: 99999, currency: 'EUR' }),
      txn({ id: 'inc', date: iso(2026, 12, 1), kind: 'income', category: 'salary', amountMinor: 400000 }),
    ],
  });

  it('home: only this month and only the budget currency', () => {
    const s = summarize(d, now);
    assert.equal(s.spentThisMonthMinor, 11000);
    assert.equal(s.spentTodayMinor, 2000);
    assert.equal(s.availableMinor, 299000);
    assert.equal(s.dailyLimitMinor, 10000);
  });

  it('budget rows and category ratio', () => {
    const b = budgetView(d, now);
    assert.equal(b.spentMinor, 11000);
    assert.equal(b.rows.find((r) => r.category === 'food')!.ratio, 1.1);
  });

  it('comparisons use the same days while the month runs', () => {
    const c = compare(d.transactions, 'USD', 'month', now, now);
    assert.equal(c.running, true);
    assert.equal(c.prevTo.getDate(), 12);
    assert.equal(c.prev.expenseMinor, 0, 'Nov 20 is after Nov 11');
    assert.equal(change(150, 100), 0.5);
    assert.equal(change(5, 0), null);
  });

  it('week starts on the given day', () => {
    const { from } = periodRange('thisWeek', now, 1);
    assert.equal(from.getDay(), 1);
    assert.equal(periodRange('thisWeek', now, 0).from.getDay(), 0);
  });

  it('reminder hour follows the locale', () => {
    assert.equal(formatHour(20, 'en-US').replace(/\s/g, ' '), '8:00 PM');
    assert.equal(formatHour(20, 'tr-TR'), '20:00');
  });
});
