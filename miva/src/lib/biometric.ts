import * as LocalAuthentication from 'expo-local-authentication';
import { Platform } from 'react-native';
import { BIOMETRIC_KEY, store } from './passcode';

/** What the phone offers. `kind` picks the wording: "Fingerprint" or "Face ID / face unlock". */
export type BiometricInfo = { hardware: boolean; enrolled: boolean; kind: 'fingerprint' | 'face' | 'other' };

export async function biometricInfo(): Promise<BiometricInfo> {
  if (Platform.OS === 'web') return { hardware: false, enrolled: false, kind: 'other' };
  try {
    const [hardware, enrolled, types] = await Promise.all([
      LocalAuthentication.hasHardwareAsync(),
      LocalAuthentication.isEnrolledAsync(),
      LocalAuthentication.supportedAuthenticationTypesAsync(),
    ]);
    const T = LocalAuthentication.AuthenticationType;
    const kind = types.includes(T.FINGERPRINT) ? 'fingerprint' : types.includes(T.FACIAL_RECOGNITION) ? 'face' : 'other';
    return { hardware, enrolled, kind };
  } catch {
    return { hardware: false, enrolled: false, kind: 'other' };
  }
}

export async function isBiometricOn() {
  return (await store.get(BIOMETRIC_KEY)) === '1';
}
export async function setBiometricOn(on: boolean) {
  if (on) await store.set(BIOMETRIC_KEY, '1');
  else await store.del(BIOMETRIC_KEY);
}

/**
 * Shows the system fingerprint / face prompt. The phone's own PIN is not offered as a fallback:
 * Miva's passcode is the fallback, on the lock screen underneath.
 */
export async function authenticate(promptMessage: string, cancelLabel: string) {
  try {
    const r = await LocalAuthentication.authenticateAsync({ promptMessage, cancelLabel, disableDeviceFallback: true });
    return r.success;
  } catch {
    return false;
  }
}
