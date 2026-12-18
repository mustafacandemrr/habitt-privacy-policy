import Constants from 'expo-constants';
import { router, useLocalSearchParams } from 'expo-router';
import { ArchiveRestore, Bell, Cloud, LogIn, LogOut, Mail, UserRoundX, CalendarDays, Check, ChevronDown, ChevronUp, Coins, Crown, FileDown, FileSpreadsheet, FileText, Fingerprint, Globe, HardDrive, Info, KeyRound, Lock, Palette, ScanFace, ServerOff, ShieldCheck, Trash2, UserRound } from '../../components/icons';
import type { LucideIcon } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { Image, Linking, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { IconCircle } from '../../components/IconCircle';
import { MenuRow } from '../../components/MenuRow';
import { NotificationItem, NotificationToggle } from '../../components/NotificationRow';
import { ScreenHeader } from '../../components/ScreenHeader';
import { OptionList, Sheet } from '../../components/Sheet';
import { ErrorState, LoadingState } from '../../components/States';
import { Text } from '../../components/Text';
import { useAuth } from '../../data/auth';
import { useCloud } from '../../data/cloud';
import { useFinance } from '../../data/FinanceProvider';
import { backupFileName, makeBackup, parseBackup } from '../../data/backup';
import { PLUS_PRICES, plusFeatures, usePlus } from '../../data/plus';
import type { FinanceData } from '../../data/types';
import { fill, LANG_CODES, useI18n, type Lang } from '../../i18n';
import { pickTextFile, saveTextFile } from '../../lib/files';
import { useOpenPaywall } from '../../lib/superwall';
import { PRIVACY_URL, TERMS_URL } from '../../lib/links';
import { currencyAffix, formatMoney } from '../../lib/format';
import { useAppLock } from '../../lock/AppLock';
import { mascots } from '../../theme/mascots';
import { colors, fonts, fontSize, radius, sizes, spacing } from '../../theme/tokens';

type Section = 'account' | 'plan' | 'preferences' | 'data' | 'security' | 'help';
const titleKey = { account: 'account', plan: 'plan', preferences: 'preferences', data: 'dataBackup', security: 'security', help: 'help' } as const;

/**
 * Profile sub-screens — reference: latest/profile-screens.png (Plan & Subscription, Preferences, Data & Backup,
 * Security, Help & Support / About) and settings-suite.png. Only features that work are shown; the rest is
 * stated plainly as "not available yet" (see DECISIONS.md).
 */
export default function SettingsScreen() {
  const { section: raw } = useLocalSearchParams<{ section: string }>();
  const section: Section = raw in titleKey ? (raw as Section) : 'preferences';
  const { s } = useI18n();
  const { state, retry } = useFinance();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
      <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.sm }}>
        <ScreenHeader title={s.profile[titleKey[section]]} />
      </View>
      {state.status === 'loading' ? <LoadingState /> : null}
      {state.status === 'error' ? (
        <View style={{ padding: spacing.lg }}>
          <Card>
            <ErrorState title={s.profile.loadError} onRetry={retry} />
          </Card>
        </View>
      ) : null}
      {state.status === 'ready' ? (
        <ScrollView contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.md }}>
          {section === 'account' ? <Account data={state.data} /> : null}
          {section === 'plan' ? <Plan /> : null}
          {section === 'preferences' ? <Preferences data={state.data} /> : null}
          {section === 'data' ? <DataBackup data={state.data} /> : null}
          {section === 'security' ? <Security /> : null}
          {section === 'help' ? <Help /> : null}
        </ScrollView>
      ) : null}
    </SafeAreaView>
  );
}

function Intro({ icon, tone = 'pink', text }: { icon: LucideIcon; tone?: 'pink' | 'violet' | 'green'; text: string }) {
  return (
    <View style={{ alignItems: 'center', gap: spacing.md, marginVertical: spacing.sm }}>
      <IconCircle icon={icon} tone={tone} size={84} iconSize={40} />
      <Text variant="bodyStrong" style={{ textAlign: 'center', fontSize: fontSize.title }}>{text}</Text>
    </View>
  );
}

