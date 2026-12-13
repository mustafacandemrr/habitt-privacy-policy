import type { Strings } from '../i18n/strings';

const cache = new Map<string, Intl.NumberFormat>();
function money(locale: string, currency: string) {
  const k = `${locale}|${currency}`;
  let f = cache.get(k);
  if (!f) {
    f = new Intl.NumberFormat(locale, { style: 'currency', currency });
    cache.set(k, f);
  }
  return f;
}

export function formatMoney(minor: number, currency: string, locale: string, opts: { signed?: boolean } = {}) {
  const text = money(locale, currency).format(Math.abs(minor) / 100);
  if (!opts.signed || minor === 0) return text;
  return (minor < 0 ? '-' : '+') + text;
}

/** Whole units for compact tiles: "$3,850" / "₺3.850". */
export function formatMoneyShort(minor: number, currency: string, locale: string) {
  return new Intl.NumberFormat(locale, { style: 'currency', currency, maximumFractionDigits: 0, minimumFractionDigits: 0 }).format(minor / 100);
}

/** Symbol and whether it comes before the number, e.g. "$" before, "₺" before in tr-TR. */
export function currencyAffix(currency: string, locale: string) {
  const parts = money(locale, currency).formatToParts(1);
  const i = parts.findIndex((p) => p.type === 'currency');
  const n = parts.findIndex((p) => p.type === 'integer');
  return { symbol: parts[i]?.value ?? currency, before: i < n };
}

export function decimalSeparator(locale: string) {
  return new Intl.NumberFormat(locale).formatToParts(1.5).find((p) => p.type === 'decimal')?.value ?? '.';
}

export function formatPercent(ratio: number, locale: string) {
  return new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 0 }).format(ratio);
}

export function startOfDay(d: Date) {
  const c = new Date(d);
  c.setHours(0, 0, 0, 0);
  return c;
}

export function dayDiff(a: Date, b: Date) {
  return Math.round((startOfDay(a).getTime() - startOfDay(b).getTime()) / 86400000);
}

export function formatTime(iso: string, locale: string) {
  return new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit' }).format(new Date(iso));
}

/** "Today, 10:24 AM" / "Bugün, 10:24" / "Dec 3, 10:24 AM" */
export function formatTxnDate(iso: string, locale: string, s: Strings, now = new Date()) {
  const d = new Date(iso);
  const days = dayDiff(now, d);
  const time = formatTime(iso, locale);
  if (days === 0) return `${s.date.today}, ${time}`;
  if (days === 1) return `${s.date.yesterday}, ${time}`;
  return `${new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric' }).format(d)}, ${time}`;
}

/** "9 Ara 2026, Çar" / "Dec 9, 2026, Wed" */
export function formatDayHeader(d: Date, locale: string) {
  const date = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric' }).format(d);
  const wd = new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(d);
  return `${date}, ${wd}`;
}

/** "9 Ara 2026, Çar – 12:10" / "Dec 9, 2026, Wed – 12:10 PM" (Transaction Details reference). */
export function formatDateTime(iso: string, locale: string) {
  return `${formatDayHeader(new Date(iso), locale)} – ${formatTime(iso, locale)}`;
}

export function formatMonth(d: Date, locale: string) {
  const t = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(d);
  return t.charAt(0).toLocaleUpperCase(locale) + t.slice(1);
}

export function greeting(s: Strings, now = new Date()) {
  const h = now.getHours();
  if (h < 12) return s.greeting.morning;
  if (h < 18) return s.greeting.afternoon;
  return s.greeting.evening;
}

/**
 * Parse user input like "1.234,56" (tr) or "1,234.56" (en) into minor units.
 * Returns null for empty/invalid input.
 */
export function parseAmount(text: string, locale: string): number | null {
  const dec = decimalSeparator(locale);
  const cleaned = text.replace(/\s/g, '');
  if (!cleaned) return null;
  const group = dec === ',' ? '.' : ',';
  const normalized = cleaned.split(group).join('').replace(dec, '.');
  if (!/^\d*(\.\d{0,2})?$/.test(normalized) || normalized === '.') return null;
  return Math.round(parseFloat(normalized) * 100);
}

/** Minor units back to an editable string in the locale's decimal style (no grouping). */
export function amountToInput(minor: number, locale: string) {
  const dec = decimalSeparator(locale);
  const v = (Math.abs(minor) / 100).toFixed(2).replace(/\.00$/, '');
  return v.replace('.', dec);
}

/** Signed relative change, "+8%" / "-12%" / "0%". */
export function formatChange(ratio: number, locale: string) {
  const text = new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 0 }).format(Math.abs(ratio));
  return ratio > 0 ? `+${text}` : ratio < 0 ? `-${text}` : text;
}

/** Savings-rate style percentage with one decimal, "12.0%". */
export function formatRate(ratio: number, locale: string) {
  return new Intl.NumberFormat(locale, { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(ratio);
}

/** Signed number with one decimal for percentage points, "+3.5". */
export function formatPoints(points: number, locale: string) {
  const text = new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(Math.abs(points));
  return points > 0 ? `+${text}` : points < 0 ? `-${text}` : text;
}

/** "8:00 PM" / "20:00" for a whole hour in the user's locale. */
export function formatHour(hour: number, locale: string) {
  return new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit' }).format(new Date(2026, 0, 1, hour, 0));
}
