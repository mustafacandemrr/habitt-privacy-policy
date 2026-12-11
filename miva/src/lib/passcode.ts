import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

/**
 * App passcode (4 digits). Only a salted SHA-256 hash is stored, in the phone's secure storage
 * (iOS Keychain / Android Keystore). The web test build has no secure storage and uses AsyncStorage.
 * The passcode locks the app screen; it does not encrypt the finance data itself.
 */
export const PASSCODE_LENGTH = 4;
export const MAX_TRIES = 5;
export const LOCKOUT_MS = 30_000;
/** Coming back from the background after this long asks for the passcode again. */
export const RELOCK_AFTER_MS = 30_000;

const KEY = 'miva.passcode';
const TRIES_KEY = 'miva.passcode.tries';

export const store = {
  get: (k: string) => (Platform.OS === 'web' ? AsyncStorage.getItem(k) : SecureStore.getItemAsync(k)),
  set: (k: string, v: string) => (Platform.OS === 'web' ? AsyncStorage.setItem(k, v) : SecureStore.setItemAsync(k, v)),
  del: (k: string) => (Platform.OS === 'web' ? AsyncStorage.removeItem(k) : SecureStore.deleteItemAsync(k)),
};

type Stored = { salt: string; hash: string };
const hash = (salt: string, pin: string) => Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `${salt}:${pin}`);

export async function hasPasscode() {
  return !!(await store.get(KEY));
}

export async function savePasscode(pin: string) {
  const salt = Crypto.randomUUID();
  const value: Stored = { salt, hash: await hash(salt, pin) };
  await store.set(KEY, JSON.stringify(value));
  await store.del(TRIES_KEY);
}

export async function removePasscode() {
  await store.del(KEY);
  await store.del(TRIES_KEY);
  // Biometric unlock only makes sense on top of a passcode.
  await store.del(BIOMETRIC_KEY);
}

export const BIOMETRIC_KEY = 'miva.biometric';

export async function checkPasscode(pin: string) {
  const raw = await store.get(KEY);
  if (!raw) return false;
  const { salt, hash: expected } = JSON.parse(raw) as Stored;
  return (await hash(salt, pin)) === expected;
}

/** Wrong tries survive an app restart, so closing the app does not reset the lockout. */
export type Tries = { failed: number; lockedUntil: number };
export async function readTries(): Promise<Tries> {
  const raw = await store.get(TRIES_KEY);
  return raw ? (JSON.parse(raw) as Tries) : { failed: 0, lockedUntil: 0 };
}
export async function writeTries(t: Tries) {
  await store.set(TRIES_KEY, JSON.stringify(t));
}
