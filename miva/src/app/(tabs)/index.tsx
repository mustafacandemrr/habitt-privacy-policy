import { Redirect, router } from 'expo-router';
import { ArrowDownToLine, Goal, Plus, Wallet } from '../../components/icons';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppHeader } from '../../components/AppHeader';
import { BalanceSummary } from '../../components/BalanceSummary';
import { useTabBarSpace } from '../../components/BottomTabs';
import { Card } from '../../components/Card';
import { DailyLimitCard } from '../../components/DailyLimitCard';
import { QuickActions } from '../../components/QuickActions';
import { SectionHeader } from '../../components/SectionHeader';
import { EmptyState, ErrorState, LoadingState } from '../../components/States';
import { Text } from '../../components/Text';
import { TransactionRow } from '../../components/TransactionRow';
import { useFinance } from '../../data/FinanceProvider';
import { summarize } from '../../data/summary';
import type { FinanceData } from '../../data/types';
import { useI18n } from '../../i18n';
import { greeting } from '../../lib/format';
import { colors, spacing } from '../../theme/tokens';

// Home — reference: latest/pastel-finance-dashboard.png (left phone).
// Header, greeting, balance, quick actions, recent transactions, daily limit. Never a Spending Overview.
export default function HomeScreen() {
  const { s } = useI18n();
  const { state, retry } = useFinance();
  const bottom = useTabBarSpace();
  const hello = greeting(s);
  // First launch: nothing stored yet.
  if (state.status === 'onboarding') return <Redirect href="/onboarding" />;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: bottom, gap: spacing.md }}>
        <View style={{ gap: spacing.sm, marginBottom: spacing.xs }}>
          <AppHeader onBellPress={() => router.push('/notifications')}>
            <View style={{ gap: spacing.xs, paddingHorizontal: spacing.xs, paddingTop: spacing.xs }}>
              {/* 👋 is part of every reference greeting (owner decision 2026-12-09). */}
              <Text variant="heading" accessibilityRole="header">
                {state.status === 'ready' ? `${hello}, ${state.data.userName} 👋` : `${hello} 👋`}
              </Text>
              <Text variant="body">{s.home.subtitle}</Text>
            </View>
          </AppHeader>
        </View>

        {state.status === 'loading' ? <LoadingState /> : null}
        {state.status === 'error' ? (
          <Card>
            <ErrorState title={s.home.loadError} onRetry={retry} />
          </Card>
        ) : null}
        {state.status === 'ready' ? <Ready data={state.data} /> : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function Ready({ data }: { data: FinanceData }) {
  const { s } = useI18n();
  const sum = summarize(data);
  return (
    <>
      <BalanceSummary availableMinor={sum.availableMinor} budgetMinor={sum.budgetMinor} ratio={sum.availableRatio} currency={sum.currency} onPress={() => router.push('/balance')} hint={s.balance.title} />
      <QuickActions
        actions={[
          { key: 'expense', label: s.home.addExpense, icon: Plus, tone: 'pink', primary: true, onPress: () => router.push('/add-expense') },
          { key: 'income', label: s.home.addIncome, icon: ArrowDownToLine, tone: 'green', onPress: () => router.push('/add-income') },
          { key: 'budgets', label: s.home.budgets, icon: Wallet, tone: 'pink', onPress: () => router.push('/budgets') },
          { key: 'goals', label: s.home.goals, icon: Goal, tone: 'pink', onPress: () => router.push('/goals') },
        ]}
      />
      <View style={{ gap: spacing.sm }}>
        <SectionHeader title={s.home.recent} actionLabel={s.home.seeAll} onAction={() => router.push('/transactions')} />
        <Card style={{ paddingHorizontal: spacing.lg, paddingVertical: 2 }}>
          {sum.recent.length === 0 ? (
            <EmptyState title={s.home.noTxnTitle} message={s.home.noTxnBody} />
          ) : (
            sum.recent.map((t, i) => (
              <TransactionRow key={t.id} txn={t} showDivider={i < sum.recent.length - 1} onPress={() => router.push({ pathname: '/transaction/[id]', params: { id: t.id } })} />
            ))
          )}
        </Card>
      </View>
      <DailyLimitCard limitMinor={sum.dailyLimitMinor} leftMinor={sum.leftTodayMinor} currency={sum.currency} onPress={() => router.push('/daily-limit')} />
    </>
  );
}
