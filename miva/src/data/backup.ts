import type { FinanceData } from './types';

/** Backup file: plain JSON with a small header so a random file is not taken for a backup. */
export type BackupFile = { app: 'miva'; version: 1; exportedAt: string; data: FinanceData };

export const backupFileName = (now = new Date()) => `miva-backup-${now.toISOString().slice(0, 10)}.json`;

export function makeBackup(data: FinanceData, now = new Date()): string {
  const file: BackupFile = { app: 'miva', version: 1, exportedAt: now.toISOString(), data };
  return JSON.stringify(file, null, 2);
}

const isArr = (v: unknown) => Array.isArray(v);
const isStr = (v: unknown): v is string => typeof v === 'string';
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/** Reads a backup file's text. Returns null if it is not a Miva backup or its data is incomplete. */
export function parseBackup(text: string): { data: FinanceData; exportedAt: string } | null {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return null;
  }
  const f = raw as Partial<BackupFile> | null;
  if (!f || f.app !== 'miva' || f.version !== 1 || !isStr(f.exportedAt) || !f.data || typeof f.data !== 'object') return null;
  const d = f.data as Partial<FinanceData>;
  const b = d.budget as Partial<FinanceData['budget']> | undefined;
  if (!isStr(d.userName) || !isStr(d.memberSince) || !b || !isStr(b.currency) || !isNum(b.monthlyMinor)) return null;
  if (!isArr(d.transactions) || !isArr(d.goals)) return null;
  const okTxn = d.transactions!.every((t) => t && isStr(t.id) && isStr(t.date) && isNum(t.amountMinor) && (t.kind === 'income' || t.kind === 'expense') && isStr(t.category));
  const okGoal = d.goals!.every((g) => g && isStr(g.id) && isStr(g.name) && isNum(g.targetMinor) && isNum(g.savedMinor));
  for (const k of ['contributions', 'vaults', 'vaultMoves', 'challenges'] as const) if (d[k] !== undefined && !isArr(d[k])) return null;
  if (!okTxn || !okGoal) return null;
  return { data: d as FinanceData, exportedAt: f.exportedAt };
}

/** Same numbers, new currency label on everything (used when the user picked the wrong currency). */
export function relabelCurrency(d: FinanceData, currency: string): FinanceData {
  if (d.budget.currency === currency) return d;
  return {
    ...d,
    budget: { ...d.budget, currency },
    transactions: d.transactions.map((t) => ({ ...t, currency })),
    goals: d.goals.map((g) => ({ ...g, currency })),
    contributions: d.contributions?.map((c) => ({ ...c, currency })),
    vaults: d.vaults?.map((v) => ({ ...v, currency })),
    vaultMoves: d.vaultMoves?.map((v) => ({ ...v, currency })),
  };
}
