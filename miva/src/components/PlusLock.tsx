import { router } from 'expo-router';
import { Crown } from 'lucide-react-native';
import { View } from 'react-native';
import { useI18n } from '../i18n';
import { colors, spacing } from '../theme/tokens';
import { Button } from './Button';
import { Card } from './Card';
import { IconCircle } from './IconCircle';
import { Text } from './Text';

/** Shown in place of a Plus-only screen or form on the free plan; opens the Miva Plus screen. */
export function PlusLock({ title, body }: { title: string; body: string }) {
  const { s } = useI18n();
  return (
    <Card style={{ padding: spacing.lg, alignItems: 'center', gap: spacing.md }}>
      <IconCircle icon={Crown} tone="yellow" size={72} iconSize={34} />
      <View style={{ gap: spacing.xs, alignItems: 'center' }}>
        <Text variant="title" accessibilityRole="header" style={{ textAlign: 'center' }}>{title}</Text>
        <Text variant="body" style={{ textAlign: 'center', color: colors.text }}>{body}</Text>
      </View>
      <View style={{ alignSelf: 'stretch' }}>
        <Button icon={Crown} label={s.plus.seePlus} onPress={() => router.push('/plus')} />
      </View>
    </Card>
  );
}
