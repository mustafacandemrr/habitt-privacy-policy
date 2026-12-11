import { router } from 'expo-router';
import { Image, View } from 'react-native';
import { Card } from '../components/Card';
import { CategoryProgress } from '../components/CategoryProgress';
import { DetailScreen } from '../components/DetailScreen';
import { PeriodPicker } from '../components/PeriodPicker';
import { EmptyState } from '../components/States';
import { periodStats, type Period } from '../data/summary';
import type { FinanceData } from '../data/types';
import { useI18n } from '../i18n';
import { formatMoney } from '../lib/format';
import { usePeriodParam } from '../lib/period';
import { mascots } from '../theme/mascots';
import { spacing } from '../theme/tokens';

/** Categories — reference: latest/stats-dashboard.png (top row, second phone). Opened from Stats "See All". */
export default function Categories() {
  const { s } = useI18n();
  const [period, setPeriod] = usePeriodParam();
  return <DetailScreen title={s.statsx.categories}>{(data) => <Body data={data} period={period} setPeriod={setPeriod} />}</DetailScreen>;
}

function Body({ data, period, setPeriod }: { data: FinanceData; period: Period; setPeriod: (p: Period) => void }) {
  const { s, locale, weekStart } = useI18n();
  const currency = data.budget.currency;
  const st = periodStats(data.transactions, currency, period, new Date(), weekStart);
  return (
    <>
      <PeriodPicker value={period} onChange={setPeriod} />
      {st.breakdown.length ? (
        <Card style={{ padding: spacing.md, gap: spacing.sm }}>
          {st.breakdown.map((b) => (
            <CategoryProgress
              key={b.category}
              category={b.category}
              ratio={b.ratio}
              amount={formatMoney(b.minor, currency, locale)}
              onPress={() => router.push({ pathname: '/category/[id]', params: { id: b.category, period } })}
            />
          ))}
        </Card>
      ) : (
        <Card>
          <EmptyState title={s.stats.noSpending} message="" />
        </Card>
      )}
      <View style={{ alignItems: 'center' }}>
        <Image source={mascots.heart} accessible={false} resizeMode="contain" style={{ width: 150, height: 110 }} />
      </View>
    </>
  );
}