function List({ children }: { children: ReactNode }) {
  return <Card style={{ paddingHorizontal: spacing.lg, paddingVertical: spacing.xs }}>{children}</Card>;
}

function Account({ data }: { data: FinanceData }) {
  const { s, locale } = useI18n();
  const a = s.settings.account;
  const auth = useAuth();
  return (
    <>
      <Image source={mascots.avatar} accessible={false} style={{ width: 96, height: 96, borderRadius: radius.pill, borderWidth: 3, borderColor: colors.surfaceBorder, alignSelf: 'center' }} />
      <List>
        <MenuRow icon={UserRound} label={a.name} value={data.userName} showDivider />
        <MenuRow icon={CalendarDays} label={a.memberSince} value={new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(new Date(data.memberSince))} showDivider />
        <MenuRow icon={HardDrive} label={a.storage} value={a.storageValue} showDivider={false} />
      </List>
      {auth.enabled ? <AccountAuth /> : <Text variant="caption" style={{ textAlign: 'center', paddingHorizontal: spacing.lg }}>{a.note}</Text>}
      <Button variant="secondary" label={s.profile.editProfile} onPress={() => router.push('/edit-profile')} />
    </>
  );
}

/** Account part of "My Account" (owner 2026-12-18): sign in / out and delete the account (store rules ask for it in the app). */
function AccountAuth() {
  const { s } = useI18n();
  const a = s.settings.account;
  const auth = useAuth();
  const [confirm, setConfirm] = useState(false);
  const [msg, setMsg] = useState<{ text: string; ok: boolean }>();
  const [busy, setBusy] = useState(false);
  const user = auth.user;
  if (!user) {
    return (
      <>
        {msg ? <Text variant="captionStrong" accessibilityRole="alert" style={{ textAlign: 'center', color: msg.ok ? colors.positive : colors.error }}>{msg.text}</Text> : null}
        <Text variant="caption" style={{ textAlign: 'center', paddingHorizontal: spacing.lg }}>{a.signedOutNote}</Text>
        <Button label={s.auth.createAccount} onPress={() => router.push('/auth?mode=signup')} />
        <Button variant="secondary" icon={LogIn} label={s.auth.signIn} onPress={() => router.push('/auth?mode=signin')} />
      </>
    );
  }
  const remove = async () => {
    if (busy) return;
    setBusy(true);
    const r = await auth.deleteAccount();
    setBusy(false);
    setConfirm(false);
    setMsg(r === 'ok' ? { text: a.deleted, ok: true } : { text: r === 'network' ? s.auth.errors.network : s.auth.errors.error, ok: false });
  };
  return (
    <>
      <List>
        {user.email ? <MenuRow icon={Mail} label={a.email} value={user.email} showDivider /> : null}
        <MenuRow icon={KeyRound} label={a.signedInWith} value={a.providers[user.provider]} showDivider={false} />
      </List>
      <Text variant="caption" style={{ textAlign: 'center', paddingHorizontal: spacing.lg }}>{a.signedInNote}</Text>
      {msg ? <Text variant="captionStrong" accessibilityRole="alert" style={{ textAlign: 'center', color: msg.ok ? colors.positive : colors.error }}>{msg.text}</Text> : null}
      <Button variant="secondary" icon={LogOut} label={a.signOut} onPress={() => auth.signOut()} />
      <Button variant="danger" icon={UserRoundX} label={a.deleteAccount} onPress={() => setConfirm(true)} />
      <Sheet visible={confirm} onClose={() => setConfirm(false)} title={a.deleteTitle}>
        <View style={{ gap: spacing.md }}>
          <Text variant="body" style={{ textAlign: 'center' }}>{a.deleteBody}</Text>
          <Button variant="danger" label={a.deleteAccount} onPress={remove} disabled={busy} />
          <Button variant="secondary" label={s.common.cancel} onPress={() => setConfirm(false)} />
        </View>
      </Sheet>
    </>
  );
}

