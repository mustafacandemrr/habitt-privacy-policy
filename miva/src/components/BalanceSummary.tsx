import { mascots, type MascotKey } from '../theme/mascots';
import { useState } from 'react';
import { Image, Pressable, View, useWindowDimensions } from 'react-native';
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
export function fitSize(text: string, width: number, max: number = fontSize.display, fontScale = 1) {
  if (!width) return max;
  // The phone's text-size setting multiplies every font size, so divide it back out.
  return Math.max(fontSize.title, Math.min(max, Math.floor(width / (text.length * 0.6 * fontScale))));
}

/** Native safety net: iOS and Android shrink one-line text that still does not fit (web ignores these props). */
export const shrinkToFit = { adjustsFontSizeToFit: true, minimumFontScale: 0.5 } as const;

/**
 * Big amount card with "of …" line, progress and a mascot on the right.
 * Home: Available Balance (cat-heart). Savings: Total Saved (cat-jar).
 */
export function BalanceSummary({ availableMinor, budgetMinor, ratio, currency, label, ofTemplate, mascot = 'heart', onPress, hint }: { availableMinor: number; budgetMinor: number; ratio: number; currency: string; label?: string; ofTemplate?: string; mascot?: MascotKey; onPress?: () => void; hint?: string }) {
  const { s, locale } = useI18n();
  const title = label ?? s.home.availableBalance;
  const amount = formatMoney(availableMinor, currency, locale, { signed: availableMinor < 0 });
  const of = fill(ofTemplate ?? s.home.ofBudget, { amount: formatMoney(budgetMinor, currency, locale) });
  const pct = formatPercent(ratio, locale);
  const [colWidth, setColWidth] = useState(0);
  // Narrow windows (small phones, large text, zoom): shrink the mascot so money never truncates.
  const { width, fontScale } = useWindowDimensions();
  const size = fitSize(amount, colWidth, fontSize.display, fontScale);
  const compact = width / fontScale < 370;
  const a11y = `${title} ${amount}, ${of}, ${pct}`;
  const card = (
    <Card style={{ paddingHorizontal: spacing.xl, paddingVertical: spacing.lg, flexDirection: 'row', overflow: 'hidden' }}>
      <View style={{ flex: 1, gap: spacing.xs, zIndex: 1 }} onLayout={(e) => setColWidth(e.nativeEvent.layout.width)} accessible={!onPress} accessibilityLabel={a11y}>
        <Text variant="body" style={{ fontFamily: fonts.medium }}>{title}</Text>
        <Text
          variant="display"
          numeric
          numberOfLines={1}
          {...shrinkToFit}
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
  if (!onPress) return card;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={a11y} accessibilityHint={hint} style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}>
      {card}
    </Pressable>
  );
}
