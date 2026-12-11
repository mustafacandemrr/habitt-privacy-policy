import { useState } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Line, Path, Stop } from 'react-native-svg';
import { colors, radius, spacing } from '../theme/tokens';
import { niceMax } from './GroupedBarChart';
import { Text } from './Text';

const PAD = 10;

/**
 * Area line chart with tappable points (Trends). The selected point (last by default) shows its value.
 * Values below zero are drawn at zero height only when `min` is 0; otherwise the axis starts at the lowest value.
 */
export function LineChart({ points, label, tick, valueLabel, height = 150 }: { points: { key: string; label: string; value: number; a11y: string }[]; label: string; tick: (v: number) => string; valueLabel: (v: number) => string; height?: number }) {
  const [w, setW] = useState(0);
  const [picked, setSel] = useState(points.length - 1);
  const sel = Math.min(picked, points.length - 1);
  const lo = Math.min(0, ...points.map((p) => p.value));
  const hi = niceMax(Math.max(0, ...points.map((p) => p.value)) - lo) + lo;
  const ticks = [hi, (hi + lo) / 2, lo];
  // Points sit in the middle of equal slots so the month labels below line up with them.
  const x = (i: number) => ((i + 0.5) * w) / points.length;
  const y = (v: number) => PAD + (1 - (v - lo) / (hi - lo || 1)) * (height - 2 * PAD);
  const line = points.map((p, i) => `${i ? 'L' : 'M'}${x(i)},${y(p.value)}`).join(' ');
  const area = `${line} L${x(points.length - 1)},${height - PAD} L${x(0)},${height - PAD} Z`;
  const cur = points[sel];

  return (
    <View style={{ gap: spacing.xs }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing.xs }}>
        <View style={{ height: height - 2 * PAD + 14, marginTop: PAD - 7, justifyContent: 'space-between', alignItems: 'flex-end' }}>
          {ticks.map((t, i) => (
            <Text key={i} variant="caption" numeric numberOfLines={1} style={{ fontSize: 10, lineHeight: 14 }}>{tick(t)}</Text>
          ))}
        </View>
        <View style={{ flex: 1, gap: spacing.xs }}>
          <View accessible accessibilityRole="image" accessibilityLabel={label} style={{ height }} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
            {w > 0 ? (
              <Svg width={w} height={height}>
                <Defs>
                  <LinearGradient id="area" x1="0" y1="0" x2="0" y2="1">
                    <Stop offset="0" stopColor={colors.tone.pink.bg} stopOpacity={0.9} />
                    <Stop offset="1" stopColor={colors.tone.pink.bg} stopOpacity={0.15} />
                  </LinearGradient>
                </Defs>
                <Line x1={0} x2={w} y1={height - PAD} y2={height - PAD} stroke={colors.divider} strokeWidth={1} />
                <Path d={area} fill="url(#area)" />
                <Path d={line} stroke={colors.accent} strokeWidth={2.5} fill="none" strokeLinejoin="round" />
                <Line x1={x(sel)} x2={x(sel)} y1={y(cur.value)} y2={height - PAD} stroke={colors.accent} strokeWidth={1} strokeDasharray="3,3" />
                {points.map((p, i) => (
                  <Circle key={p.key} cx={x(i)} cy={y(p.value)} r={i === sel ? 6 : 4.5} fill={colors.surface} stroke={colors.accent} strokeWidth={2.5} />
                ))}
              </Svg>
            ) : null}
            {w > 0 ? (
              <View pointerEvents="none" style={{ position: 'absolute', top: Math.max(0, y(cur.value) - 34), left: Math.min(Math.max(0, x(sel) - 44), w - 88), width: 88, alignItems: 'center' }}>
                <View style={{ backgroundColor: colors.surface, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.surfaceBorder, paddingHorizontal: spacing.sm, paddingVertical: 2 }}>
                  <Text variant="captionStrong" numeric numberOfLines={1} style={{ color: colors.accentText }}>{valueLabel(cur.value)}</Text>
                </View>
              </View>
            ) : null}
          </View>
          <View style={{ flexDirection: 'row' }}>
            {points.map((p, i) => (
              <Pressable
                key={p.key}
                onPress={() => setSel(i)}
                accessibilityRole="button"
                accessibilityState={{ selected: i === sel }}
                accessibilityLabel={p.a11y}
                hitSlop={{ top: 8, bottom: 8 }}
                style={{ flex: 1, minHeight: 32, alignItems: 'center', justifyContent: 'center' }}
              >
                <Text variant={i === sel ? 'captionStrong' : 'caption'} numberOfLines={1} style={{ fontSize: 11, color: i === sel ? colors.accentText : colors.muted }}>{p.label}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      </View>
    </View>
  );
}
