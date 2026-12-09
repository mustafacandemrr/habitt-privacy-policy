import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useI18n } from '../i18n';
import { colors, spacing } from '../theme/tokens';
import { ScreenHeader } from './ScreenHeader';
import { Text } from './Text';

/** Honest placeholder for screens that are later in the build order. */
export function PendingScreen({ title, showBack = false }: { title: string; showBack?: boolean }) {
  const { s } = useI18n();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
      <View style={{ padding: spacing.lg, gap: spacing.md }}>
        {showBack ? <ScreenHeader title={title} /> : <Text variant="heading" accessibilityRole="header">{title}</Text>}
        <Text variant="body">{s.pending.body}</Text>
      </View>
    </SafeAreaView>
  );
}
