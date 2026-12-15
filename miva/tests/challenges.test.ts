import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { challengeDef, challengeView, checkIn, WEEKS } from '../src/data/challenges';
import type { ChallengeRun } from '../src/data/types';

const start = new Date(2026, 0, 5, 9);
const run = (type: ChallengeRun['type']): ChallengeRun => ({ id: 'r', type, startedAt: start.toISOString(), checkIns: [] });
const day = (n: number) => new Date(2026, 0, 5 + n, 12);

describe('challenges', () => {
  it('daily30: one check-in per day, $10 each, done after 30', () => {
    const def = challengeDef('daily30');
    let r = run('daily30');
    r = checkIn(r, def, 0, 'USD', day(0));
    assert.equal(checkIn(r, def, 0, 'USD', day(0)), r, 'second check-in on the same day is refused');
    for (let i = 1; i < 30; i++) r = checkIn(r, def, 0, 'USD', day(i));
    const v = challengeView(r, def, 'USD', day(29));
    assert.equal(v.status, 'completed');
    assert.equal(v.savedMinor, 30 * 1000);
  });

  it('ends when the days run out', () => {
    const def = challengeDef('noSpend7');
    const v = challengeView(run('noSpend7'), def, 'USD', day(7));
    assert.equal(v.status, 'ended');
  });

  it('save14: any amounts until the target', () => {
    const def = challengeDef('save14');
    let r = checkIn(run('save14'), def, 6000, 'USD', day(0));
    assert.equal(challengeView(r, def, 'USD', day(0)).status, 'active');
    r = checkIn(r, def, 4000, 'USD', day(3));
    assert.equal(challengeView(r, def, 'USD', day(3)).status, 'completed');
    assert.equal(checkIn(run('save14'), def, 0, 'USD', day(0)).checkIns.length, 0, 'zero is refused');
  });

  it('52 weeks: week n saves n steps, once per week, $1,378 in total', () => {
    const def = challengeDef('w52');
    let r = run('w52');
    r = checkIn(r, def, 0, 'USD', day(0));
    assert.equal(r.checkIns[0].amountMinor, 100);
    assert.equal(checkIn(r, def, 0, 'USD', day(6)), r, 'same week is refused');
    for (let w = 1; w < WEEKS; w++) r = checkIn(r, def, 0, 'USD', day(w * 7));
    const v = challengeView(r, def, 'USD', day(51 * 7));
    assert.equal(v.status, 'completed');
    assert.equal(v.savedMinor, 137800);
    assert.equal(v.targetMinor, 137800);
  });

  it('amounts scale with the currency', () => {
    const def = challengeDef('daily30');
    assert.equal(challengeView(undefined, def, 'TRY').perDayMinor, 10000);
    assert.equal(challengeView(undefined, def, 'BRL').perDayMinor, 2000);
  });
});
