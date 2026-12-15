import { ChevronRight } from './icons';
import type { LucideIcon } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { colors, fonts, fontSize, radius, sizes, spacing } from '../theme/tokens';
import { shrinkToFit } from './BalanceSummary';
import { Text } from './Text';

/**
 * Settings list row inside a Card: outline icon, label, optional pill badge or plain value, chevron
 * (Profile menu, Preferences "Language  English ›"). Without onPress it is a read-only row (no chevron).
 */
export function MenuRow({ icon: Icon, label, badge, value, onPress, showDivider }: { icon: LucideIcon; label: string; badge?: string; value?: string; onPress?: () => void; showDivider: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessible
      accessibilityRole={onPress ? 'button' : 'text'}
      accessibilityLabel={[label, badge, value].filter(Boolean).join(', ')}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: sizes.minTouch + 12, borderBottomWidth: showDivider ? 1 : 0, borderBottomColor: colors.divider, opacity: pressed ? 0.7 : 1 })}
    >
      <Icon size={sizes.icon + 2} strokeWidth={sizes.iconStroke} color={colors.accentText} />
      <Text variant="bodyStrong" style={{ flex: 1, fontSize: fontSize.title - 1, lineHeight: 22 }}>{label}</Text>
      {badge ? (
        <View style={{ backgroundColor: colors.tabActiveBg, borderRadius: radius.pill, paddingHorizontal: spacing.sm + 2, paddingVertical: 2 }}>
          <Text variant="captionStrong" style={{ color: colors.accentText, fontFamily: fonts.semibold }}>{badge}</Text>
        </View>
      ) : null}
      {value ? <Text variant="body" numeric numberOfLines={1} {...shrinkToFit} style={{ flexShrink: 0, maxWidth: '55%', textAlign: 'right' }}>{value}</Text> : null}
      {onPress ? <ChevronRight size={sizes.icon} strokeWidth={sizes.iconStroke} color={colors.text} /> : null}
    </Pressable>
  );
}
