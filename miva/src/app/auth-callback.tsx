import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, Platform, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../components/Button';
import { Text } from '../components/Text';
import { useAuth } from '../data/auth';
import { useI18n } from '../i18n';
import { mascots } from '../theme/mascots';
import { colors, spacing } from '../theme/tokens';

/**
 * miva://auth-callback: email confirmation, password reset and (on web) Google / Apple come back here with a
 * one-time `code`. Native trades it for a session; web does that by itself (detectSessionInUrl).
 */
export default function AuthCallback() {
  const { s } = useI18n();
  const auth = useAuth();
  const { code, next, error_description } = useLocalSearchParams<{ code?: string; next?: string; error_description?: string }>();
  const [failed, setFailed] = useState(!!error_description);
  const started = useRef(false);
  const go = () => router.replace(next === 'reset' ? '/auth?mode=newPassword' : '/');

  useEffect(() => {
    if (started.current || failed || !auth.ready) return;
    if (auth.user && (Platform.OS === 'web' || !code)) {
      started.current = true;
      go();
      return;
    }
    if (!code) {
      setFailed(true);
      return;
    }
    if (Platform.OS === 'web') return; // the client is still reading the code from the URL
    started.current = true;
    auth.exchangeCode(code).then((r) => (r === 'ok' ? go() : setFailed(true)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auth.ready, auth.user, code, failed]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background, justifyContent: 'center', padding: spacing.xl }} edges={['top', 'bottom']}>
      <View style={{ alignItems: 'center', gap: spacing.lg }}>
        <Image source={failed ? mascots.sleep : mascots.welcome} accessible={false} resizeMode="contain" style={{ width: 160, height: 130 }} />
        {failed ? (
          <>
            <Text variant="body" accessibilityRole="alert" style={{ textAlign: 'center', maxWidth: 320 }}>{s.auth.linkFailed}</Text>
            <Button label={s.auth.signIn} onPress={() => router.replace('/auth?mode=signin')} />
          </>
        ) : (
          <>
            <ActivityIndicator color={colors.accent} />
            <Text variant="body" style={{ textAlign: 'center' }}>{s.auth.working}</Text>
          </>
        )}
      </View>
    </SafeAreaView>
  );
}
