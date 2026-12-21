import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import type { AuthError, Session } from '@supabase/supabase-js';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';
import { billing } from '../lib/billing';
import { supabase, supabaseAnonKey, supabaseUrl } from '../lib/supabase';

/**
 * Optional Miva account (owner decision 2026-12-18): Google, Apple or email + password through Supabase Auth.
 * Google and Apple open the provider's own page in the system browser (PKCE); the app gets the code back on
 * miva://auth-callback. Which buttons show comes from the server (`/auth/v1/settings`), so turning a provider on
 * in Supabase needs no new build. With no Supabase keys `enabled` is false and nothing about accounts is shown.
 */
export type OAuthProvider = 'google' | 'apple';
export type AuthUser = { id: string; email?: string; name?: string; provider: 'google' | 'apple' | 'email' };
export type AuthProblem = 'invalid' | 'exists' | 'weak' | 'notConfirmed' | 'rateLimit' | 'network' | 'error';
export type AuthResult = 'ok' | 'cancelled' | 'confirm' | AuthProblem;
type Providers = { google: boolean; apple: boolean; email: boolean };

type Ctx = {
  enabled: boolean;
  ready: boolean;
  user: AuthUser | null;
  providers: Providers;
  signInWith: (p: OAuthProvider) => Promise<AuthResult>;
  signUpEmail: (name: string, email: string, password: string) => Promise<AuthResult>;
  signInEmail: (email: string, password: string) => Promise<AuthResult>;
  sendReset: (email: string) => Promise<AuthResult>;
  /** Sends the sign-up confirmation email again (the first link expired or was opened elsewhere). */
  resendConfirm: (email: string) => Promise<AuthResult>;
  updatePassword: (password: string) => Promise<AuthResult>;
  /** Email link or OAuth redirect: turns the one-time code into a session. */
  exchangeCode: (code: string) => Promise<AuthResult>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<AuthResult>;
};

const AuthCtx = createContext<Ctx | null>(null);
export const MIN_PASSWORD = 8;

/** Where links and provider pages send the user back to. */
export function redirectUrl(next?: string) {
  const base = Platform.OS === 'web' && typeof window !== 'undefined' ? `${window.location.origin}/auth-callback` : Linking.createURL('auth-callback');
  return next ? `${base}?next=${next}` : base;
}

function toUser(session: Session | null): AuthUser | null {
  const u = session?.user;
  if (!u) return null;
  const meta = (u.user_metadata ?? {}) as { full_name?: string; name?: string };
  const p = u.app_metadata?.provider;
  return { id: u.id, email: u.email ?? undefined, name: meta.full_name || meta.name || undefined, provider: p === 'google' || p === 'apple' ? p : 'email' };
}

