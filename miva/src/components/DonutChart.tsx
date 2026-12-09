import { View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { colors } from '../theme/tokens';
import { Text } from './Text';

/** Donut from real values only (Anti-Slop: no fake charts). Segments are drawn clockwise from 12 o'clock. */
export function DonutChart({ segments, size = 148, stroke = 22, centerTop, centerBottom, label }: { segments: { value: number; color: string }[]; size?: number; stroke?: number; centerTop: string; centerBottom: string; label: string }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const total = segments.reduce((s, x) => s + x.value, 0);
  let offset = 0;
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label} style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={colors.progressTrack} strokeWidth={stroke} fill="none" />
        {total > 0
          ? segments.map((seg, i) => {
              const len = (seg.value / total) * c;
              const el = (
                <Circle
                  key={i}
                  cx={size / 2}
                  cy={size / 2}
                  r={r}
                  stroke={seg.color}
                  strokeWidth={stroke}
                  fill="none"
                  strokeDasharray={`${Math.max(0, len - 1.5)} ${c}`}
                  strokeDashoffset={-offset}
                  transform={`rotate(-90 ${size / 2} ${size / 2})`}
                />
              );
              offset += len;
              return el;
            })
          : null}
      </Svg>
      <Text variant="bodyStrong" numeric style={{ fontSize: centerTop.length > 11 ? 12 : 15, lineHeight: centerTop.length > 11 ? 15 : 19, maxWidth: size - stroke * 2 - 4, textAlign: 'center' }}>{centerTop}</Text>
      <Text variant="caption" style={{ fontSize: 11 }}>{centerBottom}</Text>
    </View>
  );
}
