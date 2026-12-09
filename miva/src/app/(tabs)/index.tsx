import { router } from 'expo-router';
import { ArrowDownToLine, Goal, Plus, Wallet } from 'lucide-react-native';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppHeader } from '../../components/AppHeader';
import { BalanceSummary } from '../../components/BalanceSummary';
import { useTabBarSpace } from '../../components/BottomTabs';
import { Card } from '../../components/Card';
import { DailyLimitCard } from '../../components/DailyLimitCard';
import { QuickActions, type QuickAction } from '../../components/QuickActions';
import { SectionHeader } from '../../components/SectionHeader';
import { EmptyState, ErrorState, LoadingState } from '../../components/States';
import { Text } from '../../components/Text';
import { TransactionRow } from '../../components/TransactionRow';
import { useFinance } from '../../data/FinanceProvider';
import { summarize } from '../../data/summary';
import { greeting } from '../../lib/format';
import { colors, spacing } from '../../theme/tokens';

// Home (approved reference pending): header, greeting, balance, quick actions,
// recent transactions, daily limit. No Spending Overview on Home (CLAUDE.md).
const actions: QuickAction[] = [
  { key: 'expense', label: 'Add\nExpense', icon: Plus, tone: 'pink', primary: true, onPress: () => router.push('/add-expense') },
  { key: 'income', label: 'Add\nIncome', icon: ArrowDownToLine, tone: 'green', onPress: () => router.push('/add-income') },
  { key: 'budgets', label: 'Budgets', icon: Wallet, tone: 'pink', onPress: () => router.push('/budgets') },
  { key: 'goals', label: 'Goals', icon: Goal, tone: 'pink', onPress: () => router.push('/goals') },
];

export default function HomeScreen() {
  const { state, retry } = useFinance();
  const bottom = useTabBarSpace();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: bottom, gap: spacing.md }}>
        <View style={{ gap: spacing.sm, marginBottom: spacing.xs }}>
          <AppHeader onBellPress={() => router.push('/notifications')} />
          <View style={{ gap: spacing.xs, paddingHorizontal: spacing.xs }}>
            <Text variant="heading" accessibilityRole="header">
              {state.status === 'ready' ? `${greeting()}, ${state.data.userName}` : greeting()}
            </Text>
            <Text variant="body">Here's your financial overview.</Text>
          </View>
        </View>

        {state.status === 'loading' ? <LoadingState /> : null}
        {state.status === 'error' ? (
          <Card>
            <ErrorState message={state.message} onRetry={retry} />
          </Card>
        ) : null}
        {state.status === 'ready' ? <Ready data={state.data} /> : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function Ready({ data }: { data: Parameters<typeof summarize>[0] }) {
  const s = summarize(data);
  return (
    <>
      <BalanceSummary availableMinor={s.availableMinor} budgetMinor={s.budgetMinor} ratio={s.availableRatio} currency={s.currency} />
      <QuickActions actions={actions} />
      <View style={{ gap: spacing.sm }}>
        <SectionHeader title="Recent Transactions" actionLabel={s.recent.length ? 'See All' : undefined} onAction={() => router.push('/transactions')} />
        <Card style={{ paddingHorizontal: spacing.lg, paddingVertical: 2 }}>
          {s.recent.length === 0 ? (
            <EmptyState title="No transactions yet" message="Add an expense or income to see it here." />
          ) : (
            s.recent.map((t, i) => (
              <TransactionRow key={t.id} txn={t} showDivider={i < s.recent.length - 1} onPress={() => router.push({ pathname: '/transaction/[id]', params: { id: t.id } })} />
            ))
          )}
        </Card>
      </View>
      <DailyLimitCard limitMinor={s.dailyLimitMinor} leftMinor={s.leftTodayMinor} currency={s.currency} onPress={() => router.push('/daily-limit')} />
    </>
  );
}
