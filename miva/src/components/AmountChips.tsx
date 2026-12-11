import { Pressable, View } from 'react-native';
import { fill, useI18n } from '../i18n';
import { formatMoneyShort } from '../lib/format';
import { colors, fonts, radius, sizes, spacing } from '../theme/tokens';
import { Text } from './Text';

/** Quick amounts per currency (Add Savings "$10 $25 $50 $100 $200"). Minor units. */
const QUICK: Record<string, number[]> = {
  USD: [1000, 2500, 5000, 10000, 20000],
  TRY: [10000, 25000, 50000, 100000, 200000],
  EUR: [1000, 2500, 5000, 10000, 20000],
  BRL: [5000, 10000, 25000, 50000, 100000],
};

/** Pill chips that fill the amount; the chip matching the current amount is filled pink. */
export function AmountChips({ currency, valueMinor, onPick, count = 5 }: { currency: string; valueMinor: number | null; onPick: (minor: number) => void; count?: number }) {
  const { s, locale } = useI18n();
  const amounts = (QUICK[currency] ?? QUICK.USD).slice(0, count);
  return (
    <View style={{ flexDirection: 'row', gap: spacing.sm }}>
      {amounts.map((a) => {
        const label = formatMoneyShort(a, currency, locale);
        const on = valueMinor === a;
        return (
          <Pressable
            key={a}
            onPress={() => onPick(a)}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            accessibilityLabel={fill(s.contrib.quick, { amount: label })}
            style={{ flex: 1, minHeight: sizes.minTouch - 6, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? colors.accent : colors.surface, borderWidth: 1, borderColor: colors.surfaceBorder }}
          >
            <Text variant="caption" numeric numberOfLines={1} style={{ fontFamily: fonts.semibold, color: on ? colors.onAccent : colors.text }}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
