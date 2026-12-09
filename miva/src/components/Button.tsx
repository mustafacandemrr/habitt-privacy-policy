import type { LucideIcon } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { colors, elevation, fonts, radius, sizes, spacing } from '../theme/tokens';
import { Text } from './Text';

type Variant = 'primary' | 'secondary' | 'soft' | 'danger';

/** Pink pill (primary), outlined pill (secondary), raised surface pill (soft, İşlem Detayı "Düzenle"), soft red pill (danger). */
export function Button({ label, onPress, variant = 'primary', icon: Icon, disabled }: { label: string; onPress: () => void; variant?: Variant; icon?: LucideIcon; disabled?: boolean }) {
  const fg = variant === 'primary' ? colors.onAccent : variant === 'danger' ? colors.error : variant === 'soft' ? colors.textStrong : colors.accentText;
  return (
    <Pressable
      onPress={onPress}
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
      {Icon ? <Icon size={sizes.icon} strokeWidth={sizes.iconStroke} color={fg} /> : null}
      <View>
        <Text variant="title" style={{ color: fg, fontFamily: fonts.semibold }}>{label}</Text>
      </View>
    </Pressable>
  );
}
