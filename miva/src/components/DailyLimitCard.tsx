import { mascots } from '../theme/mascots';
import { ChevronRight } from 'lucide-react-native';
import { Image, Pressable, View } from 'react-native';
import { fill, useI18n } from '../i18n';
import { formatMoney } from '../lib/format';
import { colors, elevation, radius, sizes, spacing } from '../theme/tokens';
import { ProgressBar } from './ProgressBar';
import { Text } from './Text';

const mascot = mascots.sleep;

export function DailyLimitCard({ limitMinor, leftMinor, currency, onPress }: { limitMinor: number; leftMinor: number; currency: string; onPress: () => void }) {
  const { s, locale } = useI18n();
  const m = (v: number) => formatMoney(v, currency, locale);
  const over = leftMinor < 0;
  const ratio = limitMinor > 0 ? Math.max(0, leftMinor) / limitMinor : 0;
  const subtitle = over ? fill(s.home.overBy, { over: m(-leftMinor), limit: m(limitMinor) }) : fill(s.home.leftOf, { left: m(leftMinor), limit: m(limitMinor) });
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${s.home.dailyLimit}, ${subtitle}`}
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
        <Text variant="bodyStrong">{s.home.dailyLimit}</Text>
        <Text variant="body" numeric style={over ? { color: colors.error } : undefined}>{subtitle}</Text>
        <View style={{ flexDirection: 'row', marginTop: spacing.sm }}>
          <ProgressBar value={ratio} label={s.home.dailyLimit} />
        </View>
      </View>
      <ChevronRight size={sizes.icon} strokeWidth={sizes.iconStroke} color={colors.text} />
    </Pressable>
  );
}
