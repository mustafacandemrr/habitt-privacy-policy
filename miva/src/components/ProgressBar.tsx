import { View } from 'react-native';
import { colors, radius, sizes } from '../theme/tokens';

export function ProgressBar({ value, label }: { value: number; label: string }) {
  const v = Math.min(1, Math.max(0, value));
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(v * 100) }}
      style={{ flex: 1, height: sizes.progressHeight, borderRadius: radius.pill, backgroundColor: colors.progressTrack, overflow: 'hidden' }}
    >
      <View style={{ width: `${v * 100}%`, height: '100%', borderRadius: radius.pill, backgroundColor: colors.progressFill }} />
    </View>
  );
}
