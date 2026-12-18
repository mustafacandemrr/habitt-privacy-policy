import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState, View } from 'react-native';
import { Button } from '../components/Button';
import { Sheet } from '../components/Sheet';
import { Text } from '../components/Text';
import { useI18n } from '../i18n';
import { supabase } from '../lib/supabase';
import { spacing } from '../theme/tokens';
import { useAuth } from './auth';
import { decide, hashData, isFinanceData, type Remote, type SyncMeta } from './cloudRules';
import { useFinance } from './FinanceProvider';
import { usePlus } from './plus';
import type { FinanceData } from './types';

/**
 * Cloud backup and sync: Miva Plus + a signed-in account (owner decision 2026-12-18). Table `miva_data`
 * (docs/miva/store/supabase.sql), one row per user, readable and writable only by that user (Row Level Security).
 * Syncs when the app opens or comes back to the front, and a few seconds after each change.
 */
const TABLE = 'miva_data';
const META = 'miva.cloud.v1';
const ON = 'miva.cloud.on';
const DEBOUNCE_MS = 2500;

export type CloudStatus = 'unavailable' | 'signedOut' | 'needsPlus' | 'off' | 'syncing' | 'synced' | 'error' | 'conflict';
type Ctx = {
  status: CloudStatus;
  /** Last successful sync (ISO), if any. */
  syncedAt?: string;
  on: boolean;
  setOn: (on: boolean) => void;
  syncNow: () => void;
  /** Onboarding: the account's backup, if there is one (any plan, it is their data). */
  fetchBackup: () => Promise<Remote | null>;
  /** Onboarding: use that backup on this phone. */
  adopt: (r: Remote) => Promise<void>;
};
const CloudCtx = createContext<Ctx | null>(null);

const readMeta = async (): Promise<SyncMeta | null> => {
  const raw = await AsyncStorage.getItem(META).catch(() => null);
  return raw ? (JSON.parse(raw) as SyncMeta) : null;
};
const writeMeta = (m: SyncMeta | null) => (m ? AsyncStorage.setItem(META, JSON.stringify(m)) : AsyncStorage.removeItem(META)).catch(() => {});

async function fetchRow(userId: string): Promise<Remote | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.from(TABLE).select('data, updated_at').eq('user_id', userId).maybeSingle();
  if (error) throw error;
  return data && isFinanceData(data.data) ? { data: data.data, at: String(data.updated_at) } : null;
}

async function pushRow(userId: string, data: FinanceData): Promise<string> {
  if (!supabase) throw new Error('no server');
  const { data: row, error } = await supabase.from(TABLE).upsert({ user_id: userId, data }, { onConflict: 'user_id' }).select('updated_at').single();
  if (error) throw error;
  return String(row.updated_at);
}

