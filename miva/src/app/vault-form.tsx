import { router, useLocalSearchParams } from 'expo-router';
import { Target, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../components/Button';
import { FieldLabel, PickerRow, TextField, ToggleRow } from '../components/FormRow';
import { GoalIconPicker } from '../components/GoalIconPicker';
import { goalVisual } from '../components/GoalRow';
import { IconCircle } from '../components/IconCircle';
import { ScreenHeader } from '../components/ScreenHeader';
import { OptionList, Sheet } from '../components/Sheet';
import { DetailScreen } from '../components/DetailScreen';
import { PlusLock } from '../components/PlusLock';
import { StatusScreen } from '../components/StatusScreen';
import { Text } from '../components/Text';
import { useFinance } from '../data/FinanceProvider';
import { FREE_LIMITS, usePlus, vaultsLocked } from '../data/plus';
import type { FinanceData, GoalIcon, Vault } from '../data/types';
import { fill, useI18n } from '../i18n';
import { colors, spacing } from '../theme/tokens';

/** Create Vault / Edit Vault — reference: latest/savings-screen-collage.png (bottom row, third phone). ?id=<vault> edits. */
export default function VaultForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { s } = useI18n();
  const { state, retry } = useFinance();
  const { active } = usePlus();
  if (state.status !== 'ready') return <StatusScreen title={id ? s.vault.editTitle : s.vault.createTitle} status={state.status} onRetry={retry} />;
  const vault = id ? state.data.vaults?.find((v) => v.id === id) : undefined;
  if (!vault && vaultsLocked(state.data, active))
    return <DetailScreen title={s.vault.createTitle}>{() => <PlusLock title={fill(s.plus.lockVaultsTitle, { n: String(FREE_LIMITS.vaults) })} body={s.plus.lockVaultsBody} />}</DetailScreen>;
  return <Form key={vault?.id ?? 'new'} data={state.data} vault={vault} />;
}

function Form({ data, vault }: { data: FinanceData; vault?: Vault }) {
  const { s } = useI18n();
  const { addVault, updateVault, removeVault } = useFinance();
  const goals = data.goals.filter((g) => g.currency === data.budget.currency);
  const [name, setName] = useState(vault?.name ?? '');
  const [icon, setIcon] = useState<GoalIcon>(vault?.icon ?? 'heart');
  const [linked, setLinked] = useState(!!vault?.goalId);
  const [goalId, setGoalId] = useState<string | undefined>(vault?.goalId ?? goals[0]?.id);
  const [error, setError] = useState('');
  const [sheet, setSheet] = useState<'goal' | 'delete' | null>(null);
  const v = goalVisual[icon];
  const goal = goals.find((g) => g.id === goalId);
  const goalName = goal ? (goal.emoji ? `${goal.name} ${goal.emoji}` : goal.name) : s.vault.noGoals;

  const save = () => {
    if (!name.trim()) return setError(s.vault.nameRequired);
    const patch = { name: name.trim(), icon, emoji: vault && name.trim() === vault.name ? vault.emoji : undefined, goalId: linked && goal ? goal.id : undefined };
    if (vault) {
      updateVault(vault.id, patch);
      router.back();
    } else {
      const id = addVault(patch);
      router.replace({ pathname: '/vault/[id]', params: { id } });
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top', 'bottom']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.sm }}>
          <ScreenHeader title={vault ? s.vault.editTitle : s.vault.createTitle} />
        </View>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.lg, gap: spacing.sm }}>
          <View style={{ alignItems: 'center', gap: spacing.sm, marginBottom: spacing.xs }}>
            <IconCircle icon={v.icon} tone={v.tone} size={84} iconSize={40} />
            <Text variant="body" style={{ textAlign: 'center', color: colors.text }}>{s.vault.intro}</Text>
          </View>
          <FieldLabel>{s.vault.name}</FieldLabel>
          <TextField label={s.vault.name} value={name} onChange={(t) => { setName(t); setError(''); }} placeholder={s.vault.namePlaceholder} maxLength={40} error={!!error} />
          {error ? <Text variant="caption" accessibilityRole="alert" style={{ color: colors.error }}>{error}</Text> : null}
          <FieldLabel>{s.vault.icon}</FieldLabel>
          <GoalIconPicker value={icon} onChange={setIcon} />
          <FieldLabel hint={s.common.optional}>{s.vault.goalLinked}</FieldLabel>
          <Text variant="caption">{s.vault.goalLinkedHint}</Text>
          <ToggleRow label={s.vault.goalLinked} value={linked && goals.length > 0} onChange={(on) => setLinked(on && goals.length > 0)} />
          {goals.length === 0 ? <Text variant="caption">{s.vault.noGoals}</Text> : null}
          {linked && goal ? <PickerRow icon={Target} showLabel label={s.vault.linkedGoal} value={goalName} onPress={() => setSheet('goal')} /> : null}
          <Text variant="caption" style={{ marginTop: spacing.xs }}>{s.vault.separate}</Text>
          {vault ? (
            <View style={{ marginTop: spacing.md }}>
              <Button variant="danger" icon={Trash2} label={s.vault.delete} onPress={() => setSheet('delete')} />
            </View>
          ) : null}
        </ScrollView>
        <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.md }}>
          <Button label={vault ? s.vault.save : s.vault.create} onPress={save} />
        </View>
      </KeyboardAvoidingView>
      <Sheet visible={sheet === 'goal'} onClose={() => setSheet(null)} title={s.vault.chooseGoal}>
        <OptionList
          options={goals.map((g) => ({ value: g.id, label: g.emoji ? `${g.name} ${g.emoji}` : g.name }))}
          value={goalId}
          onSelect={(gid) => {
            setGoalId(gid);
            setSheet(null);
          }}
        />
      </Sheet>
      <Sheet visible={sheet === 'delete'} onClose={() => setSheet(null)} title={s.vault.deleteTitle}>
        <View style={{ gap: spacing.md }}>
          <Text variant="body" style={{ textAlign: 'center' }}>{s.vault.deleteBody}</Text>
          <Button
            variant="danger"
            label={s.vault.delete}
            onPress={() => {
              if (!vault) return;
              setSheet(null);
              removeVault(vault.id);
              router.dismissTo('/vaults');
            }}
          />
          <Button variant="secondary" label={s.common.cancel} onPress={() => setSheet(null)} />
        </View>
      </Sheet>
    </SafeAreaView>
  );
}
