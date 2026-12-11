import { Zap } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useFinance } from '../data/FinanceProvider';
import { goalRatio } from '../data/summary';
import type { Goal } from '../data/types';
import { fill, useI18n } from '../i18n';
import { formatMoney } from '../lib/format';
import { colors, fonts, radius, sizes, spacing } from '../theme/tokens';
import { AmountChips } from './AmountChips';
import { Button } from './Button';
import { Card } from './Card';
import { IconCircle } from './IconCircle';
import { Text } from './Text';

/** Savings tab "Quick Save": pick a goal and a chip amount, one tap adds it (same as Add Money with fewer steps). */
export function QuickSave({ goals, currency }: { goals: Goal[]; currency: string }) {
  const { s, locale } = useI18n();
  const { addContribution } = useFinance();
  const open = goals.filter((g) => goalRatio(g) < 1);
  const [goalId, setGoalId] = useState<string>();
  const [amount, setAmount] = useState<number | null>(null);
  const [done, setDone] = useState('');
  if (open.length === 0) return null;
  const goal = open.find((g) => g.id === goalId) ?? open[0];
  const title = (g: Goal) => (g.emoji ? `${g.name} ${g.emoji}` : g.name);
  const m = (v: number) => formatMoney(v, currency, locale);

  const save = () => {
    if (!amount) return;
    addContribution({ goalId: goal.id, kind: 'deposit', amountMinor: amount, date: new Date().toISOString() });
    setDone(fill(s.more.quickSaved, { amount: m(amount), goal: title(goal) }));
    setAmount(null);
  };

  return (
    <Card style={{ padding: spacing.lg, gap: spacing.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
        <IconCircle icon={Zap} tone="yellow" size={40} />
        <View style={{ flex: 1 }}>
          <Text variant="title" accessibilityRole="header">{s.more.quickSave}</Text>
          <Text variant="caption">{s.more.quickSaveHint}</Text>
        </View>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        {open.map((g) => {
          const on = g.id === goal.id;
          return (
            <Pressable
              key={g.id}
              onPress={() => { setGoalId(g.id); setDone(''); }}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              accessibilityLabel={`${s.more.quickSaveTo}: ${title(g)}`}
              style={{ maxWidth: '100%', minHeight: sizes.minTouch - 6, paddingHorizontal: spacing.md, borderRadius: radius.pill, justifyContent: 'center', backgroundColor: on ? colors.accent : colors.background, borderWidth: 1, borderColor: on ? colors.accent : colors.surfaceBorder }}
            >
              <Text variant="caption" numberOfLines={1} style={{ fontFamily: fonts.semibold, color: on ? colors.onAccent : colors.text }}>{title(g)}</Text>
            </Pressable>
          );
        })}
      </View>
      <AmountChips count={4} currency={currency} valueMinor={amount} onPick={(a) => { setAmount(a); setDone(''); }} />
      <Button label={amount ? fill(s.more.quickSaveButton, { amount: m(amount) }) : s.more.quickSave} disabled={!amount} onPress={save} />
      {done ? <Text variant="captionStrong" accessibilityRole="alert" style={{ textAlign: 'center', color: colors.positive }}>{done}</Text> : null}
    </Card>
  );
}
