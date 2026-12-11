import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Fingerprint, ScanFace } from 'lucide-react-native';
import { AppState, Modal, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { PinPad } from '../components/PinPad';
import { Text } from '../components/Text';
import { useFinance } from '../data/FinanceProvider';
import { fill, useI18n } from '../i18n';
import { authenticate, biometricInfo, isBiometricOn, setBiometricOn, type BiometricInfo } from '../lib/biometric';
import { checkPasscode, hasPasscode, LOCKOUT_MS, MAX_TRIES, PASSCODE_LENGTH, readTries, RELOCK_AFTER_MS, removePasscode, savePasscode, writeTries } from '../lib/passcode';
import { colors, fonts, spacing } from '../theme/tokens';

type Ctx = {
  /** null while the stored passcode is being read. */
  enabled: boolean | null;
  turnOn: (pin: string) => Promise<void>;
  turnOff: () => Promise<void>;
  verify: (pin: string) => Promise<boolean>;
  /** What the phone supports (null while reading) and whether biometric unlock is switched on. */
  bio: BiometricInfo | null;
  bioOn: boolean;
  /** Turning on asks for the fingerprint / face once, so a phone that cannot read it is never switched on. */
  setBio: (on: boolean) => Promise<boolean>;
};
const LockCtx = createContext<Ctx | null>(null);

/**
 * App passcode lock. When a passcode is set, Miva shows the lock screen on launch and when it comes back
 * from the background after RELOCK_AFTER_MS (short trips such as the CSV share sheet do not relock).
 */
export function AppLockProvider({ children }: { children: ReactNode }) {
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [locked, setLocked] = useState(false);
  const backgroundAt = useRef<number | null>(null);
  const [bio, setBioInfo] = useState<BiometricInfo | null>(null);
  const [bioOn, setBioOn] = useState(false);
  const { s } = useI18n();

  useEffect(() => {
    biometricInfo().then(setBioInfo);
    isBiometricOn().then(setBioOn).catch(() => {});
  }, []);
  // Re-read when the app comes back: the user may have added a fingerprint in phone settings.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => st === 'active' && biometricInfo().then(setBioInfo));
    return () => sub.remove();
  }, []);

  useEffect(() => {
    hasPasscode()
      .then((on) => {
        setEnabled(on);
        setLocked(on);
      })
      .catch(() => setEnabled(false));
  }, []);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => {
      if (st === 'background') backgroundAt.current = Date.now();
      if (st === 'active') {
        const away = backgroundAt.current ? Date.now() - backgroundAt.current : 0;
        backgroundAt.current = null;
        if (enabled && away >= RELOCK_AFTER_MS) setLocked(true);
      }
    });
    return () => sub.remove();
  }, [enabled]);

  const turnOn = useCallback(async (pin: string) => {
    await savePasscode(pin);
    setEnabled(true);
  }, []);
  const turnOff = useCallback(async () => {
    await removePasscode();
    setEnabled(false);
    setLocked(false);
    setBioOn(false);
  }, []);
  const setBio = useCallback(
    async (on: boolean) => {
      if (on && !(await authenticate(s.lock.bioPrompt, s.common.cancel))) return false;
      await setBiometricOn(on);
      setBioOn(on);
      return true;
    },
    [s],
  );
  const bioReady = !!(bioOn && bio?.hardware && bio.enrolled);

  return (
    <LockCtx.Provider value={{ enabled, turnOn, turnOff, verify: checkPasscode, bio, bioOn, setBio }}>
      {children}
      {/* Cover the app until we know whether it is locked, so nothing flashes before the lock screen. */}
      {enabled === null ? <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: colors.background }} /> : null}
      <Modal visible={locked} animationType="fade" onRequestClose={() => {}} statusBarTranslucent>
        <LockScreen onUnlock={() => setLocked(false)} onReset={turnOff} bioKind={bioReady ? bio!.kind : null} />
      </Modal>
    </LockCtx.Provider>
  );
}

