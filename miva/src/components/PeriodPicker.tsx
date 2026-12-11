import { ChevronDown } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import type { Period } from '../data/summary';
import { useI18n } from '../i18n';
import { periodLabel, pickPeriod } from '../lib/period';
import { colors, elevation, fonts, radius, sizes, spacing } from '../theme/tokens';
import { Text } from './Text';

/** Centered pill "This Month ⌄" that opens Select Date Range (Stats references). */
export function PeriodPicker({ value, onChange }: { value: Period; onChange: (p: Period) => void }) {
  const { s, locale } = useI18n();
  const label = periodLabel(value, s, locale);
  return (
    <View style={{ alignItems: 'center' }}>
      <Pressable
        onPress={() => pickPeriod(value, onChange)}
        accessibilityRole="button"
        accessibilityLabel={`${s.stats.period}: ${label}`}
        style={({ pressed }) => [
          { minHeight: sizes.minTouch - 4, maxWidth: '100%', borderRadius: radius.pill, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.surfaceBorder, paddingHorizontal: spacing.xl, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, opacity: pressed ? 0.8 : 1 },
          elevation,
        ]}
      >
        <Text variant="bodyStrong" numberOfLines={1} style={{ fontFamily: fonts.semibold, flexShrink: 1 }}>{label}</Text>
        <ChevronDown size={18} strokeWidth={sizes.iconStroke} color={colors.text} />
      </Pressable>
    </View>
  );
}
