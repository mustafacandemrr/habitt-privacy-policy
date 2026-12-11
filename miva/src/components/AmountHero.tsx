import { useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { colors, fontSize, spacing } from '../theme/tokens';
import { fitSize, shrinkToFit } from './BalanceSummary';
import { ProgressBar } from './ProgressBar';
import { Text } from './Text';

/**
 * Centered hero amount with an "of …" line and an optional progress bar + percentage
 * (Balance Detail / Bakiye Detayı header, Daily Limit). The amount never wraps.
 */
export function AmountHero({ amount, caption, ratio, pct, label, color, hideLabel }: { amount: string; caption?: string; ratio?: number; pct?: string; label: string; color?: string; hideLabel?: boolean }) {
  const [w, setW] = useState(0);
  const { fontScale } = useWindowDimensions();
  const size = fitSize(amount, w, fontSize.amountHero, fontScale);
  return (
    <View accessible accessibilityLabel={[label, amount, caption, pct].filter(Boolean).join(', ')} style={{ alignItems: 'center', gap: spacing.xs, paddingHorizontal: spacing.sm }} onLayout={(e) => setW(e.nativeEvent.layout.width - spacing.lg)}>
      {hideLabel ? null : <Text variant="body" style={{ color: colors.muted }}>{label}</Text>}
      <Text variant="display" numeric numberOfLines={1} {...shrinkToFit} style={{ fontSize: size, lineHeight: size + 8, color: color ?? colors.textStrong }}>{amount}</Text>
      {caption ? <Text variant="body" numeric>{caption}</Text> : null}
      {ratio !== undefined ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, alignSelf: 'stretch', marginTop: spacing.sm, paddingHorizontal: spacing.lg }}>
          <ProgressBar value={ratio} label={label} />
          {pct ? <Text variant="title" numeric style={{ color: colors.accentText }}>{pct}</Text> : null}
        </View>
      ) : null}
    </View>
  );
}
