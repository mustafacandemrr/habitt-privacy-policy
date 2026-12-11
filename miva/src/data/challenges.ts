import type { ChallengeRun, ChallengeType } from './types';

/**
 * Built-in challenges. Amounts are in "units" so they fit every currency (one unit = $10 / 10 € / ₺100 / R$20).
 * - daily: one check-in per day; done after `days` check-ins (no-spend days or a fixed daily saving).
 * - target: add any amounts; done when they reach `targetUnits` within `days`.
 * - weekly: one check-in per week (week = 7 days from the start); the n-th check-in saves n steps of a tenth of a unit,
 *   so 52 check-ins save 1 + 2 + … + 52 = 1,378 steps ($1,378 with $1 steps).
 */
export type ChallengeDef = { type: ChallengeType; days: number; mode: 'daily' | 'target' | 'weekly'; perDayUnits?: number; targetUnits?: number };

export const CHALLENGES: ChallengeDef[] = [
  { type: 'noSpend7', days: 7, mode: 'daily' },
  { type: 'save14', days: 14, mode: 'target', targetUnits: 10 },
  { type: 'daily30', days: 30, mode: 'daily', perDayUnits: 1, targetUnits: 30 },
  { type: 'declutter', days: 30, mode: 'target', targetUnits: 5 },
  { type: 'w52', days: 364, mode: 'weekly', perDayUnits: 0.1, targetUnits: 137.8 },
];

export const WEEKS = 52;

export const challengeDef = (type: ChallengeType) => CHALLENGES.find((c) => c.type === type)!;
export const isChallengeType = (v: unknown): v is ChallengeType => typeof v === 'string' && CHALLENGES.some((c) => c.type === v);

const UNIT: Record<string, number> = { USD: 1000, EUR: 1000, GBP: 1000, TRY: 10000, BRL: 2000 };
export const challengeUnit = (currency: string) => UNIT[currency] ?? 1000;

export const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const startOf = (iso: string) => {
  const d = new Date(iso);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
};

export type ChallengeStatus = 'available' | 'active' | 'completed' | 'ended';

/** Where one run stands today: day number, money saved, progress toward the goal, and whether today is done. */
export function challengeView(run: ChallengeRun | undefined, def: ChallengeDef, currency: string, now = new Date()) {
  const unit = challengeUnit(currency);
  const targetMinor = def.targetUnits ? Math.round(def.targetUnits * unit) : 0;
  const stepMinor = def.perDayUnits ? Math.round(def.perDayUnits * unit) : 0;
  if (!run) return { status: 'available' as ChallengeStatus, day: 0, week: 0, savedMinor: 0, targetMinor, perDayMinor: stepMinor, done: 0, ratio: 0, today: false, endsOn: null as Date | null };
  const start = startOf(run.startedAt);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const day = Math.floor((today.getTime() - start.getTime()) / 86400000) + 1;
  const endsOn = new Date(start.getFullYear(), start.getMonth(), start.getDate() + def.days - 1);
  const savedMinor = run.checkIns.reduce((a, c) => a + c.amountMinor, 0);
  const done = run.checkIns.length;
  const ratio = def.mode === 'daily' ? done / def.days : targetMinor ? savedMinor / targetMinor : 0;
  const status: ChallengeStatus = run.completedAt ? 'completed' : run.stoppedAt || today > endsOn ? 'ended' : 'active';
  const clamped = Math.min(Math.max(day, 1), def.days);
  const week = Math.floor((clamped - 1) / 7) + 1;
  // Weekly: "today" means this week already has a check-in; the next check-in saves (done + 1) steps.
  const weekOf = (key: string) => Math.floor((startOf(`${key}T12:00:00`).getTime() - start.getTime()) / (7 * 86400000)) + 1;
  const doneNow = def.mode === 'weekly' ? run.checkIns.some((c) => weekOf(c.day) === week) : run.checkIns.some((c) => c.day === dayKey(now));
  const perDayMinor = def.mode === 'weekly' ? (done + 1) * stepMinor : stepMinor;
  return { status, day: clamped, week, savedMinor, targetMinor, perDayMinor, done, ratio: Math.min(1, ratio), today: doneNow, endsOn };
}

/** Adds today's check-in and marks the run completed when it reaches its goal. Returns the run unchanged if not allowed. */
export function checkIn(run: ChallengeRun, def: ChallengeDef, amountMinor: number, currency: string, now = new Date()): ChallengeRun {
  const v = challengeView(run, def, currency, now);
  if (v.status !== 'active') return run;
  const key = dayKey(now);
  if (def.mode !== 'target' && v.today) return run;
  const amount = def.mode === 'target' ? amountMinor : v.perDayMinor;
  if (def.mode === 'target' && amount <= 0) return run;
  const existing = run.checkIns.find((c) => c.day === key);
  const checkIns = existing ? run.checkIns.map((c) => (c.day === key ? { ...c, amountMinor: c.amountMinor + amount } : c)) : [...run.checkIns, { day: key, amountMinor: amount }];
  const next = { ...run, checkIns };
  const reached = def.mode === 'daily' ? checkIns.length >= def.days : def.mode === 'weekly' ? checkIns.length >= WEEKS : checkIns.reduce((a, c) => a + c.amountMinor, 0) >= v.targetMinor;
  return reached ? { ...next, completedAt: now.toISOString() } : next;
}

/** Latest run of each challenge type (runs are stored newest first). */
export const latestRun = (runs: ChallengeRun[], type: ChallengeType) => runs.find((r) => r.type === type);
