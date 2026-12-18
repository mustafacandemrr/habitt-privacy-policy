import assert from 'node:assert/strict';
import { test } from 'node:test';
import { decide, hashData, isFinanceData, type SyncMeta } from '../src/data/cloudRules';

const meta = (hash: string, remoteAt: string, userId = 'u1'): SyncMeta => ({ userId, hash, remoteAt, syncedAt: '2026-12-18T10:00:00Z' });

test('hash changes with the data and is stable', () => {
  assert.equal(hashData({ a: 1 }), hashData({ a: 1 }));
  assert.notEqual(hashData({ a: 1 }), hashData({ a: 2 }));
});

test('empty cloud: upload', () => {
  assert.equal(decide(null, 'u1', 'L', null), 'push');
});

test('same data on both sides: nothing to move', () => {
  assert.equal(decide(null, 'u1', 'X', { hash: 'X', at: 't1' }), 'same');
});

test('only the phone changed: upload', () => {
  assert.equal(decide(meta('A', 't1'), 'u1', 'B', { hash: 'A', at: 't1' }), 'push');
});

test('only the cloud changed (other phone): download', () => {
  assert.equal(decide(meta('A', 't1'), 'u1', 'A', { hash: 'C', at: 't2' }), 'pull');
});

test('both changed: ask the user', () => {
  assert.equal(decide(meta('A', 't1'), 'u1', 'B', { hash: 'C', at: 't2' }), 'conflict');
});

test('first sync on this phone or another account: ask when they differ', () => {
  assert.equal(decide(null, 'u1', 'B', { hash: 'C', at: 't2' }), 'conflict');
  assert.equal(decide(meta('A', 't1', 'other'), 'u1', 'A', { hash: 'C', at: 't1' }), 'conflict');
});

test('only rows that look like Miva data are used', () => {
  assert.equal(isFinanceData({ transactions: [], budget: { monthlyMinor: 1, currency: 'USD' } }), true);
  assert.equal(isFinanceData({ hello: 1 }), false);
  assert.equal(isFinanceData(null), false);
});
