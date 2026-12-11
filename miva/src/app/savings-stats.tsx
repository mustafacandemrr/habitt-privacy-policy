import { router } from 'expo-router';
import { CircleCheck, PiggyBank, Target } from 'lucide-react-native';
import { useState } from 'react';
import { Image, Pressable, View } from 'react-native';
import { Card } from '../components/Card';
import { toneChart } from '../components/categories';
import { DetailScreen } from '../components/DetailScreen';
import { PlusLock } from '../components/PlusLock';
import { usePlus } from '../data/plus';
import { DonutChart } from '../components/DonutChart';
import { GoalRow, goalVisual } from '../components/GoalRow';
import { LineChart } from '../components/LineChart';
import { SegmentedControl } from '../components/SegmentedControl';
import { StatTile } from '../components/StatTile';
import { EmptyState } from '../components/States';
import { Text } from '../components/Text';
import { savingsStats } from '../data/summary';
import type { FinanceData } from '../data/types';
import { fill, useI18n } from '../i18n';
import { formatMoney, formatMoneyShort, formatPercent } from '../lib/format';
import { mascots } from '../theme/mascots';
import { colors, sizes, spacing } from '../theme/tokens';

type Tab = 'overview' | 'byGoal';

/** Savings Statistics — reference: latest/savings-ui-collage.png (bottom row, right phone); growth line from savings-kawaii-mockup "Savings Analytics". */
export default function SavingsStats() {
  const { s } = useI18n();
  const { active } = usePlus();
  return <DetailScreen title={s.sstats.title}>{(data) => (active ? <Body data={data} /> : <PlusLock title={s.plus.lockStatsTitle} body={s.plus.lockStatsBody} />)}</DetailScreen>;
}

function Body({ data }: { data: FinanceData }) {
  const { s, locale } = useI18n();
  const [tab, setTab] = useState<Tab>('overview');
  const currency = data.budget.currency;
  const st = savingsStats(data.goals, data.contributions ?? [], currency);
  const m = (x: number) => formatMoney(x, currency, locale);
  const short = (x: number) => formatMoneyShort(x, currency, locale);
  const title = (g: { name: string; emoji?: string }) => (g.emoji ? `${g.name} ${g.emoji}` : g.name);

  if (!st.goals.length)
    return (
      <Card>
        <EmptyState title={s.sstats.noGoals} message="" />
      </Card>
    );

  return (
    <>
      <SegmentedControl<Tab>
        label={s.sstats.title}
        value={tab}
        onChange={setTab}
        segments={[
          { value: 'overview', label: s.sstats.overview },
          { value: 'byGoal', label: s.sstats.byGoal },
        ]}
      />
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        <StatTile surface icon={PiggyBank} tone="pink" label={s.sstats.totalSaved} value={m(st.savedMinor)} />
        <StatTile surface icon={Target} tone="violet" label={s.sstats.totalGoals} value={String(st.goals.length)} />
        <StatTile surface icon={CircleCheck} tone="green" label={s.sstats.completed} value={String(st.completed)} />
      </View>

      {tab === 'overview' ? (
        <>
          <Card style={{ padding: spacing.lg, gap: spacing.md }}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: spacing.md }}>
              <DonutChart
                size={136}
                stroke={18}
                label={st.goals.map((g) => `${title(g)} ${formatPercent(st.targetMinor ? g.targetMinor / st.targetMinor : 0, locale)}, ${m(g.targetMinor)}`).join('; ')}
                segments={st.goals.map((g) => ({ value: g.targetMinor, color: toneChart[goalVisual[g.icon].tone] }))}
                centerTop={m(st.targetMinor)}
                centerBottom={s.sstats.totalGoal}
              />
              <View style={{ flexGrow: 1, flexBasis: 210, gap: spacing.sm }}>
                {st.goals.map((g) => {
                  const V = goalVisual[g.icon];
                  return (
                    <View key={g.id} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                      <V.icon size={16} strokeWidth={sizes.iconStroke} color={colors.tone[V.tone].fg} />
                      <Text variant="body" numberOfLines={1} style={{ flex: 1, fontSize: 13, color: colors.text }}>{g.name}</Text>
                      <Text variant="caption" numeric>{formatPercent(st.targetMinor ? g.targetMinor / st.targetMinor : 0, locale)}</Text>
                      <Text variant="captionStrong" numeric>{short(g.targetMinor)}</Text>
                    </View>
                  );
                })}
              </View>
            </View>
          </Card>
          <Card style={{ padding: spacing.lg, gap: spacing.sm }}>
            <Text variant="title" accessibilityRole="header">{s.sstats.growth}</Text>
            <LineChart
              label={`${s.sstats.growth}: ${st.growth.map((p) => `${p.month.toLocaleDateString(locale, { month: 'long' })} ${m(p.minor)}`).join(', ')}`}
              tick={short}
              valueLabel={short}
              points={st.growth.map((p) => ({ key: p.month.toISOString(), label: p.month.toLocaleDateString(locale, { month: 'short' }), value: p.minor, a11y: `${p.month.toLocaleDateString(locale, { month: 'long', year: 'numeric' })}: ${m(p.minor)}` }))}
            />
          </Card>
          <Card style={{ padding: spacing.lg, flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
            <Image source={mascots.heart} accessible={false} resizeMode="contain" style={{ width: 84, height: 72 }} />
            <Text variant="bodyStrong" numeric style={{ flex: 1 }}>{fill(s.sstats.ofWay, { pct: formatPercent(st.ratio, locale) })}</Text>
          </Card>
        </>
      ) : (
        <Card style={{ paddingHorizontal: spacing.lg, paddingVertical: spacing.xs }}>
          {[...st.goals]
            .sort((a, b) => b.savedMinor - a.savedMinor)
            .map((g, i, a) => (
              <View key={g.id}>
                <GoalRow goal={g} showDivider={false} onPress={() => router.push({ pathname: '/goal/[id]', params: { id: g.id } })} />
                <Pressable
                  onPress={() => router.push({ pathname: '/goal-progress/[id]', params: { id: g.id } })}
                  accessibilityRole="link"
                  accessibilityLabel={`${s.progress.open}: ${g.name}`}
                  style={{ paddingBottom: spacing.sm, marginTop: -spacing.xs, borderBottomWidth: i < a.length - 1 ? 1 : 0, borderBottomColor: colors.divider, flexDirection: 'row', justifyContent: 'space-between' }}
                >
                  <Text variant="caption" numeric>{fill(s.sstats.share, { pct: formatPercent(st.savedMinor ? g.savedMinor / st.savedMinor : 0, locale) })}</Text>
                  <Text variant="captionStrong" style={{ color: colors.accentText }}>{s.progress.open} ›</Text>
                </Pressable>
              </View>
            ))}
        </Card>
      )}
    </>
  );
}
