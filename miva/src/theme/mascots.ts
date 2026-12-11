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
  // Drive "MIVA – Development/…/mascots" set (first-pass crops, cleaned by scripts/clean-drive-mascots.py). Onboarding only.
  welcome: require('../../assets/mascots/cat-welcome.png'),
  shopping: require('../../assets/mascots/cat-shopping.png'),
  saving: require('../../assets/mascots/cat-saving.png'),
  laptop: require('../../assets/mascots/cat-laptop.png'),
  celebrate: require('../../assets/mascots/cat-celebrate.png'),
} satisfies Record<string, ImageSourcePropType>;

export type MascotKey = keyof typeof mascots;
