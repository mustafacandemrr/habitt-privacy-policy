import type { ImageSourcePropType } from 'react-native';

/**
 * Central mascot registry. Screens must use these keys, never require() mascot files directly.
 * Files are provisional cut-outs (see assets/mascots/README.md).
 */
export const mascots = {
  heart: require('../../assets/mascots/cat-heart.png'),
  sleep: require('../../assets/mascots/cat-sleep.png'),
  chart: require('../../assets/mascots/cat-chart.png'),
  jar: require('../../assets/mascots/cat-jar.png'),
  avatar: require('../../assets/mascots/cat-avatar.png'),
  megaphone: require('../../assets/mascots/cat-megaphone.png'),
  coins: require('../../assets/mascots/cat-coins.png'),
  plane: require('../../assets/mascots/cat-plane.png'),
} satisfies Record<string, ImageSourcePropType>;

export type MascotKey = keyof typeof mascots;
