import { Redirect, router } from 'expo-router';
import { ChevronDown, ChevronLeft, Globe, Heart, Mail } from '../components/icons';
import { useEffect, useRef, useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AmountInput } from '../components/AmountInput';
import { AppleMark, GoogleMark } from '../components/BrandIcons';
import { Button } from '../components/Button';
import { TextField } from '../components/FormRow';
import { OptionList, Sheet } from '../components/Sheet';
import { Text } from '../components/Text';
import { useAuth, type OAuthProvider } from '../data/auth';
import { useCloud } from '../data/cloud';
import type { Remote } from '../data/cloudRules';
import { useFinance } from '../data/FinanceProvider';
import { dailyLimitOf } from '../data/summary';
import { fill, LANG_CODES, LANGS, useI18n, type Lang } from '../i18n';
import { formatMoney, parseAmount } from '../lib/format';
import { mascots, type MascotKey } from '../theme/mascots';
import { colors, fonts, fontSize, radius, sizes, spacing } from '../theme/tokens';

type Step = 'welcome' | 'slide0' | 'slide1' | 'slide2' | 'name' | 'budget' | 'done';
const ORDER: Step[] = ['welcome', 'slide0', 'slide1', 'slide2', 'name', 'budget', 'done'];
const SLIDE_MASCOTS: MascotKey[] = ['shopping', 'saving', 'laptop'];
const MAX_BUDGET_MINOR = 1_000_000_000_00;

/**
 * First launch. Welcome follows latest/ui-collage.png (logo, "Your finance buddy for a brighter life.", cat,
 * "Create Account", "Sign In" and the Apple / Google / Mail circles; owner 2026-12-18: accounts are optional, so a
 * "Continue without an account" link stays). A build without account keys shows one "Get Started" instead. After
 * signing in, a cloud backup (Miva Plus) can be restored right away; otherwise the steps continue with the name filled
 * in. Then three intro slides, name, monthly budget, and "all set" with the Drive mascot set
 * (welcome, shopping, saving, laptop, celebrate). Shown only while nothing is stored (see FinanceProvider).
 */
