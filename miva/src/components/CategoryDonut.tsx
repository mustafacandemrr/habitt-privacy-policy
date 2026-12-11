import { Pressable, View } from 'react-native';
import type { CategoryId } from '../data/types';
import { useI18n } from '../i18n';
import { formatMoney, formatPercent } from '../lib/format';
import { colors, sizes, spacing } from '../theme/tokens';
import { categoryVisual, toneChart } from './categories';
import { DonutChart } from './DonutChart';
import { Text } from './Text';

/** Donut with total in the middle and an icon legend with percentages (History, Stats). Real data only. `onPressCategory` makes legend rows open the category. */
export function CategoryDonut({ breakdown, totalMinor, totalLabel, currency, onPressCategory }: { breakdown: { category: CategoryId; minor: number; ratio: number }[]; totalMinor: number; totalLabel: string; currency: string; onPressCategory?: (c: CategoryId) => void }) {
  const { s, locale } = useI18n();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
      <DonutChart
        label={breakdown.map((b) => `${s.categories[b.category]} ${formatPercent(b.ratio, locale)}`).join(', ')}
        segments={breakdown.map((b) => ({ value: b.minor, color: toneChart[categoryVisual[b.category].tone] }))}
        centerTop={formatMoney(totalMinor, currency, locale)}
        centerBottom={totalLabel}
      />
      <View style={{ flex: 1, gap: spacing.sm }}>
        {breakdown.slice(0, 6).map((b) => {
          const V = categoryVisual[b.category];
          const row = (
            <>
              <V.icon size={18} strokeWidth={sizes.iconStroke} color={colors.tone[V.tone].fg} />
              <Text variant="body" style={{ flex: 1, color: colors.text, fontSize: 14 }} numberOfLines={1}>{s.categories[b.category]}</Text>
              <Text variant="body" numeric style={{ fontSize: 14 }}>{formatPercent(b.ratio, locale)}</Text>
            </>
          );
          return onPressCategory ? (
            <Pressable
              key={b.category}
              onPress={() => onPressCategory(b.category)}
              accessibilityRole="button"
              accessibilityLabel={`${s.categories[b.category]} ${formatPercent(b.ratio, locale)}`}
              hitSlop={{ top: 4, bottom: 4 }}
              style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 28, opacity: pressed ? 0.7 : 1 })}
            >
              {row}
            </Pressable>
          ) : (
            <View key={b.category} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>{row}</View>
          );
        })}
      </View>
    </View>
  );
}
