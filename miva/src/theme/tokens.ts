/**
 * Single token source for Miva (mirrors docs/miva/tokens.json).
 * Do not add per-screen colors or sizes; extend this file instead.
 */
import { Platform } from 'react-native';

export const colors = {
  background: '#FCE7F0',
  surface: '#FEF1F6',
  surfaceBorder: '#FFFFFF',
  text: '#24131F',
  textStrong: '#4A1238',
  muted: '#66536F',
  accent: '#E85A90',
  accentText: '#C2245F',
  onAccent: '#FFFFFF',
  brand: '#7A1F4F',
  progressFill: '#F3679A',
  progressTrack: '#FBD5E6',
  tabActiveBg: '#FCDDEA',
  divider: '#F6D9E6',
  error: '#B3261E',
  tone: {
    pink: { fg: '#D63D73', bg: '#FAD9E6' },
    green: { fg: '#2E7D3E', bg: '#DFEBDD' },
    orange: { fg: '#E96E1C', bg: '#FDE7DC' },
    violet: { fg: '#7466E0', bg: '#ECE6FB' },
    yellow: { fg: '#D99A00', bg: '#FDF1D6' },
  },
  /** Income/positive amounts (green in every reference). */
  positive: '#2E7D3E',
  /** Modal backdrop. */
  scrim: 'rgba(74, 18, 56, 0.28)',
  inputBg: '#FFF7FA',
  segmentTrack: '#F8DCE8',
} as const;

export type Tone = keyof typeof colors.tone;

export const fonts = {
  regular: 'Figtree_400Regular',
  medium: 'Figtree_500Medium',
  semibold: 'Figtree_600SemiBold',
  bold: 'Figtree_700Bold',
  logo: 'DancingScript_700Bold',
} as const;

export const fontSize = {
  logo: 44,
  display: 32,
  /** Transaction Details hero amount (tr-finance-screens İşlem Detayı, E). */
  amountHero: 38,
  heading: 20,
  screenTitle: 19,
  title: 16,
  statValue: 20,
  body: 14,
  caption: 12,
} as const;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24 } as const;

export const radius = { control: 12, card: 24, pill: 999 } as const;

export const sizes = {
  /** Widest the app content gets (tablets, desktop web): a centred phone-like column. */
  maxContent: 600,
  iconCircle: 40,
  actionCircle: 44,
  tabBarHeight: 60,
  /** Bottom tab icon (smaller than the reference 24 px, owner 2026-12-15). */
  tabIcon: 22,
  progressHeight: 8,
  minTouch: 44,
  icon: 20,
  iconStroke: 2,
  categoryTile: 64,
  buttonHeight: 52,
  inputHeight: 48,
  /** Passcode keypad key (round, surface) and entry dot. */
  pinKey: 68,
  pinDot: 14,
} as const;

/** One subtle elevation used by every surface (Anti-Slop: no stacked/glow shadows). */
export const elevation = {
  shadowColor: '#B0477A',
  shadowOpacity: 0.08,
  shadowRadius: 12,
  shadowOffset: { width: 0, height: 4 },
  elevation: 2,
} as const;

/**
 * Tabular numerals for every amount. Not on Android: there `fontVariant` with a custom font makes React Native
 * measure the text too narrow, so amounts were clipped or overflowed on phones (seen 2026-12-11).
 */
export const numeric = Platform.OS === 'android' ? {} : { fontVariant: ['tabular-nums'] as ('tabular-nums')[] };