/** Data & Backup: cloud backup row (Miva Plus + account). */
function CloudBackup() {
  const { s, locale } = useI18n();
  const c = s.cloud;
  const cloud = useCloud();
  const openPaywall = useOpenPaywall();
  const time = cloud.syncedAt ? new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(cloud.syncedAt)) : '';
  if (cloud.status === 'signedOut') return <NotificationItem icon={Cloud} tone="violet" title={c.title} body={c.signedOut} onPress={() => router.push('/auth?mode=signin')} />;
  if (cloud.status === 'needsPlus') return <NotificationItem icon={Cloud} tone="violet" title={c.title} body={c.needsPlus} onPress={openPaywall} />;
  const body = { off: c.off, syncing: c.syncing, synced: time ? fill(c.synced, { time }) : c.never, error: c.error, conflict: c.error, unavailable: '', signedOut: '', needsPlus: '' }[cloud.status];
  return (
    <>
      <NotificationToggle icon={Cloud} tone="violet" title={c.switchLabel} body={cloud.on ? body : c.off} value={cloud.on} onChange={cloud.setOn} />
      {cloud.on ? <Button variant="soft" label={c.syncNow} onPress={cloud.syncNow} disabled={cloud.status === 'syncing'} /> : null}
    </>
  );
}

function Plan() {
  const { s, locale } = useI18n();
  const plus = usePlus();
  const openPaywall = useOpenPaywall();
  const p = s.settings.plan;
  const m = (v: number) => formatMoney(v, PLUS_PRICES.currency, locale);
  return (
    <>
      <Intro icon={Crown} text={p.current} />
      <Card style={{ padding: spacing.lg, gap: spacing.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
          <Text variant="title" style={{ flex: 1 }}>{plus.active ? s.plus.plusPlan : p.free}</Text>
          <View style={{ backgroundColor: colors.tone.green.bg, borderRadius: radius.pill, paddingHorizontal: spacing.sm + 2, paddingVertical: 2 }}>
            <Text variant="captionStrong" style={{ color: colors.positive }}>{p.active}</Text>
          </View>
        </View>
        {(plus.active ? plusFeatures(s.plus.features) : p.includes).map((line) => (
          <View key={line} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
            <Check size={18} strokeWidth={2.5} color={colors.accent} />
            <Text variant="body" style={{ color: colors.text, flex: 1 }}>{line}</Text>
          </View>
        ))}
      </Card>
      {plus.active ? null : (
        <Card style={{ padding: spacing.lg, gap: spacing.sm }}>
          <Text variant="title">{p.plus}</Text>
          <Text variant="body" numeric style={{ color: colors.text }}>
            {`${fill(s.plus.perMonth, { amount: (plus.billing && plus.offers.monthly?.priceString) || m(PLUS_PRICES.monthlyMinor) })} · ${fill(s.plus.perYear, { amount: (plus.billing && plus.offers.yearly?.priceString) || m(PLUS_PRICES.yearlyMinor) })}`}
          </Text>
          <Text variant="caption">{s.plus.trial}</Text>
          <Button icon={Crown} label={s.plus.seePlus} onPress={openPaywall} />
        </Card>
      )}
      {plus.active ? <Button variant="secondary" label={s.plus.title} onPress={() => router.push('/plus')} /> : null}
    </>
  );
}

function Preferences({ data }: { data: FinanceData }) {
  const { s, lang, setLang, locale } = useI18n();
  const p = s.settings.prefs;
  const { changeCurrency } = useFinance();
  const [picking, setPicking] = useState(false);
  const [pickCur, setPickCur] = useState(false);
  const [confirmCur, setConfirmCur] = useState<string>();
  const [curDone, setCurDone] = useState<string>();
  const cur = data.budget.currency;
  const m = s.more;
  return (
    <>
      <Text variant="title" accessibilityRole="header" style={{ paddingHorizontal: spacing.xs }}>{p.appearance}</Text>
      <List>
        <MenuRow icon={Palette} label={p.theme} value={p.themePink} showDivider />
        <MenuRow icon={Globe} label={p.language} value={p.languages[lang]} onPress={() => setPicking(true)} showDivider />
        <MenuRow icon={Coins} label={p.currency} value={`${cur} (${currencyAffix(cur, locale).symbol})`} onPress={() => setPickCur(true)} showDivider />
        <MenuRow icon={CalendarDays} label={p.dateFormat} value={new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(new Date())} showDivider={false} />
      </List>
      <Text variant="caption" style={{ paddingHorizontal: spacing.xs }}>{m.currencyNote}</Text>
      {curDone ? <Text variant="captionStrong" accessibilityRole="alert" style={{ textAlign: 'center', color: colors.positive }}>{curDone}</Text> : null}
      <List>
        <MenuRow icon={Bell} label={p.notifications} onPress={() => router.push('/notifications')} showDivider={false} />
      </List>
      <Sheet visible={pickCur} onClose={() => setPickCur(false)} title={m.currencyTitle}>
        <OptionList<string>
          options={CURRENCIES.map((c) => ({ value: c, label: `${c} (${currencyAffix(c, locale).symbol})` }))}
          value={cur}
          onSelect={(c) => {
            setPickCur(false);
            if (c !== cur) setConfirmCur(c);
          }}
        />
      </Sheet>
      <Sheet visible={!!confirmCur} onClose={() => setConfirmCur(undefined)} title={fill(m.currencyConfirmTitle, { code: confirmCur ?? '' })}>
        <View style={{ gap: spacing.md }}>
          <Text variant="body" style={{ textAlign: 'center' }}>{fill(m.currencyConfirmBody, { code: confirmCur ?? '' })}</Text>
          <Button
            label={m.currencyChange}
            onPress={() => {
              if (!confirmCur) return;
              changeCurrency(confirmCur);
              setCurDone(fill(m.currencyChanged, { code: confirmCur }));
              setConfirmCur(undefined);
            }}
          />
          <Button variant="secondary" label={s.common.cancel} onPress={() => setConfirmCur(undefined)} />
        </View>
      </Sheet>
      <Sheet visible={picking} onClose={() => setPicking(false)} title={p.language}>
        <OptionList<Lang>
          options={LANG_CODES.map((l) => ({ value: l, label: p.languages[l] }))}
          value={lang}
          onSelect={(l) => {
            setLang(l);
            setPicking(false);
          }}
        />
      </Sheet>
    </>
  );
}

/** Currencies offered in Preferences (the languages' home currencies plus GBP). */
const CURRENCIES = ['USD', 'EUR', 'GBP', 'TRY', 'BRL'];

const csvCell = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);

function DataBackup({ data }: { data: FinanceData }) {
  const { s, locale } = useI18n();
  const { resetData, restoreData } = useFinance();
  const cloud = useCloud();
  const d = s.settings.data;
  const m = s.more;
  const [confirm, setConfirm] = useState(false);
  const [done, setDone] = useState<{ text: string; ok: boolean }>();
  const [restore, setRestore] = useState<{ data: FinanceData; exportedAt: string }>();

  const backup = async () => {
    const ok = await saveTextFile(backupFileName(), makeBackup(data), 'application/json').catch(() => false);
    if (ok) setDone({ text: m.backupDone, ok: true });
  };
  const pickBackup = async () => {
    const text = await pickTextFile().catch(() => null);
    if (text == null) return;
    const parsed = parseBackup(text);
    if (!parsed) return setDone({ text: m.restoreBad, ok: false });
    setDone(undefined);
    setRestore(parsed);
  };

  const exportCsv = async () => {
    const rows = [...data.transactions]
      .sort((a, b) => b.date.localeCompare(a.date))
      .map((t) =>
        [t.date.slice(0, 10), t.kind === 'income' ? s.txn.income : s.txn.expense, s.categories[t.category], (t.amountMinor / 100).toFixed(2), t.currency, t.note ?? '', t.paymentMethod ? s.payment[t.paymentMethod] : '']
          .map(csvCell)
          .join(','),
      );
    const csv = [d.csvHeader, ...rows].join('\n');
    const ok = await saveTextFile(`miva-${new Date().toISOString().slice(0, 10)}.csv`, csv, 'text/csv').catch(() => false);
    if (ok) setDone({ text: d.exported, ok: true });
  };

  return (
    <>
      <Image source={mascots.sleep} accessible={false} resizeMode="contain" style={{ width: 150, height: 100, alignSelf: 'center' }} />
      <Text variant="bodyStrong" style={{ textAlign: 'center', fontSize: fontSize.title }}>{d.intro}</Text>
      {cloud.status !== 'unavailable' ? <CloudBackup /> : null}
      <NotificationItem icon={FileDown} tone="violet" title={m.backup} body={m.backupBody} onPress={backup} />
      <NotificationItem icon={ArchiveRestore} tone="orange" title={m.restore} body={m.restoreBody} onPress={pickBackup} />
      <NotificationItem icon={FileSpreadsheet} tone="green" title={d.exportCsv} body={d.exportCsvBody} onPress={exportCsv} />
      <NotificationItem icon={Trash2} tone="pink" title={d.deleteAll} body={d.deleteAllBody} onPress={() => setConfirm(true)} />
      {done ? <Text variant="captionStrong" accessibilityRole="alert" style={{ textAlign: 'center', color: done.ok ? colors.positive : colors.error }}>{done.text}</Text> : null}
      {['unavailable', 'signedOut', 'needsPlus', 'off'].includes(cloud.status) ? <Text variant="caption" style={{ textAlign: 'center', paddingHorizontal: spacing.lg }}>{d.local}</Text> : null}
      <Sheet visible={confirm} onClose={() => setConfirm(false)} title={d.deleteConfirm}>
        <View style={{ gap: spacing.md }}>
          <Text variant="body" style={{ textAlign: 'center' }}>{d.deleteConfirmBody}</Text>
          <Button
            variant="danger"
            icon={Trash2}
            label={d.deleteAll}
            onPress={() => {
              // The cloud copy is kept: sync turns off so the empty phone does not overwrite it (turn it on again to choose).
              if (cloud.on && cloud.status !== 'unavailable') cloud.setOn(false);
              resetData();
              setConfirm(false);
              setDone({ text: d.deleted, ok: true });
            }}
          />
          <Button variant="secondary" label={s.common.cancel} onPress={() => setConfirm(false)} />
        </View>
      </Sheet>
      <Sheet visible={!!restore} onClose={() => setRestore(undefined)} title={m.restoreTitle}>
        <View style={{ gap: spacing.md }}>
          <Text variant="body" style={{ textAlign: 'center' }}>
            {fill(m.restoreConfirm, { date: restore ? new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(restore.exportedAt)) : '' })}
          </Text>
          <Button
            icon={ArchiveRestore}
            label={m.restoreButton}
            onPress={() => {
              if (!restore) return;
              restoreData(restore.data);
              setRestore(undefined);
              setDone({ text: m.restoreDone, ok: true });
            }}
          />
          <Button variant="secondary" label={s.common.cancel} onPress={() => setRestore(undefined)} />
        </View>
      </Sheet>
    </>
  );
}

