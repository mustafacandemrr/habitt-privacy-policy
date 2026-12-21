import { router, useLocalSearchParams } from 'expo-router';
import { Mail } from '../components/icons';
import { useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppleMark, GoogleMark } from '../components/BrandIcons';
import { Button } from '../components/Button';
import { TextField } from '../components/FormRow';
import { ScreenHeader } from '../components/ScreenHeader';
import { Text } from '../components/Text';
import { MIN_PASSWORD, useAuth, type AuthResult, type OAuthProvider } from '../data/auth';
import { fill, useI18n } from '../i18n';
import { mascots } from '../theme/mascots';
import { colors, spacing } from '../theme/tokens';

type Mode = 'signup' | 'signin' | 'reset' | 'newPassword' | 'confirm';
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Create Account / Sign In (owner decision 2026-12-18). Same look as the rest of Miva: mascot, title, white pill
 * buttons for Google and Apple with their own marks, then email + password. `?mode=` picks the start; the screen
 * closes itself after a successful sign-in (onboarding and Profile both wait for the account to appear).
 */
export default function AuthScreen() {
  const { s } = useI18n();
  const a = s.auth;
  const auth = useAuth();
  const params = useLocalSearchParams<{ mode?: Mode }>();
  const [mode, setMode] = useState<Mode>(params.mode && ['signup', 'signin', 'newPassword'].includes(params.mode) ? params.mode : 'signup');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState<{ text: string; ok?: boolean }>();
  const [busy, setBusy] = useState(false);
  const [unconfirmed, setUnconfirmed] = useState(false);

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const say = (r: AuthResult) => {
    const e = a.errors;
    const text: Partial<Record<AuthResult, string>> = { invalid: e.invalid, exists: e.exists, weak: e.weak, notConfirmed: e.notConfirmed, rateLimit: e.rateLimit, network: e.network, error: e.error };
    setMessage(text[r] ? { text: text[r]! } : undefined);
    if (r === 'notConfirmed') setUnconfirmed(true);
  };
  const resend = () => {
    if (!checkEmail()) return;
    run(() => auth.resendConfirm(email), () => setMessage({ text: a.resetSent, ok: true }));
  };
  const run = async (job: () => Promise<AuthResult>, onOk: (r: AuthResult) => void) => {
    if (busy) return;
    setBusy(true);
    setMessage(undefined);
    try {
      const r = await job();
      if (r === 'ok' || r === 'confirm') onOk(r);
      else if (r !== 'cancelled') say(r);
    } finally {
      setBusy(false);
    }
  };

  const oauth = (p: OAuthProvider) => run(() => auth.signInWith(p), close);
  const checkEmail = () => (EMAIL.test(email.trim()) ? true : (setMessage({ text: a.errors.emailInvalid }), false));
  const checkPassword = () => (password.length >= MIN_PASSWORD ? true : (setMessage({ text: fill(a.errors.passwordShort, { n: String(MIN_PASSWORD) }) }), false));

  const submit = () => {
    if (mode === 'signup') {
      if (!checkEmail() || !checkPassword()) return;
      run(() => auth.signUpEmail(name, email, password), (r) => (r === 'confirm' ? setMode('confirm') : close()));
    } else if (mode === 'signin') {
      if (!checkEmail() || !password) return void (password || setMessage({ text: fill(a.errors.passwordShort, { n: String(MIN_PASSWORD) }) }));
      run(() => auth.signInEmail(email, password), close);
    } else if (mode === 'reset') {
      if (!checkEmail()) return;
      run(() => auth.sendReset(email), () => setMessage({ text: a.resetSent, ok: true }));
    } else if (mode === 'newPassword') {
      if (!checkPassword()) return;
      run(() => auth.updatePassword(password), () => {
        setMessage({ text: a.passwordSaved, ok: true });
        setTimeout(close, 900);
      });
    }
  };

  const switchTo = (m: Mode) => {
    setMode(m);
    setMessage(undefined);
  };
  const title = { signup: a.signUpTitle, signin: a.signInTitle, reset: a.resetTitle, newPassword: a.newPasswordTitle, confirm: a.confirmTitle }[mode];
  const body = { signup: a.signUpBody, signin: a.signInBody, reset: a.resetBody, newPassword: fill(a.passwordHint, { n: String(MIN_PASSWORD) }), confirm: fill(a.confirmBody, { email: email.trim() }) }[mode];
  const showSocial = (mode === 'signup' || mode === 'signin') && (auth.providers.google || auth.providers.apple);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top', 'bottom']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.sm }}>
          <ScreenHeader title={mode === 'signin' ? a.signIn : mode === 'signup' ? a.createAccount : title} />
        </View>
        <ScrollView contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.md }} keyboardShouldPersistTaps="handled">
          <Image source={mode === 'confirm' ? mascots.celebrate : mascots.welcome} accessible={false} resizeMode="contain" style={{ width: 150, height: 120, alignSelf: 'center' }} />
          <View style={{ gap: spacing.xs, alignItems: 'center' }}>
            <Text variant="heading" accessibilityRole="header" style={{ textAlign: 'center' }}>{title}</Text>
            <Text variant="body" style={{ textAlign: 'center', maxWidth: 320 }}>{body}</Text>
          </View>

          {showSocial ? (
            <View style={{ gap: spacing.sm }}>
              {auth.providers.google ? <Button variant="soft" label={a.google} leading={<GoogleMark />} onPress={() => oauth('google')} disabled={busy} /> : null}
              {auth.providers.apple ? <Button variant="soft" label={a.apple} leading={<AppleMark color={colors.textStrong} />} onPress={() => oauth('apple')} disabled={busy} /> : null}
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginVertical: spacing.xs }}>
                <View style={{ flex: 1, height: 1, backgroundColor: colors.surfaceBorder }} />
                <Text variant="caption">{a.or}</Text>
                <View style={{ flex: 1, height: 1, backgroundColor: colors.surfaceBorder }} />
              </View>
            </View>
          ) : null}

          {mode === 'signup' ? <TextField kind="name" value={name} onChange={setName} placeholder={a.name} label={a.name} maxLength={40} /> : null}
          {mode !== 'newPassword' && mode !== 'confirm' ? <TextField kind="email" value={email} onChange={(v) => { setEmail(v); setMessage(undefined); }} placeholder={a.emailLabel} label={a.emailLabel} maxLength={120} /> : null}
          {mode === 'signup' || mode === 'signin' || mode === 'newPassword' ? (
            <TextField kind={mode === 'signin' ? 'password' : 'newPassword'} value={password} onChange={(v) => { setPassword(v); setMessage(undefined); }} placeholder={mode === 'signin' ? a.password : fill(a.passwordHint, { n: String(MIN_PASSWORD) })} label={a.password} maxLength={72} />
          ) : null}

          {message ? <Text variant="captionStrong" accessibilityRole="alert" style={{ textAlign: 'center', color: message.ok ? colors.positive : colors.error }}>{message.text}</Text> : null}

          {mode === 'confirm' ? (
            <Button label={a.signIn} onPress={() => switchTo('signin')} />
          ) : (
            <Button
              label={{ signup: a.createAccount, signin: a.signIn, reset: a.sendLink, newPassword: a.savePassword }[mode]}
              leading={mode === 'signup' || mode === 'signin' ? <Mail size={20} strokeWidth={2} color={colors.onAccent} /> : undefined}
              onPress={submit}
              disabled={busy}
            />
          )}

          {mode === 'confirm' || (mode === 'signin' && unconfirmed) ? <Link label={a.resendEmail} onPress={resend} /> : null}
          {mode === 'signin' ? <Link label={a.forgot} onPress={() => switchTo('reset')} /> : null}
          {mode === 'signup' ? <Link label={a.haveAccount} onPress={() => switchTo('signin')} /> : null}
          {mode === 'signin' || mode === 'reset' ? <Link label={mode === 'reset' ? a.signIn : a.noAccount} onPress={() => switchTo(mode === 'reset' ? 'signin' : 'signup')} /> : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Link({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={{ minHeight: 44, justifyContent: 'center', alignSelf: 'center', paddingHorizontal: spacing.md }}>
      <Text variant="bodyStrong" style={{ color: colors.accentText, textAlign: 'center' }}>{label}</Text>
    </Pressable>
  );
}
