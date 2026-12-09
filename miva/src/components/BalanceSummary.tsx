import { mascots, type MascotKey } from '../theme/mascots';
import { useState } from 'react';
import { Image, View, useWindowDimensions } from 'react-native';
import { fill, useI18n } from '../i18n';
import { formatMoney, formatPercent } from '../lib/format';
import { colors, fonts, fontSize, spacing } from '../theme/tokens';
import { Card } from './Card';
import { ProgressBar } from './ProgressBar';
import { Text } from './Text';


/**
 * Big amounts must stay on one line: shrink to the measured column width instead of wrapping or clipping
 * (react-native-web has no adjustsFontSizeToFit). ≈0.6 em per glyph for Figtree bold tabular digits.
 */
function fitSize(text: string, width: number) {
  if (!width) return fontSize.display;
  return Math.max(fontSize.title, Math.min(fontSize.display, Math.floor(width / (text.length * 0.6))));
}

/**
 * Big amount card with "of …" line, progress and a mascot on the right.
 * Home: Available Balance (cat-heart). Savings: Total Saved (cat-jar).
 */
export function BalanceSummary({ availableMinor, budgetMinor, ratio, currency, label, ofTemplate, mascot = 'heart' }: { availableMinor: number; budgetMinor: number; ratio: number; currency: string; label?: string; ofTemplate?: string; mascot?: MascotKey }) {
  const { s, locale } = useI18n();
  const title = label ?? s.home.availableBalance;
  const amount = formatMoney(availableMinor, currency, locale, { signed: availableMinor < 0 });
  const of = fill(ofTemplate ?? s.home.ofBudget, { amount: formatMoney(budgetMinor, currency, locale) });
  const pct = formatPercent(ratio, locale);
  const [colWidth, setColWidth] = useState(0);
  const size = fitSize(amount, colWidth);
  // Narrow windows (small phones, large text, zoom): shrink the mascot so money never truncates.
  const { width, fontScale } = useWindowDimensions();
  const compact = width / fontScale < 370;
  return (
    <Card style={{ paddingHorizontal: spacing.xl, paddingVertical: spacing.lg, flexDirection: 'row', overflow: 'hidden' }}>
      <View style={{ flex: 1, gap: spacing.xs, zIndex: 1 }} onLayout={(e) => setColWidth(e.nativeEvent.layout.width)} accessible accessibilityLabel={`${title} ${amount}, ${of}, ${pct}`}>
        <Text variant="body" style={{ fontFamily: fonts.medium }}>{title}</Text>
        <Text
          variant="display"
          numeric
          numberOfLines={1}
          style={[{ fontSize: size, lineHeight: size + 8 }, availableMinor < 0 ? { color: colors.error } : null]}
        >
          {amount}
        </Text>
        <Text variant="body" numeric>{of}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginTop: spacing.sm, paddingRight: spacing.lg }}>
          <ProgressBar value={ratio} label={title} />
          <Text variant="bodyStrong" numeric style={{ color: colors.accentText }}>{pct}</Text>
        </View>
      </View>
      <Image
        source={mascots[mascot]}
        accessibilityIgnoresInvertColors
        accessible={false}
        resizeMode="contain"
        style={{ width: compact ? 84 : 120, height: compact ? 81 : 115, alignSelf: 'center', marginRight: -spacing.sm }}
      />
    </Card>
  );
}
