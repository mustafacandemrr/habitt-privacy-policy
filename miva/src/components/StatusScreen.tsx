import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useI18n } from '../i18n';
import { colors, spacing } from '../theme/tokens';
import { Card } from './Card';
import { ScreenHeader } from './ScreenHeader';
import { ErrorState, LoadingState } from './States';

/** Header + loading or error state for form screens whose data has not loaded (Add Savings, New Goal, Edit Profile…). */
export function StatusScreen({ title, status, onRetry }: { title: string; status: 'loading' | 'error'; onRetry: () => void }) {
  const { s } = useI18n();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
      <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.sm }}>
        <ScreenHeader title={title} />
      </View>
      {status === 'loading' ? (
        <LoadingState />
      ) : (
        <View style={{ padding: spacing.lg }}>
          <Card>
            <ErrorState title={s.home.loadError} onRetry={onRetry} />
          </Card>
        </View>
      )}
    </SafeAreaView>
  );
}
