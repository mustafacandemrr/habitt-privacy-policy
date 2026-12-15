# Miva Plus billing: RevenueCat (+ optional Superwall)

Status 2026-12-15: not connected. The paywall (`src/app/plus.tsx`), limits (`src/data/plusRules.ts`) and the
`usePlus()` hook are built; only the purchase call is missing. Product ids: `miva_plus_monthly`, `miva_plus_yearly`.

## What each service does
- **Google Play Billing / Apple In-App Purchase** take the money. Stores require them for digital subscriptions.
- **RevenueCat** sits on top of both stores: one SDK (`react-native-purchases`), checks receipts on its server,
  tells the app whether the `plus` entitlement is active, handles trials, renewals, refunds, restore.
- **Superwall** (optional) shows paywalls that can be changed and A/B tested from its dashboard without a new app
  release (`expo-superwall`). It does not take payments itself; with RevenueCat it hands the purchase to RevenueCat.

## Owner steps (accounts, cannot be done from code)
1. Google Play Console: create the app `com.mivafinance.app`, upload the AAB to Internal testing (subscriptions can
   only be created after a build with billing is uploaded).
2. Play Console → Monetize → Subscriptions: `miva_plus_monthly` (base plan monthly, auto-renew, $3.99) and
   `miva_plus_yearly` (base plan yearly, $29.99, offer: 7-day free trial for new customers).
3. Google Cloud: service account with access to the Play Console (Users and permissions → financial data,
   manage orders). Download its JSON key and upload it **only to RevenueCat**, never to chat or the repository.
4. RevenueCat: new project → Android app `com.mivafinance.app` → upload the JSON → import the two products →
   entitlement `plus` with both products → offering `default` with packages Monthly and Annual.
5. Copy the public Android SDK key (starts with `goog_`) and give it to Claude. It is public and goes into the app.
6. Later for iOS: Apple Developer account, the same products in App Store Connect, App Store Connect API key into
   RevenueCat, public `appl_` key.
7. Superwall (only if wanted): account → app → connect RevenueCat in Integrations → design the paywall with the two
   products → give Claude the public Superwall API key (`pk_...`).

## Code steps (Claude, after step 5)
1. `npx expo install react-native-purchases` (and `expo-superwall` if Superwall is used).
2. `src/data/plus.tsx`: `Purchases.configure({ apiKey })` at start; `active` comes from
   `customerInfo.entitlements.active.plus`; listen to customer info updates; keep the local cache in
   `miva.plus.v1` only for offline start.
3. Paywall buttons call `Purchases.purchasePackage(...)`; prices come from the store (local currency) instead of
   the fixed USD labels; "Restore purchases" calls `Purchases.restorePurchases()`; "Manage subscription" opens the
   store page.
4. With Superwall: `Superwall.register('plus_open')` shows the remote paywall; our own paywall stays as fallback.
5. New preview APK/AAB (native module, cannot run in Expo Go), test with a Play license-test account.

## What changes elsewhere
- Data safety: RevenueCat processes purchase history and an anonymous app user id (Purchases: yes, collected,
  not shared for ads). Superwall also collects app interactions and device info. Update
  `play-console-forms.md`, the privacy page and the Terms.
- Network: the app talks to api.revenuecat.com (and Superwall) for purchases only; finance data stays on device.

## Cost (check current pricing on their sites before deciding)
- RevenueCat: free until a monthly revenue threshold, then a small percentage of revenue.
- Superwall: free tier, then paid by revenue/usage. Worth it once there is enough traffic to A/B test prices.
- Stores: 15 % commission on subscriptions for small developers (Google and Apple small business programmes).
