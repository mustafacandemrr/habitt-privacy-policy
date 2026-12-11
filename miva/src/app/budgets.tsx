import { Lightbulb, Pencil } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AmountInput } from '../components/AmountInput';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { CategoryProgress } from '../components/CategoryProgress';
import { IconCircle } from '../components/IconCircle';
import { DonutChart } from '../components/DonutChart';
import { MonthStepper } from '../components/MonthStepper';
import { ScreenHeader } from '../components/ScreenHeader';
import { Sheet } from '../components/Sheet';
import { ErrorState, LoadingState } from '../components/States';
import { FitText, Text } from '../components/Text';
import { useFinance } from '../data/FinanceProvider';
import { budgetTip, budgetView } from '../data/summary';
import type { ExpenseCategory, FinanceData } from '../data/types';
import { fill, useI18n } from '../i18n';
import { amountToInput, formatMoney, formatPercent, parseAmount } from '../lib/format';
import { colors, fontSize, sizes, spacing } from '../theme/tokens';

/** Monthly Budget — reference: latest/tr-finance-collage.png "Aylık Bütçe". Opened from the Home "Budgets" action. */
export default function Budgets() {
  const { s } = useI18n();
  const { state, retry } = useFinance();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
      <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.sm }}>
        <ScreenHeader title={s.budgets.title} />
      </View>
      {state.status === 'loading' ? <LoadingState /> : null}
      {state.status === 'error' ? (
        <View style={{ padding: spacing.lg }}>
          <Card>
            <ErrorState title={s.home.loadError} onRetry={retry} />
          </Card>
        </View>
      ) : null}
      {state.status === 'ready' ? <Ready data={state.data} /> : null}
    </SafeAreaView>
  );
}

/** What the edit sheet is changing: the monthly total or one category limit. */
type Editing = { target: 'total' } | { target: ExpenseCategory };

