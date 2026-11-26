import { Redirect } from 'expo-router';

import { useSession } from '@/state/session';

/** Punto de entrada: con sesión va al inicio; sin sesión, a la bienvenida. */
export default function Index() {
  const { session } = useSession();
  return <Redirect href={session ? '/inicio' : '/bienvenida'} />;
}
