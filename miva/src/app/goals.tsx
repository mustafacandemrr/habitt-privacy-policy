import { router, useLocalSearchParams } from 'expo-router';
import { Plus } from 'lucide-react-native';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BalanceSummary } from '../components/BalanceSummary';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { GoalRow } from '../components/GoalRow';
import { ScreenHeader } from '../components/ScreenHeader';
import { SegmentedControl } from '../components/SegmentedControl';
import { EmptyState, ErrorState, LoadingState } from '../components/States';
import { useFinance } from '../data/FinanceProvider';
import { goalRatio, goalsSummary } from '../data/summary';
import { useI18n } from '../i18n';
import { colors, spacing } from '../theme/tokens';

type Filter = 'active' | 'completed';

/**
 * My Goals — opened from Home "Goals" and Savings "See All".
 * Active / Completed split follows latest/savings-screen-collage.png ("Completed Goals"); rows reuse GoalRow.
 */
export default function Goals() {
  const { s } = useI18n();
  const { state, retry } = useFinance();
  // ?tab=completed opens the Completed list (Savings "Completed Goals").
  const params = useLocalSearchParams<{ tab?: string }>();
  const [filter, setFilter] = useState<Filter>(params.tab === 'completed' ? 'completed' : 'active');
  const data = state.status === 'ready' ? state.data : null;
  const currency = data?.budget.currency ?? 'USD';
  const mine = data ? data.goals.filter((g) => g.currency === currency) : [];
  const shown = mine.filter((g) => (goalRatio(g) >= 1) === (filter === 'completed'));
  const sum = data ? goalsSummary(data.goals, currency) : null;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
      <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.sm }}>
        <ScreenHeader title={s.goals.title} />
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.md }}>
        {state.status === 'loading' ? <LoadingState /> : null}
        {state.status === 'error' ? (
          <Card>
            <ErrorState title={s.savings.loadError} onRetry={retry} />
          </Card>
        ) : null}
        {sum ? (
          <>
            <BalanceSummary label={s.savings.totalSaved} ofTemplate={s.savings.ofTarget} mascot="jar" availableMinor={sum.savedMinor} budgetMinor={sum.targetMinor} ratio={sum.ratio} currency={currency} />
            <SegmentedControl
              label={s.goals.title}
              value={filter}
              onChange={setFilter}
              segments={[
                { value: 'active', label: s.goals.active },
                { value: 'completed', label: s.goals.completed },
              ]}
            />
            <Card style={{ paddingHorizontal: spacing.lg, paddingVertical: spacing.xs }}>
              {shown.length === 0 ? (
                filter === 'active' ? <EmptyState title={s.savings.noGoalsTitle} message={s.savings.noGoalsBody} /> : <EmptyState title={s.goals.noCompletedTitle} message={s.goals.noCompletedBody} />
              ) : (
                shown.map((g, i) => <GoalRow key={g.id} goal={g} showDivider={i < shown.length - 1} onPress={() => router.push({ pathname: '/goal/[id]', params: { id: g.id } })} />)
              )}
            </Card>
            <Button icon={Plus} label={s.savings.newGoal} onPress={() => router.push('/new-goal')} />
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}
