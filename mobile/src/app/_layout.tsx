import { Figtree_400Regular } from '@expo-google-fonts/figtree/400Regular';
import { Figtree_600SemiBold } from '@expo-google-fonts/figtree/600SemiBold';
import { Outfit_300Light } from '@expo-google-fonts/outfit/300Light';
import { useFonts } from 'expo-font';
import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { IntroSplash } from '@/components/brand/IntroSplash';
import { WebFrame } from '@/components/ui/WebFrame';
import { SessionProvider, useSession } from '@/state/session';
import { colors } from '@/theme/tokens';

SplashScreen.preventAutoHideAsync();

const theme = { ...DarkTheme, colors: { ...DarkTheme.colors, background: colors.bg, card: colors.bg, primary: colors.mint } };

/** Cada grupo decide en su layout: (auth) manda al inicio si hay sesión y (app) a la bienvenida si no la hay. */
function RootNavigator() {
  const { ready } = useSession();
  if (!ready) return null;
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg }, animation: 'fade' }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="(auth)" />
      <Stack.Screen name="(app)" />
    </Stack>
  );
}

export default function RootLayout() {
  const [loaded, error] = useFonts({ Outfit_300Light, Figtree_400Regular, Figtree_600SemiBold });
  const [intro, setIntro] = useState(true);
  const endIntro = useCallback(() => setIntro(false), []);

  useEffect(() => {
    if (loaded || error) SplashScreen.hideAsync();
  }, [loaded, error]);

  if (!loaded && !error) return null;

  return (
    <SessionProvider>
      <ThemeProvider value={theme}>
        <StatusBar style="light" />
        <WebFrame>
          <View style={styles.fill}>
            <RootNavigator />
            {intro ? <IntroSplash onDone={endIntro} /> : null}
          </View>
        </WebFrame>
      </ThemeProvider>
    </SessionProvider>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
