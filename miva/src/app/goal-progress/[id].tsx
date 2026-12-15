import { useLocalSearchParams } from 'expo-router';
import { CalendarCheck, Coins, Target, TrendingUp } from '../../components/icons';
import { useState } from 'react';
import { View } from 'react-native';
import { BarChart } from '../../components/BarChart';
import { Card } from '../../components/Card';
import { DetailScreen } from '../../components/DetailScreen';
import { goalVisual } from '../../components/GoalRow';
import { IconCircle } from '../../components/IconCircle';
import { SegmentedControl } from '../../components/SegmentedControl';
import { EmptyState } from '../../components/States';
import { FitText, Text } from '../../components/Text';
import { goalProgress, goalRatio } from '../../data/summary';
import type { FinanceData, Goal } from '../../data/types';
import { useI18n } from '../../i18n';
import { formatMoney, formatMoneyShort, formatPercent } from '../../lib/format';
import { colors, fontSize, spacing, type Tone } from '../../theme/tokens';
import type { LucideIcon } from 'lucide-react-native';

type Unit = 'week' | 'month' | 'year';

/** Goal Progress — reference: latest/savings-ui-collage.png (bottom row, middle phone). Opened from Goal Detail. */
export default function GoalProgress() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { s } = useI18n();
  return (
    <DetailScreen title={s.progress.title}>
      {(data) => {
        const goal = data.goals.find((g) => g.id === id);
        return goal ? <Body data={data} goal={goal} /> : <Card><EmptyState title={s.goal.notFound} message="" /></Card>;
      }}
    </DetailScreen>
  );
}

function Body({ data, goal }: { data: FinanceData; goal: Goal }) {
  const { s, locale, weekStart } = useI18n();
  const [unit, setUnit] = useState<Unit>('month');
  const p = goalProgress(goal, data.contributions ?? [], unit, new Date(), weekStart);
  const m = (x: number) => formatMoney(x, goal.currency, locale);
  const ratio = goalRatio(goal);
  const v = goalVisual[goal.icon];
  const title = goal.emoji ? `${goal.name} ${goal.emoji}` : goal.name;
  const label = (d: Date) =>
    unit === 'week' ? d.toLocaleDateString(locale, { day: 'numeric', month: 'numeric' }) : unit === 'month' ? d.toLocaleDateString(locale, { month: 'short' }) : String(d.getFullYear());
  const est = ratio >= 1 ? s.progress.reached : p.estimate ? new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(p.estimate) : s.progress.noEstimate;
  const last = p.points[p.points.length - 1];

  return (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
        <IconCircle icon={v.icon} tone={v.tone} size={48} iconSize={24} />
        <Text variant="title" accessibilityRole="header" style={{ flex: 1 }} numberOfLines={2}>{title}</Text>
      </View>
      <SegmentedControl<Unit>
        label={s.progress.title}
        value={unit}
        onChange={setUnit}
        segments={[
          { value: 'week', label: s.progress.weekly },
          { value: 'month', label: s.progress.monthly },
          { value: 'year', label: s.progress.yearly },
        ]}
      />
      <Card style={{ padding: spacing.lg, gap: spacing.sm }}>
        <Text variant="caption">{s.progress.chart}</Text>
        <BarChart
          tone="pink"
          height={140}
          label={`${s.progress.chart}: ${p.points.map((x) => `${label(x.start)} ${m(x.minor)}`).join(', ')}`}
          highlightLabel={formatMoneyShort(last.minor, goal.currency, locale)}
          limit={goal.targetMinor <= Math.max(...p.points.map((x) => x.minor)) * 1.6 ? goal.targetMinor : undefined}
          bars={p.points.map((x) => ({ key: x.start.toISOString(), label: label(x.start), value: x.minor }))}
        />
      </Card>
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        <Tile icon={Target} tone="pink" label={s.progress.goalAmount} value={m(goal.targetMinor)} />
        <Tile icon={Coins} tone="yellow" label={s.progress.saved} value={m(goal.savedMinor)} badge={formatPercent(ratio, locale)} />
      </View>
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        <Tile icon={TrendingUp} tone="green" label={s.progress.avgMonthly} value={p.avgMonthlyMinor > 0 ? m(p.avgMonthlyMinor) : '–'} />
        <Tile icon={CalendarCheck} tone="violet" label={s.progress.estCompletion} value={est} />
      </View>
    </>
  );
}

function Tile({ icon, tone, label, value, badge }: { icon: LucideIcon; tone: Tone; label: string; value: string; badge?: string }) {
  return (
    <Card accessible accessibilityLabel={[label, value, badge].filter(Boolean).join(', ')} style={{ flex: 1, padding: spacing.md, flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
      <IconCircle icon={icon} tone={tone} size={36} iconSize={18} />
      <View style={{ flex: 1 }}>
        <Text variant="caption" numberOfLines={1}>{label}</Text>
        <FitText variant="bodyStrong" max={fontSize.body}>{value}</FitText>
      </View>
      {badge ? <Text variant="captionStrong" numeric style={{ color: colors.accentText }}>{badge}</Text> : null}
    </Card>
  );
}
