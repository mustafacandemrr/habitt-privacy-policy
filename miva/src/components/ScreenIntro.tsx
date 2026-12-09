import type { LucideIcon } from 'lucide-react-native';
import { Image, View, useWindowDimensions } from 'react-native';
import { mascots, type MascotKey } from '../theme/mascots';
import { colors, fontSize, sizes, spacing } from '../theme/tokens';
import { Text } from './Text';

/**
 * Tab intro under the logo: large title, one-line subtitle, optional outline icon before the title
 * (Savings) and optional mascot on the right (Stats). References: stats-dashboard, savings-ui-collage.
 */
export function ScreenIntro({ title, subtitle, icon: Icon, mascot }: { title: string; subtitle: string; icon?: LucideIcon; mascot?: MascotKey }) {
  const { width, fontScale } = useWindowDimensions();
  const compact = width / fontScale < 370;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.xs }}>
      <View style={{ flex: 1, gap: spacing.xs }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
          {Icon ? <Icon size={28} strokeWidth={sizes.iconStroke} color={colors.accentText} /> : null}
          <Text variant="heading" accessibilityRole="header" style={{ fontSize: fontSize.heading + 4, lineHeight: 32 }}>{title}</Text>
        </View>
        <Text variant="body">{subtitle}</Text>
      </View>
      {mascot ? (
        <Image source={mascots[mascot]} accessible={false} resizeMode="contain" style={{ width: compact ? 84 : 108, height: compact ? 90 : 116 }} />
      ) : null}
    </View>
  );
}
