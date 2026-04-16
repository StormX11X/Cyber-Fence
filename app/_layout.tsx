import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { colors, typography } from '@/theme';

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.background }}>
      <SafeAreaProvider>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerTitleStyle: {
              color: colors.textPrimary,
              fontFamily: typography.display,
              fontSize: 17,
            },
            headerTintColor: colors.primary,
            headerShadowVisible: false,
            contentStyle: { backgroundColor: colors.background },
            headerStyle: { backgroundColor: colors.background },
            animation: 'fade_from_bottom',
          }}
        >
          <Stack.Screen name="index" options={{ headerShown: false }} />
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="scan" options={{ headerShown: false, animation: 'fade_from_bottom' }} />
          <Stack.Screen name="device/[id]" options={{ title: 'Device Details' }} />
          <Stack.Screen name="protected/setup" options={{ title: 'Protect Network' }} />
          <Stack.Screen name="protected/already-managed" options={{ title: 'Network Access' }} />
          <Stack.Screen name="protected/claimed-success" options={{ title: 'Protected' }} />
          <Stack.Screen name="household/manage" options={{ title: 'Household' }} />
          <Stack.Screen name="household/settings" options={{ title: 'Network Settings' }} />
        </Stack>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
