import { Delete } from 'lucide-react-native';
import { Image, Pressable, View } from 'react-native';
import { fill, useI18n } from '../i18n';
import { PASSCODE_LENGTH } from '../lib/passcode';
import { mascots } from '../theme/mascots';
import { colors, elevation, fonts, sizes, spacing } from '../theme/tokens';
import { Text } from './Text';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'] as const;

/**
 * Passcode entry: cat avatar, title, caption, four dots, message line and a round number keypad.
 * Controlled: the parent owns `value` and reacts when it reaches PASSCODE_LENGTH.
 */
export function PinPad({ title, subtitle, message, error = false, value, onChange, disabled = false }: { title: string; subtitle: string; message?: string; error?: boolean; value: string; onChange: (v: string) => void; disabled?: boolean }) {
  const { s } = useI18n();
  const press = (k: (typeof KEYS)[number]) => {
    if (disabled) return;
    if (k === 'del') onChange(value.slice(0, -1));
    else if (value.length < PASSCODE_LENGTH) onChange(value + k);
  };
  return (
    <View style={{ alignItems: 'center', gap: spacing.lg, width: '100%', maxWidth: 360, alignSelf: 'center' }}>
      <View style={{ width: 88, height: 88, borderRadius: 44, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', ...elevation }}>
        <Image source={mascots.avatar} style={{ width: 80, height: 80 }} resizeMode="contain" accessibilityIgnoresInvertColors />
      </View>
      <View style={{ alignItems: 'center', gap: spacing.xs, paddingHorizontal: spacing.lg }}>
        <Text variant="heading" accessibilityRole="header" style={{ textAlign: 'center' }}>{title}</Text>
        <Text variant="body" style={{ textAlign: 'center' }}>{subtitle}</Text>
      </View>
      <View accessible accessibilityLabel={fill(s.lock.dots, { n: String(value.length) })} style={{ flexDirection: 'row', gap: spacing.lg, paddingVertical: spacing.xs }}>
        {Array.from({ length: PASSCODE_LENGTH }, (_, i) => (
          <View key={i} style={{ width: sizes.pinDot, height: sizes.pinDot, borderRadius: sizes.pinDot / 2, borderWidth: 1.5, borderColor: error ? colors.error : colors.accent, backgroundColor: i < value.length ? (error ? colors.error : colors.accent) : 'transparent' }} />
        ))}
      </View>
      <Text variant="caption" accessibilityLiveRegion="polite" style={{ minHeight: 36, textAlign: 'center', color: error ? colors.error : colors.muted, paddingHorizontal: spacing.lg }}>{message ?? ''}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: spacing.xl, rowGap: spacing.md, width: sizes.pinKey * 3 + spacing.xl * 2 }}>
        {KEYS.map((k, i) =>
          k === '' ? (
            <View key={i} style={{ width: sizes.pinKey, height: sizes.pinKey }} />
          ) : (
            <Pressable
              key={i}
              onPress={() => press(k)}
              disabled={disabled}
              accessibilityRole="button"
              accessibilityLabel={k === 'del' ? s.lock.delete : k}
              style={({ pressed }) => ({
                width: sizes.pinKey,
                height: sizes.pinKey,
                borderRadius: sizes.pinKey / 2,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: k === 'del' ? 'transparent' : pressed ? colors.tabActiveBg : colors.surface,
                borderWidth: k === 'del' ? 0 : 1,
                borderColor: colors.surfaceBorder,
                opacity: disabled ? 0.45 : 1,
              })}
            >
              {k === 'del' ? (
                <Delete size={sizes.icon + 4} strokeWidth={sizes.iconStroke} color={colors.text} />
              ) : (
                <Text variant="heading" allowFontScaling={false} style={{ fontFamily: fonts.semibold, color: colors.textStrong }}>{k}</Text>
              )}
            </Pressable>
          ),
        )}
      </View>
    </View>
  );
}
