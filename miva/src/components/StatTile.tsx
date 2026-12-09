import type { LucideIcon } from 'lucide-react-native';
import { View } from 'react-native';
import { colors, elevation, fontSize, radius, sizes, spacing, type Tone } from '../theme/tokens';
import { Text } from './Text';

/** Tinted tile: icon, label, amount (Toplam Gelir / Toplam Gider). */
export function StatTile({ icon: Icon, tone, label, value }: { icon: LucideIcon; tone: Tone; label: string; value: string }) {
  const t = colors.tone[tone];
  return (
    <View
      accessible
      accessibilityLabel={`${label}, ${value}`}
      style={[{ flex: 1, minHeight: 116, borderRadius: radius.card, backgroundColor: t.bg, borderWidth: 1, borderColor: colors.surfaceBorder, alignItems: 'center', justifyContent: 'center', padding: spacing.md, gap: 2 }, elevation]}
    >
      <Icon size={26} strokeWidth={sizes.iconStroke} color={t.fg} />
      <Text variant="body" style={{ color: t.fg }} numberOfLines={1}>{label}</Text>
      <Text variant="title" numeric style={{ fontSize: value.length > 12 ? fontSize.title : fontSize.statValue, lineHeight: 28, textAlign: 'center' }}>{value}</Text>
    </View>
  );
}