function Security() {
  const { s } = useI18n();
  const sec = s.settings.security;
  const { enabled, bio, bioOn, setBio } = useAppLock();
  const icons = [UserRound, ServerOff, Fingerprint];
  return (
    <>
      <Intro icon={ShieldCheck} tone="violet" text={sec.intro} />
      {/* App passcode: the switch opens the passcode screen (create, or confirm the current one to turn it off). */}
      <NotificationToggle
        icon={KeyRound}
        tone="pink"
        title={s.lock.appPasscode}
        body={s.lock.appPasscodeBody}
        value={!!enabled}
        onChange={(on) => router.push({ pathname: '/passcode', params: { mode: on ? 'set' : 'off' } })}
      />
      {enabled ? (
        <List>
          <MenuRow icon={Lock} label={s.lock.change} onPress={() => router.push({ pathname: '/passcode', params: { mode: 'change' } })} showDivider={false} />
        </List>
      ) : null}
      {/* Fingerprint / Face ID: only on phones that have it, and only on top of a passcode. */}
      {enabled && bio?.hardware ? (
        <NotificationToggle
          icon={bio.kind === 'face' ? ScanFace : Fingerprint}
          tone="green"
          title={bio.kind === 'face' ? s.lock.bioFaceTitle : s.lock.bioFingerprintTitle}
          body={bio.enrolled ? s.lock.bioBody : s.lock.bioNotEnrolled}
          value={bioOn && bio.enrolled}
          disabled={!bio.enrolled}
          onChange={(on) => setBio(on)}
        />
      ) : null}
      <Text variant="caption" style={{ paddingHorizontal: spacing.xs }}>{s.lock.note}</Text>
      <List>
        {sec.points.map((p, i) => (
          <MenuRow key={p} icon={icons[i] ?? Info} label={p} showDivider={i < sec.points.length - 1} />
        ))}
      </List>
    </>
  );
}

