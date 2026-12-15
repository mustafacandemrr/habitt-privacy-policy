import { ArrowLeftRight, BarChart3, Briefcase, Bus, Ellipsis, Gift, Heart, House, Laptop, ShoppingBag, Sparkles, Ticket, Utensils, Wallet } from './icons';
import type { LucideIcon } from 'lucide-react-native';
import type { CategoryId } from '../data/types';
import type { Tone } from '../theme/tokens';

/** Icon + tint per category, taken from the Add Expense / Add Income references. Labels come from i18n. */
export const categoryVisual: Record<CategoryId, { icon: LucideIcon; tone: Tone }> = {
  food: { icon: Utensils, tone: 'pink' },
  shopping: { icon: ShoppingBag, tone: 'orange' },
  home: { icon: House, tone: 'pink' },
  transport: { icon: Bus, tone: 'violet' },
  health: { icon: Heart, tone: 'pink' },
  personal: { icon: Sparkles, tone: 'yellow' },
  entertainment: { icon: Ticket, tone: 'violet' },
  otherExpense: { icon: Ellipsis, tone: 'violet' },
  salary: { icon: Briefcase, tone: 'pink' },
  freelance: { icon: Laptop, tone: 'violet' },
  investment: { icon: BarChart3, tone: 'orange' },
  gift: { icon: Gift, tone: 'pink' },
  sideIncome: { icon: Wallet, tone: 'orange' },
  refund: { icon: ArrowLeftRight, tone: 'violet' },
  otherIncome: { icon: Ellipsis, tone: 'violet' },
};

/** Chart colours per tone (the donut in the history reference uses these pastel hues). */
export const toneChart: Record<Tone, string> = {
  pink: '#F38DB3',
  orange: '#FBC89A',
  violet: '#C9B8F5',
  green: '#A9D5A6',
  yellow: '#F7DC8B',
};
