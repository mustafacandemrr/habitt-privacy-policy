import { ChevronRight } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { signed, type Transaction } from '../data/types';
import { useI18n } from '../i18n';
import { formatMoney, formatTime, formatTxnDate } from '../lib/format';
import { colors, sizes, spacing } from '../theme/tokens';
import { categoryVisual } from './categories';
import { IconCircle } from './IconCircle';
import { Text } from './Text';

/**
 * variant "recent" (Home): title = note or category, subtitle = relative date.
 * variant "history": title = category, subtitle = note • time, trailing chevron.
 */
export function TransactionRow({ txn, onPress, showDivider, variant = 'recent' }: { txn: Transaction; onPress: () => void; showDivider: boolean; variant?: 'recent' | 'history' }) {
  const { s, locale } = useI18n();
  const v = categoryVisual[txn.category];
  const cat = s.categories[txn.category];
  const amount = formatMoney(signed(txn), txn.currency, locale, { signed: true });
  const title = variant === 'history' ? cat : txn.note || cat;
  const sub = variant === 'history' ? [txn.note, formatTime(txn.date, locale)].filter(Boolean).join(' • ') : formatTxnDate(txn.date, locale, s);
  const positive = txn.kind === 'income' && txn.amountMinor > 0;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${cat}, ${sub}, ${amount}`}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 58, opacity: pressed ? 0.7 : 1 })}
    >
      <IconCircle icon={v.icon} tone={txn.kind === 'income' ? 'green' : v.tone} size={sizes.iconCircle} />
      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, alignSelf: 'stretch', borderBottomWidth: showDivider ? 1 : 0, borderBottomColor: colors.divider }}>
        <View style={{ flex: 1, gap: 2, paddingVertical: spacing.sm }}>
          <Text variant="bodyStrong" numberOfLines={1}>{title}</Text>
          <Text variant="caption" numberOfLines={1}>{sub}</Text>
        </View>
        <Text variant="bodyStrong" numeric style={{ color: positive ? colors.positive : colors.text }}>{amount}</Text>
        {variant === 'history' ? <ChevronRight size={18} strokeWidth={sizes.iconStroke} color={colors.muted} /> : null}
      </View>
    </Pressable>
  );
}
