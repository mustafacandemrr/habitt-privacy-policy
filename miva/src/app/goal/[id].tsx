import { router, useLocalSearchParams } from 'expo-router';
import { ArrowDownToLine, ArrowUpFromLine, ChartColumn, Pencil } from '../../components/icons';
import { Image, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AmountHero } from '../../components/AmountHero';
import { Card } from '../../components/Card';
import { ContributionRow } from '../../components/ContributionRow';
import { goalVisual } from '../../components/GoalRow';
import { IconCircle } from '../../components/IconCircle';
import { MenuRow } from '../../components/MenuRow';
import { MetricTile } from '../../components/MetricTile';
import { QuickActions } from '../../components/QuickActions';
import { ScreenHeader } from '../../components/ScreenHeader';
import { SectionHeader } from '../../components/SectionHeader';
import { EmptyState, ErrorState, LoadingState } from '../../components/States';
import { Text } from '../../components/Text';
import { useFinance } from '../../data/FinanceProvider';
import { goalRatio } from '../../data/summary';
import type { Contribution, Goal } from '../../data/types';
import { fill, useI18n } from '../../i18n';
import { dayDiff, formatMoney, formatPercent } from '../../lib/format';
import { mascots } from '../../theme/mascots';
import { colors, spacing } from '../../theme/tokens';

/** Goal Detail — reference: latest/savings-screen-collage.png "Goal Detail" (icon header; plane cat from savings-ui-collage). */
export default function GoalDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { s } = useI18n();
  const { state, retry } = useFinance();
  const goal = state.status === 'ready' ? state.data.goals.find((g) => g.id === id) : undefined;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
      <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.sm }}>
        <ScreenHeader
          title={s.screens.goal}
          right={goal ? { icon: Pencil, label: s.goal.edit, onPress: () => router.push({ pathname: '/edit-goal/[id]', params: { id: goal.id } }) } : undefined}
        />
      </View>
      {state.status === 'loading' ? <LoadingState /> : null}
      {state.status === 'error' ? (
        <View style={{ padding: spacing.lg }}>
          <Card>
            <ErrorState title={s.savings.loadError} onRetry={retry} />
          </Card>
        </View>
      ) : null}
      {state.status === 'ready' && !goal ? (
        <View style={{ padding: spacing.lg }}>
          <Card>
            <EmptyState title={s.goal.notFound} message="" />
          </Card>
        </View>
      ) : null}
      {goal && state.status === 'ready' ? <Ready goal={goal} contributions={(state.data.contributions ?? []).filter((c) => c.goalId === goal.id)} /> : null}
    </SafeAreaView>
  );
}

function Ready({ goal, contributions }: { goal: Goal; contributions: Contribution[] }) {
  const { s, locale } = useI18n();
  const v = goalVisual[goal.icon];
  const ratio = goalRatio(goal);
  const m = (x: number) => formatMoney(x, goal.currency, locale);
  const title = goal.emoji ? `${goal.name} ${goal.emoji}` : goal.name;
  const left = goal.targetDate ? dayDiff(new Date(goal.targetDate), new Date()) : null;
  const recent = contributions.slice(0, 5);

  return (
    <ScrollView contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.md }}>
      <View style={{ alignItems: 'center', gap: spacing.xs }}>
        <IconCircle icon={v.icon} tone={v.tone} size={84} iconSize={40} />
        <Text variant="heading" accessibilityRole="header" style={{ textAlign: 'center', marginTop: spacing.xs }}>{title}</Text>
        {goal.note ? <Text variant="body" style={{ textAlign: 'center' }}>{goal.note}</Text> : null}
      </View>

      <Card style={{ paddingVertical: spacing.lg }}>
        <AmountHero
          hideLabel
          label={s.savings.totalSaved}
          amount={m(goal.savedMinor)}
          caption={fill(s.savings.ofTarget, { amount: m(goal.targetMinor) })}
          ratio={ratio}
          pct={formatPercent(ratio, locale)}
        />
        {ratio >= 1 ? <Text variant="bodyStrong" style={{ textAlign: 'center', color: colors.positive, marginTop: spacing.sm }}>{s.goal.reached}</Text> : null}
      </Card>

      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        <MetricTile value={m(Math.max(0, goal.targetMinor - goal.savedMinor))} label={s.goal.remaining} />
        <MetricTile value={goal.targetDate ? new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(new Date(goal.targetDate)) : s.goal.noDate} label={s.goal.targetDate} />
        <MetricTile value={left == null ? '–' : left < 0 ? s.goal.overdue : fill(s.goal.days, { n: new Intl.NumberFormat(locale).format(left) })} label={s.goal.timeLeft} />
      </View>

      <Image source={mascots.plane} accessible={false} resizeMode="contain" style={{ width: 170, height: 94, alignSelf: 'center' }} />

      <QuickActions
        actions={[
          { key: 'add', label: s.goal.addSavings, icon: ArrowDownToLine, tone: 'pink', primary: true, onPress: () => router.push({ pathname: '/add-savings', params: { goal: goal.id } }) },
          { key: 'withdraw', label: s.goal.withdraw, icon: ArrowUpFromLine, tone: 'orange', onPress: () => router.push({ pathname: '/add-savings', params: { goal: goal.id, mode: 'withdraw' } }) },
          { key: 'edit', label: s.goal.edit, icon: Pencil, tone: 'violet', onPress: () => router.push({ pathname: '/edit-goal/[id]', params: { id: goal.id } }) },
        ]}
      />

      <Card style={{ paddingHorizontal: spacing.lg, paddingVertical: spacing.xs }}>
        <MenuRow icon={ChartColumn} label={s.progress.open} onPress={() => router.push({ pathname: '/goal-progress/[id]', params: { id: goal.id } })} showDivider={false} />
      </Card>

      <View style={{ gap: spacing.sm }}>
        <SectionHeader title={s.goal.activity} actionLabel={contributions.length > recent.length ? s.goal.seeAll : undefined} onAction={() => router.push({ pathname: '/savings-history', params: { goal: goal.id } })} />
        <Card style={{ paddingHorizontal: spacing.lg, paddingVertical: 2 }}>
          {recent.length === 0 ? (
            <EmptyState title={s.goal.noActivity} message="" />
          ) : (
            recent.map((c, i) => <ContributionRow key={c.id} item={c} showDivider={i < recent.length - 1} />)
          )}
        </Card>
      </View>
    </ScrollView>
  );
}
