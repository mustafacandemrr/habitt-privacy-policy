import type { LucideIcon } from 'lucide-react-native';
import { View } from 'react-native';
import { colors, sizes, spacing } from '../theme/tokens';
import { Text } from './Text';

/**
 * Read-only label/value row with an outline icon, used inside a Card
 * (İşlem Detayı: Tarih, Ödeme Yöntemi, Kategori, Açıklama). `stacked` puts the value under the label for long text.
 */
export function InfoRow({ icon: Icon, label, value, stacked = false, showDivider = false }: { icon: LucideIcon; label: string; value: string; stacked?: boolean; showDivider?: boolean }) {
  return (
    <View
      accessible
      accessibilityLabel={`${label}: ${value}`}
      style={{ flexDirection: 'row', alignItems: stacked ? 'flex-start' : 'center', gap: spacing.md, paddingVertical: spacing.md + 2, minHeight: sizes.minTouch, borderBottomWidth: showDivider ? 1 : 0, borderBottomColor: colors.divider }}
    >
      <Icon size={sizes.icon} strokeWidth={sizes.iconStroke} color={colors.muted} />
      {stacked ? (
        <View style={{ flex: 1, gap: spacing.xs }}>
          <Text variant="body" style={{ color: colors.text }}>{label}</Text>
          <Text variant="bodyStrong">{value}</Text>
        </View>
      ) : (
        <>
          <Text variant="body" style={{ flexShrink: 0, color: colors.text }}>{label}</Text>
          <Text variant="bodyStrong" numeric style={{ flex: 1, textAlign: 'right' }}>{value}</Text>
        </>
      )}
    </View>
  );
}
