import { CalendarDays, Crown } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';
import { Card } from '../components/Card';
import { toneChart } from '../components/categories';
import { ChangeBadge } from '../components/ChangeBadge';
import { DetailScreen } from '../components/DetailScreen';
import { PlusLock } from '../components/PlusLock';
import { usePlus } from '../data/plus';
import { GroupedBarChart } from '../components/GroupedBarChart';
import { IconCircle } from '../components/IconCircle';
import { SegmentedControl } from '../components/SegmentedControl';
import { Text } from '../components/Text';
import { change, compare } from '../data/summary';
import type { FinanceData } from '../data/types';
import { fill, useI18n } from '../i18n';
import { formatChange, formatPercent, formatMoney, formatMoneyShort, formatMonth } from '../lib/format';
import { colors, spacing } from '../theme/tokens';

type Unit = 'month' | 'year';

/** Comparisons — reference: latest/stats-dashboard.png (top row, fifth phone). */
export default function Comparisons() {
  const { s } = useI18n();
  const { active } = usePlus();
  return <DetailScreen title={s.statsx.comparisons}>{(data) => (active ? <Body data={data} /> : <PlusLock title={s.plus.lockStatsTitle} body={s.plus.lockStatsBody} />)}</DetailScreen>;
}

function Body({ data }: { data: FinanceData }) {
  const { s, locale } = useI18n();
  const [unit, setUnit] = useState<Unit>('month');
  const currency = data.budget.currency;
  const now = new Date();
  const c = compare(data.transactions, currency, unit, now, now);
  const name = (d: Date) => (unit === 'month' ? formatMonth(d, locale) : String(d.getFullYear()));
  const curName = name(c.curFrom);
  const prevName = name(c.prevFrom);
  const m = (v: number) => formatMoney(v, currency, locale);
  const rows = [
    { key: 'expense', label: s.stats.expenses, cur: c.cur.expenseMinor, prev: c.prev.expenseMinor, upIsGood: false },
    { key: 'income', label: s.stats.income, cur: c.cur.incomeMinor, prev: c.prev.incomeMinor, upIsGood: true },
    { key: 'saved', label: s.stats.saved, cur: c.cur.savedMinor, prev: c.prev.savedMinor, upIsGood: true },
  ];
  const spent = change(c.cur.expenseMinor, c.prev.expenseMinor);
  const insight =
    spent == null
      ? s.statsx.noCompare
      : Math.abs(spent) < 0.005
        ? fill(s.statsx.sameSpent, { prev: prevName })
        : fill(spent < 0 ? s.statsx.lessSpent : s.statsx.moreSpent, { pct: formatPercent(Math.abs(spent), locale), prev: prevName });

  return (
    <>
      <SegmentedControl<Unit>
        label={s.statsx.comparisons}
        value={unit}
        onChange={setUnit}
        segments={[
          { value: 'month', label: s.statsx.monthly },
          { value: 'year', label: s.statsx.yearly },
        ]}
      />
      <Card style={{ padding: spacing.lg, gap: spacing.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
          <IconCircle icon={CalendarDays} tone="pink" size={40} iconSize={20} />
          <Text variant="title" accessibilityRole="header" style={{ flex: 1 }}>{unit === 'month' ? s.statsx.vsLastMonth : s.statsx.vsLastYear}</Text>
        </View>
        <View style={{ flexDirection: 'row' }}>
          {rows.map((r) => {
            const d = change(r.cur, r.prev);
            const text = d == null ? '–' : formatChange(d, locale);
            return (
              <View key={r.key} style={{ flex: 1, alignItems: 'center', gap: 2 }} accessible accessibilityLabel={`${r.label} ${text}, ${m(r.cur)} / ${m(r.prev)}`}>
                <Text variant="caption">{r.label}</Text>
                <ChangeBadge delta={d} text={text} upIsGood={r.upIsGood} />
              </View>
            );
          })}
        </View>
        <Text variant="caption" style={{ textAlign: 'center' }}>{c.running ? fill(s.statsx.sameDays, { prev: prevName }) : fill(s.statsx.vsPrev, { prev: prevName })}</Text>
      </Card>
      <Card style={{ padding: spacing.lg }}>
        <GroupedBarChart
          series={[{ label: prevName, color: toneChart.violet }, { label: curName, color: toneChart.pink }]}
          tick={(v) => formatMoneyShort(v, currency, locale)}
          label={`${fill(s.statsx.rangeVs, { cur: curName, prev: prevName })}: ${rows.map((r) => `${r.label} ${m(r.prev)} → ${m(r.cur)}`).join(', ')}`}
          groups={rows.map((r) => ({ key: r.key, label: r.label, values: [Math.max(0, r.prev), Math.max(0, r.cur)] }))}
        />
      </Card>
      <Card style={{ padding: spacing.lg, flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
        <IconCircle icon={Crown} tone="yellow" size={48} iconSize={24} />
        <Text variant="bodyStrong" style={{ flex: 1, color: colors.text }}>{insight}</Text>
      </Card>
    </>
  );
}
