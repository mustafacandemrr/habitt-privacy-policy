import { router } from 'expo-router';
import { ArrowLeftRight, ChartColumn, ChartLine, ChevronRight, FileText, PiggyBank, Sprout, TrendingDown, TrendingUp, Wallet } from '../../components/icons';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppHeader } from '../../components/AppHeader';
import { useTabBarSpace } from '../../components/BottomTabs';
import { Card } from '../../components/Card';
import { CategoryDonut } from '../../components/CategoryDonut';
import { IconCircle } from '../../components/IconCircle';
import { MenuRow } from '../../components/MenuRow';
import { PeriodPicker } from '../../components/PeriodPicker';
import { ScreenIntro } from '../../components/ScreenIntro';
import { StatTile } from '../../components/StatTile';
import { EmptyState, ErrorState, LoadingState } from '../../components/States';
import { Text } from '../../components/Text';
import { useFinance } from '../../data/FinanceProvider';
import { usePlus } from '../../data/plus';
import { periodStats, type Period } from '../../data/summary';
import { fill, useI18n } from '../../i18n';
import { formatMoney } from '../../lib/format';
import { colors, fonts, fontSize, sizes, spacing } from '../../theme/tokens';

/** Stats — reference: latest/stats-dashboard.png (first phone). Real data only (Anti-Slop: no fake charts). */
export default function StatsScreen() {
  const { s, locale, weekStart } = useI18n();
  const { state, retry } = useFinance();
  const bottom = useTabBarSpace();
  const [period, setPeriod] = useState<Period>('thisMonth');
  const data = state.status === 'ready' ? state.data : null;
  const currency = data?.budget.currency ?? 'USD';
  const st = useMemo(() => (data ? periodStats(data.transactions, currency, period, new Date(), weekStart) : null), [data, currency, period, weekStart]);
  const m = (v: number, signed = false) => formatMoney(v, currency, locale, { signed });
  const rate = st?.savingsRate;
  // Detail screens open on the period chosen here.
  const go = (pathname: '/income-expenses' | '/categories' | '/savings-rate') => router.push({ pathname, params: { period } });
  const plus = usePlus();
  const plusOnly = new Set(['/comparisons', '/trends']);
  const reports = [
    { path: '/income-expenses', icon: ChartColumn, label: s.statsx.incomeVsExpenses },
    { path: '/comparisons', icon: ArrowLeftRight, label: s.statsx.comparisons },
    { path: '/budgets', icon: Wallet, label: s.statsx.budgetAnalysis },
    { path: '/report', icon: FileText, label: s.statsx.monthlyReport },
    { path: '/trends', icon: ChartLine, label: s.statsx.trends },
  ] as const;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: bottom, gap: spacing.md }}>
        <AppHeader onBellPress={() => router.push('/notifications')}>
          <ScreenIntro title={s.stats.title} subtitle={s.stats.subtitle} mascot="chart" />
        </AppHeader>
        <PeriodPicker value={period} onChange={setPeriod} />

        {state.status === 'loading' ? <LoadingState /> : null}
        {state.status === 'error' ? (
          <Card>
            <ErrorState title={s.home.loadError} onRetry={retry} />
          </Card>
        ) : null}

        {st ? (
          <>
            <Pressable
              onPress={() => go('/income-expenses')}
              accessibilityRole="button"
              accessibilityLabel={`${s.statsx.incomeVsExpenses}: ${s.stats.income} ${m(st.incomeMinor)}, ${s.stats.expenses} ${m(st.expenseMinor)}, ${s.stats.saved} ${m(st.savedMinor, st.savedMinor < 0)}`}
              style={({ pressed }) => ({ flexDirection: 'row', gap: spacing.sm, opacity: pressed ? 0.85 : 1 })}
            >
              <StatTile surface icon={TrendingUp} tone="green" label={s.stats.income} value={m(st.incomeMinor)} />
              <StatTile surface icon={TrendingDown} tone="pink" label={s.stats.expenses} value={m(st.expenseMinor)} />
              <StatTile surface icon={PiggyBank} tone="violet" label={s.stats.saved} value={m(st.savedMinor, st.savedMinor < 0)} valueColor={st.savedMinor < 0 ? colors.error : undefined} />
            </Pressable>

            <Card style={{ padding: spacing.lg, gap: spacing.md }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text variant="title" accessibilityRole="header" style={{ flex: 1 }}>{s.stats.spendingBreakdown}</Text>
                {st.breakdown.length ? (
                  <Pressable onPress={() => go('/categories')} accessibilityRole="link" accessibilityLabel={`${s.statsx.seeAll}: ${s.statsx.categories}`} hitSlop={8} style={{ minHeight: 32, justifyContent: 'center' }}>
                    <Text variant="bodyStrong" style={{ color: colors.accentText, fontFamily: fonts.semibold }}>{s.statsx.seeAll}</Text>
                  </Pressable>
                ) : null}
              </View>
              {st.breakdown.length ? (
                <CategoryDonut
                  breakdown={st.breakdown}
                  totalMinor={st.expenseMinor}
                  totalLabel={s.stats.totalExpenses}
                  currency={currency}
                  onPressCategory={(c) => router.push({ pathname: '/category/[id]', params: { id: c, period } })}
                />
              ) : (
                <EmptyState title={s.stats.noSpending} message="" />
              )}
            </Card>

            <Pressable onPress={() => go('/savings-rate')} accessibilityRole="button" accessibilityLabel={`${s.stats.savingsRate} ${rate == null ? s.stats.noIncome : new Intl.NumberFormat(locale, { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(rate)}`} style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}>
            <Card style={{ padding: spacing.lg, flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
              <IconCircle icon={Sprout} tone="green" size={52} iconSize={26} />
              <View style={{ flex: 1, gap: 2 }}>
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
              <ChevronRight size={sizes.icon} strokeWidth={sizes.iconStroke} color={colors.text} />
            </Card>
            </Pressable>

            <Text variant="title" accessibilityRole="header" style={{ paddingHorizontal: spacing.xs, marginTop: spacing.xs }}>{s.statsx.reports}</Text>
            <Card style={{ paddingHorizontal: spacing.lg, paddingVertical: spacing.xs }}>
              {reports.map((r, i) => (
                <MenuRow key={r.path} icon={r.icon} label={r.label} badge={!plus.active && plusOnly.has(r.path) ? s.plus.badge : undefined} onPress={() => (r.path === '/income-expenses' ? go(r.path) : router.push(r.path))} showDivider={i < reports.length - 1} />
              ))}
            </Card>
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}