export default function OnboardingScreen() {
  const { s, lang, setLang, locale } = useI18n();
  const { state, finishOnboarding } = useFinance();
  const { height } = useWindowDimensions();
  const [step, setStep] = useState<Step>('welcome');
  const [name, setName] = useState('');
  const [budget, setBudget] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [picking, setPicking] = useState(false);
  const [backup, setBackup] = useState<Remote | null>(null);
  const auth = useAuth();
  const cloud = useCloud();
  const checked = useRef<string | null>(null);
  const o = s.onb;
  const a = s.auth;
  const currency = LANGS[lang].currency;
  const mascotH = height < 700 ? 150 : 210;

  // Signed in from the welcome page: offer the cloud backup if there is one, else carry on with the name filled in.
  useEffect(() => {
    const u = auth.user;
    if (!u || checked.current === u.id || state.status !== 'onboarding') return;
    checked.current = u.id;
    if (u.name && !name) setName(u.name);
    cloud.fetchBackup().then((r) => (r ? setBackup(r) : setStep((st) => (st === 'welcome' ? 'slide0' : st))));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auth.user?.id, state.status]);

  // Opened by hand after onboarding is done: go home.
  if (state.status === 'ready') return <Redirect href="/" />;

  const i = ORDER.indexOf(step);
  const go = (to: Step) => {
    setError(undefined);
    setStep(to);
  };
  const next = () => go(ORDER[i + 1]);
  const back = () => go(ORDER[i - 1]);
  const budgetMinor = parseAmount(budget, locale);

  const finish = (sample: boolean) => {
    finishOnboarding({ name: name.trim(), budgetMinor: budgetMinor ?? 0, sample });
    router.replace('/');
  };

  const oauth = async (p: OAuthProvider) => {
    const r = await auth.signInWith(p);
    if (r !== 'ok' && r !== 'cancelled') setError(r === 'network' ? a.errors.network : a.errors.error);
  };
  const restore = async () => {
    if (!backup) return;
    await cloud.adopt(backup);
    router.replace('/');
  };

  const submitName = () => (name.trim() ? next() : setError(o.nameRequired));
  const submitBudget = () => (budgetMinor && budgetMinor > 0 && budgetMinor <= MAX_BUDGET_MINOR ? next() : setError(o.budgetRequired));

  // Same rule as the Home card (it showed $64.51 here and $64.52 on Home, found on the emulator 2026-12-18).
  const daily = formatMoney(dailyLimitOf(budgetMinor ?? 0), currency, locale);

  const slide = step.startsWith('slide') ? Number(step.slice(5)) : -1;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top', 'bottom']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {/* Top bar: language on the welcome page, back on later steps, skip on the slides. */}
        <View style={{ minHeight: sizes.minTouch + spacing.sm, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingTop: spacing.sm }}>
          {step === 'welcome' ? <View /> : (
            <Pressable onPress={back} accessibilityRole="button" accessibilityLabel={o.back} hitSlop={6} style={{ width: sizes.minTouch, height: sizes.minTouch, justifyContent: 'center' }}>
              <ChevronLeft size={26} strokeWidth={sizes.iconStroke} color={colors.text} />
            </Pressable>
          )}
          {step === 'welcome' ? (
            <Pressable
              onPress={() => setPicking(true)}
              accessibilityRole="button"
              accessibilityLabel={`${o.language}, ${s.settings.prefs.languages[lang]}`}
              style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs, minHeight: sizes.minTouch - 8, paddingHorizontal: spacing.md, borderRadius: radius.pill, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.surfaceBorder }}
            >
              <Globe size={sizes.icon - 2} strokeWidth={sizes.iconStroke} color={colors.accentText} />
              <Text variant="captionStrong">{s.settings.prefs.languages[lang]}</Text>
              <ChevronDown size={sizes.icon - 4} strokeWidth={sizes.iconStroke} color={colors.text} />
            </Pressable>
          ) : slide >= 0 ? (
            <Pressable onPress={() => go('name')} accessibilityRole="button" accessibilityLabel={o.skip} hitSlop={6} style={{ minHeight: sizes.minTouch, justifyContent: 'center', paddingHorizontal: spacing.xs }}>
              <Text variant="bodyStrong" style={{ color: colors.accentText }}>{o.skip}</Text>
            </Pressable>
          ) : <View />}
        </View>

        <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingHorizontal: spacing.xl, paddingBottom: spacing.lg, gap: spacing.lg }} keyboardShouldPersistTaps="handled">
          {step === 'welcome' ? (
            <View style={{ alignItems: 'center', gap: spacing.md }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }} accessibilityRole="header" accessibilityLabel="Miva">
                <Text style={{ fontFamily: fonts.logo, fontSize: fontSize.logo * 1.6, lineHeight: fontSize.logo * 2, color: colors.brand }}>Miva</Text>
                <Heart size={38} strokeWidth={sizes.iconStroke} color={colors.progressFill} />
              </View>
              <Text variant="title" style={{ textAlign: 'center', color: colors.muted, fontFamily: fonts.medium, fontSize: fontSize.title + 2, lineHeight: 26, maxWidth: 280 }}>{o.tagline}</Text>
              <Mascot k="welcome" h={auth.enabled && !auth.user ? mascotH - 10 : mascotH + 30} />
            </View>
          ) : null}

          {slide >= 0 ? (
            <View style={{ alignItems: 'center', gap: spacing.lg }}>
              <Mascot k={SLIDE_MASCOTS[slide]} h={mascotH} />
              <Title title={o.slides[slide].title} body={o.slides[slide].body} />
            </View>
          ) : null}

          {step === 'name' ? (
            <View style={{ gap: spacing.lg }}>
              <Mascot k="laptop" h={mascotH - 40} />
              <Title title={o.nameTitle} body={o.nameBody} />
              <TextField value={name} onChange={(v) => { setName(v); setError(undefined); }} placeholder={o.namePlaceholder} label={o.namePlaceholder} maxLength={40} error={!!error} />
            </View>
          ) : null}

          {step === 'budget' ? (
            <View style={{ gap: spacing.lg }}>
              <Mascot k="saving" h={mascotH - 40} />
              <Title title={o.budgetTitle} body={o.budgetBody} />
              <AmountInput value={budget} onChange={(v) => { setBudget(v); setError(undefined); }} currency={currency} label={o.budgetTitle} error={error} />
            </View>
          ) : null}

          {step === 'done' ? (
            <View style={{ alignItems: 'center', gap: spacing.lg }}>
              <Mascot k="celebrate" h={mascotH} />
              <Title title={fill(o.doneTitle, { name: name.trim() })} body={fill(o.doneBody, { daily })} />
            </View>
          ) : null}

          {error && step === 'name' ? <Text variant="caption" accessibilityLiveRegion="polite" style={{ color: colors.error, textAlign: 'center' }}>{error}</Text> : null}
        </ScrollView>

        {/* Bottom: progress dots and the main button. */}
        <View style={{ paddingHorizontal: spacing.xl, paddingBottom: spacing.lg, gap: spacing.md }}>
          {step !== 'welcome' && step !== 'done' ? <Dots index={i - 1} total={ORDER.length - 2} label={fill(o.step, { n: String(i), total: String(ORDER.length - 2) })} /> : null}
          {step === 'welcome' && auth.enabled && !auth.user ? (
            <>
              <Button label={a.createAccount} onPress={() => router.push('/auth?mode=signup')} />
              <Button variant="secondary" label={a.signIn} onPress={() => router.push('/auth?mode=signin')} />
              <View style={{ flexDirection: 'row', justifyContent: 'center', gap: spacing.lg }}>
                {auth.providers.apple ? <Circle label={a.apple} onPress={() => oauth('apple')}><AppleMark size={22} color={colors.textStrong} /></Circle> : null}
                {auth.providers.google ? <Circle label={a.google} onPress={() => oauth('google')}><GoogleMark size={22} /></Circle> : null}
                <Circle label={a.email} onPress={() => router.push('/auth?mode=signup')}><Mail size={22} strokeWidth={sizes.iconStroke} color={colors.accentText} /></Circle>
              </View>
              {error ? <Text variant="caption" accessibilityRole="alert" style={{ color: colors.error, textAlign: 'center' }}>{error}</Text> : null}
              <Pressable onPress={next} accessibilityRole="button" accessibilityLabel={a.withoutAccount} style={{ minHeight: sizes.minTouch, justifyContent: 'center', alignSelf: 'center', paddingHorizontal: spacing.md }}>
                <Text variant="bodyStrong" style={{ color: colors.accentText }}>{a.withoutAccount}</Text>
              </Pressable>
            </>
          ) : step === 'welcome' ? <Button label={o.start} onPress={next} /> : null}
          {slide >= 0 ? <Button label={o.next} onPress={next} repeat /> : null}
          {step === 'name' ? <Button label={o.cont} onPress={submitName} /> : null}
          {step === 'budget' ? <Button label={o.cont} onPress={submitBudget} /> : null}
          {step === 'done' ? (
            <>
              <Button label={o.startFresh} onPress={() => finish(false)} />
              <Button label={o.sample} variant="secondary" onPress={() => finish(true)} />
              <Text variant="caption" style={{ textAlign: 'center' }}>{o.sampleNote}</Text>
            </>
          ) : null}
        </View>
      </KeyboardAvoidingView>

      <Sheet visible={!!backup} onClose={() => { setBackup(null); go('slide0'); }} title={a.restoreTitle}>
        <View style={{ gap: spacing.md }}>
          <Text variant="body" style={{ textAlign: 'center' }}>{backup ? fill(a.restoreBody, { date: new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(new Date(backup.at)) }) : ''}</Text>
          <Button label={a.restore} onPress={restore} />
          <Button variant="secondary" label={a.startFresh} onPress={() => { setBackup(null); go('slide0'); }} />
        </View>
      </Sheet>

      <Sheet visible={picking} onClose={() => setPicking(false)} title={o.language}>
        <OptionList<Lang>
          options={LANG_CODES.map((l) => ({ value: l, label: s.settings.prefs.languages[l] }))}
          value={lang}
          onSelect={(l) => {
            setLang(l);
            setPicking(false);
          }}
        />
      </Sheet>
    </SafeAreaView>
  );
}

