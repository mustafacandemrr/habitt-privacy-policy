export const LOCALE = 'en-US';

const formatters = new Map<string, Intl.NumberFormat>();

export function formatMoney(minor: number, currency: string, opts: { signed?: boolean } = {}) {
  let f = formatters.get(currency);
  if (!f) {
    f = new Intl.NumberFormat(LOCALE, { style: 'currency', currency });
    formatters.set(currency, f);
  }
  const text = f.format(Math.abs(minor) / 100);
  if (!opts.signed || minor === 0) return text;
  return (minor < 0 ? '-' : '+') + text;
}

export function formatPercent(ratio: number) {
  return new Intl.NumberFormat(LOCALE, { style: 'percent', maximumFractionDigits: 0 }).format(ratio);
}

function startOfDay(d: Date) {
  const c = new Date(d);
  c.setHours(0, 0, 0, 0);
  return c;
}

export function formatTxnDate(iso: string, now = new Date()) {
  const d = new Date(iso);
  const days = Math.round((startOfDay(now).getTime() - startOfDay(d).getTime()) / 86400000);
  const time = new Intl.DateTimeFormat(LOCALE, { hour: 'numeric', minute: '2-digit' }).format(d);
  if (days === 0) return `Today, ${time}`;
  if (days === 1) return `Yesterday, ${time}`;
  const day = new Intl.DateTimeFormat(LOCALE, { month: 'short', day: 'numeric' }).format(d);
  return `${day}, ${time}`;
}

export function greeting(now = new Date()) {
  const h = now.getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}
