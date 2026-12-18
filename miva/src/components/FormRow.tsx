import { ChevronRight } from './icons';
import type { LucideIcon } from 'lucide-react-native';
import { Pressable, Switch, TextInput, View } from 'react-native';
import { colors, elevation, fonts, fontSize, radius, sizes, spacing } from '../theme/tokens';
import { Text } from './Text';

const rowStyle = {
  minHeight: sizes.inputHeight + 4,
  borderRadius: radius.control + 6,
  backgroundColor: colors.surface,
  borderWidth: 1,
  borderColor: colors.surfaceBorder,
  paddingHorizontal: spacing.lg,
  flexDirection: 'row' as const,
  alignItems: 'center' as const,
  gap: spacing.md,
};

/** Tappable row: icon, label/value, chevron (Tarih, Ödeme Yöntemi). */
export function PickerRow({ icon: Icon, label, value, onPress, showLabel = false }: { icon: LucideIcon; label: string; value?: string; onPress: () => void; showLabel?: boolean }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={value ? `${label}: ${value}` : label} style={({ pressed }) => [rowStyle, elevation, { opacity: pressed ? 0.8 : 1 }]}>
      <Icon size={sizes.icon} strokeWidth={sizes.iconStroke} color={colors.muted} />
      {showLabel ? (
        <>
          <Text variant="bodyStrong" style={{ flex: 1 }} numberOfLines={1}>{label}</Text>
          {value ? <Text variant="body">{value}</Text> : null}
        </>
      ) : (
        <Text variant="bodyStrong" style={{ flex: 1 }} numberOfLines={1}>{value ?? label}</Text>
      )}
      <ChevronRight size={sizes.icon} strokeWidth={sizes.iconStroke} color={colors.text} />
    </Pressable>
  );
}

/** Label + switch (Tekrarlayan Gider). */
export function ToggleRow({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <View style={[rowStyle, elevation]}>
      <Text variant="bodyStrong" style={{ flex: 1 }}>{label}</Text>
      <Switch
        value={value}
        onValueChange={onChange}
        accessibilityLabel={label}
        trackColor={{ false: colors.progressTrack, true: colors.accent }}
        thumbColor={colors.onAccent}
        {...({ activeThumbColor: colors.onAccent } as object)}
      />
    </View>
  );
}

/** Single-line text input in a pill row (Açıklama). */
/** `kind` sets the keyboard, autofill and hiding for account fields (email, new or current password, name). */
type FieldKind = 'text' | 'email' | 'password' | 'newPassword' | 'name';
const KIND: Record<FieldKind, object> = {
  text: {},
  name: { autoComplete: 'name', textContentType: 'name', autoCapitalize: 'words' },
  email: { autoComplete: 'email', textContentType: 'emailAddress', keyboardType: 'email-address', inputMode: 'email', autoCapitalize: 'none', autoCorrect: false },
  password: { autoComplete: 'current-password', textContentType: 'password', secureTextEntry: true, autoCapitalize: 'none', autoCorrect: false },
  newPassword: { autoComplete: 'new-password', textContentType: 'newPassword', secureTextEntry: true, autoCapitalize: 'none', autoCorrect: false },
};

export function TextField({ value, onChange, placeholder, label, maxLength = 80, decimal = false, error = false, prefix, kind = 'text' }: { value: string; onChange: (v: string) => void; placeholder: string; label: string; maxLength?: number; decimal?: boolean; error?: boolean; prefix?: string; kind?: FieldKind }) {
  return (
    <View style={[rowStyle, elevation, error ? { borderColor: colors.error } : null]}>
      {prefix ? <Text variant="bodyStrong" numeric>{prefix}</Text> : null}
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        accessibilityLabel={label}
        maxLength={maxLength}
        keyboardType={decimal ? 'decimal-pad' : 'default'}
        inputMode={decimal ? 'decimal' : 'text'}
        returnKeyType="done"
        {...KIND[kind]}
        style={{ flex: 1, minHeight: sizes.inputHeight, fontFamily: fonts.regular, fontSize: fontSize.body, color: colors.text, outlineStyle: 'none' } as object}
      />
    </View>
  );
}

/** Small section label above a form block ("Kategori Seç", "Tarih"). */
export function FieldLabel({ children, hint }: { children: string; hint?: string }) {
  return (
    <Text variant="title" style={{ marginTop: spacing.sm }}>
      {children}
      {hint ? <Text variant="title" style={{ color: colors.accentText, fontFamily: fonts.regular }}>{` ${hint}`}</Text> : null}
    </Text>
  );
}
