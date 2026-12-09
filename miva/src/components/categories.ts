import { Bus, Ellipsis, HeartPulse, House, ShoppingBag, Utensils, Wallet, type LucideIcon } from 'lucide-react-native';
import type { CategoryId } from '../data/types';
import type { Tone } from '../theme/tokens';

export const categoryVisual: Record<CategoryId, { icon: LucideIcon; tone: Tone; label: string }> = {
  food: { icon: Utensils, tone: 'pink', label: 'Food & Drinks' },
  shopping: { icon: ShoppingBag, tone: 'orange', label: 'Shopping' },
  transport: { icon: Bus, tone: 'violet', label: 'Transport' },
  home: { icon: House, tone: 'pink', label: 'Home' },
  health: { icon: HeartPulse, tone: 'orange', label: 'Health' },
  salary: { icon: Wallet, tone: 'green', label: 'Salary' },
  other: { icon: Ellipsis, tone: 'violet', label: 'Other' },
};
