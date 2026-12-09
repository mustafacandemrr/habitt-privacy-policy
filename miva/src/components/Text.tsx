import { Text as RNText, type TextProps, type TextStyle } from 'react-native';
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
