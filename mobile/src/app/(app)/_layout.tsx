import { Redirect, Stack } from 'expo-router';

import { useSession } from '@/state/session';
import { colors } from '@/theme/tokens';

/** Pantallas con sesión. Sin sesión (por ejemplo, al cerrarla), se vuelve a la bienvenida. */
export default function AppLayout() {
  const { session } = useSession();
  if (!session) return <Redirect href="/bienvenida" />;
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
      <Stack.Screen name="inicio" />
      <Stack.Screen name="novedad" options={{ animation: 'fade' }} />
      <Stack.Screen name="beli" options={{ animation: 'slide_from_right' }} />
      <Stack.Screen name="cuenta" options={{ animation: 'slide_from_right' }} />
      <Stack.Screen name="plan" options={{ animation: 'slide_from_right' }} />
      <Stack.Screen name="menu" />
    </Stack>
  );
}
