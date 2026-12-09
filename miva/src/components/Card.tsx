import { View, type ViewProps } from 'react-native';
import { colors, elevation, radius } from '../theme/tokens';

/** The only surface container. Never nest Cards (Anti-Slop). */
export function Card({ style, ...rest }: ViewProps) {
  return (
    <View
      {...rest}
      style={[
        { backgroundColor: colors.surface, borderRadius: radius.card, borderWidth: 1, borderColor: colors.surfaceBorder },
        elevation,
        style,
      ]}
    />
  );
}
