import { mascots } from '../theme/mascots';
import { Image, View, useWindowDimensions } from 'react-native';
import { fill, useI18n } from '../i18n';
import { formatMoney, formatPercent } from '../lib/format';
import { colors, fonts, fontSize, spacing } from '../theme/tokens';
import { Card } from './Card';
import { ProgressBar } from './ProgressBar';
import { Text } from './Text';

const mascot = mascots.heart;

/** Long amounts step down in size instead of clipping (react-native-web has no adjustsFontSizeToFit). */
function displayFit(text: string) {
  if (text.length <= 10) return null;
  const size = text.length <= 12 ? fontSize.display - 6 : fontSize.heading;
  return { fontSize: size, lineHeight: size + 8 };
}

export function BalanceSummary({ availableMinor, budgetMinor, ratio, currency }: { availableMinor: number; budgetMinor: number; ratio: number; currency: string }) {
  const { s, locale } = useI18n();
  const amount = formatMoney(availableMinor, currency, locale, { signed: availableMinor < 0 });
  const of = fill(s.home.ofBudget, { amount: formatMoney(budgetMinor, currency, locale) });
  const pct = formatPercent(ratio, locale);
  // Narrow windows (small phones, large text, zoom): shrink the mascot so money never truncates.
  const { width, fontScale } = useWindowDimensions();
  const compact = width / fontScale < 370;
  return (
    <Card style={{ paddingHorizontal: spacing.xl, paddingVertical: spacing.lg, flexDirection: 'row', overflow: 'hidden' }}>
      <View style={{ flex: 1, gap: spacing.xs, zIndex: 1 }} accessible accessibilityLabel={`${s.home.availableBalance} ${amount}, ${of}, ${pct}`}>
        <Text variant="body" style={{ fontFamily: fonts.medium }}>{s.home.availableBalance}</Text>
        <Text
          variant="display"
          numeric
          style={[displayFit(amount), availableMinor < 0 ? { color: colors.error } : null]}
        >
          {amount}
        </Text>
        <Text variant="body" numeric>{of}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginTop: spacing.sm, paddingRight: spacing.lg }}>
          <ProgressBar value={ratio} label={s.home.availableBalance} />
          <Text variant="bodyStrong" numeric style={{ color: colors.accentText }}>{pct}</Text>
        </View>
      </View>
      <Image
        source={mascot}
        accessibilityIgnoresInvertColors
        accessible={false}
        resizeMode="contain"
        style={{ width: compact ? 84 : 120, height: compact ? 81 : 115, alignSelf: 'center', marginRight: -spacing.sm }}
      />
    </Card>
  );
}
