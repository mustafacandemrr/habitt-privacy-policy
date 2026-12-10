import { CalendarDays, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { Goal, GoalIcon, NewGoal } from '../data/types';
import { useI18n } from '../i18n';
import { amountToInput, currencyAffix, parseAmount, startOfDay } from '../lib/format';
import { colors, spacing } from '../theme/tokens';
import { Button } from './Button';
import { CalendarSheet } from './CalendarSheet';
import { goalVisual } from './GoalRow';
import { FieldLabel, PickerRow, TextField } from './FormRow';
import { GoalIconPicker } from './GoalIconPicker';
import { IconCircle } from './IconCircle';
import { ScreenHeader } from './ScreenHeader';
import { Sheet } from './Sheet';
import { Text } from './Text';

const MAX_MINOR = 99_999_999_999;

/**
 * New Goal / Edit Goal — references: latest/savings-screen-collage.png "New Goal" and "Edit Goal",
 * field set from savings-ui-collage "Create Goal". Edit does not change the saved amount
 * (that goes through Add / Withdraw so the history stays correct).
 */
export function GoalForm({ goal, currency, onSave, onDelete }: { goal?: Goal; currency: string; onSave: (g: NewGoal) => void; onDelete?: () => void }) {
  const { s, locale } = useI18n();
  const [name, setName] = useState(goal?.name ?? '');
  const [note, setNote] = useState(goal?.note ?? '');
  const [icon, setIcon] = useState<GoalIcon>(goal?.icon ?? 'travel');
  const [target, setTarget] = useState(goal ? amountToInput(goal.targetMinor, locale) : '');
  const [starting, setStarting] = useState('');
  const [date, setDate] = useState<Date | null>(goal?.targetDate ? new Date(goal.targetDate) : null);
  const [errors, setErrors] = useState<{ name?: string; target?: string; date?: string }>({});
  const [sheet, setSheet] = useState<'date' | 'delete' | null>(null);
  const { symbol, before } = currencyAffix(currency, locale);
  const v = goalVisual[icon];

  const save = () => {
    const targetMinor = parseAmount(target, locale);
    const startMinor = parseAmount(starting, locale) ?? 0;
    const e: typeof errors = {};
    if (!name.trim()) e.name = s.goalForm.nameRequired;
    if (!targetMinor || targetMinor <= 0) e.target = s.goalForm.targetRequired;
    else if (targetMinor > MAX_MINOR || startMinor > MAX_MINOR) e.target = s.txn.amountTooLarge;
    if (date && startOfDay(date) <= startOfDay(new Date()) && date.toISOString() !== goal?.targetDate) e.date = s.goalForm.pastDate;
    setErrors(e);
    if (Object.keys(e).length || !targetMinor) return;
    onSave({
      name: name.trim(),
      note: note.trim() || undefined,
      emoji: goal && name.trim() === goal.name ? goal.emoji : undefined,
      icon,
      targetMinor,
      savedMinor: goal ? goal.savedMinor : startMinor,
      targetDate: date ? date.toISOString() : undefined,
    });
  };

  const err = (m?: string) => (m ? <Text variant="caption" accessibilityRole="alert" style={{ color: colors.error }}>{m}</Text> : null);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top', 'bottom']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.sm }}>
          <ScreenHeader title={goal ? s.goalForm.editTitle : s.goalForm.newTitle} />
        </View>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.lg, gap: spacing.sm }}>
          <View style={{ alignItems: 'center', marginBottom: spacing.xs }}>
            <IconCircle icon={v.icon} tone={v.tone} size={84} iconSize={40} />
          </View>
          <FieldLabel>{s.goalForm.name}</FieldLabel>
          <TextField label={s.goalForm.name} value={name} onChange={setName} placeholder={s.goalForm.namePlaceholder} maxLength={60} error={!!errors.name} />
          {err(errors.name)}
          <FieldLabel hint={s.common.optional}>{s.goalForm.description}</FieldLabel>
          <TextField label={s.goalForm.description} value={note} onChange={setNote} placeholder={s.goalForm.descPlaceholder} maxLength={80} />
          <FieldLabel>{s.goalForm.icon}</FieldLabel>
          <GoalIconPicker value={icon} onChange={setIcon} />
          <FieldLabel>{s.goalForm.target}</FieldLabel>
          <TextField label={s.goalForm.target} value={target} onChange={setTarget} placeholder="0" decimal prefix={before ? symbol : undefined} error={!!errors.target} />
          {err(errors.target)}
          {!goal ? (
            <>
              <FieldLabel hint={s.common.optional}>{s.goalForm.starting}</FieldLabel>
              <TextField label={s.goalForm.starting} value={starting} onChange={setStarting} placeholder="0" decimal prefix={before ? symbol : undefined} />
            </>
          ) : null}
          <FieldLabel hint={s.common.optional}>{s.goalForm.targetDate}</FieldLabel>
          <PickerRow
            icon={CalendarDays}
            label={s.goalForm.targetDate}
            value={date ? new Intl.DateTimeFormat(locale, { dateStyle: 'long' }).format(date) : s.goalForm.selectDate}
            onPress={() => setSheet('date')}
          />
          {err(errors.date)}
          {goal && onDelete ? (
            <View style={{ marginTop: spacing.md }}>
              <Button variant="danger" icon={Trash2} label={s.goalForm.delete} onPress={() => setSheet('delete')} />
            </View>
          ) : null}
        </ScrollView>
        <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.md }}>
          <Button label={goal ? s.goalForm.save : s.goalForm.create} onPress={save} />
        </View>
      </KeyboardAvoidingView>

      <CalendarSheet
        visible={sheet === 'date'}
        range="future"
        value={date ?? new Date(Date.now() + 86400000)}
        title={s.goalForm.targetDate}
        onClose={() => setSheet(null)}
        onSelect={(d) => {
          setDate(d);
          setErrors((e) => ({ ...e, date: undefined }));
          setSheet(null);
        }}
      />
      <Sheet visible={sheet === 'delete'} onClose={() => setSheet(null)} title={s.goalForm.deleteTitle}>
        <View style={{ gap: spacing.md }}>
          <Text variant="body" style={{ textAlign: 'center' }}>{s.goalForm.deleteBody}</Text>
          <Button variant="danger" label={s.goalForm.delete} onPress={() => onDelete?.()} />
          <Button variant="secondary" label={s.common.cancel} onPress={() => setSheet(null)} />
        </View>
      </Sheet>
    </SafeAreaView>
  );
}
