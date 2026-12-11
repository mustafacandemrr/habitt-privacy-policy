import { router } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { useState } from 'react';
import { Image, Pressable, View } from 'react-native';
import { Card } from '../components/Card';
import { challengeVisual } from '../components/challengeVisual';
import { DetailScreen } from '../components/DetailScreen';
import { IconCircle } from '../components/IconCircle';
import { SegmentedControl } from '../components/SegmentedControl';
import { EmptyState } from '../components/States';
import { Text } from '../components/Text';
import { CHALLENGES, challengeDef, challengeView, latestRun } from '../data/challenges';
import type { ChallengeType, FinanceData } from '../data/types';
import { fill, useI18n } from '../i18n';
import type { Strings } from '../i18n/strings';
import { challengeText } from '../lib/challengeText';
import { mascots } from '../theme/mascots';
import { colors, elevation, radius, sizes, spacing } from '../theme/tokens';

type Filter = 'all' | 'active' | 'completed';

/** Challenges — reference: latest/savings-screen-collage.png (bottom row, first phone). */
export default function Challenges() {
  const { s } = useI18n();
  return <DetailScreen title={s.challenge.title}>{(data) => <Body data={data} />}</DetailScreen>;
}

function Body({ data }: { data: FinanceData }) {
  const { s, locale } = useI18n();
  const [filter, setFilter] = useState<Filter>('all');
  const currency = data.budget.currency;
  const runs = data.challenges ?? [];
  const rows = CHALLENGES.map((def) => {
    const run = latestRun(runs, def.type);
    return { type: def.type, run, view: challengeView(run, def, currency) };
  });
  const completedRuns = runs.filter((r) => r.completedAt);
  const shown =
    filter === 'all'
      ? rows.map((r) => ({ key: r.type, type: r.type, sub: r.view.status === 'active' ? progressLabel(s, r.type, r.view.day, r.view.week) : undefined }))
      : filter === 'active'
        ? rows.filter((r) => r.view.status === 'active').map((r) => ({ key: r.type, type: r.type, sub: progressLabel(s, r.type, r.view.day, r.view.week) }))
        : completedRuns.map((r) => ({ key: r.id, type: r.type, sub: fill(s.challenge.completedOn, { date: new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(new Date(r.completedAt!)) }) }));

  return (
    <>
      <View style={{ alignItems: 'center', gap: spacing.xs }}>
        <Image source={mascots.heart} accessible={false} resizeMode="contain" style={{ width: 130, height: 100 }} />
        <Text variant="body" style={{ textAlign: 'center', color: colors.text }}>{s.challenge.intro}</Text>
      </View>
      <SegmentedControl<Filter>
        label={s.challenge.title}
        value={filter}
        onChange={setFilter}
        segments={[
          { value: 'all', label: s.challenge.all },
          { value: 'active', label: s.challenge.active },
          { value: 'completed', label: s.challenge.completed },
        ]}
      />
      {shown.length ? (
        <View style={{ gap: spacing.sm }}>
          {shown.map((r) => (
            <Row key={r.key} type={r.type} sub={r.sub} currency={currency} locale={locale} />
          ))}
        </View>
      ) : (
        <Card>
          <EmptyState title={filter === 'active' ? s.challenge.noneActive : s.challenge.noneCompleted} message="" />
        </Card>
      )}
      <Text variant="caption" style={{ textAlign: 'center' }}>{s.challenge.note}</Text>
    </>
  );
}

function Row({ type, sub, currency, locale }: { type: ChallengeType; sub?: string; currency: string; locale: string }) {
  const { s } = useI18n();
  const t = challengeText(type, s, currency, locale);
  const v = challengeVisual[type];
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/challenge/[type]', params: { type } })}
      accessibilityRole="button"
      accessibilityLabel={[t.name, sub ?? t.short].join(', ')}
      style={({ pressed }) => [
        { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, borderRadius: radius.card - 4, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.surfaceBorder, opacity: pressed ? 0.8 : 1 },
        elevation,
      ]}
    >
      <IconCircle icon={v.icon} tone={v.tone} size={48} iconSize={24} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="bodyStrong">{t.name}</Text>
        <Text variant="caption" style={sub ? { color: colors.accentText } : undefined}>{sub ?? t.short}</Text>
      </View>
      <ChevronRight size={sizes.icon} strokeWidth={sizes.iconStroke} color={colors.text} />
    </Pressable>
  );
}

/** "Day 12 of 30", or "Week 3 of 52" for the weekly challenge. */
function progressLabel(s: Strings, type: ChallengeType, day: number, week: number) {
  const def = challengeDef(type);
  return def.mode === 'weekly' ? fill(s.challenge.weekOf, { week: String(week) }) : fill(s.challenge.inProgress, { day: String(day), days: String(def.days) });
}
