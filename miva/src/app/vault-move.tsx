import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AmountChips } from '../components/AmountChips';
import { AmountInput } from '../components/AmountInput';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { FieldLabel, TextField } from '../components/FormRow';
import { ScreenHeader } from '../components/ScreenHeader';
import { EmptyState } from '../components/States';
import { StatusScreen } from '../components/StatusScreen';
import { VaultRow } from '../components/VaultRow';
import { useFinance } from '../data/FinanceProvider';
import { fill, useI18n } from '../i18n';
import { amountToInput, formatMoney, parseAmount } from '../lib/format';
import { mascots } from '../theme/mascots';
import { colors, spacing } from '../theme/tokens';

/** Add to Vault / Withdraw from Vault — same layout as Add Savings (savings-screen-collage). ?vault=<id>&mode=withdraw */
export default function VaultMoveScreen() {
  const params = useLocalSearchParams<{ vault?: string; mode?: string }>();
  const { s, locale } = useI18n();
  const { state, retry, moveVault } = useFinance();
  const withdraw = params.mode === 'withdraw';
  const title = withdraw ? s.vault.withdrawTitle : s.vault.addTitle;
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string>();
  if (state.status !== 'ready') return <StatusScreen title={title} status={state.status} onRetry={retry} />;
  const vault = state.data.vaults?.find((v) => v.id === params.vault);
  const minor = parseAmount(amount, locale);

  const save = () => {
    if (!vault) return;
    if (!minor || minor <= 0) return setError(s.txn.amountRequired);
    if (minor > 99_999_999_999) return setError(s.txn.amountTooLarge);
    if (withdraw && vault.balanceMinor <= 0) return setError(s.vault.nothing);
    if (withdraw && minor > vault.balanceMinor) return setError(fill(s.vault.tooMuch, { amount: formatMoney(vault.balanceMinor, vault.currency, locale) }));
    moveVault({ vaultId: vault.id, kind: withdraw ? 'withdraw' : 'deposit', amountMinor: minor, date: new Date().toISOString(), note: note.trim() || undefined });
    router.back();
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top', 'bottom']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.sm }}>
          <ScreenHeader title={title} />
        </View>
        {!vault ? (
          <View style={{ padding: spacing.lg }}>
            <Card>
              <EmptyState title={s.vault.notFound} message="" />
            </Card>
          </View>
        ) : (
          <>
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.lg, gap: spacing.md }}>
              <VaultRow vault={vault} onPress={() => router.back()} />
              <FieldLabel>{s.contrib.amount}</FieldLabel>
              <AmountInput label={s.contrib.amount} value={amount} currency={vault.currency} error={error} onChange={(v) => { setAmount(v); setError(undefined); }} />
              <AmountChips currency={vault.currency} valueMinor={minor} onPick={(a) => { setAmount(amountToInput(a, locale)); setError(undefined); }} />
              <FieldLabel hint={s.common.optional}>{s.contrib.note}</FieldLabel>
              <TextField label={s.contrib.note} value={note} onChange={setNote} placeholder={withdraw ? s.contrib.notePlaceholderWithdraw : s.contrib.notePlaceholderAdd} />
              <Image source={withdraw ? mascots.jar : mascots.coins} accessible={false} resizeMode="contain" style={{ width: 170, height: 120, alignSelf: 'center', marginTop: spacing.sm }} />
            </ScrollView>
            <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.md }}>
              <Button label={withdraw ? s.vault.withdrawButton : s.vault.addButton} onPress={save} />
            </View>
          </>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
