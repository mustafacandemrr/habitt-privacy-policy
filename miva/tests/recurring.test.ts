import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { applyRecurring, nthRepeat } from '../src/data/recurring';
import { data, iso, txn } from './helpers';

const dates = (d: ReturnType<typeof data>, note: string) => d.transactions.filter((t) => t.note === note).map((t) => new Date(t.date)).sort((a, b) => +a - +b);
const ymd = (d: Date) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

describe('recurring transactions', () => {
  it('monthly: 31st becomes the last day of shorter months', () => {
    assert.equal(ymd(nthRepeat(iso(2026, 1, 31), 1, 'monthly')), '2026-2-28');
    assert.equal(ymd(nthRepeat(iso(2026, 1, 31), 2, 'monthly')), '2026-3-31');
    assert.equal(ymd(nthRepeat(iso(2027, 1, 31), 1, 'monthly')), '2027-2-28');
    assert.equal(ymd(nthRepeat(iso(2028, 1, 31), 1, 'monthly')), '2028-2-29');
  });

  it('yearly: 29 Feb becomes 28 Feb in a common year', () => {
    assert.equal(ymd(nthRepeat(iso(2024, 2, 29), 1, 'yearly')), '2025-2-28');
    assert.equal(ymd(nthRepeat(iso(2024, 2, 29), 4, 'yearly')), '2028-2-29');
  });

  it('weekly: same weekday every 7 days', () => {
    const d = applyRecurring(data({ transactions: [txn({ id: 'w', date: iso(2026, 11, 2), note: 'w', recurring: true, repeat: 'weekly' })] }), new Date(2026, 10, 24, 12));
    assert.deepEqual(dates(d, 'w').map(ymd), ['2026-11-2', '2026-11-9', '2026-11-16', '2026-11-23']);
  });

  it('missing repeat means monthly (older data)', () => {
    const d = applyRecurring(data({ transactions: [txn({ id: 'm', date: iso(2026, 9, 15), note: 'm', recurring: true })] }), new Date(2026, 11, 15, 12));
    assert.deepEqual(dates(d, 'm').map(ymd), ['2026-9-15', '2026-10-15', '2026-11-15', '2026-12-15']);
  });

  it('copies are plain transactions that point to the original', () => {
    const d = applyRecurring(data({ transactions: [txn({ id: 'm', date: iso(2026, 10, 1), recurring: true })] }), new Date(2026, 10, 5));
    const copy = d.transactions.find((t) => t.recurringFrom === 'm')!;
    assert.equal(copy.recurring, false);
    assert.equal(copy.id, 'm-r2026-11');
    assert.deepEqual(d.transactions.find((t) => t.id === 'm')!.recurringDone, ['2026-11']);
  });

  it('a deleted copy does not come back', () => {
    const now = new Date(2026, 11, 20);
    const first = applyRecurring(data({ transactions: [txn({ id: 'm', date: iso(2026, 10, 1), note: 'm', recurring: true })] }), now);
    const deleted = { ...first, transactions: first.transactions.filter((t) => t.id !== 'm-r2026-11') };
    const again = applyRecurring(deleted, now);
    assert.equal(again, deleted, 'nothing new should be made');
    assert.equal(dates(again, 'm').length, 2);
  });

  it('returns the same object when nothing is due, and off stops copies', () => {
    const d = data({ transactions: [txn({ id: 'a', date: iso(2026, 12, 1), recurring: true }), txn({ id: 'b', date: iso(2026, 1, 1), recurring: false })] });
    assert.equal(applyRecurring(d, new Date(2026, 11, 15)), d);
  });

  it('future dates are not created', () => {
    const d = applyRecurring(data({ transactions: [txn({ id: 'y', date: iso(2025, 12, 20), note: 'y', recurring: true, repeat: 'yearly' })] }), new Date(2026, 11, 15));
    assert.equal(dates(d, 'y').length, 1);
  });
});
