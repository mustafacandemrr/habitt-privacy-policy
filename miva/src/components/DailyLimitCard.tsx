import { ChevronRight } from 'lucide-react-native';
import { Image, Pressable, View } from 'react-native';
import { formatMoney } from '../lib/format';
import { colors, elevation, radius, sizes, spacing } from '../theme/tokens';
import { ProgressBar } from './ProgressBar';
import { Text } from './Text';

// Provisional asset: cut from the candidate reference image.
const mascot = require('../../assets/mascot/cat-sleep.png');

export function DailyLimitCard({ limitMinor, leftMinor, currency, onPress }: { limitMinor: number; leftMinor: number; currency: string; onPress: () => void }) {
  const over = leftMinor < 0;
  const ratio = limitMinor > 0 ? Math.max(0, leftMinor) / limitMinor : 0;
  const subtitle = over
    ? `${formatMoney(-leftMinor, currency)} over ${formatMoney(limitMinor, currency)}`
    : `${formatMoney(leftMinor, currency)} left of ${formatMoney(limitMinor, currency)}`;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Daily limit, ${subtitle}`}
      style={({ pressed }) => [
        {
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.md,
          paddingVertical: spacing.md, paddingHorizontal: spacing.lg,
          backgroundColor: colors.surface,
          borderRadius: radius.card,
          borderWidth: 1,
          borderColor: colors.surfaceBorder,
          opacity: pressed ? 0.85 : 1,
        },
        elevation,
      ]}
    >
      <Image source={mascot} accessible={false} resizeMode="contain" style={{ width: 96, height: 66 }} />
      <View style={{ flex: 1, gap: spacing.xs }}>
        <Text variant="bodyStrong">Daily Limit</Text>
        <Text variant="body" numeric style={over ? { color: colors.error } : undefined}>{subtitle}</Text>
        <View style={{ flexDirection: 'row', marginTop: spacing.sm }}>
          <ProgressBar value={ratio} label="Daily limit left" />
        </View>
      </View>
      <ChevronRight size={sizes.icon} strokeWidth={sizes.iconStroke} color={colors.text} />
    </Pressable>
  );
}
