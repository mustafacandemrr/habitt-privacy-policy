import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { sampleHomeData, stressHomeData } from './sample';
import type { HomeData, LoadState } from './types';

/**
 * Demo modes let the visual test render every Home state.
 * They are read from the web URL (?state=...) and ignored on native.
 */
export type DemoMode = 'normal' | 'loading' | 'empty' | 'error' | 'stress';

function demoModeFromUrl(): DemoMode {
  if (typeof window === 'undefined' || !window.location) return 'normal';
  const v = new URLSearchParams(window.location.search).get('state');
  return v === 'loading' || v === 'empty' || v === 'error' || v === 'stress' ? v : 'normal';
}

function load(mode: DemoMode): Promise<HomeData> {
  return new Promise((resolve, reject) => {
    if (mode === 'loading') return; // never resolves: shows the loading state
    if (mode === 'error') return reject(new Error('Check your connection and try again.'));
    const data = mode === 'stress' ? stressHomeData() : sampleHomeData();
    resolve(mode === 'empty' ? { ...data, transactions: [] } : data);
  });
}

const Ctx = createContext<{ state: LoadState; retry: () => void } | null>(null);

export function FinanceProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<LoadState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  useEffect(() => {
    let alive = true;
    setState({ status: 'loading' });
    load(demoModeFromUrl())
      .then((data) => alive && setState({ status: 'ready', data }))
      .catch((e: Error) => alive && setState({ status: 'error', message: e.message }));
    return () => {
      alive = false;
    };
  }, [attempt]);

  return <Ctx.Provider value={{ state, retry }}>{children}</Ctx.Provider>;
}

export function useFinance() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useFinance must be used inside FinanceProvider');
  return v;
}
