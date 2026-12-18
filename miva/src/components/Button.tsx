import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react-native';
import { useRef } from 'react';
import { Pressable, View } from 'react-native';
import { colors, elevation, fonts, radius, sizes, spacing } from '../theme/tokens';
import { Text } from './Text';

type Variant = 'primary' | 'secondary' | 'soft' | 'danger';

/** Pink pill (primary), outlined pill (secondary), raised surface pill (soft, İşlem Detayı "Düzenle"), soft red pill (danger). */
export function Button({ label, onPress, variant = 'primary', icon: Icon, disabled, repeat, leading }: { label: string; onPress: () => void; variant?: Variant; icon?: LucideIcon; disabled?: boolean; repeat?: boolean; leading?: ReactNode }) {
  // A second tap within 500 ms is ignored: on a phone the screen stays tappable while it closes, so a quick
  // double tap on "Save" could save twice and go back two screens (emulator review 2026-12-18).
  // `repeat` turns this off for buttons meant to be tapped in a row, like onboarding's "Next".
  // Keyed by label: a button that turns into another one in place (Start Challenge → Add Savings) is a new action.
  const last = useRef({ at: 0, label: '' });
  const press = () => {
    const now = Date.now();
    const guard = !repeat && !(globalThis as { __mivaNoTapGuard?: boolean }).__mivaNoTapGuard;
    if (guard && last.current.label === label && now - last.current.at < 500) return;
    last.current = { at: now, label };
    onPress();
  };
  const fg = variant === 'primary' ? colors.onAccent : variant === 'danger' ? colors.error : variant === 'soft' ? colors.textStrong : colors.accentText;
  return (
    <Pressable
      onPress={press}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      style={({ pressed }) => [variant === 'soft' ? elevation : null, {
        minHeight: sizes.buttonHeight,
        borderRadius: radius.pill,
        paddingHorizontal: spacing.xl,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.sm,
        backgroundColor: variant === 'primary' ? colors.accent : variant === 'danger' ? '#FDE3E8' : colors.surface,
        borderWidth: variant === 'secondary' ? 1.5 : variant === 'soft' ? 1 : 0,
        borderColor: variant === 'soft' ? colors.surfaceBorder : colors.accent,
        opacity: disabled ? 0.5 : pressed ? 0.85 : 1,
      }]}
    >
      {leading}
      {Icon ? <Icon size={sizes.icon} strokeWidth={sizes.iconStroke} color={fg} /> : null}
      <View>
        <Text variant="title" style={{ color: fg, fontFamily: fonts.semibold }}>{label}</Text>
      </View>
    </Pressable>
  );
}
