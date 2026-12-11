import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, View } from 'react-native';
import { Card } from '../../components/Card';
import { categoryVisual, toneChart } from '../../components/categories';
import { GroupedBarChart } from '../../components/GroupedBarChart';
import { DetailScreen } from '../../components/DetailScreen';
import { IconCircle } from '../../components/IconCircle';
import { PeriodPicker } from '../../components/PeriodPicker';
import { EmptyState } from '../../components/States';
import { FitText, Text } from '../../components/Text';
import { TransactionRow } from '../../components/TransactionRow';
import { categoryDetail, type Period } from '../../data/summary';
import type { CategoryId, FinanceData } from '../../data/types';
import { fill, useI18n } from '../../i18n';
import { formatMoney, formatMoneyShort, formatPercent } from '../../lib/format';
import { bucketLabel, monthParam, usePeriodParam } from '../../lib/period';
import { colors, fonts, fontSize, sizes, spacing } from '../../theme/tokens';

const PREVIEW = 5;

/** Category detail — reference: latest/stats-dashboard.png (top row, third phone "Food & Drinks"). */
export default function CategoryDetail() {
  const { s } = useI18n();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [period, setPeriod] = usePeriodParam();
  const category = (id && id in categoryVisual ? id : null) as CategoryId | null;
  return (
    <DetailScreen title={category ? '' : s.statsx.categories}>
      {(data) => (category ? <Body data={data} category={category} period={period} setPeriod={setPeriod} /> : <Card><EmptyState title={s.stats.noSpending} message="" /></Card>)}
    </DetailScreen>
  );
}

function Body({ data, category, period, setPeriod }: { data: FinanceData; category: CategoryId; period: Period; setPeriod: (p: Period) => void }) {
  const { s, locale, weekStart } = useI18n();
  const currency = data.budget.currency;
  const d = categoryDetail(data.transactions, currency, category, period, new Date(), weekStart);
  const v = categoryVisual[category];
  const name = s.categories[category];
  const total = formatMoney(d.totalMinor, currency, locale);
  const share = fill(d.kind === 'expense' ? s.statsx.ofExpenses : s.statsx.ofIncome, { pct: formatPercent(d.share, locale) });
  const month = monthParam(period, weekStart);
  const seeAll = () => router.push({ pathname: '/transactions', params: { kind: d.kind, category, ...(month ? { month } : {}) } });

  return (
    <>
      <View style={{ alignItems: 'center', gap: spacing.xs }} accessible accessibilityLabel={`${name}, ${total}, ${share}`}>
        <IconCircle icon={v.icon} tone={v.tone} size={72} iconSize={34} />
        <Text variant="title" accessibilityRole="header" style={{ fontSize: fontSize.screenTitle, lineHeight: 30, marginTop: spacing.xs }}>{name}</Text>
        <FitText variant="display" max={34} align="center" style={{ color: d.kind === 'income' ? colors.positive : colors.text }}>{total}</FitText>
        <Text variant="caption" numeric>{share}</Text>
      </View>
      <PeriodPicker value={period} onChange={setPeriod} />

      <Card style={{ padding: spacing.lg }}>
        <GroupedBarChart
          series={[{ label: name, color: toneChart[v.tone] }]}
          tick={(x) => formatMoneyShort(x, currency, locale)}
          label={`${name}: ${d.bars.map((b) => `${bucketLabel(b, s, locale)} ${formatMoney(b.minor, currency, locale)}`).join(', ')}`}
          groups={d.bars.map((b) => ({ key: b.key, label: bucketLabel(b, s, locale), values: [b.minor] }))}
        />
      </Card>

      <Card style={{ padding: spacing.lg, gap: spacing.xs }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text variant="title" accessibilityRole="header" style={{ flex: 1 }}>{fill(s.statsx.txnCount, { n: String(d.txns.length) })}</Text>
          {d.txns.length ? (
            <Pressable onPress={seeAll} accessibilityRole="link" accessibilityLabel={`${s.statsx.seeAll}: ${name}`} style={{ minHeight: sizes.minTouch, justifyContent: 'center' }}>
              <Text variant="bodyStrong" style={{ color: colors.accentText, fontFamily: fonts.semibold }}>{s.statsx.seeAll}</Text>
            </Pressable>
          ) : null}
        </View>
        {d.txns.length ? (
          d.txns.slice(0, PREVIEW).map((t, i, a) => (
            <TransactionRow key={t.id} txn={t} variant="history" showDivider={i < a.length - 1} onPress={() => router.push({ pathname: '/transaction/[id]', params: { id: t.id } })} />
          ))
        ) : (
          <EmptyState title={s.statsx.noTxns} message="" />
        )}
      </Card>
    </>
  );
}
