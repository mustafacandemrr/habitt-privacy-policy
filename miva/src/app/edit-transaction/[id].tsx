import { useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ScreenHeader } from '../../components/ScreenHeader';
import { EmptyState, LoadingState } from '../../components/States';
import { TransactionForm } from '../../components/TransactionForm';
import { useFinance } from '../../data/FinanceProvider';
import { useI18n } from '../../i18n';
import { colors, spacing } from '../../theme/tokens';

/** Edit uses the same form as Add Expense / Add Income, prefilled. */
export default function EditTransaction() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { s } = useI18n();
  const { state } = useFinance();
  const txn = state.status === 'ready' ? state.data.transactions.find((t) => t.id === id) : undefined;
  if (txn) return <TransactionForm key={txn.id} initialKind={txn.kind} existing={txn} title={s.detail.editTitle} saveLabel={s.detail.saveChanges} />;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.sm }}><ScreenHeader title={s.detail.editTitle} /></View>
      {state.status === 'loading' ? <LoadingState /> : <View style={{ padding: spacing.lg }}><EmptyState title={s.detail.notFoundTitle} message={s.detail.notFoundBody} /></View>}
    </SafeAreaView>
  );
}
