import type { ImageSourcePropType } from 'react-native';

/**
 * Central mascot registry. Screens must use these keys, never require() mascot files directly.
 * Files are provisional cut-outs (see assets/mascots/README.md).
 */
export const mascots = {
  heart: require('../../assets/mascots/cat-heart.png'),
  sleep: require('../../assets/mascots/cat-sleep.png'),
} satisfies Record<string, ImageSourcePropType>;

export type MascotKey = keyof typeof mascots;
