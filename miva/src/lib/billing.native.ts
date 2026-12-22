import { Platform } from 'react-native';
import Purchases, { type CustomerInfo, type PurchasesPackage } from 'react-native-purchases';
import type { PlusPlan } from '../data/plusRules';
import type { Billing, PlusOffer, StoreOffers } from './billingTypes';

/**
 * RevenueCat (owner approval 2026-12-15). The public SDK keys (goog_… / appl_…) come from
 * EXPO_PUBLIC_RC_ANDROID_KEY / EXPO_PUBLIC_RC_IOS_KEY in eas.json; until a key is set billing stays off and the
 * paywall says purchases open with the store release. Entitlement "plus"; offering "default" with the
 * Monthly and Annual packages (products miva_plus_monthly, miva_plus_yearly).
 */
const apiKey = Platform.OS === 'ios' ? process.env.EXPO_PUBLIC_RC_IOS_KEY : process.env.EXPO_PUBLIC_RC_ANDROID_KEY;
const ENTITLEMENT = 'plus';
let configured = false;
/** Account set before the SDK started (the auth session loads first); applied right after configure. */
let pendingUser: string | null | undefined;
const packages: Partial<Record<PlusPlan, PurchasesPackage>> = {};

function plusFrom(info: CustomerInfo): { active: boolean; plan?: PlusPlan } {
  const e = info.entitlements.active[ENTITLEMENT];
  if (!e) return { active: false };
  return { active: true, plan: /month/i.test(e.productIdentifier) ? 'monthly' : 'yearly' };
}

function offer(p: PurchasesPackage | null | undefined): PlusOffer | undefined {
  if (!p) return undefined;
  return { priceString: p.product.priceString, priceMinor: Math.round(p.product.price * 100), currency: p.product.currencyCode };
}

export const billing: Billing = {
  enabled: !!apiKey,
  start(onChange) {
    if (!apiKey) return () => {};
    if (!configured) {
      Purchases.configure({ apiKey });
      configured = true;
      if (pendingUser !== undefined) billing.identify(pendingUser);
    }
    const listener = (info: CustomerInfo) => onChange(plusFrom(info));
    Purchases.addCustomerInfoUpdateListener(listener);
    Purchases.getCustomerInfo().then(listener).catch(() => {});
    return () => {
      Purchases.removeCustomerInfoUpdateListener(listener);
    };
  },
  async offers(): Promise<StoreOffers> {
    const current = (await Purchases.getOfferings()).current;
    if (current?.monthly) packages.monthly = current.monthly;
    if (current?.annual) packages.yearly = current.annual;
    return { monthly: offer(current?.monthly), yearly: offer(current?.annual) };
  },
  async purchase(plan) {
    const pkg = packages[plan];
    if (!pkg) return { result: 'error' };
    try {
      const { customerInfo } = await Purchases.purchasePackage(pkg);
      const state = plusFrom(customerInfo);
      return state.active ? { result: 'ok', state } : { result: 'error' };
    } catch (e) {
      return { result: (e as { userCancelled?: boolean }).userCancelled ? 'cancelled' : 'error' };
    }
  },
  async restore() {
    try {
      return plusFrom(await Purchases.restorePurchases());
    } catch {
      return null;
    }
  },
  manageUrl:
    Platform.OS === 'ios'
      ? 'https://apps.apple.com/account/subscriptions'
      : 'https://play.google.com/store/account/subscriptions?package=com.mivafinance.appp',
  async identify(userId) {
    if (!configured) {
      pendingUser = userId;
      return;
    }
    try {
      if (userId) await Purchases.logIn(userId);
      else if (!(await Purchases.isAnonymous())) await Purchases.logOut();
    } catch {
      // Offline or already in that state: RevenueCat keeps the last user and retries on the next start.
    }
  },
};
