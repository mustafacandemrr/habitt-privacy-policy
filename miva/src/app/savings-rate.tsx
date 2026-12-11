import { Check, Info } from 'lucide-react-native';
import { Image, View } from 'react-native';
import { Card } from '../components/Card';
import { DetailScreen } from '../components/DetailScreen';
import { PlusLock } from '../components/PlusLock';
import { usePlus } from '../data/plus';
import { PeriodPicker } from '../components/PeriodPicker';
import { Text } from '../components/Text';
import { periodStats, type Period } from '../data/summary';
import type { FinanceData } from '../data/types';
import { useI18n } from '../i18n';
import { formatMoney, formatRate } from '../lib/format';
import { usePeriodParam } from '../lib/period';
import { mascots } from '../theme/mascots';
import { colors, radius, sizes, spacing } from '../theme/tokens';

/** Savings Rate — reference: latest/stats-dashboard.png (bottom row, third phone). Formula filled with real values. */
export default function SavingsRate() {
  const { s } = useI18n();
  const { active } = usePlus();
  const [period, setPeriod] = usePeriodParam();
  return <DetailScreen title={s.stats.savingsRate}>{(data) => (active ? <Body data={data} period={period} setPeriod={setPeriod} /> : <PlusLock title={s.plus.lockStatsTitle} body={s.plus.lockStatsBody} />)}</DetailScreen>;
}

function Body({ data, period, setPeriod }: { data: FinanceData; period: Period; setPeriod: (p: Period) => void }) {
  const { s, locale, weekStart } = useI18n();
  const currency = data.budget.currency;
  const st = periodStats(data.transactions, currency, period, new Date(), weekStart);
  const rate = st.savingsRate;
  const m = (v: number) => formatMoney(v, currency, locale, { signed: v < 0 });
  const rateText = rate == null ? '–' : formatRate(rate, locale);

  return (
    <>
      <PeriodPicker value={period} onChange={setPeriod} />
      <View style={{ alignItems: 'center' }}>
        <View
          accessible
          accessibilityLabel={`${s.statsx.yourRate} ${rateText}`}
          style={{ width: 200, height: 136, borderRadius: radius.pill, backgroundColor: colors.tabActiveBg, borderWidth: 1, borderColor: colors.surfaceBorder, alignItems: 'center', justifyContent: 'center', gap: 2 }}
        >
          <Text variant="display" numeric style={{ color: rate != null && rate < 0 ? colors.error : colors.accentText, fontSize: 38, lineHeight: 46 }}>{rateText}</Text>
          <Text variant="body" style={{ color: colors.text }}>{s.statsx.yourRate}</Text>
        </View>
      </View>

      <Card style={{ padding: spacing.lg, gap: spacing.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
          <Text variant="title" accessibilityRole="header" style={{ color: colors.accentText }}>{s.statsx.howCalc}</Text>
          <Info size={18} strokeWidth={sizes.iconStroke} color={colors.accentText} />
        </View>
        <View style={{ backgroundColor: colors.background, borderRadius: radius.control, padding: spacing.md, gap: spacing.xs }}>
          <Text variant="body" style={{ color: colors.text }}>{s.statsx.formula}</Text>
          {rate == null ? (
            <Text variant="caption">{s.statsx.noRate}</Text>
          ) : (
            <>
              <Text variant="body" numeric style={{ color: colors.text }}>= {m(st.savedMinor)} ÷ {formatMoney(st.incomeMinor, currency, locale)} × 100</Text>
              <Text variant="bodyStrong" numeric>= {rateText}</Text>
            </>
          )}
        </View>
      </Card>

      <Card style={{ padding: spacing.lg, gap: spacing.sm }}>
        <Text variant="title" accessibilityRole="header" style={{ color: colors.accentText }}>{s.statsx.whyTitle}</Text>
        {s.statsx.why.map((w) => (
          <View key={w} style={{ flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' }}>
            <Check size={18} strokeWidth={2.5} color={colors.accent} style={{ marginTop: 2 }} />
            <Text variant="body" style={{ flex: 1, color: colors.text }}>{w}</Text>
          </View>
        ))}
      </Card>
      <View style={{ alignItems: 'center' }}>
        <Image source={mascots.coins} accessible={false} resizeMode="contain" style={{ width: 170, height: 110 }} />
      </View>
    </>
  );
}
