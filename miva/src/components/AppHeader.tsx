import type { ReactNode } from 'react';
import { Bell } from './icons';
import { Pressable, View } from 'react-native';
import { colors, elevation, radius, sizes, spacing } from '../theme/tokens';
import { useI18n } from '../i18n';

/**
 * Top of each tab: the screen's first block (greeting or title) with the bell on its right.
 * The "Miva" logo row was removed at the owner's request (2026-12-16); without children only the bell shows.
 */
export function AppHeader({ onBellPress, children }: { onBellPress: () => void; children?: ReactNode }) {
  const { s } = useI18n();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: children ? 'space-between' : 'flex-end', gap: spacing.sm }}>
      {children ? <View style={{ flex: 1 }}>{children}</View> : null}
      <Pressable
        onPress={onBellPress}
        accessibilityRole="button"
        accessibilityLabel={s.home.notifications}
        hitSlop={4}
        style={({ pressed }) => [
          {
            width: sizes.minTouch,
            height: sizes.minTouch,
            borderRadius: radius.pill,
            backgroundColor: colors.surface,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: pressed ? 0.7 : 1,
          },
          elevation,
        ]}
      >
        <Bell size={22} strokeWidth={sizes.iconStroke} color={colors.brand} />
      </Pressable>
    </View>
  );
}
