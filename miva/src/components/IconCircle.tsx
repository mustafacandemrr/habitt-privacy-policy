import type { LucideIcon } from 'lucide-react-native';
import { View } from 'react-native';
import { colors, radius, sizes, type Tone } from '../theme/tokens';

export function IconCircle({ icon: Icon, tone, size = sizes.iconCircle, iconSize = sizes.icon, filled = false }: { icon: LucideIcon; tone: Tone; size?: number; iconSize?: number; filled?: boolean }) {
  const t = colors.tone[tone];
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: radius.pill,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: filled ? colors.accent : t.bg,
      }}
    >
      <Icon size={iconSize} strokeWidth={sizes.iconStroke} color={filled ? colors.onAccent : t.fg} />
    </View>
  );
}
