import { ArrowDownToLine, ArrowUp } from 'lucide-react-native';
import { Image, View } from 'react-native';
import { Card } from '../components/Card';
import { toneChart } from '../components/categories';
import { DetailScreen } from '../components/DetailScreen';
import { GroupedBarChart } from '../components/GroupedBarChart';
import { PeriodPicker } from '../components/PeriodPicker';
import { StatTile } from '../components/StatTile';
import { FitText, Text } from '../components/Text';
import { monthlyTrend, periodStats, type Period } from '../data/summary';
import type { FinanceData } from '../data/types';
import { useI18n } from '../i18n';
import { formatMoney, formatMoneyShort } from '../lib/format';
import { periodLabel, usePeriodParam } from '../lib/period';
import { mascots } from '../theme/mascots';
import { colors, spacing } from '../theme/tokens';

/** Income vs Expenses — reference: latest/stats-dashboard.png (top row, fourth phone). */
export default function IncomeExpenses() {
  const { s } = useI18n();
  const [period, setPeriod] = usePeriodParam();
  return <DetailScreen title={s.statsx.incomeVsExpenses}>{(data) => <Body data={data} period={period} setPeriod={setPeriod} />}</DetailScreen>;
}

function Body({ data, period, setPeriod }: { data: FinanceData; period: Period; setPeriod: (p: Period) => void }) {
  const { s, locale, weekStart } = useI18n();
  const currency = data.budget.currency;
  const st = periodStats(data.transactions, currency, period, new Date(), weekStart);
  const inc = monthlyTrend(data.transactions, currency, 'income', 6);
  const exp = monthlyTrend(data.transactions, currency, 'expense', 6);
  const m = (v: number, signed = false) => formatMoney(v, currency, locale, { signed });
  const net = st.savedMinor;
  const mon = (d: Date) => d.toLocaleDateString(locale, { month: 'short' });

  return (
    <>
      <PeriodPicker value={period} onChange={setPeriod} />
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        <StatTile surface icon={ArrowDownToLine} tone="green" label={s.stats.income} value={m(st.incomeMinor)} />
        <StatTile surface icon={ArrowUp} tone="pink" label={s.stats.expenses} value={m(st.expenseMinor)} />
      </View>
      <Card style={{ padding: spacing.lg }}>
        <GroupedBarChart
          series={[{ label: s.stats.income, color: colors.tone.green.fg }, { label: s.stats.expenses, color: toneChart.pink }]}
          tick={(v) => formatMoneyShort(v, currency, locale)}
          label={`${s.statsx.incomeVsExpenses}: ${inc.map((x, i) => `${x.month.toLocaleDateString(locale, { month: 'long' })} ${s.stats.income} ${m(x.minor)}, ${s.stats.expenses} ${m(exp[i].minor)}`).join('; ')}`}
          groups={inc.map((x, i) => ({ key: x.month.toISOString(), label: mon(x.month), values: [x.minor, exp[i].minor] }))}
        />
      </Card>
      <Card style={{ padding: spacing.lg, flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
        <View style={{ flex: 1, gap: 2 }} accessible accessibilityLabel={`${s.statsx.netBalance} ${m(net, net < 0)}, ${periodLabel(period, s, locale)}`}>
          <Text variant="bodyStrong">{s.statsx.netBalance}</Text>
          <FitText variant="heading" max={28} style={{ color: net < 0 ? colors.error : colors.positive }}>{m(net, net < 0)}</FitText>
          <Text variant="caption">{s.statsx.netBody}</Text>
        </View>
        <Image source={mascots.heart} accessible={false} resizeMode="contain" style={{ width: 96, height: 84 }} />
      </Card>
    </>
  );
}
