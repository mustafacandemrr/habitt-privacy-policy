import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { AppProvider } from '../store/AppContext';
import { colors } from '../theme';

export default function RootLayout() {
  return (
    <AppProvider>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerTintColor: colors.text,
          headerStyle: { backgroundColor: colors.surface },
          headerTitleStyle: { fontWeight: '700' },
          contentStyle: { backgroundColor: colors.background },
          headerBackTitle: 'Geri',
        }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="request/new" options={{ title: 'Talep Oluştur', presentation: 'modal' }} />
        <Stack.Screen name="quote/[requestId]" options={{ title: 'Teklif Ver', presentation: 'modal' }} />
      </Stack>
    </AppProvider>
  );
}