function Help() {
  const { s } = useI18n();
  const h = s.settings.help;
  const [open, setOpen] = useState<number | null>(null);
  const version = Constants.expoConfig?.version ?? '1.0.0';
  return (
    <>
      <Text variant="title" accessibilityRole="header" style={{ paddingHorizontal: spacing.xs }}>{h.faqs}</Text>
      <List>
        {h.faq.map((f, i) => {
          const on = open === i;
          const Chevron = on ? ChevronUp : ChevronDown;
          return (
            <Pressable
              key={f.q}
              onPress={() => setOpen(on ? null : i)}
              accessibilityRole="button"
              accessibilityState={{ expanded: on }}
              accessibilityLabel={f.q}
              style={{ paddingVertical: spacing.md, gap: spacing.xs, borderBottomWidth: i < h.faq.length - 1 ? 1 : 0, borderBottomColor: colors.divider }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: sizes.minTouch - 12 }}>
                <Text variant="bodyStrong" style={{ flex: 1 }}>{f.q}</Text>
                <Chevron size={sizes.icon} strokeWidth={sizes.iconStroke} color={colors.text} />
              </View>
              {on ? <Text variant="body">{f.a}</Text> : null}
            </Pressable>
          );
        })}
      </List>
      <List>
        <MenuRow icon={ShieldCheck} label={s.more.privacy} onPress={() => Linking.openURL(PRIVACY_URL).catch(() => {})} showDivider />
        <MenuRow icon={FileText} label={s.more.terms} onPress={() => Linking.openURL(TERMS_URL).catch(() => {})} showDivider={false} />
      </List>
      <Card style={{ padding: spacing.lg, alignItems: 'center', gap: spacing.xs }}>
        <Text variant="title" accessibilityRole="header">{h.about}</Text>
        <Text style={{ fontFamily: fonts.logo, fontSize: fontSize.logo, lineHeight: 56, color: colors.brand }}>Miva</Text>
        <Text variant="caption">{fill(h.version, { v: version })}</Text>
        <Text variant="body" style={{ textAlign: 'center' }}>{h.tagline}</Text>
      </Card>
    </>
  );
}
