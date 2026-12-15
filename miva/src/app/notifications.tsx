import { router } from 'expo-router';
import { AlarmClock, BellRing, CalendarCheck, Flag, PiggyBank, Smartphone, Wallet } from '../components/icons';
import type { LucideIcon } from 'lucide-react-native';
import { useState } from 'react';
import { Image, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Card } from '../components/Card';
import { MenuRow } from '../components/MenuRow';
import { NotificationItem, NotificationToggle } from '../components/NotificationRow';
import { OptionList, Sheet } from '../components/Sheet';
import { ScreenHeader } from '../components/ScreenHeader';
import { EmptyState, ErrorState, LoadingState } from '../components/States';
import { Text } from '../components/Text';
import { useFinance } from '../data/FinanceProvider';
import { alerts, type Alert } from '../data/summary';
import { NOTIFICATION_KINDS, type FinanceData, type NotificationKind } from '../data/types';
import { fill, useI18n } from '../i18n';
import { formatHour, formatMoney, formatPercent } from '../lib/format';
import { pushSupported, requestPush } from '../lib/push';
import { mascots } from '../theme/mascots';
import { colors, spacing, type Tone } from '../theme/tokens';

/** Hours offered for the daily reminder. */
const REMINDER_HOURS = [8, 9, 12, 18, 19, 20, 21, 22];

const kindVisual: Record<NotificationKind, { icon: LucideIcon; tone: Tone }> = {
  budgetAlerts: { icon: Wallet, tone: 'pink' },
  dailyLimit: { icon: CalendarCheck, tone: 'orange' },
  goalUpdates: { icon: Flag, tone: 'violet' },
  expenseReminders: { icon: BellRing, tone: 'green' },
};

/**
 * Notifications — reference: latest/settings-suite.png "Notifications" (megaphone cat, intro, toggle rows).
 * Above the settings: in-app updates computed from the user's own data; nothing is pushed or sent anywhere.
 */
export default function Notifications() {
  const { s } = useI18n();
  const { state, retry } = useFinance();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
      <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.sm }}>
        <ScreenHeader title={s.screens.notifications} />
      </View>
      {state.status === 'loading' ? <LoadingState /> : null}
      {state.status === 'error' ? (
        <View style={{ padding: spacing.lg }}>
          <Card>
            <ErrorState title={s.home.loadError} onRetry={retry} />
          </Card>
        </View>
      ) : null}
      {state.status === 'ready' ? <Ready data={state.data} /> : null}
    </SafeAreaView>
  );
}

