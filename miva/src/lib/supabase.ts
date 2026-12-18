import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

/**
 * Miva accounts and cloud backup (owner decision 2026-12-18): sign-in is optional; cloud backup and sync are a
 * Miva Plus feature. The project URL and the public anon key come from EXPO_PUBLIC_MIVA_SUPABASE_URL /
 * EXPO_PUBLIC_MIVA_SUPABASE_ANON_KEY (eas.json): Miva's own names, because a machine can have the generic
 * EXPO_PUBLIC_SUPABASE_* set for another app and the build would quietly use that project. Without them `supabase` is null and the app looks and works exactly as
 * before (no account buttons). Row Level Security on the server keeps every row to its owner
 * (docs/miva/store/supabase.sql).
 */
const url = process.env.EXPO_PUBLIC_MIVA_SUPABASE_URL;
const anonKey = process.env.EXPO_PUBLIC_MIVA_SUPABASE_ANON_KEY;

export const supabase: SupabaseClient | null =
  url && anonKey
    ? createClient(url, anonKey, {
        auth: {
          storage: AsyncStorage,
          persistSession: true,
          autoRefreshToken: true,
          // Web gets the session from the redirect URL; native exchanges the code itself (see data/auth.tsx).
          detectSessionInUrl: Platform.OS === 'web',
          flowType: 'pkce',
        },
      })
    : null;

export const supabaseUrl = url ?? '';
export const supabaseAnonKey = anonKey ?? '';

// Native: refresh tokens only while the app is in front (Supabase's own advice for React Native).
if (supabase && Platform.OS !== 'web') {
  AppState.addEventListener('change', (s) => (s === 'active' ? supabase.auth.startAutoRefresh() : supabase.auth.stopAutoRefresh()));
}
