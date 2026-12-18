import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { LANGS, useI18n } from '../i18n';
import { sampleContributions, sampleData, sampleGoals, stressData } from './sample';
import { challengeDef, checkIn } from './challenges';
import { applyRecurring } from './recurring';
import { relabelCurrency } from './backup';
import type { Budget, ChallengeType, Contribution, FinanceData, Goal, LoadState, NewGoal, NewTransaction, NewVault, NotificationKind, VaultMove } from './types';

const KEY = 'miva.finance.v1';

/**
 * Demo modes let the visual test render every state (web only, from ?state=...).
 * Demo modes never write to storage.
 */
export type DemoMode = 'normal' | 'loading' | 'empty' | 'error' | 'stress' | 'fresh' | 'onboarding';

export function demoMode(): DemoMode {
  if (typeof window === 'undefined' || !window.location?.search) return 'normal';
  const v = new URLSearchParams(window.location.search).get('state');
  return v === 'loading' || v === 'empty' || v === 'error' || v === 'stress' || v === 'fresh' || v === 'onboarding' ? v : 'normal';
}

/** Resolves to null when nothing is stored yet (first launch → onboarding). */
async function load(mode: DemoMode, currency: string): Promise<FinanceData | null> {
  if (mode === 'loading') return new Promise(() => {});
  if (mode === 'onboarding') return null;
  if (mode === 'error') throw new Error('error');
  if (mode === 'stress') return stressData(currency);
  if (mode === 'empty') return { ...sampleData(currency), transactions: [], goals: [], contributions: [], vaults: [], vaultMoves: [], challenges: [] };
  if (mode === 'fresh') return sampleData(currency);
  const raw = await AsyncStorage.getItem(KEY);
  if (raw) {
    const stored = JSON.parse(raw) as Partial<FinanceData> & Pick<FinanceData, 'userName' | 'budget' | 'transactions'>;
    // Data saved by older builds has no goals / memberSince yet.
    const migrated: FinanceData = {
      ...stored,
      goals: stored.goals ?? sampleGoals(stored.budget.currency),
      contributions: stored.contributions ?? (stored.goals ? [] : sampleContributions(stored.budget.currency)),
      memberSince: stored.memberSince ?? stored.transactions.reduce((min, t) => (t.date < min ? t.date : min), new Date().toISOString()),
    };
    // Monthly copies of recurring transactions that came due while the app was closed.
    const withRecurring = applyRecurring(migrated);
    if (!stored.goals || !stored.memberSince || !stored.contributions || withRecurring !== migrated) await AsyncStorage.setItem(KEY, JSON.stringify(withRecurring));
    return withRecurring;
  }
  // First launch: no demo data any more; onboarding creates the user's own (or sample) data.
  return null;
}

/** Data the onboarding creates: the user's name and budget, empty lists, or the sample set if they want to explore. */
export function onboardingData(o: { name: string; budgetMinor: number; sample: boolean }, currency: string): FinanceData {
  if (o.sample) {
    const d = sampleData(currency);
    return { ...d, userName: o.name, budget: { ...d.budget, monthlyMinor: o.budgetMinor } };
  }
  return { userName: o.name, budget: { monthlyMinor: o.budgetMinor, currency }, transactions: [], goals: [], contributions: [], memberSince: new Date().toISOString() };
}

type Ctx = {
  state: LoadState;
  retry: () => void;
  addTransaction: (t: NewTransaction) => void;
  updateTransaction: (id: string, patch: Partial<NewTransaction>) => void;
  removeTransaction: (id: string) => void;
  updateBudget: (patch: Partial<Pick<Budget, 'monthlyMinor' | 'categoryLimits'>>) => void;
  setNotificationPref: (kind: NotificationKind, on: boolean) => void;
  setPushOn: (on: boolean) => void;
  setReminderHour: (hour: number) => void;
  /** Replaces everything with a backup file's data (Data & Backup → Restore). */
  restoreData: (data: FinanceData) => void;
  /** Relabels every amount with a new currency; numbers are kept, nothing is converted. */
  changeCurrency: (currency: string) => void;
  /** Creates a goal (its starting amount becomes the first deposit) and returns its id. */
  addGoal: (g: NewGoal) => string;
  updateGoal: (id: string, patch: Partial<Omit<Goal, 'id' | 'currency' | 'createdAt' | 'savedMinor'>>) => void;
  removeGoal: (id: string) => void;
  /** Deposit into or withdraw from a goal; withdrawals never take the goal below zero. */
  addContribution: (c: Omit<Contribution, 'id' | 'currency'>) => void;
  addVault: (v: NewVault) => string;
  updateVault: (id: string, patch: Partial<NewVault>) => void;
  removeVault: (id: string) => void;
  moveVault: (m: Omit<VaultMove, 'id' | 'currency'>) => void;
  startChallenge: (type: ChallengeType) => void;
  challengeCheckIn: (runId: string, amountMinor: number) => void;
  stopChallenge: (runId: string) => void;
  updateProfile: (p: { userName?: string; bio?: string }) => void;
  /** Delete every transaction, goal and contribution (Data & Backup). */
  resetData: () => void;
  /** Last onboarding step: saves the new data and opens the app. */
  finishOnboarding: (o: { name: string; budgetMinor: number; sample: boolean }) => void;
  /** Onboarding "restore from the cloud": takes the backup as it is and opens the app. */
  adoptData: (data: FinanceData) => void;
};

