import { View } from 'react-native';
import { colors, spacing } from '../theme/tokens';
import { Text } from './Text';

/** Rounds up to 1, 2, 2.5 or 5 × 10ⁿ so the axis shows tidy steps. */
export function niceMax(v: number) {
  if (v <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  for (const m of [1, 2, 2.5, 5, 10]) if (m * p >= v) return m * p;
  return 10 * p;
}

/**
 * Side-by-side columns per group with a legend and a light y-axis (Income vs Expenses, Comparisons).
 * Real data only; `tick` formats axis values.
 */
export function GroupedBarChart({ groups, series, label, tick, height = 150 }: { groups: { key: string; label: string; values: number[] }[]; series: { label: string; color: string }[]; label: string; tick: (v: number) => string; height?: number }) {
  const max = niceMax(Math.max(0, ...groups.flatMap((g) => g.values)));
  const ticks = [max, max / 2, 0];
  const barW = series.length === 1 ? (groups.length > 8 ? 12 : 22) : groups.length > 4 ? 9 : 18;
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label} style={{ gap: spacing.sm }}>
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: spacing.lg }}>
        {series.map((s) => (
          <View key={s.label} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
            <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: s.color }} />
            <Text variant="caption" style={{ fontSize: 12 }}>{s.label}</Text>
          </View>
        ))}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing.xs }}>
        <View style={{ height: height + 14, justifyContent: 'space-between', alignItems: 'flex-end', marginTop: -7 }}>
          {ticks.map((t) => (
            <Text key={t} variant="caption" numeric numberOfLines={1} style={{ fontSize: 10, lineHeight: 14 }}>{tick(t)}</Text>
          ))}
        </View>
        <View style={{ flex: 1, gap: spacing.xs }}>
          <View style={{ height, flexDirection: 'row', alignItems: 'flex-end', borderBottomWidth: 1, borderBottomColor: colors.divider }}>
            {groups.map((g) => (
              <View key={g.key} style={{ flex: 1, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 3 }}>
                {g.values.map((v, i) => (
                  <View
                    key={series[i].label}
                    style={{ width: barW, height: v > 0 ? Math.max(3, (v / max) * height) : 0, borderTopLeftRadius: 5, borderTopRightRadius: 5, backgroundColor: series[i].color }}
                  />
                ))}
              </View>
            ))}
          </View>
          <View style={{ flexDirection: 'row' }}>
            {groups.map((g) => (
              <Text key={g.key} variant="caption" numberOfLines={1} style={{ flex: 1, textAlign: 'center', fontSize: 11 }}>{g.label}</Text>
            ))}
          </View>
        </View>
      </View>
    </View>
  );
}
