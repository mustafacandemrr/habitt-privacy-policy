import { CircleAlert, Inbox } from 'lucide-react-native';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { colors, fonts, radius, sizes, spacing } from '../theme/tokens';
import { useI18n } from '../i18n';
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

export function ErrorState({ title, message, onRetry }: { title: string; message?: string; onRetry: () => void }) {
  const { s } = useI18n();
  return (
    <View accessibilityRole="alert" style={{ alignItems: 'center', gap: spacing.md, paddingVertical: spacing.xxl, paddingHorizontal: spacing.lg }}>
      <CircleAlert size={28} strokeWidth={sizes.iconStroke} color={colors.error} />
      <Text variant="bodyStrong" style={{ textAlign: 'center' }}>{title}</Text>
      {message ? <Text variant="caption" style={{ textAlign: 'center' }}>{message}</Text> : null}
      <Pressable
        onPress={onRetry}
        accessibilityRole="button"
        accessibilityLabel={s.home.tryAgain}
        style={({ pressed }) => ({
          minHeight: sizes.minTouch,
          paddingHorizontal: spacing.xl,
          borderRadius: radius.pill,
          backgroundColor: colors.accent,
          justifyContent: 'center',
          opacity: pressed ? 0.8 : 1,
        })}
      >
        <Text variant="body" style={{ color: colors.onAccent, fontFamily: fonts.semibold }}>{s.home.tryAgain}</Text>
      </Pressable>
    </View>
  );
}

export function LoadingState() {
  const { s } = useI18n();
  return (
    <View accessibilityLabel={s.common.loading} style={{ alignItems: 'center', paddingVertical: spacing.xxl * 2 }}>
      <ActivityIndicator color={colors.accent} />
    </View>
  );
}
