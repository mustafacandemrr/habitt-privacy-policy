import { StatusScreen } from '../components/StatusScreen';
import { useI18n } from '../i18n';
import { router } from 'expo-router';
import { GoalForm } from '../components/GoalForm';
import { useFinance } from '../data/FinanceProvider';

export default function NewGoal() {
  const { state, addGoal, retry } = useFinance();
  const { s } = useI18n();
  if (state.status !== 'ready') return <StatusScreen title={s.goalForm.newTitle} status={state.status} onRetry={retry} />;
  return (
    <GoalForm
      currency={state.data.budget.currency}
      onSave={(g) => {
        const id = addGoal(g);
        router.replace({ pathname: '/goal/[id]', params: { id } });
      }}
    />
  );
}
