import { goalRatio } from './summary';
import type { FinanceData } from './types';

/** Miva Plus rules without React / React Native, so they can be unit-tested (see plus.tsx for the provider). */
export const PLUS_PRICES = { currency: 'USD', monthlyMinor: 399, yearlyMinor: 2999, trialDays: 7 } as const;
export const FREE_LIMITS = { goals: 3, vaults: 2 } as const;
export const PLUS_PRODUCTS = { monthly: 'miva_plus_monthly', yearly: 'miva_plus_yearly' } as const;
export type PlusPlan = keyof typeof PLUS_PRODUCTS;

/** Share saved by paying yearly instead of 12 × monthly (≈ 37 %). */
export const yearlySaving = 1 - PLUS_PRICES.yearlyMinor / (PLUS_PRICES.monthlyMinor * 12);

/** Unfinished goals count toward the free limit; completed ones do not. */
export const openGoals = (d: FinanceData) => d.goals.filter((g) => goalRatio(g) < 1).length;
export const goalsLocked = (d: FinanceData, plus: boolean) => !plus && openGoals(d) >= FREE_LIMITS.goals;
export const vaultsLocked = (d: FinanceData, plus: boolean) => !plus && (d.vaults?.length ?? 0) >= FREE_LIMITS.vaults;
