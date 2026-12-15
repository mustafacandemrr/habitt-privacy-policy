import { router, useLocalSearchParams } from 'expo-router';
import { CalendarDays, CreditCard, FileText, Pencil, Repeat, Trash2, Wallet } from '../../components/icons';
import { useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { categoryVisual } from '../../components/categories';
import { CategoryProgress } from '../../components/CategoryProgress';
import { IconCircle } from '../../components/IconCircle';
import { InfoRow } from '../../components/InfoRow';
import { ScreenHeader } from '../../components/ScreenHeader';
import { Sheet } from '../../components/Sheet';
import { EmptyState, ErrorState, LoadingState } from '../../components/States';
import { Text } from '../../components/Text';
import { useFinance } from '../../data/FinanceProvider';
import { sameMonth } from '../../data/summary';
import { type ExpenseCategory, signed, type Transaction } from '../../data/types';
import { fill, useI18n } from '../../i18n';
import type { Strings } from '../../i18n/strings';
import { formatDateTime, formatMoney, formatPercent } from '../../lib/format';
import { colors, fontSize, spacing } from '../../theme/tokens';

/** Reference: latest/tr-finance-screens.png "İşlem Detayı" (also tr-finance-collage). */
export default function TransactionDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { s, locale } = useI18n();
  const { state, retry, removeTransaction } = useFinance();
  const [confirm, setConfirm] = useState(false);

  const data = state.status === 'ready' ? state.data : null;
  const txn = data?.transactions.find((t) => t.id === id);

  const status = useMemo(() => {
    if (!data || !txn) return null;
    const month = new Date(txn.date);
    const inMonth = data.transactions.filter((t) => t.currency === txn.currency && t.kind === txn.kind && sameMonth(new Date(t.date), month));
    const catTotal = inMonth.filter((t) => t.category === txn.category).reduce((a, t) => a + t.amountMinor, 0);
    const kindTotal = inMonth.reduce((a, t) => a + t.amountMinor, 0);
    const limit = txn.kind === 'expense' && data.budget.currency === txn.currency ? data.budget.categoryLimits?.[txn.category as ExpenseCategory] : undefined;
    return { catTotal, kindTotal, limit };
  }, [data, txn]);

  const header = (
    <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.sm }}>
      <ScreenHeader title={s.detail.title} />
    </View>
  );

  if (state.status === 'loading') return <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>{header}<LoadingState /></SafeAreaView>;
  if (state.status === 'error')
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
        {header}
        <View style={{ padding: spacing.lg }}><ErrorState title={s.home.loadError} onRetry={retry} /></View>
      </SafeAreaView>
    );
  if (!txn || !status)
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
        {header}
        <View style={{ padding: spacing.lg }}><EmptyState title={s.detail.notFoundTitle} message={s.detail.notFoundBody} /></View>
      </SafeAreaView>
    );

  const v = categoryVisual[txn.category];
  const catName = s.categories[txn.category];
  const m = (minor: number) => formatMoney(minor, txn.currency, locale);
  const isIncome = txn.kind === 'income';

  const caption = status.limit ? `${m(status.catTotal)} / ${m(status.limit)}` : `${m(status.catTotal)} · ${fill(isIncome ? s.detail.shareOfIncome : s.detail.shareOfSpending, { pct: formatPercent(status.kindTotal ? status.catTotal / status.kindTotal : 0, locale) })}`;

  const rows = [
    { key: 'date', icon: CalendarDays, label: s.txn.date, value: formatDateTime(txn.date, locale) },
    ...(txn.paymentMethod && !isIncome ? [{ key: 'pay', icon: CreditCard, label: s.txn.paymentMethod, value: s.payment[txn.paymentMethod] }] : []),
    { key: 'cat', icon: Wallet, label: s.detail.category, value: catName },
    { key: 'rec', icon: Repeat, label: s.detail.recurring, value: txn.recurringFrom ? copyLabel(s, txn.recurringFrom, data?.transactions ?? []) : txn.recurring ? s.more[txn.repeat ?? 'monthly'] : s.detail.no },
    ...(txn.note ? [{ key: 'note', icon: FileText, label: s.txn.note, value: txn.note, stacked: true }] : []),
  ];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top', 'bottom']}>
      {header}
      <ScrollView contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.lg, gap: spacing.md }}>
        <Card style={{ alignItems: 'center', paddingVertical: spacing.xxl + 4, paddingHorizontal: spacing.lg, gap: spacing.sm }}>
          <IconCircle icon={v.icon} tone={v.tone} size={64} iconSize={30} />
          <Text variant="heading" style={{ textAlign: 'center', fontSize: fontSize.title + 3 }}>{catName}</Text>
          <Text
            variant="display"
            numeric
            accessibilityLabel={formatMoney(signed(txn), txn.currency, locale, { signed: true })}
            style={{ textAlign: 'center', color: isIncome ? colors.positive : colors.textStrong, fontSize: fontSize.amountHero, lineHeight: fontSize.amountHero + 8 }}
            adjustsFontSizeToFit
            minimumFontScale={0.6}
          >
            {formatMoney(signed(txn), txn.currency, locale, { signed: true })}
          </Text>
          {txn.note ? <Text variant="body" style={{ textAlign: 'center', fontSize: fontSize.title }}>{txn.note}</Text> : null}
        </Card>

        <Card style={{ paddingHorizontal: spacing.lg, paddingVertical: spacing.xs }}>
          {rows.map((r, i) => (
            <InfoRow key={r.key} icon={r.icon} label={r.label} value={r.value} stacked={'stacked' in r && r.stacked} showDivider={i < rows.length - 1} />
          ))}
        </Card>

        <Card style={{ padding: spacing.lg, gap: spacing.md }}>
          <Text variant="heading" style={{ fontSize: fontSize.title + 2 }} accessibilityRole="header">{status.limit ? s.detail.monthlyStatus : s.detail.monthlyTotal}</Text>
          <CategoryProgress category={txn.category} caption={caption} ratio={status.limit ? status.catTotal / status.limit : undefined} />
        </Card>
      </ScrollView>
      <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.md, gap: spacing.md }}>
        <Button variant="soft" icon={Pencil} label={s.detail.edit} onPress={() => router.push({ pathname: '/edit-transaction/[id]', params: { id: txn.id } })} />
        <Button variant="danger" icon={Trash2} label={s.detail.delete} onPress={() => setConfirm(true)} />
      </View>

      <Sheet visible={confirm} onClose={() => setConfirm(false)} title={s.detail.deleteTitle}>
        <View style={{ gap: spacing.md }}>
          <Text variant="body" style={{ textAlign: 'center' }}>{s.detail.deleteBody}</Text>
          <Button
            variant="danger"
            icon={Trash2}
            label={s.detail.delete}
            onPress={() => {
              setConfirm(false);
              removeTransaction(txn.id);
              if (router.canGoBack()) router.back();
              else router.replace('/');
            }}
          />
          <Button variant="secondary" label={s.common.cancel} onPress={() => setConfirm(false)} />
        </View>
      </Sheet>
    </SafeAreaView>
  );
}

/** "Added automatically (weekly)" etc., using the original's repeat (monthly when the original is gone). */
function copyLabel(s: Strings, originalId: string, all: Transaction[]) {
  const r = all.find((t) => t.id === originalId)?.repeat ?? 'monthly';
  return r === 'weekly' ? s.more.autoCopyWeekly : r === 'yearly' ? s.more.autoCopyYearly : s.more.autoCopy;
}
