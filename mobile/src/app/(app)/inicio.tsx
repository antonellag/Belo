import { StyleSheet, View } from 'react-native';

import { Beli } from '@/components/brand/Beli';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { useSession } from '@/state/session';
import { spacing } from '@/theme/tokens';

/** Marcador provisorio: la home nueva (diseño de Figma) llega en el próximo paso. */
export default function Inicio() {
  const { session, signOut } = useSession();
  return (
    <Screen footer={<Button variant="secondary" label="Cerrar sesión" onPress={signOut} />}>
      <View style={styles.center}>
        <Beli size={160} mood="happy" float />
        <AppText variant="title" align="center">
          Hola, {session?.name}
        </AppText>
        <AppText tone="muted" align="center">
          Ya estás adentro. La home nueva llega en el próximo paso.
        </AppText>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md },
});
