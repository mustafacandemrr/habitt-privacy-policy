import { router, useLocalSearchParams } from 'expo-router';
import { ArrowDownToLine, ArrowUpFromLine, Pencil } from '../../components/icons';
import { View } from 'react-native';
import { Card } from '../../components/Card';
import { DetailScreen } from '../../components/DetailScreen';
import { GoalRow, goalVisual } from '../../components/GoalRow';
import { IconCircle } from '../../components/IconCircle';
import { QuickActions } from '../../components/QuickActions';
import { SectionHeader } from '../../components/SectionHeader';
import { EmptyState } from '../../components/States';
import { FitText, Text } from '../../components/Text';
import { vaultTitle } from '../../components/VaultRow';
import type { FinanceData, Vault, VaultMove } from '../../data/types';
import { useI18n } from '../../i18n';
import { formatMoney } from '../../lib/format';
import { colors, spacing } from '../../theme/tokens';

/** Vault Detail — reference: latest/savings-screen-collage.png (bottom row, fifth phone). */
export default function VaultDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { s } = useI18n();
  return (
    <DetailScreen title={s.vault.detail} right={{ icon: Pencil, label: s.vault.edit, onPress: () => router.push({ pathname: '/vault-form', params: { id } }) }}>
      {(data) => {
        const vault = data.vaults?.find((v) => v.id === id);
        return vault ? <Body data={data} vault={vault} /> : <Card><EmptyState title={s.vault.notFound} message="" /></Card>;
      }}
    </DetailScreen>
  );
}

function Body({ data, vault }: { data: FinanceData; vault: Vault }) {
  const { s, locale } = useI18n();
  const v = goalVisual[vault.icon];
  const goal = vault.goalId ? data.goals.find((g) => g.id === vault.goalId) : undefined;
  const moves = (data.vaultMoves ?? []).filter((m) => m.vaultId === vault.id);
  const title = vaultTitle(vault);
  const amount = formatMoney(vault.balanceMinor, vault.currency, locale);
  return (
    <>
      <View style={{ alignItems: 'center', gap: spacing.xs }} accessible accessibilityLabel={`${title}, ${amount}`}>
        <IconCircle icon={v.icon} tone={v.tone} size={84} iconSize={40} />
        <Text variant="heading" accessibilityRole="header" style={{ textAlign: 'center', marginTop: spacing.xs }}>{title}</Text>
        <FitText variant="display" max={32} align="center">{amount}</FitText>
      </View>
      <QuickActions
        actions={[
          { key: 'add', label: s.vault.addMoney, icon: ArrowDownToLine, tone: 'pink', primary: true, onPress: () => router.push({ pathname: '/vault-move', params: { vault: vault.id } }) },
          { key: 'withdraw', label: s.vault.withdraw, icon: ArrowUpFromLine, tone: 'orange', onPress: () => router.push({ pathname: '/vault-move', params: { vault: vault.id, mode: 'withdraw' } }) },
          { key: 'edit', label: s.vault.edit, icon: Pencil, tone: 'violet', onPress: () => router.push({ pathname: '/vault-form', params: { id: vault.id } }) },
        ]}
      />
      {goal ? (
        <View style={{ gap: spacing.sm }}>
          <SectionHeader title={s.vault.linkedGoal} />
          <Card style={{ paddingHorizontal: spacing.lg }}>
            <GoalRow goal={goal} showDivider={false} onPress={() => router.push({ pathname: '/goal/[id]', params: { id: goal.id } })} />
          </Card>
        </View>
      ) : null}
      <View style={{ gap: spacing.sm }}>
        <SectionHeader title={s.vault.activity} />
        <Card style={{ paddingHorizontal: spacing.lg, paddingVertical: 2 }}>
          {moves.length ? moves.slice(0, 20).map((m, i, a) => <MoveRow key={m.id} move={m} showDivider={i < a.length - 1} />) : <EmptyState title={s.vault.noActivity} message="" />}
        </Card>
      </View>
    </>
  );
}

function MoveRow({ move, showDivider }: { move: VaultMove; showDivider: boolean }) {
  const { s, locale } = useI18n();
  const deposit = move.kind === 'deposit';
  const amount = formatMoney(deposit ? move.amountMinor : -move.amountMinor, move.currency, locale, { signed: true });
  const date = new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(new Date(move.date));
  const sub = move.note || (deposit ? s.vault.added : s.vault.withdrew);
  const Icon = deposit ? ArrowDownToLine : ArrowUpFromLine;
  return (
    <View accessible accessibilityLabel={`${date}, ${sub}, ${amount}`} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 52, borderBottomWidth: showDivider ? 1 : 0, borderBottomColor: colors.divider }}>
      <Icon size={20} strokeWidth={2} color={deposit ? colors.positive : colors.accentText} />
      <View style={{ flex: 1 }}>
        <Text variant="bodyStrong" numeric style={{ color: deposit ? colors.positive : colors.accentText }}>{amount}</Text>
        <Text variant="caption" numberOfLines={1}>{sub}</Text>
      </View>
      <Text variant="caption">{date}</Text>
    </View>
  );
}
