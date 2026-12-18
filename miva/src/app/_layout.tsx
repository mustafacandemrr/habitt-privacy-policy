import { DancingScript_700Bold } from '@expo-google-fonts/dancing-script';
import { Figtree_400Regular, Figtree_500Medium, Figtree_600SemiBold, Figtree_700Bold } from '@expo-google-fonts/figtree';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from '../data/auth';
import { CloudProvider } from '../data/cloud';
import { FinanceProvider } from '../data/FinanceProvider';
import { PlusProvider } from '../data/plus';
import { PaywallHost } from '../lib/superwall';
import { I18nProvider } from '../i18n';
import { PushSync } from '../lib/PushSync';
import { AppLockProvider } from '../lock/AppLock';
import { colors, sizes } from '../theme/tokens';

export default function RootLayout() {
  const [loaded] = useFonts({
    Figtree_400Regular,
    Figtree_500Medium,
    Figtree_600SemiBold,
    Figtree_700Bold,
    DancingScript_700Bold,
  });
  if (!loaded) return <View style={{ flex: 1, backgroundColor: colors.background }} />;
  return (
    <SafeAreaProvider>
      <I18nProvider>
      <AuthProvider>
      <FinanceProvider>
      <PlusProvider>
      <CloudProvider>
      <PaywallHost>
      <AppLockProvider>
        <StatusBar style="dark" />
        <PushSync />
        {/* Tablets and wide web windows: keep a centred phone-width column instead of stretching every card. */}
        <View style={{ flex: 1, backgroundColor: colors.background, alignItems: 'center' }}>
          <View style={{ flex: 1, width: '100%', maxWidth: sizes.maxContent }}>
            <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }} />
          </View>
        </View>
      </AppLockProvider>
      </PaywallHost>
      </CloudProvider>
      </PlusProvider>
      </FinanceProvider>
      </AuthProvider>
      </I18nProvider>
    </SafeAreaProvider>
  );
}
