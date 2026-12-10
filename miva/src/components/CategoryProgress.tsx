import { ChevronRight } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import type { CategoryId } from '../data/types';
import { useI18n } from '../i18n';
import { formatPercent } from '../lib/format';
import { colors, radius, sizes, spacing } from '../theme/tokens';
import { categoryVisual } from './categories';
import { IconCircle } from './IconCircle';
import { ProgressBar } from './ProgressBar';
import { Text } from './Text';

/**
 * Category icon, name, caption, percentage and progress bar
 * (İşlem Detayı "Aylık Kategori Durumu", Aylık Bütçe "Kategori Bütçeleri", Bakiye Detayı "Category Breakdown").
 * Without a ratio it shows only the caption (no limit set). `amount` puts the total on the right
 * with a muted percentage (Category Breakdown); `onPress` adds a chevron.
 */
export function CategoryProgress({ category, caption, ratio, amount, onPress }: { category: CategoryId; caption?: string; ratio?: number; amount?: string; onPress?: () => void }) {
  const { s, locale } = useI18n();
  const v = categoryVisual[category];
  const name = s.categories[category];
  const pct = ratio !== undefined ? formatPercent(ratio, locale) : '';
  const body = (
    <>
      <IconCircle icon={v.icon} tone={v.tone} size={44} />
      <View style={{ flex: 1, gap: spacing.xs }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
          <View style={{ flex: 1 }}>
            <Text variant="bodyStrong">{name}</Text>
            {caption ? <Text variant="caption" numeric>{caption}</Text> : null}
          </View>
          {amount ? (
            <>
              <Text variant="caption" numeric>{pct}</Text>
              <Text variant="bodyStrong" numeric>{amount}</Text>
            </>
          ) : ratio !== undefined ? (
            <Text variant="bodyStrong" numeric style={{ color: ratio > 1 ? colors.error : colors.accentText }}>{pct}</Text>
          ) : null}
        </View>
        {ratio !== undefined ? (
          <View style={{ flexDirection: 'row', marginTop: spacing.xs }}>
            <ProgressBar value={ratio} label={`${name}: ${pct}`} />
          </View>
        ) : null}
      </View>
      {onPress ? <ChevronRight size={sizes.icon} strokeWidth={sizes.iconStroke} color={colors.text} /> : null}
    </>
  );
  const style = { flexDirection: 'row' as const, gap: spacing.md, alignItems: 'center' as const, backgroundColor: colors.background, borderRadius: radius.card - 6, padding: spacing.md };
  if (!onPress) return <View style={style}>{body}</View>;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={[name, caption, amount, pct].filter(Boolean).join(', ')} style={({ pressed }) => [style, { opacity: pressed ? 0.8 : 1 }]}>
      {body}
    </Pressable>
  );
}
