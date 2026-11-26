import { Redirect, Stack } from 'expo-router';

import { useSession } from '@/state/session';
import { colors } from '@/theme/tokens';

/** Pantallas sin sesión. Con la sesión confirmada, se va directo al inicio. */
export default function AuthLayout() {
  const { session } = useSession();
  if (session) return <Redirect href="/inicio" />;
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg }, animation: 'slide_from_right' }} />;
}
