/** Checks that every language has the same keys, array lengths and {placeholders} as English. */
import { en, tr } from '../src/i18n/strings';
import { es } from '../src/i18n/es';
import { pt } from '../src/i18n/pt';
import { fr } from '../src/i18n/fr';
import { de } from '../src/i18n/de';

const ph = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join(',');
let errors = 0;
function walk(a: unknown, b: unknown, path: string, lang: string) {
  if (typeof a === 'string') {
    if (typeof b !== 'string') return void (errors++, console.log(`${lang} ${path}: missing`));
    if (ph(a) !== ph(b)) (errors++, console.log(`${lang} ${path}: placeholders ${ph(a)} vs ${ph(b)}`));
    if (a.includes('\n') !== b.includes('\n')) (errors++, console.log(`${lang} ${path}: line break differs`));
    if (!b.trim()) (errors++, console.log(`${lang} ${path}: empty`));
    return;
  }
  if (Array.isArray(a)) {
    if (!Array.isArray(b) || a.length !== b.length) return void (errors++, console.log(`${lang} ${path}: array length`));
    a.forEach((x, i) => walk(x, b[i], `${path}[${i}]`, lang));
    return;
  }
  const ao = a as Record<string, unknown>, bo = (b ?? {}) as Record<string, unknown>;
  for (const k of Object.keys(ao)) walk(ao[k], bo[k], path ? `${path}.${k}` : k, lang);
  for (const k of Object.keys(bo)) if (!(k in ao)) (errors++, console.log(`${lang} ${path}.${k}: extra key`));
}
for (const [lang, s] of Object.entries({ tr, es, pt, fr, de })) walk(en, s, '', lang);
console.log(errors ? `${errors} problem(s)` : 'i18n: all languages match English keys and placeholders');
process.exit(errors ? 1 : 0);
