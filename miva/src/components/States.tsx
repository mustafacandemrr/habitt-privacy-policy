import { CircleAlert, Inbox } from 'lucide-react-native';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { colors, fonts, radius, sizes, spacing } from '../theme/tokens';
import { Text } from './Text';

export function EmptyState({ title, message }: { title: string; message: string }) {
  return (
    <View style={{ alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xxl, paddingHorizontal: spacing.lg }}>
      <Inbox size={28} strokeWidth={sizes.iconStroke} color={colors.muted} />
      <Text variant="bodyStrong" style={{ textAlign: 'center' }}>{title}</Text>
      <Text variant="caption" style={{ textAlign: 'center' }}>{message}</Text>
    </View>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <View accessibilityRole="alert" style={{ alignItems: 'center', gap: spacing.md, paddingVertical: spacing.xxl, paddingHorizontal: spacing.lg }}>
      <CircleAlert size={28} strokeWidth={sizes.iconStroke} color={colors.error} />
      <Text variant="bodyStrong" style={{ textAlign: 'center' }}>We couldn't load your overview</Text>
      <Text variant="caption" style={{ textAlign: 'center' }}>{message}</Text>
      <Pressable
        onPress={onRetry}
        accessibilityRole="button"
        accessibilityLabel="Try again"
        style={({ pressed }) => ({
          minHeight: sizes.minTouch,
          paddingHorizontal: spacing.xl,
          borderRadius: radius.pill,
          backgroundColor: colors.accent,
          justifyContent: 'center',
          opacity: pressed ? 0.8 : 1,
        })}
      >
        <Text variant="body" style={{ color: colors.onAccent, fontFamily: fonts.semibold }}>Try again</Text>
      </Pressable>
    </View>
  );
}

export function LoadingState() {
  return (
    <View accessibilityLabel="Loading" style={{ alignItems: 'center', paddingVertical: spacing.xxl * 2 }}>
      <ActivityIndicator color={colors.accent} />
    </View>
  );
}
