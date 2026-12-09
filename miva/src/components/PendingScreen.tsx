import { router } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, sizes, spacing } from '../theme/tokens';
import { Text } from './Text';

/**
 * Honest placeholder for screens that are not designed yet.
 * Each screen waits for its own approved reference (CLAUDE.md: Home first).
 */
export function PendingScreen({ title, showBack = false }: { title: string; showBack?: boolean }) {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
      <View style={{ padding: spacing.lg, gap: spacing.md }}>
        {showBack ? (
          <Pressable
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
            accessibilityRole="button"
            accessibilityLabel="Back"
            style={{ width: sizes.minTouch, height: sizes.minTouch, justifyContent: 'center' }}
          >
            <ChevronLeft size={24} strokeWidth={sizes.iconStroke} color={colors.text} />
          </Pressable>
        ) : null}
        <Text variant="heading" accessibilityRole="header">{title}</Text>
        <Text variant="body">This screen is not built yet. It is waiting for an approved design reference.</Text>
      </View>
    </SafeAreaView>
  );
}
