import { useRef } from 'react';
import { Pressable, TextInput, View, type TextInputInstance } from 'react-native';
import { useI18n } from '../i18n';
import { currencyAffix, decimalSeparator } from '../lib/format';
import { colors, fonts, spacing } from '../theme/tokens';
import { Card } from './Card';
import { Text } from './Text';

/** Large centered amount card ("₺0,00"). Keeps the raw text; parsing happens in the form. */
export function AmountInput({ value, onChange, currency, error, label }: { value: string; onChange: (v: string) => void; currency: string; error?: string; label: string }) {
  const { locale } = useI18n();
  const ref = useRef<TextInputInstance>(null);
  const { symbol, before } = currencyAffix(currency, locale);
  const dec = decimalSeparator(locale);
  const placeholder = `0${dec}00`;
  const sanitize = (t: string) => {
    // digits and one decimal separator with max two decimals
    let out = t.replace(dec === ',' ? /[^0-9,]/g : /[^0-9.]/g, '');
    const i = out.indexOf(dec);
    if (i >= 0) out = out.slice(0, i + 1) + out.slice(i + 1).replace(new RegExp(`\\${dec}`, 'g'), '').slice(0, 2);
    return out.replace(/^0+(?=\d)/, '').slice(0, 12);
  };
  const big = { fontFamily: fonts.bold, fontSize: 40, lineHeight: 50, color: colors.textStrong };
  return (
    <View style={{ gap: spacing.xs }}>
      <Pressable onPress={() => ref.current?.focus()} accessible={false}>
        <Card style={{ minHeight: 96, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.lg, borderColor: error ? colors.error : colors.surfaceBorder }}>
          {before ? <Text style={big}>{symbol}</Text> : null}
          <TextInput
            ref={ref}
            value={value}
            onChangeText={(t) => onChange(sanitize(t))}
            placeholder={placeholder}
            placeholderTextColor={colors.textStrong}
            keyboardType="decimal-pad"
            inputMode="decimal"
            accessibilityLabel={label}
            selectionColor={colors.accent}
            style={[big, { width: Math.max(1, (value || placeholder).length) * 24 + 6, maxWidth: '80%', textAlign: before ? 'left' : 'right', padding: 0, fontVariant: ['tabular-nums'], outlineStyle: 'none' } as object]}
          />
          {!before ? <Text style={big}>{` ${symbol}`}</Text> : null}
        </Card>
      </Pressable>
      {error ? <Text variant="caption" accessibilityRole="alert" style={{ color: colors.error, textAlign: 'center' }}>{error}</Text> : null}
    </View>
  );
}
