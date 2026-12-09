import { Pressable, View } from 'react-native';
import { colors, fonts, sizes, spacing } from '../theme/tokens';
import { Text } from './Text';

export function SectionHeader({ title, actionLabel, onAction }: { title: string; actionLabel?: string; onAction?: () => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.xs }}>
      <Text variant="title" accessibilityRole="header">{title}</Text>
      {actionLabel && onAction ? (
        <Pressable onPress={onAction} accessibilityRole="button" accessibilityLabel={`${actionLabel}: ${title}`} style={{ minHeight: sizes.minTouch, justifyContent: 'center', paddingLeft: spacing.md }}>
          <Text variant="body" style={{ color: colors.accentText, fontFamily: fonts.semibold }}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}
