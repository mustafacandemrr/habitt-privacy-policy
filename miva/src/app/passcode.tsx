import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PinPad } from '../components/PinPad';
import { ScreenHeader } from '../components/ScreenHeader';
import { useI18n } from '../i18n';
import { PASSCODE_LENGTH } from '../lib/passcode';
import { useAppLock } from '../lock/AppLock';
import { colors, spacing } from '../theme/tokens';

type Mode = 'set' | 'change' | 'off';
type Step = 'current' | 'new' | 'confirm';

/**
 * Create, change or turn off the app passcode (Security). No reference image: built from the shared PinPad,
 * same as the lock screen. `?mode=set|change|off`.
 */
export default function PasscodeScreen() {
  const { mode: raw } = useLocalSearchParams<{ mode?: string }>();
  const mode: Mode = raw === 'change' || raw === 'off' ? raw : 'set';
  const { s } = useI18n();
  const { verify, turnOn, turnOff } = useAppLock();
  const [step, setStep] = useState<Step>(mode === 'set' ? 'new' : 'current');
  const [pin, setPin] = useState('');
  const [first, setFirst] = useState('');
  const [message, setMessage] = useState<string | undefined>();
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  // Set once the flow has finished: on a phone the screen stays mounted during the close animation, and without
  // this the effect ran a second time and went back twice, past Security to Profile (found on the emulator 2026-12-18).
  const done = useRef(false);

  useEffect(() => {
    if (pin.length !== PASSCODE_LENGTH || busy || done.current) return;
    setBusy(true);
    (async () => {
      try {
        if (step === 'current') {
          if (!(await verify(pin))) {
            setError(true);
            setMessage(s.lock.wrongCurrent);
          } else if (mode === 'off') {
            await turnOff();
            done.current = true;
            router.back();
            return;
          } else {
            setStep('new');
            setMessage(undefined);
          }
        } else if (step === 'new') {
          setFirst(pin);
          setStep('confirm');
          setMessage(undefined);
        } else if (pin === first) {
          await turnOn(pin);
          done.current = true;
          router.back();
          return;
        } else {
          setStep('new');
          setFirst('');
          setError(true);
          setMessage(s.lock.mismatch);
        }
        setPin('');
      } finally {
        if (!done.current) setBusy(false);
      }
    })();
  }, [pin, busy, step, mode, first, verify, turnOn, turnOff, s]);

  const copy = {
    current: { title: s.lock.currentTitle, body: s.lock.currentBody },
    new: { title: mode === 'change' ? s.lock.newTitle : s.lock.setTitle, body: s.lock.setBody },
    confirm: { title: s.lock.confirmTitle, body: s.lock.confirmBody },
  }[step];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top', 'bottom']}>
      <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.sm }}>
        <ScreenHeader title={s.screens.passcode} />
      </View>
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: spacing.lg }}>
        <PinPad
          title={copy.title}
          subtitle={copy.body}
          message={message}
          error={error}
          value={pin}
          disabled={busy}
          onChange={(v) => {
            setPin(v);
            if (v) setError(false);
          }}
        />
      </ScrollView>
    </SafeAreaView>
  );
}
