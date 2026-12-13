import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { CHALLENGES, challengeView, latestRun } from '../data/challenges';
import { alerts } from '../data/summary';
import type { FinanceData } from '../data/types';
import { fill } from '../i18n';
import type { Strings } from '../i18n/strings';
import { formatPercent } from './format';
import { challengeText } from './challengeText';

/**
 * Local phone notifications (nothing goes through a server):
 * - expense reminder every day at the chosen hour, 20:00 by default (when "Expense Reminders" is on),
 * - challenge reminder one hour earlier while a daily or weekly challenge is active,
 * - one budget alert per month and level (near 80 % / over 100 %) when "Budget Alerts" is on.
 * The schedule is rebuilt from the data whenever it changes; turning phone notifications off cancels everything.
 */
export const pushSupported = Platform.OS === 'ios' || Platform.OS === 'android';
const CHANNEL = 'reminders';
const BUDGET_KEY = 'miva.push.budget';

if (pushSupported) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
  });
}

export type PushPermission = 'granted' | 'denied' | 'unsupported';

/** Asks the phone for permission (shows the system prompt only the first time). */
export async function requestPush(): Promise<PushPermission> {
  if (!pushSupported) return 'unsupported';
  try {
    if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync(CHANNEL, { name: 'Miva', importance: Notifications.AndroidImportance.DEFAULT });
    const cur = await Notifications.getPermissionsAsync();
    if (cur.granted) return 'granted';
    if (!cur.canAskAgain) return 'denied';
    const res = await Notifications.requestPermissionsAsync();
    return res.granted ? 'granted' : 'denied';
  } catch {
    return 'denied';
  }
}

/** A key that changes whenever the reminder schedule would change. */
export function pushSignature(data: FinanceData, lang: string) {
  const active = CHALLENGES.filter((d) => d.mode !== 'target' && challengeView(latestRun(data.challenges ?? [], d.type), d, data.budget.currency).status === 'active').map((d) => d.type);
  const budget = alerts(data).find((a) => a.type === 'budgetOver' || a.type === 'budgetNear');
  return JSON.stringify([data.pushOn ?? false, data.reminderHour ?? 20, data.notificationPrefs ?? {}, active, budget?.type ?? '', lang]);
}

export async function syncPush(data: FinanceData, s: Strings, locale: string) {
  if (!pushSupported) return;
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    if (!data.pushOn) return;
    const perm = await Notifications.getPermissionsAsync();
    if (!perm.granted) return;
    const m = s.more;
    const on = (k: keyof NonNullable<FinanceData['notificationPrefs']>) => data.notificationPrefs?.[k] !== false;
    const daily = (hour: number, body: string) =>
      Notifications.scheduleNotificationAsync({
        content: { title: m.reminderTitle, body },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute: 0, channelId: CHANNEL },
      });
    const hour = data.reminderHour ?? 20;
    if (on('expenseReminders')) await daily(hour, m.reminderBody);
    const active = CHALLENGES.find((d) => d.mode !== 'target' && challengeView(latestRun(data.challenges ?? [], d.type), d, data.budget.currency).status === 'active');
    if (active) await daily((hour + 23) % 24, fill(m.challengeBody, { name: challengeText(active.type, s, data.budget.currency, locale).name }));

    const budget = alerts(data).find((a) => a.type === 'budgetOver' || a.type === 'budgetNear');
    if (budget && budget.kind === 'budgetAlerts' && 'ratio' in budget) {
      const now = new Date();
      const key = `${now.getFullYear()}-${now.getMonth() + 1}:${budget.type}`;
      if ((await AsyncStorage.getItem(BUDGET_KEY)) !== key) {
        await AsyncStorage.setItem(BUDGET_KEY, key);
        await Notifications.scheduleNotificationAsync({
          content: { title: budget.type === 'budgetOver' ? s.notif.budgetOver : s.notif.budgetNear, body: fill(m.budgetBody, { pct: formatPercent(budget.ratio, locale) }) },
          trigger: { channelId: CHANNEL },
        });
      }
    }
  } catch {
    // Scheduling is best effort; the in-app list still shows every update.
  }
}
