import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Card } from '../components/Card';
import { ContributionRow } from '../components/ContributionRow';
import { GoalRow } from '../components/GoalRow';
import { ScreenHeader } from '../components/ScreenHeader';
import { SegmentedControl } from '../components/SegmentedControl';
import { EmptyState, ErrorState, LoadingState } from '../components/States';
import { useFinance } from '../data/FinanceProvider';
import { useI18n } from '../i18n';
import { colors, spacing } from '../theme/tokens';
import { router } from 'expo-router';

type Filter = 'all' | 'deposit' | 'withdraw';

/**
 * Savings History — reference: latest/savings-ui-collage.png "Contribution History" (All / Contributions / Withdrawals).
 * ?goal=<id> narrows it to one goal and shows that goal on top.
 */
export default function SavingsHistory() {
  const { goal: goalId } = useLocalSearchParams<{ goal?: string }>();
  const { s } = useI18n();
  const { state, retry } = useFinance();
  const [filter, setFilter] = useState<Filter>('all');
  const data = state.status === 'ready' ? state.data : null;
  const goal = data?.goals.find((g) => g.id === goalId);
  const names = new Map((data?.goals ?? []).map((g) => [g.id, g.emoji ? `${g.name} ${g.emoji}` : g.name]));
  const items = (data?.contributions ?? [])
    .filter((c) => (!goal || c.goalId === goal.id) && (filter === 'all' || c.kind === filter) && names.has(c.goalId))
    .sort((a, b) => b.date.localeCompare(a.date));

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
      <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.sm }}>
        <ScreenHeader title={s.screens.savingsHistory} />
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.md }}>
        {state.status === 'loading' ? <LoadingState /> : null}
        {state.status === 'error' ? (
          <Card>
            <ErrorState title={s.savings.loadError} onRetry={retry} />
          </Card>
        ) : null}
        {data ? (
          <>
            {goal ? (
              <Card style={{ paddingHorizontal: spacing.lg }}>
                <GoalRow goal={goal} showDivider={false} onPress={() => router.push({ pathname: '/goal/[id]', params: { id: goal.id } })} />
              </Card>
            ) : null}
            <SegmentedControl
              label={s.screens.savingsHistory}
              value={filter}
              onChange={setFilter}
              segments={[
                { value: 'all', label: s.savingsHistory.all, tone: 'pink' },
                { value: 'deposit', label: s.savingsHistory.deposits, tone: 'pink' },
                { value: 'withdraw', label: s.savingsHistory.withdrawals, tone: 'pink' },
              ]}
            />
            <Card style={{ paddingHorizontal: spacing.lg, paddingVertical: 2 }}>
              {items.length === 0 ? (
                <EmptyState title={s.savingsHistory.empty} message={s.savingsHistory.emptyBody} />
              ) : (
                items.map((c, i) => <ContributionRow key={c.id} item={c} goalName={goal ? undefined : names.get(c.goalId)} showDivider={i < items.length - 1} />)
              )}
            </Card>
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}
