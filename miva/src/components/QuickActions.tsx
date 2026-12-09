import type { LucideIcon } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { spacing, sizes, type Tone } from '../theme/tokens';
import { Card } from './Card';
import { IconCircle } from './IconCircle';
import { Text } from './Text';

export type QuickAction = { key: string; label: string; icon: LucideIcon; tone: Tone; primary?: boolean; onPress: () => void };

export function QuickActions({ actions }: { actions: QuickAction[] }) {
  return (
    <Card style={{ flexDirection: 'row', paddingVertical: spacing.md, paddingHorizontal: spacing.xs }}>
      {actions.map((a) => (
        <Pressable
          key={a.key}
          onPress={a.onPress}
          accessibilityRole="button"
          accessibilityLabel={a.label.replace(/\n/g, " ")}
          style={({ pressed }) => ({ flex: 1, alignItems: 'center', gap: spacing.xs + 2, minHeight: sizes.minTouch, opacity: pressed ? 0.7 : 1 })}
        >
          <IconCircle icon={a.icon} tone={a.tone} size={sizes.actionCircle} filled={a.primary} />
          <View style={{ minHeight: 32, justifyContent: 'center' }}>
            <Text variant="captionStrong" style={{ textAlign: 'center', lineHeight: 16 }}>{a.label}</Text>
          </View>
        </Pressable>
      ))}
    </Card>
  );
}
