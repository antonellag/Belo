import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AirRadar, HowButton, HowSheet } from '@/components/air/AirParts';
import { AppText } from '@/components/ui/AppText';
import { BackButton } from '@/components/ui/BackButton';
import { ListRow } from '@/components/ui/ListRow';
import { Screen } from '@/components/ui/Screen';
import { colors, spacing } from '@/theme/tokens';

/** Belo Air: pedir y mandar plata acercando los celulares, entre usuarios de belo. */
export default function Air() {
  const router = useRouter();
  const [how, setHow] = useState(false);
  return (
    <View style={styles.root}>
      <Screen>
        <View style={styles.top}>
          <BackButton fallback="/inicio" />
          <HowButton onPress={() => setHow(true)} />
        </View>
        <View style={styles.hero}>
          <AirRadar size={200} />
          <AppText variant="title" align="center">
            Solicitá y enviá dinero acercando los celulares
          </AppText>
          <AppText tone="muted" align="center">
            Entre usuarios de belo, al instante
          </AppText>
        </View>
        <View style={styles.list}>
          <ListRow badge="↓" title="Solicitar dinero" detail="Mostrá un QR, o pedíselo a alguien cerca o por belotag" detailLines={2} onPress={() => router.push('/air/solicitar')} />
          <ListRow badge="↑" title="Enviar dinero" detail="A alguien cerca con Beli Air, o por su belotag" detailLines={2} onPress={() => router.push('/air/enviar')} />
          <ListRow badge="✦" title="Pedile algo a Beli" detail="Dividí una cuenta, armá una vaquita o prestá plata: Beli lo arma" detailLines={2} onPress={() => router.push('/air/pedido')} />
        </View>
      </Screen>
      <HowSheet open={how} onClose={() => setHow(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  hero: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.lg },
  list: { gap: spacing.xs },
});
