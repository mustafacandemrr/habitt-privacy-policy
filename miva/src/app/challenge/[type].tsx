import { useLocalSearchParams } from 'expo-router';
import { Check, CircleCheck, ListChecks } from '../../components/icons';
import { useState } from 'react';
import { View } from 'react-native';
import { AmountChips } from '../../components/AmountChips';
import { AmountInput } from '../../components/AmountInput';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { challengeVisual } from '../../components/challengeVisual';
import { DetailScreen } from '../../components/DetailScreen';
import { IconCircle } from '../../components/IconCircle';
import { ProgressBar } from '../../components/ProgressBar';
import { Sheet } from '../../components/Sheet';
import { EmptyState } from '../../components/States';
import { FitText, Text } from '../../components/Text';
import { challengeDef, challengeView, dayKey, isChallengeType, latestRun } from '../../data/challenges';
import { useFinance } from '../../data/FinanceProvider';
import type { ChallengeRun, ChallengeType, FinanceData } from '../../data/types';
import { fill, useI18n } from '../../i18n';
import { challengeText } from '../../lib/challengeText';
import { amountToInput, formatMoney, formatPercent, parseAmount } from '../../lib/format';
import { colors, fontSize, sizes, spacing } from '../../theme/tokens';

/** Challenge detail — reference: latest/savings-screen-collage.png "30 Day Savings Challenge"; completed state from savings-kawaii-mockup "30-Day Savings". */
export default function ChallengeDetail() {
  const { type } = useLocalSearchParams<{ type: string }>();
  const { s } = useI18n();
  return (
    <DetailScreen title={isChallengeType(type) ? '' : s.challenge.title}>
      {(data) => (isChallengeType(type) ? <Body data={data} type={type} /> : <Card><EmptyState title={s.challenge.notFound} message="" /></Card>)}
    </DetailScreen>
  );
}

