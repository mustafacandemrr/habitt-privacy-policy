import { StatusScreen } from '../components/StatusScreen';
import { useI18n } from '../i18n';
import { router } from 'expo-router';
import { GoalForm } from '../components/GoalForm';
import { useFinance } from '../data/FinanceProvider';
import { DetailScreen } from '../components/DetailScreen';
import { PlusLock } from '../components/PlusLock';
import { FREE_LIMITS, goalsLocked, usePlus } from '../data/plus';
import { fill } from '../i18n';

export default function NewGoal() {
  const { state, addGoal, retry } = useFinance();
  const { s } = useI18n();
  const { active } = usePlus();
  if (state.status !== 'ready') return <StatusScreen title={s.goalForm.newTitle} status={state.status} onRetry={retry} />;
  if (goalsLocked(state.data, active))
    return <DetailScreen title={s.goalForm.newTitle}>{() => <PlusLock title={fill(s.plus.lockGoalsTitle, { n: String(FREE_LIMITS.goals) })} body={s.plus.lockGoalsBody} />}</DetailScreen>;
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
