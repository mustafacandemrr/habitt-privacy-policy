import { challengeDef, challengeUnit } from '../data/challenges';
import type { ChallengeType } from '../data/types';
import { fill } from '../i18n';
import type { Strings } from '../i18n/strings';
import { formatMoneyShort } from './format';

/** Name, one-liner, description and rules of a challenge with its amounts in the user's currency. */
export function challengeText(type: ChallengeType, s: Strings, currency: string, locale: string) {
  const def = challengeDef(type);
  const unit = challengeUnit(currency);
  const vals = {
    amount: formatMoneyShort((def.targetUnits ?? 0) * unit, currency, locale),
    perDay: formatMoneyShort((def.perDayUnits ?? 0) * unit, currency, locale),
    // 52-week steps: week 1, week 2 and week 52 amounts.
    unit: formatMoneyShort(Math.round((def.perDayUnits ?? 0) * unit), currency, locale),
    unit2: formatMoneyShort(Math.round((def.perDayUnits ?? 0) * unit) * 2, currency, locale),
    unit52: formatMoneyShort(Math.round((def.perDayUnits ?? 0) * unit) * 52, currency, locale),
  };
  if (def.targetUnits) vals.amount = formatMoneyShort(Math.round(def.targetUnits * unit), currency, locale);
  const c = s.challenge;
  return {
    name: fill(c.names[type], vals),
    short: fill(c.short[type], vals),
    about: fill(c.about[type], vals),
    rules: c.rules[type].map((r) => fill(r, vals)),
  };
}
