import { router } from 'expo-router';
import { PiggyBank, Sprout, TrendingDown, TrendingUp } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppHeader } from '../../components/AppHeader';
import { useTabBarSpace } from '../../components/BottomTabs';
import { Card } from '../../components/Card';
import { CategoryDonut } from '../../components/CategoryDonut';
import { IconCircle } from '../../components/IconCircle';
import { PeriodPicker } from '../../components/PeriodPicker';
import { ScreenIntro } from '../../components/ScreenIntro';
import { StatTile } from '../../components/StatTile';
import { EmptyState, ErrorState, LoadingState } from '../../components/States';
import { Text } from '../../components/Text';
import { useFinance } from '../../data/FinanceProvider';
import { periodStats, type Period } from '../../data/summary';
import { fill, useI18n } from '../../i18n';
import { formatMoney } from '../../lib/format';
import { colors, fontSize, spacing } from '../../theme/tokens';

/** Stats — reference: latest/stats-dashboard.png (first phone). Real data only (Anti-Slop: no fake charts). */
export default function StatsScreen() {
  const { s, locale } = useI18n();
  const { state, retry } = useFinance();
  const bottom = useTabBarSpace();
  const [period, setPeriod] = useState<Period>('thisMonth');
  const data = state.status === 'ready' ? state.data : null;
  const currency = data?.budget.currency ?? 'USD';
  const st = useMemo(() => (data ? periodStats(data.transactions, currency, period) : null), [data, currency, period]);
  const m = (v: number, signed = false) => formatMoney(v, currency, locale, { signed });
  const rate = st?.savingsRate;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: bottom, gap: spacing.md }}>
        <AppHeader onBellPress={() => router.push('/notifications')} />
        <ScreenIntro title={s.stats.title} subtitle={s.stats.subtitle} mascot="chart" />
        <PeriodPicker value={period} onChange={setPeriod} />

        {state.status === 'loading' ? <LoadingState /> : null}
        {state.status === 'error' ? (
          <Card>
            <ErrorState title={s.home.loadError} onRetry={retry} />
          </Card>
        ) : null}

        {st ? (
          <>
            <View style={{ flexDirection: 'row', gap: spacing.sm }}>
              <StatTile surface icon={TrendingUp} tone="green" label={s.stats.income} value={m(st.incomeMinor)} />
              <StatTile surface icon={TrendingDown} tone="pink" label={s.stats.expenses} value={m(st.expenseMinor)} />
              <StatTile surface icon={PiggyBank} tone="violet" label={s.stats.saved} value={m(st.savedMinor, st.savedMinor < 0)} valueColor={st.savedMinor < 0 ? colors.error : undefined} />
            </View>

            <Card style={{ padding: spacing.lg, gap: spacing.md }}>
              <Text variant="title" accessibilityRole="header">{s.stats.spendingBreakdown}</Text>
              {st.breakdown.length ? (
                <CategoryDonut breakdown={st.breakdown} totalMinor={st.expenseMinor} totalLabel={s.stats.totalExpenses} currency={currency} />
              ) : (
                <EmptyState title={s.stats.noSpending} message="" />
              )}
            </Card>

            <Card style={{ padding: spacing.lg, flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
              <IconCircle icon={Sprout} tone="green" size={52} iconSize={26} />
              <View style={{ flex: 1, gap: 2 }} accessible accessibilityLabel={`${s.stats.savingsRate} ${rate == null ? '' : new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 1 }).format(rate)}`}>
                <Text variant="bodyStrong">{s.stats.savingsRate}</Text>
                {rate != null ? (
                  <Text variant="heading" numeric style={{ fontSize: fontSize.statValue + 2, lineHeight: 30, color: rate < 0 ? colors.error : colors.text }}>
                    {new Intl.NumberFormat(locale, { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(rate)}
                  </Text>
                ) : null}
                <Text variant="caption">
                  {rate == null
                    ? s.stats.noIncome
                    : st.savedMinor < 0
                      ? fill(s.stats.overspent, { over: m(-st.savedMinor) })
                      : fill(s.stats.savedOf, { saved: m(st.savedMinor), income: m(st.incomeMinor) })}
                </Text>
              </View>
            </Card>
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}
