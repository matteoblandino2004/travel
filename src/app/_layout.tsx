import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { C } from '@/components/ui';
import { SessionProvider, useSession } from '@/lib/session';

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: 1 } },
});

const navTheme = {
  ...DarkTheme,
  colors: { ...DarkTheme.colors, background: C.bg, card: C.bg, primary: C.visited, text: C.text, border: C.border },
};

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: C.bg }}>
      <QueryClientProvider client={queryClient}>
        <SessionProvider>
          <ThemeProvider value={navTheme}>
            <StatusBar style="light" />
            <RootStack />
          </ThemeProvider>
        </SessionProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}

function RootStack() {
  const { ready, repo } = useSession();

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  const modal = (title: string) => ({ presentation: 'modal' as const, title });

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: C.bg },
        headerTintColor: C.text,
        headerShadowVisible: false,
        contentStyle: { backgroundColor: C.bg },
        headerBackButtonDisplayMode: 'minimal',
      }}>
      <Stack.Protected guard={!!repo}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="country/[code]" options={{ title: '' }} />
        <Stack.Screen name="city/[code]/[name]" options={{ title: '' }} />
        <Stack.Screen name="plan/[id]" options={{ title: '' }} />
        <Stack.Screen name="journey/[id]" options={{ title: '' }} />
        <Stack.Screen name="recs" options={{ title: 'Recommendations' }} />
        <Stack.Screen name="add-visit" options={modal('Countries you’ve been to')} />
        <Stack.Screen name="add-city" options={modal('Add a city')} />
        <Stack.Screen name="add-experience" options={modal('Rate something')} />
        <Stack.Screen name="add-journey" options={modal('Add a journey')} />
        <Stack.Screen name="add-plan" options={modal('New trip')} />
        <Stack.Screen name="quiz" options={{ presentation: 'fullScreenModal', headerShown: false }} />
        <Stack.Screen name="recap" options={{ presentation: 'fullScreenModal', headerShown: false, animation: 'fade' }} />
      </Stack.Protected>
      <Stack.Protected guard={!repo}>
        <Stack.Screen name="sign-in" options={{ headerShown: false }} />
      </Stack.Protected>
    </Stack>
  );
}
