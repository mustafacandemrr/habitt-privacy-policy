import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { makeBackup, parseBackup, relabelCurrency } from '../src/data/backup';
import { FREE_LIMITS, goalsLocked, vaultsLocked, yearlySaving } from '../src/data/plusRules';
import type { Goal, Vault } from '../src/data/types';
import { data, iso, txn } from './helpers';

const goal = (id: string, saved: number): Goal => ({ id, name: id, icon: 'gift', targetMinor: 1000, savedMinor: saved, currency: 'USD', createdAt: iso(2026, 1, 1) });
const vault = (id: string) => ({ id, name: id, icon: 'home', balanceMinor: 0, currency: 'USD', createdAt: iso(2026, 1, 1) }) as unknown as Vault;

describe('backup', () => {
  it('round-trips the data', () => {
    const d = data({ transactions: [txn({ id: 't', date: iso(2026, 12, 1), note: 'x' })] });
    const back = parseBackup(makeBackup(d, new Date(2026, 11, 15)));
    assert.ok(back);
    assert.deepEqual(back.data, d);
  });

  it('refuses files that are not Miva backups', () => {
    for (const text of ['', 'hello', '{}', '{"app":"other","version":1}', JSON.stringify({ app: 'miva', version: 2, exportedAt: 'x', data: {} })]) assert.equal(parseBackup(text), null, text);
    const broken = JSON.parse(makeBackup(data()));
    broken.data.transactions = [{ id: 1 }];
    assert.equal(parseBackup(JSON.stringify(broken)), null);
  });

  it('relabels every amount without converting', () => {
    const d = relabelCurrency(data({ transactions: [txn({ id: 't', date: iso(2026, 12, 1), amountMinor: 1234 })], goals: [goal('g', 5)] }), 'EUR');
    assert.equal(d.budget.currency, 'EUR');
    assert.equal(d.transactions[0].currency, 'EUR');
    assert.equal(d.transactions[0].amountMinor, 1234);
    assert.equal(d.goals[0].currency, 'EUR');
  });
});

describe('Miva Plus rules', () => {
  it('yearly saves about 37 %', () => assert.equal(Math.round(yearlySaving * 100), 37));

  it('free plan: 3 unfinished goals; completed ones do not count', () => {
    assert.equal(FREE_LIMITS.goals, 3);
    assert.equal(goalsLocked(data({ goals: [goal('a', 0), goal('b', 0)] }), false), false);
    assert.equal(goalsLocked(data({ goals: [goal('a', 0), goal('b', 0), goal('c', 0)] }), false), true);
    assert.equal(goalsLocked(data({ goals: [goal('a', 0), goal('b', 0), goal('c', 1000)] }), false), false);
    assert.equal(goalsLocked(data({ goals: [goal('a', 0), goal('b', 0), goal('c', 0)] }), true), false);
  });

  it('free plan: 2 vaults', () => {
    assert.equal(vaultsLocked(data({ vaults: [vault('a')] }), false), false);
    assert.equal(vaultsLocked(data({ vaults: [vault('a'), vault('b')] }), false), true);
    assert.equal(vaultsLocked(data({ vaults: [vault('a'), vault('b')] }), true), false);
  });
});
