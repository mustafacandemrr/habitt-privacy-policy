import { Pressable, View } from 'react-native';
import type { Transaction } from '../data/types';
import { formatMoney, formatTxnDate } from '../lib/format';
import { colors, sizes, spacing } from '../theme/tokens';
import { categoryVisual } from './categories';
import { IconCircle } from './IconCircle';
import { Text } from './Text';

export function TransactionRow({ txn, onPress, showDivider }: { txn: Transaction; onPress: () => void; showDivider: boolean }) {
  const v = categoryVisual[txn.category];
  const amount = formatMoney(txn.amountMinor, txn.currency, { signed: true });
  const when = formatTxnDate(txn.date);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${txn.title}, ${v.label}, ${when}, ${amount}`}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 58, opacity: pressed ? 0.7 : 1 })}
    >
      <IconCircle icon={v.icon} tone={v.tone} size={sizes.iconCircle} />
      <View
        style={{
          flex: 1,
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.md,
          alignSelf: 'stretch',
          borderBottomWidth: showDivider ? 1 : 0,
          borderBottomColor: colors.divider,
        }}
      >
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="bodyStrong" numberOfLines={1}>{txn.title}</Text>
          <Text variant="caption">{when}</Text>
        </View>
        <Text variant="bodyStrong" numeric style={{ color: txn.amountMinor > 0 ? colors.tone.green.fg : colors.text }}>{amount}</Text>
      </View>
    </Pressable>
  );
}
