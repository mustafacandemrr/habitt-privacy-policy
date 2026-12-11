import { getLocales } from 'expo-localization';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { en, tr, type Strings } from './strings';
import { es } from './es';
import { pt } from './pt';
import { fr } from './fr';
import { de } from './de';

/**
 * Supported languages. `locale` drives number/date formatting, `currency` is only used to seed demo data
 * on first launch (amounts are never converted), `weekStart` is the first column of the calendar (0 = Sunday).
 */
export const LANGS = {
  en: { strings: en, locale: 'en-US', currency: 'USD', weekStart: 0 },
  tr: { strings: tr, locale: 'tr-TR', currency: 'TRY', weekStart: 1 },
  es: { strings: es, locale: 'es-ES', currency: 'EUR', weekStart: 1 },
  pt: { strings: pt, locale: 'pt-BR', currency: 'BRL', weekStart: 0 },
  fr: { strings: fr, locale: 'fr-FR', currency: 'EUR', weekStart: 1 },
  de: { strings: de, locale: 'de-DE', currency: 'EUR', weekStart: 1 },
} as const;

export type Lang = keyof typeof LANGS;
export const LANG_CODES = Object.keys(LANGS) as Lang[];
const isLang = (v: unknown): v is Lang => typeof v === 'string' && v in LANGS;

const LANG_KEY = 'miva.lang';

function urlLang(): Lang | null {
  if (typeof window !== 'undefined' && window.location?.search) {
    const q = new URLSearchParams(window.location.search).get('lang');
    if (isLang(q)) return q;
  }
  return null;
}

function initialLang(): Lang {
  const q = urlLang();
  if (q) return q;
  const code = getLocales()[0]?.languageCode;
  return isLang(code) ? code : 'en';
}

type Ctx = { lang: Lang; locale: string; weekStart: number; s: Strings; setLang: (l: Lang) => void };
const I18nCtx = createContext<Ctx | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initialLang);
  // A language picked in Preferences is remembered; otherwise the device language is used.
  useEffect(() => {
    if (urlLang()) return;
    AsyncStorage.getItem(LANG_KEY)
      .then((v) => isLang(v) && setLangState(v))
      .catch(() => {});
  }, []);
  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    AsyncStorage.setItem(LANG_KEY, l).catch(() => {});
  }, []);
  const value = useMemo<Ctx>(() => {
    const L = LANGS[lang];
    return { lang, locale: L.locale, weekStart: L.weekStart, s: L.strings, setLang };
  }, [lang, setLang]);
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
