import { Crown } from './icons';
import { View } from 'react-native';
import { useI18n } from '../i18n';
import { useOpenPaywall } from '../lib/superwall';
import { colors, spacing } from '../theme/tokens';
import { Button } from './Button';
import { Card } from './Card';
import { IconCircle } from './IconCircle';
import { Text } from './Text';

/** Shown in place of a Plus-only screen or form on the free plan; opens the paywall (Superwall when on, else Miva Plus). */
export function PlusLock({ title, body }: { title: string; body: string }) {
  const { s } = useI18n();
  const openPaywall = useOpenPaywall();
  return (
    <Card style={{ padding: spacing.lg, alignItems: 'center', gap: spacing.md }}>
      <IconCircle icon={Crown} tone="yellow" size={72} iconSize={34} />
      <View style={{ gap: spacing.xs, alignItems: 'center' }}>
        <Text variant="title" accessibilityRole="header" style={{ textAlign: 'center' }}>{title}</Text>
        <Text variant="body" style={{ textAlign: 'center', color: colors.text }}>{body}</Text>
      </View>
      <View style={{ alignSelf: 'stretch' }}>
        <Button icon={Crown} label={s.plus.seePlus} onPress={openPaywall} />
      </View>
    </Card>
  );
}
