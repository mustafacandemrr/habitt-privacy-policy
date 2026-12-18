import { router } from 'expo-router';
import { CustomPurchaseControllerProvider, SuperwallProvider, usePlacement, useSuperwall } from 'expo-superwall';
import { useCallback, useEffect, type ReactNode } from 'react';
import { Platform } from 'react-native';
import { usePlus } from '../data/plus';
import { billing } from './billing';

/**
 * Superwall (owner request 2026-12-18): remote paywalls on top of RevenueCat. It only turns on when both the
 * Superwall public key (EXPO_PUBLIC_SUPERWALL_ANDROID_KEY / _IOS_KEY, pk_…) and the RevenueCat key are set;
 * otherwise every "See Plus" button opens Miva's own paywall (src/app/plus.tsx). Superwall never takes the
 * payment: purchases and restores go through RevenueCat (billing.ts), and Superwall is told whether Plus is
 * active. Placement "plus_open" must exist in the Superwall dashboard.
 */
const key = Platform.OS === 'ios' ? process.env.EXPO_PUBLIC_SUPERWALL_IOS_KEY : process.env.EXPO_PUBLIC_SUPERWALL_ANDROID_KEY;
export const superwallEnabled = !!key && billing.enabled;
const PLACEMENT = 'plus_open';

const controller = {
  async onPurchase(params: { productId: string }) {
    await billing.offers().catch(() => ({}));
    const r = await billing.purchase(/month/i.test(params.productId) ? 'monthly' : 'yearly');
    return { type: r.result === 'ok' ? 'purchased' : r.result === 'cancelled' ? 'cancelled' : 'failed' } as const;
  },
  async onPurchaseRestore() {
    const r = await billing.restore();
    return { type: r ? 'restored' : 'failed' } as const;
  },
};

/** Tells Superwall whether Plus is active, so it does not show a paywall to subscribers. */
function StatusSync() {
  const { active, ready } = usePlus();
  const { setSubscriptionStatus } = useSuperwall();
  useEffect(() => {
    if (!ready) return;
    setSubscriptionStatus(active ? { status: 'ACTIVE', entitlements: [{ id: 'plus', type: 'SERVICE_LEVEL' }] } : { status: 'INACTIVE' }).catch(() => {});
  }, [active, ready, setSubscriptionStatus]);
  return null;
}

export function PaywallHost({ children }: { children: ReactNode }) {
  if (!superwallEnabled || !key) return <>{children}</>;
  return (
    <CustomPurchaseControllerProvider controller={controller}>
      <SuperwallProvider apiKeys={Platform.OS === 'ios' ? { ios: key } : { android: key }} options={{ manualPurchaseManagment: true }}>
        <StatusSync />
        {children}
      </SuperwallProvider>
    </CustomPurchaseControllerProvider>
  );
}

const openOwn = () => router.push('/plus');

function useSuperwallPaywall() {
  // A skipped paywall (holdout, already subscribed) or an error still opens Miva's own screen, since the user asked for it.
  const { registerPlacement } = usePlacement({ onError: openOwn, onSkip: openOwn });
  return useCallback(() => {
    registerPlacement({ placement: PLACEMENT }).catch(openOwn);
  }, [registerPlacement]);
}

/** "See Plus": the Superwall paywall when it is on, else Miva's own. Chosen once at start, so hook order never changes. */
export const useOpenPaywall: () => () => void = superwallEnabled ? useSuperwallPaywall : () => openOwn;
