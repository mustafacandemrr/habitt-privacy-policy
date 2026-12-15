import { Camera, Car, Gift, Heart, House, Laptop, Plane, ShieldCheck } from './icons';
import type { LucideIcon } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import type { Goal, GoalIcon } from '../data/types';
import { goalRatio } from '../data/summary';
import { fill, useI18n } from '../i18n';
import { formatMoney, formatPercent } from '../lib/format';
import { colors, spacing, type Tone } from '../theme/tokens';
import { IconCircle } from './IconCircle';
import { ProgressBar } from './ProgressBar';
import { Text } from './Text';


/** Goal icons and tints from the New Goal / Create Goal icon rows. */
export const goalVisual: Record<GoalIcon, { icon: LucideIcon; tone: Tone }> = {
  travel: { icon: Plane, tone: 'pink' },
  laptop: { icon: Laptop, tone: 'violet' },
  home: { icon: House, tone: 'orange' },
  camera: { icon: Camera, tone: 'violet' },
  car: { icon: Car, tone: 'violet' },
  shield: { icon: ShieldCheck, tone: 'orange' },
  gift: { icon: Gift, tone: 'pink' },
  heart: { icon: Heart, tone: 'pink' },
};

/** "Travel to Japan ✈️ · $800.00 of $1,500.00 · progress · 53%" (My Savings Goals). */
export function GoalRow({ goal, onPress, showDivider }: { goal: Goal; onPress: () => void; showDivider: boolean }) {
  const { s, locale } = useI18n();
  const v = goalVisual[goal.icon];
  const ratio = goalRatio(goal);
  const pct = formatPercent(ratio, locale);
  const title = goal.emoji ? `${goal.name} ${goal.emoji}` : goal.name;
  const saved = formatMoney(goal.savedMinor, goal.currency, locale);
  const of = fill(s.savings.goalOf, { saved, target: formatMoney(goal.targetMinor, goal.currency, locale) });
  const at = of.indexOf(saved);
  const before = of.slice(0, at);
  const after = of.slice(at + saved.length);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${of}, ${pct}`}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md, borderBottomWidth: showDivider ? 1 : 0, borderBottomColor: colors.divider, opacity: pressed ? 0.7 : 1 })}
    >
      <IconCircle icon={v.icon} tone={v.tone} size={48} iconSize={24} />
      <View style={{ flex: 1, gap: 3 }}>
        <Text variant="bodyStrong" numberOfLines={1}>{title}</Text>
        <Text variant="caption" numeric numberOfLines={1}>
          {before}
          <Text variant="captionStrong" numeric>{saved}</Text>
          {after}
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginTop: 3 }}>
          <ProgressBar value={ratio} label={`${title}: ${pct}`} />
          <Text variant="captionStrong" numeric style={{ color: colors.accentText, minWidth: 36, textAlign: 'right' }}>{pct}</Text>
        </View>
      </View>
    </Pressable>
  );
}
