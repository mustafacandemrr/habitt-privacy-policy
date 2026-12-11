import { router } from 'expo-router';
import { ArrowDownToLine, ArrowUp, PiggyBank } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AmountHero } from '../components/AmountHero';
import { BarChart } from '../components/BarChart';
import { Card } from '../components/Card';
import { CategoryProgress } from '../components/CategoryProgress';
import { ScreenHeader } from '../components/ScreenHeader';
import { SegmentedControl } from '../components/SegmentedControl';
import { StatTile } from '../components/StatTile';
import { EmptyState, ErrorState, LoadingState } from '../components/States';
import { Text } from '../components/Text';
import { useFinance } from '../data/FinanceProvider';
import { monthlyTrend, PERIODS, periodRange, periodStats, summarize } from '../data/summary';
import type { CategoryId, FinanceData } from '../data/types';
import { fill, useI18n } from '../i18n';
import { formatMoney, formatMoneyShort, formatPercent } from '../lib/format';
import { colors, spacing } from '../theme/tokens';

type Tab = 'overview' | 'income' | 'expense';

/**
 * Balance Detail — reference: latest/pastel-finance-dashboard.png (right phone); Income / Expense tabs
 * follow tr-finance-collage "Gelirler" and "Giderler". Opened from the Home balance card.
 */
export default function BalanceDetail() {
  const { s } = useI18n();
  const { state, retry } = useFinance();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
      <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.sm }}>
        <ScreenHeader title={s.balance.title} />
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

function Ready({ data }: { data: FinanceData }) {
  const { s, locale } = useI18n();
  const [tab, setTab] = useState<Tab>('overview');
  const [period, setPeriod] = useState<(typeof PERIODS)[number]>('thisMonth');
  const sum = summarize(data);
  const currency = sum.currency;
  const st = useMemo(() => periodStats(data.transactions, currency, period), [data, currency, period]);
  const trend = useMemo(() => monthlyTrend(data.transactions, currency, 'income', 6), [data, currency]);
  const m = (v: number, signed = false) => formatMoney(v, currency, locale, { signed });

  const openCategory = (category: CategoryId, kind: 'expense' | 'income') => {
    const from = periodRange(period).from;
    const month = period === 'lastMonth' ? `${from.getFullYear()}-${from.getMonth() + 1}` : undefined;
    router.push({ pathname: '/transactions', params: { kind, category, ...(month ? { month } : {}) } });
  };

  const list = (kind: 'expense' | 'income') => {
    const rows = kind === 'expense' ? st.breakdown : st.incomeBreakdown;
    if (!rows.length) return <EmptyState title={kind === 'expense' ? s.balance.noExpenses : s.balance.noIncome} message="" />;
    return (
      <View style={{ gap: spacing.sm }}>
        {rows.map((b) => (
          <CategoryProgress key={b.category} category={b.category} ratio={b.ratio} amount={m(b.minor)} onPress={() => openCategory(b.category, kind)} />
        ))}
      </View>
    );
  };

  return (
    <ScrollView contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.md }}>
      <AmountHero
        hideLabel
        label={s.home.availableBalance}
        amount={m(sum.availableMinor, sum.availableMinor < 0)}
        color={sum.availableMinor < 0 ? colors.error : undefined}
        caption={fill(s.home.ofBudget, { amount: m(sum.budgetMinor) })}
        ratio={sum.availableRatio}
        pct={formatPercent(sum.availableRatio, locale)}
      />

      <SegmentedControl
        label={s.balance.title}
        value={tab}
        onChange={setTab}
        segments={[
          { value: 'overview', label: s.balance.overview },
          { value: 'income', label: s.balance.income },
          { value: 'expense', label: s.balance.expense },
        ]}
      />

      {tab === 'overview' ? (
        <>
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <StatTile icon={ArrowDownToLine} tone="green" label={s.balance.income} value={m(st.incomeMinor)} />
            <StatTile icon={ArrowUp} tone="pink" label={s.balance.expense} value={m(st.expenseMinor)} />
            <StatTile icon={PiggyBank} tone="violet" label={s.balance.saved} value={m(st.savedMinor, st.savedMinor < 0)} />
          </View>
          <Card style={{ padding: spacing.lg, gap: spacing.md }}>
            <Text variant="title" accessibilityRole="header">{s.balance.categoryBreakdown}</Text>
            {list('expense')}
          </Card>
        </>
      ) : null}

      {tab === 'income' ? (
        <>
          <View style={{ flexDirection: 'row' }}>
            <StatTile icon={ArrowDownToLine} tone="green" label={`${s.balance.totalIncome} · ${s.periods[period]}`} value={m(st.incomeMinor)} />
          </View>
          <Card style={{ padding: spacing.lg, gap: spacing.md }}>{list('income')}</Card>
          <Card style={{ padding: spacing.lg, gap: spacing.md }}>
            <Text variant="title" accessibilityRole="header">{s.balance.incomeTrend}</Text>
            <BarChart
              tone="green"
              label={`${s.balance.incomeTrend}: ${trend.map((x) => `${x.month.toLocaleDateString(locale, { month: 'long' })} ${m(x.minor)}`).join(', ')}`}
              highlightLabel={formatMoneyShort(trend[trend.length - 1].minor, currency, locale)}
              bars={trend.map((x) => ({ key: x.month.toISOString(), label: x.month.toLocaleDateString(locale, { month: 'short' }), value: x.minor }))}
            />
          </Card>
        </>
      ) : null}

      {tab === 'expense' ? (
        <>
          <View style={{ flexDirection: 'row' }}>
            <StatTile icon={ArrowUp} tone="pink" label={`${s.balance.totalExpense} · ${s.periods[period]}`} value={m(st.expenseMinor)} />
          </View>
          <Card style={{ padding: spacing.lg, gap: spacing.md }}>{list('expense')}</Card>
        </>
      ) : null}

      <SegmentedControl
        compact
        label={s.balance.period}
        value={period}
        onChange={setPeriod}
        segments={PERIODS.map((p) => ({ value: p, label: s.periodsShort[p] }))}
      />
    </ScrollView>
  );
}