export function problemOf(e: AuthError | Error | null | undefined): AuthProblem {
  if (!e) return 'error';
  const code = (e as AuthError).code ?? '';
  const status = (e as AuthError).status;
  if (e.name === 'AuthRetryableFetchError' || /network|fetch/i.test(e.message) || status === 0) return 'network';
  if (code === 'invalid_credentials') return 'invalid';
  if (code === 'user_already_exists' || code === 'email_exists') return 'exists';
  if (code === 'weak_password') return 'weak';
  if (code === 'email_not_confirmed') return 'notConfirmed';
  if (code.startsWith('over_') || status === 429) return 'rateLimit';
  return 'error';
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(!supabase);
  const [providers, setProviders] = useState<Providers>({ google: false, apple: false, email: !!supabase });

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
    });
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    fetch(`${supabaseUrl}/auth/v1/settings`, { headers: { apikey: supabaseAnonKey } })
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { external?: Partial<Providers> } | null) => {
        if (j?.external) setProviders({ google: !!j.external.google, apple: !!j.external.apple, email: j.external.email !== false });
      })
      .catch(() => {});
    return () => data.subscription.unsubscribe();
  }, []);

  const user = useMemo(() => toUser(session), [session]);
  // Plus follows the account: RevenueCat uses the Supabase user id once someone signs in.
  useEffect(() => {
    if (ready && supabase) billing.identify(user?.id ?? null);
  }, [ready, user?.id]);

  const exchangeCode = useCallback(async (code: string): Promise<AuthResult> => {
    if (!supabase) return 'error';
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    return error ? problemOf(error) : 'ok';
  }, []);

  const signInWith = useCallback(
    async (provider: OAuthProvider): Promise<AuthResult> => {
      if (!supabase) return 'error';
      const redirectTo = redirectUrl();
      const web = Platform.OS === 'web';
      const { data, error } = await supabase.auth.signInWithOAuth({ provider, options: { redirectTo, skipBrowserRedirect: !web } });
      if (error || !data.url) return problemOf(error);
      if (web) return 'ok'; // the page goes to the provider and comes back to /auth-callback
      const res = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
      if (res.type !== 'success') return 'cancelled';
      const back = new URL(res.url);
      const code = back.searchParams.get('code');
      if (!code) return back.searchParams.get('error') === 'access_denied' ? 'cancelled' : 'error';
      return exchangeCode(code);
    },
    [exchangeCode],
  );

  const signUpEmail = useCallback(async (name: string, email: string, password: string): Promise<AuthResult> => {
    if (!supabase) return 'error';
    const { data, error } = await supabase.auth.signUp({ email: email.trim(), password, options: { data: { full_name: name.trim() || undefined }, emailRedirectTo: redirectUrl() } });
    if (error) return problemOf(error);
    // With email confirmation on, an address that already has an account comes back with no identities.
    if (data.user && !data.user.identities?.length) return 'exists';
    return data.session ? 'ok' : 'confirm';
  }, []);

  const signInEmail = useCallback(async (email: string, password: string): Promise<AuthResult> => {
    if (!supabase) return 'error';
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    return error ? problemOf(error) : 'ok';
  }, []);

  const sendReset = useCallback(async (email: string): Promise<AuthResult> => {
    if (!supabase) return 'error';
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: redirectUrl('reset') });
    return error ? problemOf(error) : 'ok';
  }, []);

  const resendConfirm = useCallback(async (email: string): Promise<AuthResult> => {
    if (!supabase) return 'error';
    const { error } = await supabase.auth.resend({ type: 'signup', email: email.trim(), options: { emailRedirectTo: redirectUrl() } });
    return error ? problemOf(error) : 'ok';
  }, []);

  const updatePassword = useCallback(async (password: string): Promise<AuthResult> => {
    if (!supabase) return 'error';
    const { error } = await supabase.auth.updateUser({ password });
    return error ? problemOf(error) : 'ok';
  }, []);

  const signOut = useCallback(async () => {
    if (!supabase) return;
    await supabase.auth.signOut({ scope: 'local' }).catch(() => {});
  }, []);

  const deleteAccount = useCallback(async (): Promise<AuthResult> => {
    if (!supabase) return 'error';
    // Server function: removes the user and, by cascade, their cloud backup (docs/miva/store/supabase.sql).
    const { error } = await supabase.rpc('delete_my_account');
    if (error) return /fetch|network/i.test(error.message) ? 'network' : 'error';
    await supabase.auth.signOut({ scope: 'local' }).catch(() => {});
    return 'ok';
  }, []);

  return (
    <AuthCtx.Provider value={{ enabled: !!supabase, ready, user, providers, signInWith, signUpEmail, signInEmail, sendReset, resendConfirm, updatePassword, exchangeCode, signOut, deleteAccount }}>
      {children}
    </AuthCtx.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthCtx);
  if (!ctx) throw new Error('useAuth outside AuthProvider');
  return ctx;
}

// Closes the browser tab on web when the provider sends the user back (no-op on native).
WebBrowser.maybeCompleteAuthSession();
