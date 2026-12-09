import { Bell, Heart } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { colors, elevation, fonts, fontSize, radius, sizes, spacing } from '../theme/tokens';
import { useI18n } from '../i18n';
import { Text } from './Text';

export function AppHeader({ onBellPress }: { onBellPress: () => void }) {
  const { s } = useI18n();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }} accessibilityRole="header" accessibilityLabel="Miva">
        <Text style={{ fontFamily: fonts.logo, fontSize: fontSize.logo, lineHeight: 56, color: colors.brand }}>Miva</Text>
        <Heart size={26} strokeWidth={sizes.iconStroke} color={colors.progressFill} />
      </View>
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
