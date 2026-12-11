import type { ComponentProps, ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFinance } from '../data/FinanceProvider';
import type { FinanceData } from '../data/types';
import { colors, spacing } from '../theme/tokens';
import { ScreenHeader } from './ScreenHeader';
import { StatusScreen } from './StatusScreen';

/** Header + scrolling body for read-only detail screens; loading, error and first launch go through StatusScreen. */
export function DetailScreen({ title, children, footer, right }: { title: string; children: (data: FinanceData) => ReactNode; footer?: (data: FinanceData) => ReactNode; right?: ComponentProps<typeof ScreenHeader>['right'] }) {
  const { state, retry } = useFinance();
  if (state.status !== 'ready') return <StatusScreen title={title} status={state.status} onRetry={retry} />;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top', 'bottom']}>
      <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.sm }}>
        <ScreenHeader title={title} right={right} />
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.md }}>{children(state.data)}</ScrollView>
      {footer ? <View style={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.md, gap: spacing.sm }}>{footer(state.data)}</View> : null}
    </SafeAreaView>
  );
}
