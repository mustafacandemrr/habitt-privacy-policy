import { ArrowDown, ArrowUp } from 'lucide-react-native';
import { View } from 'react-native';
import { colors } from '../theme/tokens';
import { Text } from './Text';

/**
 * ▲ +8% / ▼ -12% (Comparisons, Monthly Report). Green when the change is good for the user
 * (more income, less spending), red when it is not; "–" when there is nothing to compare with.
 */
export function ChangeBadge({ delta, text, upIsGood, size = 14 }: { delta: number | null; text: string; upIsGood: boolean; size?: number }) {
  if (delta == null) return <Text variant="bodyStrong" style={{ color: colors.muted }}>–</Text>;
  const up = delta > 0;
  const flat = delta === 0;
  const color = flat ? colors.muted : up === upIsGood ? colors.positive : colors.error;
  const Icon = up ? ArrowUp : ArrowDown;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
      {flat ? null : <Icon size={size} strokeWidth={2.5} color={color} />}
      <Text variant="bodyStrong" numeric style={{ color, fontSize: size + 1 }}>{text}</Text>
    </View>
  );
}
