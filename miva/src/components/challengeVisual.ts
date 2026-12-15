import { CalendarDays, CalendarRange, Coins, Recycle, ShoppingBag } from './icons';
import type { LucideIcon } from 'lucide-react-native';
import type { ChallengeType } from '../data/types';
import type { Tone } from '../theme/tokens';

/** Icon and tint per challenge (Challenges list in savings-screen-collage). */
export const challengeVisual: Record<ChallengeType, { icon: LucideIcon; tone: Tone }> = {
  noSpend7: { icon: ShoppingBag, tone: 'orange' },
  save14: { icon: Coins, tone: 'yellow' },
  daily30: { icon: CalendarDays, tone: 'pink' },
  declutter: { icon: Recycle, tone: 'green' },
  w52: { icon: CalendarRange, tone: 'violet' },
};
