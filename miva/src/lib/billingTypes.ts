import type { PlusPlan } from '../data/plusRules';

export type PlusState = { active: boolean; plan?: PlusPlan };
/** A store price: the store's own text (local currency) and the amount for "per month" maths. */
export type PlusOffer = { priceString: string; priceMinor: number; currency: string };
export type StoreOffers = Partial<Record<PlusPlan, PlusOffer>>;

export type Billing = {
  /** True when a store SDK key is configured for this platform. */
  enabled: boolean;
  /** Starts the SDK and reports Plus changes; returns a cleanup function. */
  start: (onChange: (state: PlusState) => void) => () => void;
  offers: () => Promise<StoreOffers>;
  purchase: (plan: PlusPlan) => Promise<{ result: 'ok'; state: PlusState } | { result: 'cancelled' | 'error' }>;
  /** Plus state after a restore, or null when the store could not be reached. */
  restore: () => Promise<PlusState | null>;
  manageUrl: string;
  /** Ties purchases to a Miva account (Supabase user id) so Plus follows the account; null goes back to anonymous. */
  identify: (userId: string | null) => Promise<void>;
};