function Circle({ label, onPress, children }: { label: string; onPress: () => void; children: React.ReactNode }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => ({ width: 52, height: 52, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.surfaceBorder, opacity: pressed ? 0.85 : 1 })}>
      {children}
    </Pressable>
  );
}

function Mascot({ k, h }: { k: MascotKey; h: number }) {
  // Decorative: the text next to it says the same thing.
  return <Image source={mascots[k]} style={{ height: h, width: h * 1.1, alignSelf: 'center' }} resizeMode="contain" accessible={false} accessibilityIgnoresInvertColors />;
}

function Title({ title, body }: { title: string; body: string }) {
  return (
    <View style={{ gap: spacing.sm, alignItems: 'center' }}>
      <Text variant="heading" accessibilityRole="header" style={{ textAlign: 'center', fontSize: fontSize.heading + 2, lineHeight: 30 }}>{title}</Text>
      <Text variant="body" style={{ textAlign: 'center', fontSize: fontSize.body + 1, lineHeight: 22, maxWidth: 320 }}>{body}</Text>
    </View>
  );
}

function Dots({ index, total, label }: { index: number; total: number; label: string }) {
  return (
    <View accessible accessibilityLabel={label} style={{ flexDirection: 'row', justifyContent: 'center', gap: spacing.sm }}>
      {Array.from({ length: total }, (_, d) => (
        <View key={d} style={{ height: 8, width: d === index ? 22 : 8, borderRadius: 4, backgroundColor: d === index ? colors.accent : colors.progressTrack }} />
      ))}
    </View>
  );
}
