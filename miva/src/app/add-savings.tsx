import { StatusScreen } from '../components/StatusScreen';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AmountChips } from '../components/AmountChips';
import { AmountInput } from '../components/AmountInput';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { FieldLabel, TextField } from '../components/FormRow';
import { GoalRow } from '../components/GoalRow';
import { ScreenHeader } from '../components/ScreenHeader';
import { SegmentedControl } from '../components/SegmentedControl';
import { OptionList, Sheet } from '../components/Sheet';
import { EmptyState } from '../components/States';
import { useFinance } from '../data/FinanceProvider';
import { fill, useI18n } from '../i18n';
import { amountToInput, formatMoney, parseAmount } from '../lib/format';
import { mascots } from '../theme/mascots';
import { colors, spacing } from '../theme/tokens';

type Mode = 'deposit' | 'withdraw';

/**
 * Add Savings / Withdraw Savings — reference: latest/savings-screen-collage.png ("Add Savings", "Withdraw Savings"),
 * quick amounts and coins cat from savings-ui-collage "Add Contribution". ?goal=<id>&mode=withdraw
 */
export default function AddSavings() {
  const params = useLocalSearchParams<{ goal?: string; mode?: string }>();
  const { s, locale } = useI18n();
  const { state, addContribution, retry } = useFinance();
  const withdrawParam = params.mode === 'withdraw';
  const [mode, setMode] = useState<Mode>(withdrawParam ? 'withdraw' : 'deposit');
  const [goalId, setGoalId] = useState<string | undefined>(params.goal);
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string>();
  const [picking, setPicking] = useState(false);

  if (state.status !== 'ready') return <StatusScreen title={withdrawParam ? s.contrib.withdrawTitle : s.contrib.addTitle} status={state.status} onRetry={retry} />;
  const currency = state.data.budget.currency;
  const goals = state.data.goals.filter((g) => g.currency === currency);
  const goal = goals.find((g) => g.id === goalId) ?? goals[0];
  const minor = parseAmount(amount, locale);
  const withdraw = mode === 'withdraw';

  const save = () => {
    if (!goal) return;
    if (!minor || minor <= 0) return setError(s.txn.amountRequired);
    if (minor > 99_999_999_999) return setError(s.txn.amountTooLarge);
    if (withdraw && goal.savedMinor <= 0) return setError(s.contrib.nothingToWithdraw);
    if (withdraw && minor > goal.savedMinor) return setError(fill(s.contrib.tooMuch, { amount: formatMoney(goal.savedMinor, currency, locale) }));
    addContribution({ goalId: goal.id, kind: mode, amountMinor: minor, date: new Date().toISOString(), note: note.trim() || undefined });
    router.back();
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top', 'bottom']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.sm }}>
          <ScreenHeader title={withdraw ? s.contrib.withdrawTitle : s.contrib.addTitle} />
        </View>
        {!goal ? (
          <View style={{ padding: spacing.lg, gap: spacing.md }}>
            <Card>
              <EmptyState title={s.contrib.noGoals} message="" />
            </Card>
            <Button label={s.savings.newGoal} onPress={() => router.replace('/new-goal')} />
          </View>
        ) : (
          <>
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.lg, gap: spacing.md }}>
              <SegmentedControl
                label={s.contrib.amount}
                value={mode}
                onChange={(m) => {
                  setMode(m);
                  setError(undefined);
                }}
                segments={[
                  { value: 'deposit', label: s.goal.addSavings, tone: 'green' },
                  { value: 'withdraw', label: s.goal.withdraw, tone: 'pink' },
                ]}
              />
              <Card style={{ paddingHorizontal: spacing.lg }}>
                <GoalRow goal={goal} showDivider={false} onPress={() => setPicking(true)} />
              </Card>
              <FieldLabel>{s.contrib.amount}</FieldLabel>
              <AmountInput
                label={s.contrib.amount}
                value={amount}
                currency={currency}
                error={error}
                onChange={(v) => {
                  setAmount(v);
                  setError(undefined);
                }}
              />
              <AmountChips
                currency={currency}
                valueMinor={minor}
                onPick={(a) => {
                  setAmount(amountToInput(a, locale));
                  setError(undefined);
                }}
              />
              <FieldLabel hint={s.common.optional}>{s.contrib.note}</FieldLabel>
              <TextField label={s.contrib.note} value={note} onChange={setNote} placeholder={withdraw ? s.contrib.notePlaceholderWithdraw : s.contrib.notePlaceholderAdd} />
              <Image source={withdraw ? mascots.jar : mascots.coins} accessible={false} resizeMode="contain" style={{ width: 170, height: 120, alignSelf: 'center', marginTop: spacing.sm }} />
            </ScrollView>
            <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.md }}>
              <Button label={withdraw ? s.contrib.withdraw : s.contrib.add} onPress={save} />
            </View>
          </>
        )}
      </KeyboardAvoidingView>
      <Sheet visible={picking} onClose={() => setPicking(false)} title={s.contrib.chooseGoal}>
        <OptionList
          options={goals.map((g) => ({ value: g.id, label: g.emoji ? `${g.name} ${g.emoji}` : g.name }))}
          value={goal?.id}
          onSelect={(id) => {
            setGoalId(id);
            setError(undefined);
            setPicking(false);
          }}
        />
      </Sheet>
    </SafeAreaView>
  );
}