function Body({ data, type }: { data: FinanceData; type: ChallengeType }) {
  const { s, locale, weekStart } = useI18n();
  const { startChallenge, challengeCheckIn, stopChallenge } = useFinance();
  const [adding, setAdding] = useState(false);
  const [amount, setAmount] = useState('');
  const [error, setError] = useState('');
  const currency = data.budget.currency;
  const def = challengeDef(type);
  const run = latestRun(data.challenges ?? [], type);
  const v = challengeView(run, def, currency);
  const t = challengeText(type, s, currency, locale);
  const vis = challengeVisual[type];
  const m = (x: number) => formatMoney(x, currency, locale);
  const minor = parseAmount(amount, locale);
  const c = s.challenge;

  const add = () => {
    if (!run) return;
    if (!minor || minor <= 0) return setError(s.txn.amountRequired);
    if (minor > 99_999_999_999) return setError(s.txn.amountTooLarge);
    challengeCheckIn(run.id, minor);
    setAdding(false);
    setAmount('');
  };

  const progressText =
    def.mode === 'daily' && !v.perDayMinor
      ? fill(c.daysDone, { done: String(v.done), days: String(def.days) })
      : `${m(v.savedMinor)} / ${m(v.targetMinor)}`;

  return (
    <>
      <View style={{ alignItems: 'center', gap: spacing.sm }}>
        <IconCircle icon={vis.icon} tone={vis.tone} size={84} iconSize={40} />
        <Text variant="heading" accessibilityRole="header" style={{ textAlign: 'center' }}>{t.name}</Text>
        <Text variant="body" style={{ textAlign: 'center', color: colors.text }}>{t.about}</Text>
      </View>

      {run && v.status === 'completed' ? (
        <Card style={{ padding: spacing.lg, alignItems: 'center', gap: spacing.sm }}>
          <CircleCheck size={56} strokeWidth={1.8} color={colors.accent} />
          <Text variant="title" style={{ color: colors.accentText, fontSize: fontSize.title + 2 }}>{c.completedTitle}</Text>
          <Text variant="body" numeric style={{ color: colors.text, textAlign: 'center' }}>{v.savedMinor > 0 ? fill(c.youSaved, { amount: m(v.savedMinor) }) : c.noSpendDone}</Text>
          <Text variant="caption">{fill(c.completedOn, { date: new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(new Date(run.completedAt!)) })}</Text>
        </Card>
      ) : null}

      {run && v.status === 'active' ? (
        <Card style={{ padding: spacing.lg, gap: spacing.sm }}>
          <Text variant="title">{def.mode === 'weekly' ? fill(c.weekOf, { week: String(v.week) }) : fill(c.dayOf, { day: String(v.day), days: String(def.days) })}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
            <View style={{ flex: 1 }}>
              <FitText variant="title" max={fontSize.title + 4}>{progressText}</FitText>
            </View>
            <Text variant="bodyStrong" numeric style={{ color: colors.accentText }}>{formatPercent(v.ratio, locale)}</Text>
          </View>
          <View style={{ flexDirection: 'row' }}>
            <ProgressBar value={v.ratio} label={`${t.name}: ${formatPercent(v.ratio, locale)}`} />
          </View>
        </Card>
      ) : null}

      {run && v.status === 'active' && def.mode !== 'weekly' ? <Week run={run} weekStart={weekStart} locale={locale} title={c.thisWeek} /> : null}

      {run && v.status === 'ended' ? (
        <Card style={{ padding: spacing.lg }}>
          <Text variant="body" style={{ color: colors.text }}>{fill(c.endedBody, { date: new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(run.stoppedAt ? new Date(run.stoppedAt) : v.endsOn!) })}</Text>
        </Card>
      ) : null}

      <Card style={{ padding: spacing.lg, gap: spacing.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
          <ListChecks size={sizes.icon} strokeWidth={sizes.iconStroke} color={colors.accentText} />
          <Text variant="title" accessibilityRole="header">{c.rulesTitle}</Text>
        </View>
        {t.rules.map((r) => (
          <View key={r} style={{ flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' }}>
            <Check size={18} strokeWidth={2.5} color={colors.accent} style={{ marginTop: 2 }} />
            <Text variant="body" style={{ flex: 1, color: colors.text }}>{r}</Text>
          </View>
        ))}
        <Text variant="caption">{c.duration}: {def.mode === 'weekly' ? s.more.weeks52 : fill(c.days, { n: String(def.days) })}</Text>
      </Card>

      {!run || v.status !== 'active' ? (
        <Button label={run ? c.startAgain : c.start} onPress={() => startChallenge(type)} />
      ) : def.mode === 'weekly' ? (
        v.today ? (
          <Text variant="bodyStrong" accessibilityRole="alert" style={{ textAlign: 'center', color: colors.positive }}>{s.more.weekDone}</Text>
        ) : (
          <Button label={`${c.addWeek} (${m(v.perDayMinor)})`} onPress={() => challengeCheckIn(run.id, 0)} />
        )
      ) : def.mode === 'daily' ? (
        v.today ? (
          <Text variant="bodyStrong" accessibilityRole="alert" style={{ textAlign: 'center', color: colors.positive }}>{c.doneToday}</Text>
        ) : (
          <Button label={v.perDayMinor ? `${c.addToday} (${m(v.perDayMinor)})` : c.markToday} onPress={() => challengeCheckIn(run.id, 0)} />
        )
      ) : (
        <Button label={c.addAmount} onPress={() => { setAdding(true); setError(''); }} />
      )}
      {run && v.status === 'active' ? <Button variant="secondary" label={c.stop} onPress={() => stopChallenge(run.id)} /> : null}

      <Sheet visible={adding} onClose={() => setAdding(false)} title={c.addAmount}>
        <View style={{ gap: spacing.md }}>
          <AmountInput label={c.amount} value={amount} currency={currency} error={error || undefined} onChange={(x) => { setAmount(x); setError(''); }} />
          <AmountChips currency={currency} valueMinor={minor} onPick={(a) => { setAmount(amountToInput(a, locale)); setError(''); }} />
          <Button label={c.addAmount} onPress={add} />
        </View>
      </Sheet>
    </>
  );
}

/** Mon–Sun of the current week: filled check for days with a check-in, empty circle otherwise. */
function Week({ run, weekStart, locale, title }: { run: ChallengeRun; weekStart: number; locale: string; title: string }) {
  const now = new Date();
  const first = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() - weekStart + 7) % 7));
  const days = Array.from({ length: 7 }, (_, i) => new Date(first.getFullYear(), first.getMonth(), first.getDate() + i));
  const done = new Set(run.checkIns.map((c) => c.day));
  return (
    <Card style={{ padding: spacing.lg, gap: spacing.sm }}>
      <Text variant="title" accessibilityRole="header">{title}</Text>
      <View style={{ flexDirection: 'row' }}>
        {days.map((d) => {
          const key = dayKey(d);
          const ok = done.has(key);
          const future = d > now;
          return (
            <View key={key} style={{ flex: 1, alignItems: 'center', gap: spacing.xs }} accessible accessibilityLabel={`${d.toLocaleDateString(locale, { weekday: 'long' })}: ${ok ? '✓' : '–'}`}>
              <Text variant="caption" numberOfLines={1} style={{ fontSize: 12 }}>{d.toLocaleDateString(locale, { weekday: 'short' })}</Text>
              <View style={{ width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: ok ? colors.tone.green.bg : 'transparent', borderWidth: 1.5, borderColor: ok ? colors.tone.green.fg : future ? colors.divider : colors.progressTrack }}>
                {ok ? <Check size={16} strokeWidth={3} color={colors.tone.green.fg} /> : null}
              </View>
            </View>
          );
        })}
      </View>
    </Card>
  );
}
