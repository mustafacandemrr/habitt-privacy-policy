import { router } from 'expo-router';
import { ArrowDownToLine, ArrowUp, Check, Filter } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { categoryVisual, toneChart } from '../components/categories';
import { DonutChart } from '../components/DonutChart';
import { MonthStepper } from '../components/MonthStepper';
import { ScreenHeader } from '../components/ScreenHeader';
import { SegmentedControl } from '../components/SegmentedControl';
import { Sheet } from '../components/Sheet';
import { StatTile } from '../components/StatTile';
import { EmptyState, ErrorState, LoadingState } from '../components/States';
import { Text } from '../components/Text';
import { TransactionRow } from '../components/TransactionRow';
import { useFinance } from '../data/FinanceProvider';
import { monthView } from '../data/summary';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, type CategoryId } from '../data/types';
import { useI18n } from '../i18n';
import { formatDayHeader, formatMoney, formatPercent } from '../lib/format';
import { colors, radius, sizes, spacing } from '../theme/tokens';

type KindFilter = 'all' | 'expense' | 'income';

/** Reference: latest/tr-finance-screens.png "Harcama Geçmişi" (EN wording: cat-finance-screenshots "Transaction History"). */
export default function TransactionHistory() {
  const { s, locale } = useI18n();
  const { state, retry } = useFinance();
  const [kind, setKind] = useState<KindFilter>('all');
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [cats, setCats] = useState<Set<string>>(new Set());
  const [draft, setDraft] = useState<Set<string>>(new Set());
  const [filterOpen, setFilterOpen] = useState(false);

  const data = state.status === 'ready' ? state.data : null;
  const currency = data?.budget.currency ?? 'USD';
  const view = useMemo(() => (data ? monthView(data.transactions, currency, month, kind, cats) : null), [data, currency, month, kind, cats]);
  const m = (v: number, signedOut = false) => formatMoney(v, currency, locale, { signed: signedOut });

  const filterCats: CategoryId[] = kind === 'income' ? INCOME_CATEGORIES : kind === 'expense' ? EXPENSE_CATEGORIES : [...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
      <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.sm }}>
        <ScreenHeader
          title={s.history.title}
          right={{
            icon: Filter,
            label: s.history.filter,
            badge: cats.size > 0,
            onPress: () => {
              setDraft(new Set(cats));
              setFilterOpen(true);
            },
          }}
        />
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.md }}>
        <SegmentedControl
          label={s.history.title}
          value={kind}
          onChange={(k) => {
            setKind(k);
            setCats(new Set());
          }}
          segments={[
            { value: 'all', label: s.history.all, tone: 'pink' },
            { value: 'expense', label: s.history.expenses, tone: 'pink' },
            { value: 'income', label: s.history.incomes, tone: 'pink' },
          ]}
        />
        <MonthStepper month={month} onChange={setMonth} />

        {state.status === 'loading' ? <LoadingState /> : null}
        {state.status === 'error' ? (
          <Card>
            <ErrorState title={s.home.loadError} onRetry={retry} />
          </Card>
        ) : null}

        {view ? (
          <>
            <View style={{ flexDirection: 'row', gap: spacing.md }}>
              <StatTile icon={ArrowDownToLine} tone="green" label={s.history.totalIncome} value={m(view.incomeMinor)} />
              <StatTile icon={ArrowUp} tone="pink" label={s.history.totalExpense} value={m(view.expenseMinor)} />
            </View>

            {view.breakdown.length > 0 ? (
              <Card style={{ padding: spacing.lg, gap: spacing.md }}>
                <Text variant="title" accessibilityRole="header">{kind === 'income' ? s.history.incomeBreakdown : s.history.spendingBreakdown}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
                  <DonutChart
                    label={view.breakdown.map((b) => `${s.categories[b.category]} ${formatPercent(b.ratio, locale)}`).join(', ')}
                    segments={view.breakdown.map((b) => ({ value: b.minor, color: toneChart[categoryVisual[b.category].tone] }))}
                    centerTop={m(kind === 'income' ? view.incomeMinor : view.expenseMinor)}
                    centerBottom={kind === 'income' ? s.history.totalIncome : s.history.totalExpense}
                  />
                  <View style={{ flex: 1, gap: spacing.sm }}>
                    {view.breakdown.slice(0, 6).map((b) => {
                      const V = categoryVisual[b.category];
                      return (
                        <View key={b.category} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                          <V.icon size={18} strokeWidth={sizes.iconStroke} color={colors.tone[V.tone].fg} />
                          <Text variant="body" style={{ flex: 1, color: colors.text, fontSize: 14 }} numberOfLines={1}>{s.categories[b.category]}</Text>
                          <Text variant="body" numeric style={{ fontSize: 14 }}>{formatPercent(b.ratio, locale)}</Text>
                        </View>
                      );
                    })}
                  </View>
                </View>
              </Card>
            ) : null}

            <Text variant="title" accessibilityRole="header" style={{ marginTop: spacing.xs, paddingHorizontal: spacing.xs }}>{s.history.transactions}</Text>
            {view.days.length === 0 ? (
              <Card>
                <EmptyState title={cats.size ? s.history.noMatch : s.history.emptyTitle} message={cats.size ? '' : s.history.emptyBody} />
              </Card>
            ) : (
              view.days.map((day) => (
                <Card key={day.key} style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.xs }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingBottom: spacing.xs }}>
                    <Text variant="bodyStrong">{formatDayHeader(day.date, locale)}</Text>
                    <Text variant="bodyStrong" numeric style={{ color: day.netMinor >= 0 ? colors.positive : colors.accentText }}>{m(day.netMinor, true)}</Text>
                  </View>
                  {day.items.map((t, i) => (
                    <TransactionRow key={t.id} txn={t} variant="history" showDivider={i < day.items.length - 1} onPress={() => router.push({ pathname: '/transaction/[id]', params: { id: t.id } })} />
                  ))}
                </Card>
              ))
            )}
          </>
        ) : null}
      </ScrollView>

      <Sheet visible={filterOpen} onClose={() => setFilterOpen(false)} title={s.history.filterTitle}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.lg }}>
          {filterCats.map((c) => {
            const on = draft.has(c);
            const V = categoryVisual[c];
            return (
              <Pressable
                key={c}
                onPress={() => {
                  const n = new Set(draft);
                  if (on) n.delete(c);
                  else n.add(c);
                  setDraft(n);
                }}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                accessibilityLabel={s.categories[c]}
                style={{ minHeight: sizes.minTouch - 4, flexDirection: 'row', alignItems: 'center', gap: spacing.xs + 2, paddingHorizontal: spacing.md, borderRadius: radius.pill, borderWidth: 1.5, borderColor: on ? colors.accent : colors.surfaceBorder, backgroundColor: on ? colors.tone.pink.bg : colors.surface }}
              >
                {on ? <Check size={14} strokeWidth={3} color={colors.accentText} /> : <V.icon size={14} strokeWidth={sizes.iconStroke} color={colors.tone[V.tone].fg} />}
                <Text variant="caption" style={{ color: colors.text }}>{s.categories[c]}</Text>
              </Pressable>
            );
          })}
        </View>
        <View style={{ flexDirection: 'row', gap: spacing.md }}>
          <View style={{ flex: 1 }}>
            <Button variant="secondary" label={s.common.clear} onPress={() => setDraft(new Set())} />
          </View>
          <View style={{ flex: 1 }}>
            <Button
              label={s.common.apply}
              onPress={() => {
                setCats(draft);
                setFilterOpen(false);
              }}
            />
          </View>
        </View>
      </Sheet>
    </SafeAreaView>
  );
}
