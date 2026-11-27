import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { BackButton } from '@/components/ui/BackButton';
import { ListRow } from '@/components/ui/ListRow';
import { Screen } from '@/components/ui/Screen';
import { WALLET_ASSETS } from '@/data/send';
import { formatNumber } from '@/lib/format';
import { colors, radius, spacing } from '@/theme/tokens';

/** Enviar a una wallet: qué dólar cripto y en qué red. */
export default function EnviarWallet() {
  const router = useRouter();
  return (
    <View style={styles.root}>
      <Screen>
        <BackButton fallback="/inicio" />
        <View style={styles.head}>
          <AppText variant="title">A una wallet</AppText>
          <AppText tone="muted">¿Qué dólar digital y en qué red?</AppText>
        </View>
        <View style={styles.warn}>
          <AppText variant="caption">Elegí la misma red que la wallet que recibe. Si no coincide, la plata se puede perder.</AppText>
        </View>
        <View style={styles.list}>
          {WALLET_ASSETS.map((a) => (
            <ListRow
              key={a.id}
              badge={a.coin}
              title={`${a.coin} · ${a.network}`}
              detail={`Costo de la red ≈ USD ${formatNumber(a.fee, a.fee % 1 ? 1 : 0)}`}
              onPress={() => router.push({ pathname: '/enviar/destino', params: { moneda: 'usd', metodo: 'wallet', activo: a.id } })}
            />
          ))}
        </View>
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  head: { gap: spacing.xxs, marginTop: spacing.md, marginBottom: spacing.md },
  warn: { padding: spacing.md, borderRadius: radius.md, borderWidth: 1, borderColor: colors.amber, marginBottom: spacing.md },
  list: { gap: spacing.xs },
});