export function CloudProvider({ children }: { children: ReactNode }) {
  const { s, locale } = useI18n();
  const auth = useAuth();
  const plus = usePlus();
  const finance = useFinance();
  const [on, setOnState] = useState(true);
  const [status, setStatus] = useState<CloudStatus>('unavailable');
  const [syncedAt, setSyncedAt] = useState<string>();
  const [conflict, setConflict] = useState<Remote | null>(null);
  const busy = useRef(false);
  const data = finance.state.status === 'ready' ? finance.state.data : null;
  const dataRef = useRef(data);
  dataRef.current = data;
  const userId = auth.user?.id;
  const active = !!supabase && !!userId && plus.active && on && !!data;

  useEffect(() => {
    AsyncStorage.getItem(ON).then((v) => v === '0' && setOnState(false)).catch(() => {});
    readMeta().then((m) => m && setSyncedAt(m.syncedAt));
  }, []);

  const setOn = useCallback((v: boolean) => {
    // Turning sync back on forgets the last sync, so a phone that changed meanwhile (or was wiped) asks first
    // instead of overwriting the cloud copy.
    const ready = v ? writeMeta(null) : Promise.resolve();
    ready.then(() => {
      setOnState(v);
      AsyncStorage.setItem(ON, v ? '1' : '0').catch(() => {});
    });
  }, []);

  const remember = useCallback(async (uid: string, hash: string, remoteAt: string) => {
    const at = new Date().toISOString();
    await writeMeta({ userId: uid, hash, remoteAt, syncedAt: at });
    setSyncedAt(at);
  }, []);

  const sync = useCallback(async () => {
    const local = dataRef.current;
    if (!active || !local || !userId || busy.current || conflict) return;
    busy.current = true;
    setStatus('syncing');
    try {
      const localHash = hashData(local);
      const remote = await fetchRow(userId);
      const d = decide(await readMeta(), userId, localHash, remote && { hash: hashData(remote.data), at: remote.at });
      if (d === 'conflict' && remote) {
        setConflict(remote);
        setStatus('conflict');
        return;
      }
      if (d === 'pull' && remote) {
        await remember(userId, hashData(remote.data), remote.at);
        finance.restoreData(remote.data);
      } else if (d === 'push') {
        await remember(userId, localHash, await pushRow(userId, local));
      } else if (remote) {
        await remember(userId, localHash, remote.at);
      }
      setStatus('synced');
    } catch {
      setStatus('error');
    } finally {
      busy.current = false;
    }
  }, [active, userId, conflict, remember, finance]);

  // Status for the settings row when sync is not running.
  useEffect(() => {
    if (!supabase) setStatus('unavailable');
    else if (!userId) setStatus('signedOut');
    else if (!plus.active) setStatus('needsPlus');
    else if (!on) setStatus('off');
  }, [userId, plus.active, on]);

  // Open, sign-in, Plus on, switch on, and back to the front: check the cloud.
  useEffect(() => {
    if (!active) return;
    sync();
    const sub = AppState.addEventListener('change', (st) => st === 'active' && sync());
    return () => sub.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, userId]);

  // A change on this phone: upload a moment later (one upload for a burst of edits).
  useEffect(() => {
    if (!active || !data) return;
    const t = setTimeout(sync, DEBOUNCE_MS);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  // Signing out or into another account starts from scratch for that account.
  useEffect(() => {
    if (auth.ready && !userId) setConflict(null);
  }, [auth.ready, userId]);

  const fetchBackup = useCallback(async () => (userId ? fetchRow(userId).catch(() => null) : null), [userId]);
  const adopt = useCallback(
    async (r: Remote) => {
      if (userId) await remember(userId, hashData(r.data), r.at);
      finance.adoptData(r.data);
    },
    [userId, remember, finance],
  );

  const resolve = async (keep: 'phone' | 'cloud') => {
    const r = conflict;
    const local = dataRef.current;
    setConflict(null);
    if (!r || !userId || !local) return;
    setStatus('syncing');
    try {
      if (keep === 'cloud') {
        await remember(userId, hashData(r.data), r.at);
        finance.restoreData(r.data);
      } else {
        await remember(userId, hashData(local), await pushRow(userId, local));
      }
      setStatus('synced');
    } catch {
      setStatus('error');
    }
  };

  const c = s.cloud;
  const when = conflict ? new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(conflict.at)) : '';
  return (
    <CloudCtx.Provider value={{ status, syncedAt, on, setOn, syncNow: sync, fetchBackup, adopt }}>
      {children}
      <Sheet visible={!!conflict} onClose={() => { setConflict(null); setStatus('error'); }} title={c.conflictTitle}>
        <View style={{ gap: spacing.md }}>
          <Text variant="body" style={{ textAlign: 'center' }}>{c.conflictBody}</Text>
          <Button label={`${c.useCloud} · ${when}`} onPress={() => resolve('cloud')} />
          <Button variant="secondary" label={c.keepPhone} onPress={() => resolve('phone')} />
        </View>
      </Sheet>
    </CloudCtx.Provider>
  );
}

export function useCloud() {
  const ctx = useContext(CloudCtx);
  if (!ctx) throw new Error('useCloud outside CloudProvider');
  return ctx;
}
