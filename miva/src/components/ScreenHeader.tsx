import { router } from 'expo-router';
import { ChevronLeft } from './icons';
import type { LucideIcon } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { useI18n } from '../i18n';
import { colors, fontSize, sizes, spacing } from '../theme/tokens';
import { Text } from './Text';

/** Back chevron, centered title, optional right icon (references: every detail screen). */
export function ScreenHeader({ title, right }: { title: string; right?: { icon: LucideIcon; label: string; onPress: () => void; badge?: boolean } }) {
  const { s } = useI18n();
  const R = right?.icon;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: sizes.minTouch, marginBottom: spacing.sm }}>
      <Pressable
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        accessibilityRole="button"
        accessibilityLabel={s.common.back}
        style={{ width: sizes.minTouch, height: sizes.minTouch, justifyContent: 'center' }}
      >
        <ChevronLeft size={26} strokeWidth={sizes.iconStroke} color={colors.text} />
      </Pressable>
      <Text variant="title" accessibilityRole="header" numberOfLines={1} style={{ flex: 1, textAlign: 'center', fontSize: fontSize.screenTitle, lineHeight: 28 }}>{title}</Text>
      {R ? (
        <Pressable onPress={right.onPress} accessibilityRole="button" accessibilityLabel={right.label} style={{ width: sizes.minTouch, height: sizes.minTouch, alignItems: 'flex-end', justifyContent: 'center' }}>
          <R size={22} strokeWidth={sizes.iconStroke} color={colors.text} />
          {right.badge ? <View style={{ position: 'absolute', top: 10, right: -2, width: 8, height: 8, borderRadius: 4, backgroundColor: colors.accent }} /> : null}
        </Pressable>
      ) : (
        <View style={{ width: sizes.minTouch }} />
      )}
    </View>
  );
}
