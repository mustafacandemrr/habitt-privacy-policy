import { DancingScript_700Bold } from '@expo-google-fonts/dancing-script';
import { Figtree_400Regular, Figtree_500Medium, Figtree_600SemiBold, Figtree_700Bold } from '@expo-google-fonts/figtree';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { FinanceProvider } from '../data/FinanceProvider';
import { PlusProvider } from '../data/plus';
import { I18nProvider } from '../i18n';
import { PushSync } from '../lib/PushSync';
import { AppLockProvider } from '../lock/AppLock';
import { colors } from '../theme/tokens';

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
      <FinanceProvider>
      <PlusProvider>
      <AppLockProvider>
        <StatusBar style="dark" />
        <PushSync />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }} />
      </AppLockProvider>
      </PlusProvider>
      </FinanceProvider>
      </I18nProvider>
    </SafeAreaProvider>
  );
}