export function useAppLock() {
  const v = useContext(LockCtx);
  if (!v) throw new Error('useAppLock must be used inside AppLockProvider');
  return v;
}

function LockScreen({ onUnlock, onReset, bioKind }: { onUnlock: () => void; onReset: () => Promise<void>; bioKind: BiometricInfo['kind'] | null }) {
  const { s } = useI18n();
  const { resetData } = useFinance();
  const [pin, setPin] = useState('');
  const [message, setMessage] = useState<string | undefined>();
  const [error, setError] = useState(false);
  const [waitUntil, setWaitUntil] = useState(0);
  const [now, setNow] = useState(Date.now());
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    readTries().then((t) => t.lockedUntil > Date.now() && setWaitUntil(t.lockedUntil)).catch(() => {});
  }, []);
  // Countdown while locked out.
  useEffect(() => {
    if (waitUntil <= now) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [waitUntil, now]);
  const waiting = waitUntil > now;

  // Fingerprint / face first; the keypad stays underneath as the fallback.
  const tryBio = useCallback(async () => {
    if (bioKind && (await authenticate(s.lock.bioPrompt, s.lock.usePasscode))) {
      await writeTries({ failed: 0, lockedUntil: 0 });
      onUnlock();
    }
  }, [bioKind, s, onUnlock]);
  useEffect(() => {
    tryBio();
  }, [tryBio]);

  useEffect(() => {
    if (pin.length !== PASSCODE_LENGTH) return;
    let alive = true;
    (async () => {
      const ok = await checkPasscode(pin);
      if (!alive) return;
      if (ok) {
        await writeTries({ failed: 0, lockedUntil: 0 });
        setPin('');
        setMessage(undefined);
        setError(false);
        onUnlock();
        return;
      }
      const t = await readTries();
      const failed = t.failed + 1;
      if (failed >= MAX_TRIES) {
        const until = Date.now() + LOCKOUT_MS;
        await writeTries({ failed: 0, lockedUntil: until });
        setWaitUntil(until);
        setNow(Date.now());
      } else {
        await writeTries({ failed, lockedUntil: 0 });
        setMessage(fill(s.lock.wrong, { n: String(MAX_TRIES - failed) }));
      }
      setError(true);
      setPin('');
    })();
    return () => {
      alive = false;
    };
  }, [pin, onUnlock, s]);

  const shown = waiting ? fill(s.lock.wait, { s: String(Math.ceil((waitUntil - now) / 1000)) }) : message;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: spacing.lg, gap: spacing.lg }}>
        {confirmReset ? (
          <Card style={{ padding: spacing.xl, gap: spacing.md }}>
            <Text variant="title" accessibilityRole="header">{s.lock.resetTitle}</Text>
            <Text variant="body">{s.lock.resetBody}</Text>
            <Button
              label={s.lock.reset}
              variant="danger"
              onPress={async () => {
                resetData();
                await onReset();
                setConfirmReset(false);
              }}
            />
            <Button label={s.common.cancel} variant="secondary" onPress={() => setConfirmReset(false)} />
          </Card>
        ) : (
          <>
            <PinPad
              title={s.lock.title}
              subtitle={s.lock.subtitle}
              message={shown}
              error={error || waiting}
              value={pin}
              disabled={waiting}
              onChange={(v) => {
                setPin(v);
                if (v) setError(false);
              }}
            />
            {bioKind ? (
              <Button label={bioKind === 'face' ? s.lock.useFace : s.lock.useFingerprint} variant="soft" icon={bioKind === 'face' ? ScanFace : Fingerprint} onPress={tryBio} />
            ) : null}
            <Pressable accessibilityRole="button" onPress={() => setConfirmReset(true)} style={{ alignSelf: 'center', minHeight: 44, justifyContent: 'center', paddingHorizontal: spacing.lg }}>
              <Text variant="body" style={{ color: colors.accentText, fontFamily: fonts.semibold }}>{s.lock.forgot}</Text>
            </Pressable>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
