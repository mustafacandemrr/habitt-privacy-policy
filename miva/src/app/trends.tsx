import { Plane, ShoppingBag, TrendingDown, TrendingUp, Trophy } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';
import { Card } from '../components/Card';
import { DetailScreen } from '../components/DetailScreen';
import { PlusLock } from '../components/PlusLock';
import { usePlus } from '../data/plus';
import { IconCircle } from '../components/IconCircle';
import { LineChart } from '../components/LineChart';
import { SegmentedControl } from '../components/SegmentedControl';
import { StatTile } from '../components/StatTile';
import { EmptyState } from '../components/States';
import { Text } from '../components/Text';
import { trendSeries, trendStats } from '../data/summary';
import type { FinanceData } from '../data/types';
import { fill, useI18n } from '../i18n';
import { formatMoney, formatMoneyShort, formatPercent } from '../lib/format';
import { spacing } from '../theme/tokens';

type Kind = 'expense' | 'income' | 'saved';

/** Trends — reference: latest/stats-dashboard.png (bottom row, fifth phone). */
export default function Trends() {
  const { s } = useI18n();
  const { active } = usePlus();
  return <DetailScreen title={s.statsx.trends}>{(data) => (active ? <Body data={data} /> : <PlusLock title={s.plus.lockStatsTitle} body={s.plus.lockStatsBody} />)}</DetailScreen>;
}

function Body({ data }: { data: FinanceData }) {
  const { s, locale } = useI18n();
  const [kind, setKind] = useState<Kind>('expense');
  const [count, setCount] = useState<'6' | '12'>('6');
  const currency = data.budget.currency;
  const series = trendSeries(data.transactions, currency, kind, Number(count));
  const st = trendStats(series);
  const short = (v: number) => formatMoneyShort(v, currency, locale);
  const mon = (d: Date) => d.toLocaleDateString(locale, { month: 'short' });
  const good = kind === 'expense' ? (st?.vsAverage ?? 0) < 0 : (st?.vsAverage ?? 0) > 0;
  const insight =
    st?.vsAverage == null
      ? s.statsx.noTrend
      : Math.abs(st.vsAverage) < 0.005
        ? s.statsx.trendSame
        : fill(st.vsAverage < 0 ? s.statsx.trendBelow : s.statsx.trendAbove, { pct: formatPercent(Math.abs(st.vsAverage), locale), n: String(st.months) });

  return (
    <>
      <SegmentedControl<Kind>
        label={s.statsx.trends}
        value={kind}
        onChange={setKind}
        segments={[
          { value: 'expense', label: s.statsx.spending },
          { value: 'income', label: s.statsx.income },
          { value: 'saved', label: s.statsx.savings },
        ]}
      />
      <SegmentedControl<'6' | '12'>
        compact
        label={s.stats.period}
        value={count}
        onChange={setCount}
        segments={[
          { value: '6', label: s.statsx.last6 },
          { value: '12', label: s.statsx.last12 },
        ]}
      />
      {st ? (
        <>
          <Card style={{ padding: spacing.lg }}>
            <LineChart
              key={`${kind}-${count}`}
              label={series.map((p) => `${p.month.toLocaleDateString(locale, { month: 'long' })} ${formatMoney(p.minor, currency, locale)}`).join(', ')}
              tick={short}
              valueLabel={short}
              points={series.map((p) => ({ key: p.month.toISOString(), label: Number(count) > 6 ? p.month.toLocaleDateString(locale, { month: 'narrow' }) : mon(p.month), value: p.minor, a11y: `${p.month.toLocaleDateString(locale, { month: 'long', year: 'numeric' })}: ${formatMoney(p.minor, currency, locale)}` }))}
            />
          </Card>
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <StatTile surface icon={kind === 'expense' ? ShoppingBag : Trophy} tone="pink" label={s.statsx.highest} value={short(st.highest.minor)} caption={mon(st.highest.month)} />
            <StatTile surface icon={Plane} tone="violet" label={s.statsx.average} value={short(st.averageMinor)} caption={s.statsx.perMonth} />
            <StatTile surface icon={TrendingDown} tone="orange" label={s.statsx.lowest} value={short(st.lowest.minor)} caption={mon(st.lowest.month)} />
          </View>
          <Card style={{ padding: spacing.lg, flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
            <IconCircle icon={(st.vsAverage ?? 0) < 0 ? TrendingDown : TrendingUp} tone={good ? 'green' : 'pink'} size={44} iconSize={22} />
            <Text variant="bodyStrong" style={{ flex: 1 }}>{insight}</Text>
          </Card>
        </>
      ) : (
        <Card>
          <EmptyState title={s.statsx.noTrend} message="" />
        </Card>
      )}
    </>
  );
}
