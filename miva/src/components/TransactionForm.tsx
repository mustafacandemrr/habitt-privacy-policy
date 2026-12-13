import { router } from 'expo-router';
import { CalendarDays, CreditCard } from 'lucide-react-native';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFinance } from '../data/FinanceProvider';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, type CategoryId, type NewTransaction, type PaymentMethod, type Repeat, type Transaction, type TxnKind } from '../data/types';
import { useI18n } from '../i18n';
import { amountToInput, formatDayHeader, parseAmount, startOfDay } from '../lib/format';
import { colors, spacing } from '../theme/tokens';
import { AmountInput } from './AmountInput';
import { Button } from './Button';
import { CalendarSheet } from './CalendarSheet';
import { CategoryGrid } from './CategoryGrid';
import { FieldLabel, PickerRow, TextField, ToggleRow } from './FormRow';
import { Text } from './Text';
import { ScreenHeader } from './ScreenHeader';
import { SegmentedControl } from './SegmentedControl';
import { OptionList, Sheet } from './Sheet';

const MAX_MINOR = 99_999_999_999;

/**
 * Add / edit transaction form.
 * Reference: latest/tr-finance-screens.png (Gelir Ekle, Gider Ekle).
 */
export function TransactionForm({ initialKind, existing, title, saveLabel }: { initialKind: TxnKind; existing?: Transaction; title?: string; saveLabel?: string }) {
  const { s, locale } = useI18n();
  const { state, addTransaction, updateTransaction } = useFinance();
  const currency = existing?.currency ?? (state.status === 'ready' ? state.data.budget.currency : 'USD');

  const [kind, setKind] = useState<TxnKind>(existing?.kind ?? initialKind);
  const [amount, setAmount] = useState(existing ? amountToInput(existing.amountMinor, locale) : '');
  const [category, setCategory] = useState<CategoryId>(existing?.category ?? (initialKind === 'income' ? 'salary' : 'food'));
  const [date, setDate] = useState(() => (existing ? new Date(existing.date) : new Date()));
  const [note, setNote] = useState(existing?.note ?? '');
  const [payment, setPayment] = useState<PaymentMethod>(existing?.paymentMethod ?? 'card');
  const [recurring, setRecurring] = useState(existing?.recurring ?? false);
  const [repeat, setRepeat] = useState<Repeat>(existing?.repeat ?? 'monthly');
  const [error, setError] = useState<string>();
  const [sheet, setSheet] = useState<'date' | 'payment' | null>(null);

  const switchKind = (k: TxnKind) => {
    if (k === kind) return;
    setKind(k);
    setCategory(existing && existing.kind === k ? existing.category : k === 'income' ? 'salary' : 'food');
  };

  const save = () => {
    const minor = parseAmount(amount, locale);
    if (!minor || minor <= 0) return setError(s.txn.amountRequired);
    if (minor > MAX_MINOR) return setError(s.txn.amountTooLarge);
    if (startOfDay(date) > startOfDay(new Date())) return setError(s.txn.futureDate);
    const tx: NewTransaction = {
      kind,
      category,
      amountMinor: minor,
      date: date.toISOString(),
      note: note.trim() || undefined,
      paymentMethod: kind === 'expense' ? payment : undefined,
      recurring,
      repeat: recurring ? repeat : undefined,
    };
    if (existing) updateTransaction(existing.id, tx);
    else addTransaction(tx);
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  const pickDate = (d: Date) => {
    const now = new Date();
    const keep = existing ? new Date(existing.date) : now;
    const next = new Date(d.getFullYear(), d.getMonth(), d.getDate(), keep.getHours(), keep.getMinutes());
    setDate(next > now ? now : next);
    setSheet(null);
  };

  const isIncome = kind === 'income';
  const paymentOptions = (['card', 'cash', 'bank'] as PaymentMethod[]).map((p) => ({ value: p, label: s.payment[p] }));

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top', 'bottom']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.sm }}>
          <ScreenHeader title={title ?? (isIncome ? s.txn.addIncome : s.txn.addExpense)} />
        </View>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.lg, gap: spacing.md }}>
          <SegmentedControl
            label={s.txn.amount}
            value={kind}
            onChange={switchKind}
            segments={[
              { value: 'income', label: s.txn.income, tone: 'green' },
              { value: 'expense', label: s.txn.expense, tone: 'pink' },
            ]}
          />
          <AmountInput
            label={s.txn.amount}
            value={amount}
            currency={currency}
            error={error}
            onChange={(v) => {
              setAmount(v);
              if (error) setError(undefined);
            }}
          />
          <FieldLabel>{s.txn.chooseCategory}</FieldLabel>
          <CategoryGrid items={isIncome ? INCOME_CATEGORIES : EXPENSE_CATEGORIES} value={category} onChange={setCategory} />
          <FieldLabel>{s.txn.date}</FieldLabel>
          <PickerRow icon={CalendarDays} label={s.txn.date} value={formatDayHeader(date, locale)} onPress={() => setSheet('date')} />
          <FieldLabel hint={s.common.optional}>{s.txn.note}</FieldLabel>
          <TextField label={s.txn.note} value={note} onChange={setNote} placeholder={isIncome ? s.txn.notePlaceholderIncome : s.txn.notePlaceholderExpense} />
          {!isIncome ? <PickerRow icon={CreditCard} label={s.txn.paymentMethod} value={s.payment[payment]} showLabel onPress={() => setSheet('payment')} /> : null}
          {existing?.recurringFrom ? null : (
            <>
              <ToggleRow label={isIncome ? s.txn.recurringIncome : s.txn.recurringExpense} value={recurring} onChange={setRecurring} />
              {recurring ? (
                <>
                  <SegmentedControl
                    label={s.more.repeat}
                    value={repeat}
                    onChange={setRepeat}
                    segments={[
                      { value: 'weekly', label: s.more.weekly },
                      { value: 'monthly', label: s.more.monthly },
                      { value: 'yearly', label: s.more.yearly },
                    ]}
                  />
                  <Text variant="caption">{repeat === 'weekly' ? s.more.hintWeekly : repeat === 'yearly' ? s.more.hintYearly : s.more.recurringHint}</Text>
                </>
              ) : null}
            </>
          )}
        </ScrollView>
        <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.md }}>
          <Button label={saveLabel ?? (isIncome ? s.txn.saveIncome : s.txn.saveExpense)} onPress={save} />
        </View>
      </KeyboardAvoidingView>

      <CalendarSheet visible={sheet === 'date'} value={date} title={s.txn.selectDate} onClose={() => setSheet(null)} onSelect={pickDate} />
      <Sheet visible={sheet === 'payment'} onClose={() => setSheet(null)} title={s.txn.paymentMethod}>
        <OptionList
          options={paymentOptions}
          value={payment}
          onSelect={(p) => {
            setPayment(p);
            setSheet(null);
          }}
        />
      </Sheet>
    </SafeAreaView>
  );
}
