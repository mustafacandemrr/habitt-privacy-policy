import { Coins, HandCoins } from 'lucide-react-native';
import { View } from 'react-native';
import type { Contribution } from '../data/types';
import { useI18n } from '../i18n';
import { formatMoney } from '../lib/format';
import { colors, sizes, spacing } from '../theme/tokens';
import { IconCircle } from './IconCircle';
import { Text } from './Text';

/** One deposit or withdrawal (Contribution History): date, note or goal name, signed amount. */
export function ContributionRow({ item, goalName, showDivider }: { item: Contribution; goalName?: string; showDivider: boolean }) {
  const { s, locale } = useI18n();
  const deposit = item.kind === 'deposit';
  const amount = formatMoney(deposit ? item.amountMinor : -item.amountMinor, item.currency, locale, { signed: true });
  const date = new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(new Date(item.date));
  const sub = [goalName, item.note || (deposit ? s.savingsHistory.deposited : s.savingsHistory.withdrew)].filter(Boolean).join(' • ');
  return (
    <View accessible accessibilityLabel={`${date}, ${sub}, ${amount}`} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 56 }}>
      <IconCircle icon={deposit ? Coins : HandCoins} tone={deposit ? 'yellow' : 'pink'} size={sizes.iconCircle} />
      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, alignSelf: 'stretch', borderBottomWidth: showDivider ? 1 : 0, borderBottomColor: colors.divider }}>
        <View style={{ flex: 1, gap: 2, paddingVertical: spacing.sm }}>
          <Text variant="bodyStrong" numberOfLines={1}>{date}</Text>
          <Text variant="caption" numberOfLines={2}>{sub}</Text>
        </View>
        <Text variant="bodyStrong" numeric style={{ color: deposit ? colors.positive : colors.accentText }}>{amount}</Text>
      </View>
    </View>
  );
}
