import { View } from 'react-native';
import { colors, radius, spacing, type Tone } from '../theme/tokens';
import { Text } from './Text';

/**
 * Plain column chart (Gelirler "Aylık Gelir Trendi", Daily Limit "Last 7 Days"). Real data only.
 * The last column is highlighted and labelled with its value; `limit` draws a dashed reference line and
 * bars marked `over` get the strong tint.
 */
export function BarChart({ bars, tone, label, height = 120, limit, highlightLabel, highlightLast = true }: { bars: { key: string; label: string; value: number; over?: boolean }[]; tone: Tone; label: string; height?: number; limit?: number; highlightLabel?: string; highlightLast?: boolean }) {
  const max = Math.max(1, limit ?? 0, ...bars.map((b) => b.value));
  const t = colors.tone[tone];
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label} style={{ gap: spacing.xs }}>
      <View style={{ height: height + 24, flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm }}>
        {limit ? (
          <View style={{ position: 'absolute', left: 0, right: 0, bottom: (limit / max) * height, borderTopWidth: 1.5, borderStyle: 'dashed', borderColor: colors.accent }} />
        ) : null}
        {bars.map((b, i) => {
          const last = i === bars.length - 1;
          return (
            <View key={b.key} style={{ flex: 1, alignItems: 'center', gap: 4 }}>
              {last && highlightLabel ? (
                <View style={{ backgroundColor: colors.surface, borderRadius: radius.pill, paddingHorizontal: 6, paddingVertical: 1, borderWidth: 1, borderColor: colors.surfaceBorder }}>
                  <Text variant="captionStrong" numeric numberOfLines={1} style={{ fontSize: 11 }}>{highlightLabel}</Text>
                </View>
              ) : null}
              <View
                style={{
                  width: '72%',
                  maxWidth: 34,
                  height: Math.max(3, (b.value / max) * height),
                  borderTopLeftRadius: 8,
                  borderTopRightRadius: 8,
                  borderBottomLeftRadius: 3,
                  borderBottomRightRadius: 3,
                  // Strong tint marks the latest bar (trend) or bars above the limit (Last 7 Days).
                  backgroundColor: b.over || (highlightLast && last) ? t.fg : t.bg,
                }}
              />
            </View>
          );
        })}
      </View>
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        {bars.map((b, i) => (
          <Text key={b.key} variant="caption" numberOfLines={1} style={{ flex: 1, textAlign: 'center', fontSize: 11, color: i === bars.length - 1 ? colors.text : colors.muted }}>{b.label}</Text>
        ))}
      </View>
    </View>
  );
}
