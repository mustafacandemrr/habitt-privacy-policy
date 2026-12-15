import { router } from 'expo-router';
import { CircleHelp, CreditCard, Database, Pencil, Settings, ShieldCheck, UserRound } from '../../components/icons';
import { Image, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppHeader } from '../../components/AppHeader';
import { useTabBarSpace } from '../../components/BottomTabs';
import { Card } from '../../components/Card';
import { MenuRow } from '../../components/MenuRow';
import { MetricTile } from '../../components/MetricTile';
import { ErrorState, LoadingState } from '../../components/States';
import { Text } from '../../components/Text';
import { useFinance } from '../../data/FinanceProvider';
import { usePlus } from '../../data/plus';
import { goalsSummary } from '../../data/summary';
import { useI18n } from '../../i18n';
import { dayDiff, formatMoneyShort } from '../../lib/format';
import { mascots } from '../../theme/mascots';
import { colors, elevation, fontSize, radius, sizes, spacing } from '../../theme/tokens';

type Section = 'account' | 'plan' | 'preferences' | 'data' | 'security' | 'help';

/** Profile — reference: latest/profile-screens.png (first phone). */
export default function ProfileScreen() {
  const { s, locale } = useI18n();
  const { state, retry } = useFinance();
  const bottom = useTabBarSpace();
  const plus = usePlus();
  const data = state.status === 'ready' ? state.data : null;
  const currency = data?.budget.currency ?? 'USD';
  const goals = data ? goalsSummary(data.goals, currency) : null;
  const days = data ? Math.max(1, dayDiff(new Date(), new Date(data.memberSince)) + 1) : 0;

  const menu: { key: Section; icon: typeof UserRound; label: string; badge?: string }[] = [
    { key: 'account', icon: UserRound, label: s.profile.account },
    { key: 'plan', icon: CreditCard, label: s.profile.plan, badge: plus.active ? s.plus.badge : s.profile.free },
    { key: 'preferences', icon: Settings, label: s.profile.preferences },
    { key: 'data', icon: Database, label: s.profile.dataBackup },
    { key: 'security', icon: ShieldCheck, label: s.profile.security },
    { key: 'help', icon: CircleHelp, label: s.profile.help },
  ];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: bottom, gap: spacing.md }}>
        <AppHeader centered onBellPress={() => router.push('/notifications')} />

        {state.status === 'loading' ? <LoadingState /> : null}
        {state.status === 'error' ? (
          <Card>
            <ErrorState title={s.profile.loadError} onRetry={retry} />
          </Card>
        ) : null}

        {data && goals ? (
          <>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.lg, paddingHorizontal: spacing.xs }}>
              <Image source={mascots.avatar} accessible={false} style={{ width: 84, height: 84, borderRadius: radius.pill, borderWidth: 3, borderColor: colors.surfaceBorder }} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text variant="heading" numberOfLines={2} style={{ fontSize: fontSize.heading + 2, lineHeight: 30 }}>{data.userName}</Text>
                <Text variant="body">{plus.active ? s.plus.plusPlan : s.profile.freePlan}</Text>
                {data.bio ? <Text variant="caption" numberOfLines={2}>{data.bio}</Text> : null}
              </View>
              <Pressable
                onPress={() => router.push('/edit-profile')}
                accessibilityRole="button"
                accessibilityLabel={s.profile.editProfile}
                style={({ pressed }) => [{ width: sizes.minTouch, height: sizes.minTouch, borderRadius: radius.pill, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.7 : 1 }, elevation]}
              >
                <Pencil size={18} strokeWidth={sizes.iconStroke} color={colors.text} />
              </Pressable>
            </View>

            <View style={{ flexDirection: 'row', gap: spacing.sm }}>
              <MetricTile value={String(goals.count)} label={s.profile.goals} />
              <MetricTile value={formatMoneyShort(goals.savedMinor, currency, locale)} label={s.profile.saved} />
              <MetricTile value={new Intl.NumberFormat(locale).format(days)} label={s.profile.days} />
            </View>

            <Card style={{ paddingHorizontal: spacing.lg, paddingVertical: spacing.xs }}>
              {menu.map((r, i) => (
                <MenuRow key={r.key} icon={r.icon} label={r.label} badge={r.badge} showDivider={i < menu.length - 1} onPress={() => router.push({ pathname: '/settings/[section]', params: { section: r.key } })} />
              ))}
            </Card>
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}
