import type { LucideIcon } from 'lucide-react-native';
import { View } from 'react-native';
import { colors, elevation, fontSize, radius, sizes, spacing, type Tone } from '../theme/tokens';
import { IconCircle } from './IconCircle';
import { FitText, Text } from './Text';

/**
 * Tinted tile: icon, label, amount (Toplam Gelir / Toplam Gider).
 * `caption` adds a small line under the value (Trends "Sep", "per month").
 * `surface`: white tile with the icon in a tinted circle (Stats "Income · Expenses · Saved").
 */
export function StatTile({ icon: Icon, tone, label, value, surface = false, valueColor, caption }: { icon: LucideIcon; tone: Tone; label: string; value: string; surface?: boolean; valueColor?: string; caption?: string }) {
  const t = colors.tone[tone];
  if (surface)
    return (
      <View
        accessible
        accessibilityLabel={[label, value, caption].filter(Boolean).join(', ')}
        style={[{ flex: 1, minHeight: 112, borderRadius: radius.card - 4, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.surfaceBorder, alignItems: 'center', justifyContent: 'center', paddingVertical: spacing.md, paddingHorizontal: spacing.xs, gap: 2 }, elevation]}
      >
        <IconCircle icon={Icon} tone={tone} size={36} iconSize={18} />
        <Text variant="caption" numberOfLines={1} style={{ marginTop: 2 }}>{label}</Text>
        <Text variant="title" numeric style={{ fontSize: value.length > 11 ? 13 : value.length > 9 ? 15 : 18, lineHeight: 24, textAlign: 'center', color: valueColor ?? colors.text }}>{value}</Text>
        {caption ? <Text variant="caption" numberOfLines={1} style={{ fontSize: 12 }}>{caption}</Text> : null}
      </View>
    );
  return (
    <View
      accessible
      accessibilityLabel={`${label}, ${value}`}
      style={[{ flex: 1, minHeight: 116, borderRadius: radius.card, backgroundColor: t.bg, borderWidth: 1, borderColor: colors.surfaceBorder, alignItems: 'center', justifyContent: 'center', padding: spacing.md, gap: 2 }, elevation]}
    >
      <Icon size={26} strokeWidth={sizes.iconStroke} color={t.fg} />
      <Text variant="body" style={{ color: t.fg }} numberOfLines={1}>{label}</Text>
      <FitText max={fontSize.statValue} align="center">{value}</FitText>
    </View>
  );
}
