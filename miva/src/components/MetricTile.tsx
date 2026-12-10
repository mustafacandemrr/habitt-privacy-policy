import { View } from 'react-native';
import { colors, elevation, fontSize, radius, spacing } from '../theme/tokens';
import { Text } from './Text';

/** Compact white tile: big value over a small label (Profile "3 Goals · $3,850 Saved · 128 Days"). */
export function MetricTile({ value, label }: { value: string; label: string }) {
  return (
    <View
      accessible
      accessibilityLabel={`${value} ${label}`}
      style={[{ flex: 1, minHeight: 80, borderRadius: radius.card - 4, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.surfaceBorder, alignItems: 'center', justifyContent: 'center', paddingVertical: spacing.md, paddingHorizontal: spacing.xs, gap: 2 }, elevation]}
    >
      <Text variant="title" numeric numberOfLines={1} style={{ fontSize: value.length > 8 ? fontSize.title : fontSize.statValue, lineHeight: 28 }}>{value}</Text>
      <Text variant="caption" style={{ textAlign: 'center' }}>{label}</Text>
    </View>
  );
}
