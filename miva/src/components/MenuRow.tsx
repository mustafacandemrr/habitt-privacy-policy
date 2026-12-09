import { ChevronRight, type LucideIcon } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { colors, fonts, fontSize, radius, sizes, spacing } from '../theme/tokens';
import { Text } from './Text';

/** Settings list row inside a Card: outline icon, label, optional pill badge, chevron (Profile menu). */
export function MenuRow({ icon: Icon, label, badge, onPress, showDivider }: { icon: LucideIcon; label: string; badge?: string; onPress: () => void; showDivider: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={badge ? `${label}, ${badge}` : label}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: sizes.minTouch + 12, borderBottomWidth: showDivider ? 1 : 0, borderBottomColor: colors.divider, opacity: pressed ? 0.7 : 1 })}
    >
      <Icon size={sizes.icon + 2} strokeWidth={sizes.iconStroke} color={colors.accentText} />
      <Text variant="bodyStrong" style={{ flex: 1, fontSize: fontSize.title - 1, lineHeight: 22 }} numberOfLines={1}>{label}</Text>
      {badge ? (
        <View style={{ backgroundColor: colors.tabActiveBg, borderRadius: radius.pill, paddingHorizontal: spacing.sm + 2, paddingVertical: 2 }}>
          <Text variant="captionStrong" style={{ color: colors.accentText, fontFamily: fonts.semibold }}>{badge}</Text>
        </View>
      ) : null}
      <ChevronRight size={sizes.icon} strokeWidth={sizes.iconStroke} color={colors.text} />
    </Pressable>
  );
}
