import { useState } from 'react';
import { Text as RNText, useWindowDimensions, View, type TextProps, type TextStyle } from 'react-native';
import { colors, fonts, fontSize, numeric } from '../theme/tokens';

type Variant = 'display' | 'heading' | 'title' | 'body' | 'bodyStrong' | 'caption' | 'captionStrong';

const variants: Record<Variant, TextStyle> = {
  display: { fontFamily: fonts.bold, fontSize: fontSize.display, lineHeight: 44, color: colors.textStrong, letterSpacing: -0.5 },
  heading: { fontFamily: fonts.bold, fontSize: fontSize.heading, lineHeight: 28, color: colors.text },
  title: { fontFamily: fonts.bold, fontSize: fontSize.title, lineHeight: 22, color: colors.text },
  body: { fontFamily: fonts.regular, fontSize: fontSize.body, lineHeight: 20, color: colors.muted },
  bodyStrong: { fontFamily: fonts.semibold, fontSize: fontSize.body, lineHeight: 20, color: colors.text },
  caption: { fontFamily: fonts.regular, fontSize: fontSize.caption, lineHeight: 18, color: colors.muted },
  captionStrong: { fontFamily: fonts.semibold, fontSize: fontSize.caption, lineHeight: 18, color: colors.text },
};

export function Text({ variant = 'body', numeric: isNumeric, style, ...rest }: TextProps & { variant?: Variant; numeric?: boolean }) {
  return <RNText {...rest} style={[variants[variant], isNumeric && numeric, style]} />;
}

/**
 * One-line amount that shrinks to its container instead of wrapping or clipping
 * (react-native-web has no adjustsFontSizeToFit). ≈0.6 em per glyph for Figtree bold tabular digits.
 */
export function FitText({ children, max, min = 11, variant = 'title', style, align = 'left' }: { children: string; max: number; min?: number; variant?: Variant; style?: TextStyle; align?: 'left' | 'center' }) {
  const [w, setW] = useState(0);
  const { fontScale } = useWindowDimensions();
  const size = w ? Math.max(min, Math.min(max, Math.floor(w / (children.length * 0.6 * fontScale)))) : max;
  return (
    <View style={{ alignSelf: 'stretch' }} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      <Text variant={variant} numeric numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5} style={[{ fontSize: size, lineHeight: Math.round(size * 1.35), textAlign: align }, style]}>{children}</Text>
    </View>
  );
}
