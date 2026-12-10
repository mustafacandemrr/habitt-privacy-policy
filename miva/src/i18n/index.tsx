import { getLocales } from 'expo-localization';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { en, tr, type Strings } from './strings';

export type Lang = 'en' | 'tr';

const LANG_KEY = 'miva.lang';

function urlLang(): Lang | null {
  if (typeof window !== 'undefined' && window.location?.search) {
    const q = new URLSearchParams(window.location.search).get('lang');
    if (q === 'tr' || q === 'en') return q;
  }
  return null;
}

function initialLang(): Lang {
  const q = urlLang();
  if (q) return q;
  const code = getLocales()[0]?.languageCode;
  return code === 'tr' ? 'tr' : 'en';
}

type Ctx = { lang: Lang; locale: string; s: Strings; setLang: (l: Lang) => void };
const I18nCtx = createContext<Ctx | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initialLang);
  // A language picked in Preferences is remembered; otherwise the device language is used.
  useEffect(() => {
    if (urlLang()) return;
    AsyncStorage.getItem(LANG_KEY)
      .then((v) => (v === 'tr' || v === 'en') && setLangState(v))
      .catch(() => {});
  }, []);
  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    AsyncStorage.setItem(LANG_KEY, l).catch(() => {});
  }, []);
  const value = useMemo<Ctx>(() => ({ lang, locale: lang === 'tr' ? 'tr-TR' : 'en-US', s: lang === 'tr' ? tr : en, setLang }), [lang, setLang]);
  return <I18nCtx.Provider value={value}>{children}</I18nCtx.Provider>;
}

export function useI18n() {
  const v = useContext(I18nCtx);
  if (!v) throw new Error('useI18n must be used inside I18nProvider');
  return v;
}

/** Replace {name} placeholders. */
export function fill(template: string, values: Record<string, string>) {
  return template.replace(/\{(\w+)\}/g, (_, k) => values[k] ?? '');
}
