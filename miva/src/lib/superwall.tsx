import { router } from 'expo-router';
import type { ReactNode } from 'react';

/** Web and tests: no Superwall (the native version is superwall.native.tsx); "See Plus" opens Miva's paywall. */
export const superwallEnabled = false;
export function PaywallHost({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
const openOwn = () => router.push('/plus');
export function useOpenPaywall() {
  return openOwn;
}
