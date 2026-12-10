import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { useI18n } from '../i18n';
import { sampleData, sampleGoals, stressData } from './sample';
import type { Budget, FinanceData, LoadState, NewTransaction, NotificationKind } from './types';

const KEY = 'miva.finance.v1';

/**
 * Demo modes let the visual test render every state (web only, from ?state=...).
 * Demo modes never write to storage.
 */
export type DemoMode = 'normal' | 'loading' | 'empty' | 'error' | 'stress' | 'fresh';

function demoMode(): DemoMode {
  if (typeof window === 'undefined' || !window.location?.search) return 'normal';
  const v = new URLSearchParams(window.location.search).get('state');
  return v === 'loading' || v === 'empty' || v === 'error' || v === 'stress' || v === 'fresh' ? v : 'normal';
}

async function load(mode: DemoMode, currency: string): Promise<FinanceData> {
  if (mode === 'loading') return new Promise(() => {});
  if (mode === 'error') throw new Error('error');
  if (mode === 'stress') return stressData(currency);
  if (mode === 'empty') return { ...sampleData(currency), transactions: [], goals: [] };
  if (mode === 'fresh') return sampleData(currency);
  const raw = await AsyncStorage.getItem(KEY);
  if (raw) {
    const stored = JSON.parse(raw) as Partial<FinanceData> & Pick<FinanceData, 'userName' | 'budget' | 'transactions'>;
    // Data saved by older builds has no goals / memberSince yet.
    const migrated: FinanceData = {
      ...stored,
      goals: stored.goals ?? sampleGoals(stored.budget.currency),
      memberSince: stored.memberSince ?? stored.transactions.reduce((min, t) => (t.date < min ? t.date : min), new Date().toISOString()),
    };
    if (!stored.goals || !stored.memberSince) await AsyncStorage.setItem(KEY, JSON.stringify(migrated));
    return migrated;
  }
  const seeded = sampleData(currency);
  await AsyncStorage.setItem(KEY, JSON.stringify(seeded));
  return seeded;
}

type Ctx = {
  state: LoadState;
  retry: () => void;
  addTransaction: (t: NewTransaction) => void;
  updateTransaction: (id: string, patch: Partial<NewTransaction>) => void;
  removeTransaction: (id: string) => void;
  updateBudget: (patch: Partial<Pick<Budget, 'monthlyMinor' | 'categoryLimits'>>) => void;
  setNotificationPref: (kind: NotificationKind, on: boolean) => void;
};

const FinanceCtx = createContext<Ctx | null>(null);

const newId = () => `t${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

export function FinanceProvider({ children }: { children: ReactNode }) {
  const { lang } = useI18n();
  const currency = lang === 'tr' ? 'TRY' : 'USD';
  const [state, setState] = useState<LoadState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const mode = useRef(demoMode()).current;
  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  useEffect(() => {
    let alive = true;
    setState({ status: 'loading' });
    load(mode, currency)
      .then((data) => alive && setState({ status: 'ready', data }))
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
      mutate((d) => ({ ...d, transactions: [{ ...t, id, currency: d.budget.currency }, ...d.transactions] }));
    },
    [mutate],
  );

  const updateTransaction = useCallback(
    (id: string, patch: Partial<NewTransaction>) => mutate((d) => ({ ...d, transactions: d.transactions.map((t) => (t.id === id ? { ...t, ...patch } : t)) })),
    [mutate],
  );

  const removeTransaction = useCallback((id: string) => mutate((d) => ({ ...d, transactions: d.transactions.filter((t) => t.id !== id) })), [mutate]);

  const updateBudget = useCallback((patch: Partial<Pick<Budget, 'monthlyMinor' | 'categoryLimits'>>) => mutate((d) => ({ ...d, budget: { ...d.budget, ...patch } })), [mutate]);

  const setNotificationPref = useCallback(
    (kind: NotificationKind, on: boolean) => mutate((d) => ({ ...d, notificationPrefs: { ...d.notificationPrefs, [kind]: on } })),
    [mutate],
  );

  return (
    <FinanceCtx.Provider value={{ state, retry, addTransaction, updateTransaction, removeTransaction, updateBudget, setNotificationPref }}>{children}</FinanceCtx.Provider>
  );
}

export function useFinance() {
  const v = useContext(FinanceCtx);
  if (!v) throw new Error('useFinance must be used inside FinanceProvider');
  return v;
}
