import { router } from 'expo-router';
import { BarChart3, CircleCheck, Clock3, Coins, PiggyBank, Plus, Trophy, Vault } from '../../components/icons';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppHeader } from '../../components/AppHeader';
import { useTabBarSpace } from '../../components/BottomTabs';
import { BalanceSummary } from '../../components/BalanceSummary';
import { Card } from '../../components/Card';
import { GoalRow } from '../../components/GoalRow';
import { MenuRow } from '../../components/MenuRow';
import { QuickSave } from '../../components/QuickSave';
import { QuickActions } from '../../components/QuickActions';
import { ScreenIntro } from '../../components/ScreenIntro';
import { SectionHeader } from '../../components/SectionHeader';
import { EmptyState, ErrorState, LoadingState } from '../../components/States';
import { useFinance } from '../../data/FinanceProvider';
import { usePlus } from '../../data/plus';
import { goalsSummary } from '../../data/summary';
import { useI18n } from '../../i18n';
import { colors, spacing } from '../../theme/tokens';

/** Savings — reference: latest/savings-ui-collage.png (first phone); goal icons from savings-screen-collage. */
export default function SavingsScreen() {
  const { s } = useI18n();
  const { state, retry } = useFinance();
  const bottom = useTabBarSpace();
  const plus = usePlus();
  const data = state.status === 'ready' ? state.data : null;
  const currency = data?.budget.currency ?? 'USD';
  const sum = data ? goalsSummary(data.goals, currency) : null;
  const goals = data ? data.goals.filter((g) => g.currency === currency) : [];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: bottom, gap: spacing.md }}>
        <AppHeader onBellPress={() => router.push('/notifications')}>
          <ScreenIntro title={s.savings.title} subtitle={s.savings.subtitle} icon={PiggyBank} />
        </AppHeader>

        {state.status === 'loading' ? <LoadingState /> : null}
        {state.status === 'error' ? (
          <Card>
            <ErrorState title={s.savings.loadError} onRetry={retry} />
          </Card>
        ) : null}

        {sum ? (
          <>
            <BalanceSummary
              label={s.savings.totalSaved}
              ofTemplate={s.savings.ofTarget}
              mascot="jar"
              availableMinor={sum.savedMinor}
              budgetMinor={sum.targetMinor}
              ratio={sum.ratio}
              currency={currency}
            />

            <QuickActions
              actions={[
                { key: 'new', label: s.savings.newGoal, icon: Plus, tone: 'pink', primary: true, onPress: () => router.push('/new-goal') },
                { key: 'add', label: s.savings.addMoney, icon: Coins, tone: 'green', onPress: () => router.push('/add-savings') },
                { key: 'vaults', label: s.sv.vaults, icon: Vault, tone: 'orange', onPress: () => router.push('/vaults') },
                { key: 'challenges', label: s.sv.challenges, icon: Trophy, tone: 'violet', onPress: () => router.push('/challenges') },
              ]}
            />

            <View style={{ gap: spacing.sm }}>
              <SectionHeader title={s.savings.myGoals} actionLabel={goals.length ? s.savings.seeAll : undefined} onAction={() => router.push('/goals')} />
              <Card style={{ paddingHorizontal: spacing.lg, paddingVertical: spacing.xs }}>
                {goals.length === 0 ? (
                  <EmptyState title={s.savings.noGoalsTitle} message={s.savings.noGoalsBody} />
                ) : (
                  goals.map((g, i) => <GoalRow key={g.id} goal={g} showDivider={i < goals.length - 1} onPress={() => router.push({ pathname: '/goal/[id]', params: { id: g.id } })} />)
                )}
              </Card>
            </View>

            <QuickSave goals={goals} currency={currency} />

            <View style={{ gap: spacing.sm }}>
              <SectionHeader title={s.sv.more} />
              <Card style={{ paddingHorizontal: spacing.lg, paddingVertical: spacing.xs }}>
                <MenuRow icon={BarChart3} label={s.sv.savingsStats} badge={plus.active ? undefined : s.plus.badge} onPress={() => router.push('/savings-stats')} showDivider />
                <MenuRow icon={Clock3} label={s.sv.history} onPress={() => router.push('/savings-history')} showDivider />
                <MenuRow icon={CircleCheck} label={s.sv.completedGoals} onPress={() => router.push({ pathname: '/goals', params: { tab: 'completed' } })} showDivider={false} />
              </Card>
            </View>
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}
