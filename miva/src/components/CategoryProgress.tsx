import { View } from 'react-native';
import type { CategoryId } from '../data/types';
import { useI18n } from '../i18n';
import { formatPercent } from '../lib/format';
import { colors, radius, spacing } from '../theme/tokens';
import { categoryVisual } from './categories';
import { IconCircle } from './IconCircle';
import { ProgressBar } from './ProgressBar';
import { Text } from './Text';

/**
 * Category icon, name, "spent / limit" caption, percentage and progress bar
 * (İşlem Detayı "Aylık Kategori Durumu", Aylık Bütçe "Kategori Bütçeleri").
 * Without a ratio it shows only the caption (no limit set).
 */
export function CategoryProgress({ category, caption, ratio }: { category: CategoryId; caption: string; ratio?: number }) {
  const { s, locale } = useI18n();
  const v = categoryVisual[category];
  const name = s.categories[category];
  return (
    <View style={{ flexDirection: 'row', gap: spacing.md, alignItems: 'center', backgroundColor: colors.background, borderRadius: radius.card - 6, padding: spacing.md }}>
      <IconCircle icon={v.icon} tone={v.tone} size={44} />
      <View style={{ flex: 1, gap: spacing.xs }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
          <View style={{ flex: 1 }}>
            <Text variant="bodyStrong">{name}</Text>
            <Text variant="caption" numeric>{caption}</Text>
          </View>
          {ratio !== undefined ? (
            <Text variant="bodyStrong" numeric style={{ color: ratio > 1 ? colors.error : colors.accentText }}>{formatPercent(ratio, locale)}</Text>
          ) : null}
        </View>
        {ratio !== undefined ? (
          <View style={{ flexDirection: 'row', marginTop: spacing.xs }}>
            <ProgressBar value={ratio} label={`${name}: ${formatPercent(ratio, locale)}`} />
          </View>
        ) : null}
      </View>
    </View>
  );
}
