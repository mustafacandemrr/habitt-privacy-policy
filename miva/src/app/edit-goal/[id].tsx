import { StatusScreen } from '../../components/StatusScreen';
import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { Card } from '../../components/Card';
import { GoalForm } from '../../components/GoalForm';
import { ScreenHeader } from '../../components/ScreenHeader';
import { EmptyState } from '../../components/States';
import { useFinance } from '../../data/FinanceProvider';
import { useI18n } from '../../i18n';
import { colors, spacing } from '../../theme/tokens';

export default function EditGoal() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { s } = useI18n();
  const { state, updateGoal, removeGoal, retry } = useFinance();
  if (state.status !== 'ready') return <StatusScreen title={s.goalForm.editTitle} status={state.status} onRetry={retry} />;
  const goal = state.data.goals.find((g) => g.id === id);
  if (!goal)
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, padding: spacing.lg }}>
        <ScreenHeader title={s.goalForm.editTitle} />
        <Card>
          <EmptyState title={s.goal.notFound} message="" />
        </Card>
      </View>
    );
  return (
    <GoalForm
      goal={goal}
      currency={goal.currency}
      onSave={({ savedMinor: _keep, ...patch }) => {
        updateGoal(goal.id, patch);
        router.back();
      }}
      onDelete={() => {
        removeGoal(goal.id);
        router.dismissTo('/savings');
      }}
    />
  );
}