function Ready({ data }: { data: FinanceData }) {
  const { s, locale } = useI18n();
  const { setNotificationPref, setPushOn, setReminderHour } = useFinance();
  const [pickHour, setPickHour] = useState(false);
  const hour = data.reminderHour ?? 20;
  const [pushMsg, setPushMsg] = useState<{ text: string; ok: boolean }>();
  const togglePush = async (on: boolean) => {
    if (!on) {
      setPushOn(false);
      setPushMsg(undefined);
      return;
    }
    const res = await requestPush();
    if (res === 'granted') {
      setPushOn(true);
      setPushMsg({ text: fill(s.more.pushOnAt, { time: formatHour(data.reminderHour ?? 20, locale) }), ok: true });
    } else setPushMsg({ text: res === 'unsupported' ? s.more.pushWeb : s.more.pushDenied, ok: false });
  };
  const items = alerts(data);
  const m = (v: number, c = data.budget.currency) => formatMoney(v, c, locale);
  const pct = (r: number) => formatPercent(r, locale);

  const text = (a: Alert): { title: string; body: string; go: () => void } => {
    switch (a.type) {
      case 'budgetOver':
      case 'budgetNear':
        return { title: a.type === 'budgetOver' ? s.notif.budgetOver : s.notif.budgetNear, body: fill(s.notif.budgetBody, { pct: pct(a.ratio) }), go: () => router.push('/budgets') };
      case 'categoryOver':
      case 'categoryNear': {
        const category = s.categories[a.category];
        return {
          title: fill(a.type === 'categoryOver' ? s.notif.categoryOver : s.notif.categoryNear, { category }),
          body: fill(s.notif.categoryBody, { pct: pct(a.ratio), category }),
          go: () => router.push('/budgets'),
        };
      }
      case 'dailyOver':
        return { title: s.notif.dailyOver, body: fill(s.notif.dailyBody, { over: m(a.overMinor) }), go: () => router.push('/daily-limit') };
      case 'goalReached':
      case 'goalHalf': {
        const goal = a.goal.emoji ? `${a.goal.name} ${a.goal.emoji}` : a.goal.name;
        const target = m(a.goal.targetMinor, a.goal.currency);
        const ratio = a.goal.targetMinor > 0 ? a.goal.savedMinor / a.goal.targetMinor : 0;
        return a.type === 'goalReached'
          ? { title: fill(s.notif.goalReached, { goal }), body: fill(s.notif.goalReachedBody, { target }), go: () => router.push({ pathname: '/goal/[id]', params: { id: a.goal.id } }) }
          : { title: fill(s.notif.goalHalf, { goal }), body: fill(s.notif.goalHalfBody, { pct: pct(ratio), target }), go: () => router.push({ pathname: '/goal/[id]', params: { id: a.goal.id } }) };
      }
      case 'noExpenseToday':
        return { title: s.notif.remind, body: s.notif.remindBody, go: () => router.push('/add-expense') };
    }
  };

  return (
    <ScrollView contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.md }}>
      <View style={{ alignItems: 'center', gap: spacing.sm }}>
        <Image source={mascots.megaphone} accessible={false} resizeMode="contain" style={{ width: 132, height: 106 }} />
        <Text variant="body" style={{ textAlign: 'center' }}>{s.notif.intro}</Text>
      </View>

      <Text variant="title" accessibilityRole="header" style={{ paddingHorizontal: spacing.xs, marginTop: spacing.xs }}>{s.notif.updates}</Text>
      {items.length === 0 ? (
        <Card>
          <EmptyState title={s.notif.caughtUp} message={s.notif.caughtUpBody} />
        </Card>
      ) : (
        <View style={{ gap: spacing.sm }}>
          {items.map((a) => {
            const t = text(a);
            const v = a.type === 'goalReached' || a.type === 'goalHalf' ? { icon: PiggyBank, tone: kindVisual.goalUpdates.tone } : kindVisual[a.kind];
            return <NotificationItem key={a.id} icon={v.icon} tone={v.tone} title={t.title} body={t.body} onPress={t.go} />;
          })}
        </View>
      )}

      <View style={{ gap: spacing.xs, paddingHorizontal: spacing.xs, marginTop: spacing.sm }}>
        <Text variant="title" accessibilityRole="header">{s.notif.settings}</Text>
        <Text variant="caption">{s.notif.settingsIntro}</Text>
      </View>
      <View style={{ gap: spacing.sm }}>
        <NotificationToggle
          icon={Smartphone}
          tone="violet"
          title={s.more.push}
          body={pushSupported ? s.more.pushHint : s.more.pushWeb}
          value={!!data.pushOn && pushSupported}
          onChange={togglePush}
        />
        {pushMsg ? <Text variant="captionStrong" accessibilityRole="alert" style={{ textAlign: 'center', color: pushMsg.ok ? colors.positive : colors.text }}>{pushMsg.text}</Text> : null}
        <Card style={{ paddingHorizontal: spacing.lg, paddingVertical: spacing.xs }}>
          <MenuRow icon={AlarmClock} label={s.more.reminderTime} value={formatHour(hour, locale)} onPress={() => setPickHour(true)} showDivider={false} />
        </Card>
        <Text variant="caption" style={{ paddingHorizontal: spacing.xs }}>{fill(s.more.reminderTimeHint, { time: formatHour(hour, locale) })}</Text>
        {NOTIFICATION_KINDS.map((k) => (
          <NotificationToggle
            key={k}
            icon={kindVisual[k].icon}
            tone={kindVisual[k].tone}
            title={s.notif.kinds[k].title}
            body={s.notif.kinds[k].body}
            value={data.notificationPrefs?.[k] !== false}
            onChange={(on) => setNotificationPref(k, on)}
          />
        ))}
      </View>
      <Text variant="caption" style={{ textAlign: 'center', paddingHorizontal: spacing.lg }}>{s.notif.inAppNote}</Text>
      <Sheet visible={pickHour} onClose={() => setPickHour(false)} title={s.more.reminderTime}>
        <OptionList<string>
          options={REMINDER_HOURS.map((h) => ({ value: String(h), label: formatHour(h, locale) }))}
          value={String(hour)}
          onSelect={(h) => {
            setReminderHour(Number(h));
            setPickHour(false);
          }}
        />
      </Sheet>
    </ScrollView>
  );
}
