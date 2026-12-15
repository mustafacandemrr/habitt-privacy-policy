import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';
import { demoMode } from './FinanceProvider';
import type { PlusPlan } from './plusRules';

/**
 * Miva Plus (owner decision 2026-12-11): $3.99 a month or $29.99 a year with a 7-day free trial on the yearly plan.
 * Plus unlocks unlimited goals and vaults and the detailed statistics (Trends, Comparisons, Savings Rate,
 * Savings Statistics). Everything else stays free.
 *
 * Store billing is not connected yet (needs the products in Google Play Console / App Store Connect), so
 * `active` can only be switched on in test builds (EXPO_PUBLIC_PLUS_TEST=1, eas.json "preview") and on web.
 * The entitlement is kept apart from the finance data, so restoring a backup never unlocks Plus.
 */
export { FREE_LIMITS, PLUS_PRICES, PLUS_PRODUCTS, goalsLocked, openGoals, vaultsLocked, yearlySaving, type PlusPlan } from './plusRules';
export const storeName = Platform.OS === 'ios' ? 'App Store' : 'Google Play';
export const plusTestAllowed = process.env.EXPO_PUBLIC_PLUS_TEST === '1' || Platform.OS === 'web';

const KEY = 'miva.plus.v1';
type PlusState = { active: boolean; plan?: PlusPlan };
type Ctx = PlusState & { ready: boolean; setTestPlus: (plan: PlusPlan | null) => void };
const PlusCtx = createContext<Ctx | null>(null);

/** Web test URLs: `?plus=free` or `?plus=monthly|yearly`. Demo modes (`?state=`) default to Plus so every screen can be shown. */
function urlPlus(): PlusState | null {
  if (typeof window === 'undefined' || !window.location?.search) return null;
  const v = new URLSearchParams(window.location.search).get('plus');
  if (v === 'free') return { active: false };
  if (v === 'monthly' || v === 'yearly') return { active: true, plan: v };
  return demoMode() !== 'normal' ? { active: true, plan: 'yearly' } : null;
}

export function PlusProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PlusState>(() => urlPlus() ?? { active: false });
  const [ready, setReady] = useState(() => urlPlus() != null);
  useEffect(() => {
    if (urlPlus()) return;
    AsyncStorage.getItem(KEY)
      .then((raw) => raw && setState(JSON.parse(raw) as PlusState))
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);
  const setTestPlus = useCallback((plan: PlusPlan | null) => {
    if (!plusTestAllowed) return;
    const next: PlusState = plan ? { active: true, plan } : { active: false };
    setState(next);
    if (!urlPlus()) AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
  }, []);
  return <PlusCtx.Provider value={{ ...state, ready, setTestPlus }}>{children}</PlusCtx.Provider>;
}

export function usePlus() {
  const v = useContext(PlusCtx);
  if (!v) throw new Error('usePlus must be used inside PlusProvider');
  return v;
}
