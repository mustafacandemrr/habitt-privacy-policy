import { router } from 'expo-router';
import { Info } from 'lucide-react-native';
import { useMemo } from 'react';
import { Image, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AmountHero } from '../components/AmountHero';
import { BarChart } from '../components/BarChart';
import { Card } from '../components/Card';
import { IconCircle } from '../components/IconCircle';
import { MetricTile } from '../components/MetricTile';
import { ScreenHeader } from '../components/ScreenHeader';
import { EmptyState, ErrorState, LoadingState } from '../components/States';
import { Text } from '../components/Text';
import { TransactionRow } from '../components/TransactionRow';
import { useFinance } from '../data/FinanceProvider';
import { dailyView } from '../data/summary';
import type { FinanceData } from '../data/types';
import { fill, useI18n } from '../i18n';
import { formatMoney, formatPercent } from '../lib/format';
import { mascots } from '../theme/mascots';
import { colors, spacing } from '../theme/tokens';

/**
 * Daily Limit — no dedicated reference; built from the Home "Daily Limit" card (pastel-finance-dashboard)
 * with the shared hero, tiles and chart components. Limit = monthly budget ÷ days in the month.
 */
export default function DailyLimit() {
  const { s } = useI18n();
  const { state, retry } = useFinance();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
      <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.sm }}>
        <ScreenHeader title={s.daily.title} />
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
  const dv = useMemo(() => dailyView(data), [data]);
  const currency = data.budget.currency;
  const m = (v: number) => formatMoney(v, currency, locale);
  const over = dv.leftMinor < 0;
  const ratio = dv.limitMinor > 0 ? Math.max(0, dv.leftMinor) / dv.limitMinor : 0;
  const daysInMonth = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate();
  const wd = (d: Date) => new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(d);

  return (
    <ScrollView contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.md }}>
      <Card style={{ paddingVertical: spacing.lg, alignItems: 'stretch', overflow: 'hidden' }}>
        <Image source={mascots.sleep} accessible={false} resizeMode="contain" style={{ width: 110, height: 76, alignSelf: 'center', marginBottom: spacing.xs }} />
        <AmountHero
          label={over ? s.daily.overToday : s.daily.leftToday}
          amount={m(Math.abs(dv.leftMinor))}
          color={over ? colors.error : undefined}
          caption={fill(s.daily.ofLimit, { limit: m(dv.limitMinor) })}
          ratio={ratio}
          pct={formatPercent(ratio, locale)}
        />
      </Card>

      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        <MetricTile value={m(dv.spentTodayMinor)} label={s.daily.spentToday} />
        <MetricTile value={m(dv.limitMinor)} label={s.daily.dailyLimit} />
        <MetricTile value={String(dv.daysLeft)} label={s.daily.daysLeft} />
      </View>

      <Card style={{ padding: spacing.lg, flexDirection: 'row', gap: spacing.md }}>
        <IconCircle icon={Info} tone="violet" size={40} />
        <View style={{ flex: 1, gap: spacing.xs }}>
          <Text variant="bodyStrong">{s.daily.howTitle}</Text>
          <Text variant="caption" numeric>{fill(s.daily.how, { budget: m(data.budget.monthlyMinor), days: String(daysInMonth), limit: m(dv.limitMinor) })}</Text>
          <Text variant="caption" numeric style={{ color: dv.perDayToStayMinor == null ? colors.error : colors.text }}>
            {dv.perDayToStayMinor == null ? s.daily.usedUp : fill(s.daily.toStay, { amount: m(dv.perDayToStayMinor), days: String(dv.daysLeft) })}
          </Text>
        </View>
      </Card>

      <Card style={{ padding: spacing.lg, gap: spacing.md }}>
        <Text variant="title" accessibilityRole="header">{s.daily.last7}</Text>
        <BarChart
          tone="pink"
          highlightLast={false}
          limit={dv.limitMinor}
          label={`${s.daily.last7}: ${dv.week.map((d) => `${wd(d.date)} ${m(d.minor)}`).join(', ')}`}
          bars={dv.week.map((d) => ({ key: d.date.toISOString(), label: wd(d.date), value: d.minor, over: d.minor > dv.limitMinor }))}
        />
      </Card>

      <Text variant="title" accessibilityRole="header" style={{ paddingHorizontal: spacing.xs, marginTop: spacing.xs }}>{s.daily.todaySpending}</Text>
      <Card style={{ paddingHorizontal: spacing.lg, paddingVertical: 2 }}>
        {dv.today.length === 0 ? (
          <EmptyState title={s.daily.noneToday} message={s.daily.noneTodayBody} />
        ) : (
          dv.today.map((t, i) => (
            <TransactionRow key={t.id} txn={t} variant="history" showDivider={i < dv.today.length - 1} onPress={() => router.push({ pathname: '/transaction/[id]', params: { id: t.id } })} />
          ))
        )}
      </Card>
    </ScrollView>
  );
}