const FinanceCtx = createContext<Ctx | null>(null);

const newId = () => `t${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

export function FinanceProvider({ children }: { children: ReactNode }) {
  const { lang } = useI18n();
  const currency = LANGS[lang].currency;
  const [state, setState] = useState<LoadState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const mode = useRef(demoMode()).current;
  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  useEffect(() => {
    let alive = true;
    setState({ status: 'loading' });
    load(mode, currency)
      .then((data) => alive && setState(data ? { status: 'ready', data } : { status: 'onboarding' }))
      .catch(() => alive && setState({ status: 'error', message: '' }));
    return () => {
      alive = false;
    };
    // currency only matters for the first seed; reloading on language change is intentional in demo modes
  }, [attempt, mode, currency]);

  const mutate = useCallback(
    (fn: (d: FinanceData) => FinanceData) => {
      setState((prev) => {
        if (prev.status !== 'ready') return prev;
        const data = fn(prev.data);
        if (mode === 'normal') AsyncStorage.setItem(KEY, JSON.stringify(data)).catch(() => {});
        return { status: 'ready', data };
      });
    },
    [mode],
  );

  const addTransaction = useCallback(
    (t: NewTransaction) => {
      const id = newId();
      mutate((d) => applyRecurring({ ...d, transactions: [{ ...t, id, currency: d.budget.currency }, ...d.transactions] }));
    },
    [mutate],
  );

  const updateTransaction = useCallback(
    (id: string, patch: Partial<NewTransaction>) => mutate((d) => applyRecurring({ ...d, transactions: d.transactions.map((t) => (t.id === id ? { ...t, ...patch } : t)) })),
    [mutate],
  );

  const removeTransaction = useCallback((id: string) => mutate((d) => ({ ...d, transactions: d.transactions.filter((t) => t.id !== id) })), [mutate]);

  const updateBudget = useCallback((patch: Partial<Pick<Budget, 'monthlyMinor' | 'categoryLimits'>>) => mutate((d) => ({ ...d, budget: { ...d.budget, ...patch } })), [mutate]);

  const setNotificationPref = useCallback(
    (kind: NotificationKind, on: boolean) => mutate((d) => ({ ...d, notificationPrefs: { ...d.notificationPrefs, [kind]: on } })),
    [mutate],
  );

  const setPushOn = useCallback((on: boolean) => mutate((d) => ({ ...d, pushOn: on })), [mutate]);
  const setReminderHour = useCallback((hour: number) => mutate((d) => ({ ...d, reminderHour: Math.min(23, Math.max(0, Math.round(hour))) })), [mutate]);
  const restoreData = useCallback((data: FinanceData) => mutate(() => applyRecurring(data)), [mutate]);
  const changeCurrency = useCallback((currency: string) => mutate((d) => relabelCurrency(d, currency)), [mutate]);

  const addGoal = useCallback(
    (g: NewGoal) => {
      const id = `g${newId().slice(1)}`;
      const now = new Date().toISOString();
      mutate((d) => {
        const goal: Goal = { ...g, id, currency: d.budget.currency, createdAt: now };
        const first: Contribution[] = g.savedMinor > 0 ? [{ id: `c${newId().slice(1)}`, goalId: id, kind: 'deposit', amountMinor: g.savedMinor, currency: d.budget.currency, date: now }] : [];
        return { ...d, goals: [...d.goals, goal], contributions: [...first, ...(d.contributions ?? [])] };
      });
      return id;
    },
    [mutate],
  );

  const updateGoal = useCallback(
    (id: string, patch: Partial<Omit<Goal, 'id' | 'currency' | 'createdAt' | 'savedMinor'>>) => mutate((d) => ({ ...d, goals: d.goals.map((g) => (g.id === id ? { ...g, ...patch } : g)) })),
    [mutate],
  );

  const removeGoal = useCallback(
    (id: string) => mutate((d) => ({ ...d, goals: d.goals.filter((g) => g.id !== id), contributions: (d.contributions ?? []).filter((c) => c.goalId !== id) })),
    [mutate],
  );

  const addContribution = useCallback(
    (c: Omit<Contribution, 'id' | 'currency'>) =>
      mutate((d) => {
        const goal = d.goals.find((g) => g.id === c.goalId);
        if (!goal || c.amountMinor <= 0) return d;
        const amountMinor = c.kind === 'withdraw' ? Math.min(c.amountMinor, goal.savedMinor) : c.amountMinor;
        if (amountMinor <= 0) return d;
        const savedMinor = goal.savedMinor + (c.kind === 'deposit' ? amountMinor : -amountMinor);
        return {
          ...d,
          goals: d.goals.map((g) => (g.id === goal.id ? { ...g, savedMinor } : g)),
          contributions: [{ ...c, amountMinor, id: `c${newId().slice(1)}`, currency: goal.currency }, ...(d.contributions ?? [])],
        };
      }),
    [mutate],
  );

  const addVault = useCallback(
    (v: NewVault) => {
      const id = `v${newId().slice(1)}`;
      mutate((d) => ({ ...d, vaults: [...(d.vaults ?? []), { ...v, id, balanceMinor: 0, currency: d.budget.currency, createdAt: new Date().toISOString() }] }));
      return id;
    },
    [mutate],
  );
  const updateVault = useCallback(
    (id: string, patch: Partial<NewVault>) => mutate((d) => ({ ...d, vaults: (d.vaults ?? []).map((v) => (v.id === id ? { ...v, ...patch } : v)) })),
    [mutate],
  );
  const removeVault = useCallback(
    (id: string) => mutate((d) => ({ ...d, vaults: (d.vaults ?? []).filter((v) => v.id !== id), vaultMoves: (d.vaultMoves ?? []).filter((m) => m.vaultId !== id) })),
    [mutate],
  );
  const moveVault = useCallback(
    (m: Omit<VaultMove, 'id' | 'currency'>) =>
      mutate((d) => {
        const vault = (d.vaults ?? []).find((v) => v.id === m.vaultId);
        if (!vault || m.amountMinor <= 0) return d;
        const amountMinor = m.kind === 'withdraw' ? Math.min(m.amountMinor, vault.balanceMinor) : m.amountMinor;
        if (amountMinor <= 0) return d;
        const balanceMinor = vault.balanceMinor + (m.kind === 'deposit' ? amountMinor : -amountMinor);
        return {
          ...d,
          vaults: (d.vaults ?? []).map((v) => (v.id === vault.id ? { ...v, balanceMinor } : v)),
          vaultMoves: [{ ...m, amountMinor, id: `m${newId().slice(1)}`, currency: vault.currency }, ...(d.vaultMoves ?? [])],
        };
      }),
    [mutate],
  );
  const startChallenge = useCallback(
    (type: ChallengeType) => mutate((d) => ({ ...d, challenges: [{ id: `ch${newId().slice(1)}`, type, startedAt: new Date().toISOString(), checkIns: [] }, ...(d.challenges ?? [])] })),
    [mutate],
  );
  const challengeCheckIn = useCallback(
    (runId: string, amountMinor: number) =>
      mutate((d) => ({ ...d, challenges: (d.challenges ?? []).map((r) => (r.id === runId ? checkIn(r, challengeDef(r.type), amountMinor, d.budget.currency) : r)) })),
    [mutate],
  );
  const stopChallenge = useCallback(
    (runId: string) => mutate((d) => ({ ...d, challenges: (d.challenges ?? []).map((r) => (r.id === runId && !r.completedAt ? { ...r, stoppedAt: new Date().toISOString() } : r)) })),
    [mutate],
  );

  const updateProfile = useCallback((p: { userName?: string; bio?: string }) => mutate((d) => ({ ...d, ...p })), [mutate]);

  const resetData = useCallback(() => mutate((d) => ({ ...d, transactions: [], goals: [], contributions: [], vaults: [], vaultMoves: [], challenges: [] })), [mutate]);
  const finishOnboarding = useCallback(
    (o: { name: string; budgetMinor: number; sample: boolean }) => {
      const data = onboardingData(o, currency);
      if (mode === 'normal') AsyncStorage.setItem(KEY, JSON.stringify(data)).catch(() => {});
      setState({ status: 'ready', data });
    },
    [mode, currency],
  );
  const adoptData = useCallback(
    (data: FinanceData) => {
      if (mode === 'normal') AsyncStorage.setItem(KEY, JSON.stringify(data)).catch(() => {});
      setState({ status: 'ready', data });
    },
    [mode],
  );

  return (
    <FinanceCtx.Provider
      value={{ state, retry, addTransaction, updateTransaction, removeTransaction, updateBudget, setNotificationPref, setPushOn, setReminderHour, restoreData, changeCurrency, addGoal, updateGoal, removeGoal, addContribution, addVault, updateVault, removeVault, moveVault, startChallenge, challengeCheckIn, stopChallenge, updateProfile, resetData, finishOnboarding, adoptData }}
    >
      {children}
    </FinanceCtx.Provider>
  );
}

export function useFinance() {
  const v = useContext(FinanceCtx);
  if (!v) throw new Error('useFinance must be used inside FinanceProvider');
  return v;
}