function Ready({ data }: { data: FinanceData }) {
  const { s, locale } = useI18n();
  const { updateBudget } = useFinance();
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [editing, setEditing] = useState<Editing | null>(null);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const currency = data.budget.currency;
  const bv = useMemo(() => budgetView(data, month), [data, month]);
  const m = (v: number) => formatMoney(v, currency, locale);
  const over = bv.remainingMinor < 0;
  const tip = budgetTip(bv, month);

  const open = (e: Editing) => {
    const current = e.target === 'total' ? data.budget.monthlyMinor : data.budget.categoryLimits?.[e.target];
    setDraft(current ? amountToInput(current, locale) : '');
    setError('');
    setEditing(e);
  };

  const save = () => {
    if (!editing) return;
    const minor = parseAmount(draft, locale);
    if (!minor || minor <= 0) return setError(s.budgets.budgetRequired);
    if (minor > 99_999_999_999) return setError(s.txn.amountTooLarge);
    if (editing.target === 'total') updateBudget({ monthlyMinor: minor });
    else updateBudget({ categoryLimits: { ...data.budget.categoryLimits, [editing.target]: minor } });
    setEditing(null);
  };

  const removeLimit = () => {
    if (!editing || editing.target === 'total') return;
    const next = { ...data.budget.categoryLimits };
    delete next[editing.target];
    updateBudget({ categoryLimits: next });
    setEditing(null);
  };

  const legend: { label: string; value: string; color: string; onPress?: () => void }[] = [
    { label: s.budgets.totalBudget, value: m(bv.budgetMinor), color: colors.progressTrack, onPress: () => open({ target: 'total' }) },
    { label: s.budgets.remaining, value: formatMoney(bv.remainingMinor, currency, locale, { signed: over }), color: over ? colors.error : colors.tone.green.fg },
    { label: s.budgets.usage, value: bv.usage == null ? '–' : formatPercent(bv.usage, locale), color: colors.progressFill },
  ];

  return (
    <ScrollView contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.md }}>
      <MonthStepper month={month} onChange={setMonth} />

      <Card style={{ padding: spacing.lg, gap: spacing.md }}>
        {/* Wraps the legend under the donut when the card is too narrow (small phones, large text). */}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: spacing.lg }}>
          <DonutChart
            size={136}
            stroke={18}
            label={`${s.budgets.spent} ${m(bv.spentMinor)}, ${legend.map((l) => `${l.label} ${l.value}`).join(', ')}`}
            segments={over ? [{ value: 1, color: colors.error }] : [{ value: bv.spentMinor, color: colors.progressFill }, { value: Math.max(0, bv.remainingMinor), color: colors.tone.green.bg }]}
            centerTop={m(bv.spentMinor)}
            centerBottom={s.budgets.spent}
          />
          <View style={{ flexGrow: 1, flexBasis: 150, gap: spacing.md }}>
            {legend.map((l) => {
              const row = (
                <View style={{ flexDirection: 'row', gap: spacing.sm }}>
                  <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: l.color, marginTop: 6 }} />
                  <View style={{ flex: 1 }}>
                    <Text variant="caption">{l.label}</Text>
                    <FitText variant="bodyStrong" max={fontSize.body}>{l.value}</FitText>
                  </View>
                  {l.onPress ? <Pencil size={16} strokeWidth={sizes.iconStroke} color={colors.accentText} /> : null}
                </View>
              );
              return l.onPress ? (
                <Pressable key={l.label} onPress={l.onPress} accessibilityRole="button" accessibilityLabel={`${s.budgets.editBudget}: ${l.value}`} style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1, minHeight: sizes.minTouch - 8, justifyContent: 'center' })}>
                  {row}
                </Pressable>
              ) : (
                <View key={l.label} accessible accessibilityLabel={`${l.label} ${l.value}`}>{row}</View>
              );
            })}
          </View>
        </View>
        {over ? <Text variant="captionStrong" numeric style={{ color: colors.error, textAlign: 'center' }}>{fill(s.budgets.overBy, { over: m(-bv.remainingMinor) })}</Text> : null}
      </Card>

      <View style={{ gap: spacing.xs, paddingHorizontal: spacing.xs, marginTop: spacing.xs }}>
        <Text variant="title" accessibilityRole="header">{s.budgets.categoryBudgets}</Text>
        <Text variant="caption">{s.budgets.limitsNote}</Text>
      </View>
      <Card style={{ padding: spacing.md, gap: spacing.sm }}>
        {bv.rows.map((r) => (
          <CategoryProgress
            key={r.category}
            category={r.category}
            ratio={r.ratio}
            caption={r.limitMinor ? fill(s.budgets.spentOfLimit, { spent: m(r.spentMinor), limit: m(r.limitMinor) }) : fill(s.budgets.spentNoLimit, { spent: m(r.spentMinor) })}
            onPress={() => open({ target: r.category })}
          />
        ))}
      </Card>

      {tip ? (
        <Card accessible style={{ padding: spacing.lg, flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
          <IconCircle icon={Lightbulb} tone="yellow" size={44} iconSize={22} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text variant="bodyStrong">{s.statsx.budgetTip}</Text>
            <Text variant="body" numeric style={{ color: colors.text }}>
              {tip.type === 'over'
                ? fill(s.statsx.tipOver, { category: s.categories[tip.category], over: m(tip.overMinor) })
                : fill(s.statsx.tipNear, { category: s.categories[tip.category], perDay: m(tip.perDayMinor) })}
            </Text>
          </View>
        </Card>
      ) : null}

      <Sheet
        visible={editing != null}
        onClose={() => setEditing(null)}
        title={editing == null ? '' : editing.target === 'total' ? s.budgets.monthlyBudget : fill(s.budgets.limitFor, { category: s.categories[editing.target] })}
      >
        <View style={{ gap: spacing.md }}>
          <AmountInput value={draft} onChange={(v) => { setDraft(v); setError(''); }} currency={currency} error={error || undefined} label={s.txn.amount} />
          <Button label={s.budgets.save} onPress={save} />
          {editing && editing.target !== 'total' && data.budget.categoryLimits?.[editing.target] ? (
            <Button variant="secondary" label={s.budgets.removeLimit} onPress={removeLimit} />
          ) : null}
        </View>
      </Sheet>
    </ScrollView>
  );
}
