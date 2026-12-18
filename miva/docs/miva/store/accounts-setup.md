# Accounts and cloud backup — setup

Owner decision 2026-12-18: sign-in is optional (Google, Apple, email + password); cloud backup and sync are a
Miva Plus feature. Code: `src/lib/supabase.ts`, `src/data/auth.tsx`, `src/data/cloud.tsx`, `src/app/auth.tsx`,
`src/app/auth-callback.tsx`. Without the two keys below the app shows no account buttons at all.

## 1. Supabase project (owner)
1. supabase.com → New project → name **Miva**, region **Central EU (Frankfurt)** (the privacy policy says EU).
2. SQL Editor → paste `docs/miva/store/supabase.sql` → Run (table, Row Level Security, Delete Account function).
3. Project Settings → API: copy **Project URL** and the **anon public** key (public, safe in the app).
   Never put the `service_role` key in the app or the repo.
4. Authentication → URL Configuration: Site URL `miva://auth-callback`; Redirect URLs add `miva://auth-callback`
   and `miva://auth-callback?next=reset`.
5. Authentication → Email: keep "Confirm email" on.

## 2. Keys in the build
In `eas.json` (production and preview `env`), or as environment variables for a local build:
```
EXPO_PUBLIC_MIVA_SUPABASE_URL=https://<project-ref>.supabase.co
EXPO_PUBLIC_MIVA_SUPABASE_ANON_KEY=<anon public key>
```

## 3. Google sign-in (owner, Google Cloud Console)
1. APIs & Services → OAuth consent screen: app name Miva, support email, privacy policy URL.
2. Credentials → Create OAuth client ID → **Web application**. Authorized redirect URI:
   `https://<project-ref>.supabase.co/auth/v1/callback`.
3. Supabase → Authentication → Providers → Google: paste the Client ID and Client Secret, enable.
The app opens Google in the browser and comes back to `miva://auth-callback`, so no Android SHA-1 is needed.

## 4. Apple sign-in (owner, Apple Developer account)
Apple → Identifiers → Services ID (e.g. `com.mivafinance.app.signin`) with "Sign in with Apple", return URL
`https://<project-ref>.supabase.co/auth/v1/callback`; create a Sign in with Apple key. Supabase → Providers → Apple:
Services ID, Team ID, Key ID and the key. Required on iOS whenever Google sign-in is offered.

The app asks Supabase which providers are on (`/auth/v1/settings`): turning Google or Apple on needs no new build.

## 5. RevenueCat
Signed-in users are identified in RevenueCat with their Supabase user id (`Purchases.logIn`), so Plus follows the
account to a new phone. Nothing to set up beyond the RevenueCat steps in `revenuecat-superwall.md`.

## 6. Store forms when the account build ships
- Publish the updated `miva-privacy.html` and the new `miva-delete-account.html` (repository root, GitHub Pages).
- Google Play → Data safety: collects **email address**, **name**, **user IDs** (account), **financial info → other**
  (cloud backup, only when turned on), **purchase history** (RevenueCat). Encrypted in transit; users can request
  deletion. Account deletion URL: `.../miva-delete-account.html`.
- Google Play → App access: give reviewers a test email + password, or say sign-in is optional.

## Tests
- `npm test` covers the sync rules (`tests/cloud.test.ts`).
- `npm run export:web:auth && npm run test:auth`: sign-up, sign-in, wrong password, reset link, Plus upload, download
  from another phone, conflict choice, restore on a new phone, delete account, against a fake Supabase (no network).
