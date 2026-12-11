import { ChevronRight } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import type { Vault } from '../data/types';
import { useI18n } from '../i18n';
import { formatMoney } from '../lib/format';
import { colors, elevation, radius, sizes, spacing } from '../theme/tokens';
import { goalVisual } from './GoalRow';
import { IconCircle } from './IconCircle';
import { Text } from './Text';

export const vaultTitle = (v: Pick<Vault, 'name' | 'emoji'>) => (v.emoji ? `${v.name} ${v.emoji}` : v.name);

/** "✈ Vacation Fund ✈️ · $1,200.00 ›" card row (My Vaults). */
export function VaultRow({ vault, onPress }: { vault: Vault; onPress: () => void }) {
  const { locale } = useI18n();
  const v = goalVisual[vault.icon];
  const title = vaultTitle(vault);
  const amount = formatMoney(vault.balanceMinor, vault.currency, locale);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${amount}`}
      style={({ pressed }) => [
        { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, borderRadius: radius.card - 4, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.surfaceBorder, opacity: pressed ? 0.8 : 1 },
        elevation,
      ]}
    >
      <IconCircle icon={v.icon} tone={v.tone} size={48} iconSize={24} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="bodyStrong" numberOfLines={1}>{title}</Text>
        <Text variant="title" numeric numberOfLines={1}>{amount}</Text>
      </View>
      <ChevronRight size={sizes.icon} strokeWidth={sizes.iconStroke} color={colors.text} />
    </Pressable>
  );
}
