import type { Billing } from './billingTypes';

/** Web and tests: no store billing (the native version is billing.native.ts). */
export const billing: Billing = {
  enabled: false,
  start: () => () => {},
  offers: async () => ({}),
  purchase: async () => ({ result: 'error' }),
  restore: async () => null,
  manageUrl: '',
  identify: async () => {},
};
