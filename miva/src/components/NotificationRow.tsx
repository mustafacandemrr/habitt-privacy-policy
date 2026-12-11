import type { LucideIcon } from 'lucide-react-native';
import { Pressable, Switch, View } from 'react-native';
import { colors, elevation, radius, spacing, type Tone } from '../theme/tokens';
import { IconCircle } from './IconCircle';
import { Text } from './Text';

const box = { flexDirection: 'row' as const, alignItems: 'center' as const, gap: spacing.md, backgroundColor: colors.surface, borderRadius: radius.card - 6, borderWidth: 1, borderColor: colors.surfaceBorder, paddingVertical: spacing.md, paddingHorizontal: spacing.lg };

/** Notification settings row: tinted icon, title, caption, switch (settings-suite "Notifications"). */
export function NotificationToggle({ icon, tone, title, body, value, onChange, disabled = false }: { icon: LucideIcon; tone: Tone; title: string; body: string; value: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <View style={[box, elevation, disabled ? { opacity: 0.6 } : null]}>
      <IconCircle icon={icon} tone={tone} size={40} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="bodyStrong">{title}</Text>
        <Text variant="caption">{body}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        disabled={disabled}
        accessibilityLabel={title}
        trackColor={{ false: colors.progressTrack, true: colors.accent }}
        thumbColor={colors.onAccent}
        {...({ activeThumbColor: colors.onAccent } as object)}
      />
    </View>
  );
}

/** One in-app update (or any icon + title + caption action row, e.g. Data & Backup "Export as CSV"); opens the related screen. */
export function NotificationItem({ icon, tone, title, body, onPress }: { icon: LucideIcon; tone: Tone; title: string; body: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${title}. ${body}`} style={({ pressed }) => [box, elevation, { opacity: pressed ? 0.8 : 1 }]}>
      <IconCircle icon={icon} tone={tone} size={40} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="bodyStrong">{title}</Text>
        <Text variant="caption" numeric>{body}</Text>
      </View>
    </Pressable>
  );
}
