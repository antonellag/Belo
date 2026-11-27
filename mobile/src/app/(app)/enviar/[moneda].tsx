import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { BackButton } from '@/components/ui/BackButton';
import { ListRow } from '@/components/ui/ListRow';
import { Screen } from '@/components/ui/Screen';
import { CURRENCIES, METHODS, type SendCurrency } from '@/data/send';
import { colors, spacing } from '@/theme/tokens';

/** Enviar, paso 2: cómo (belotag, transferencia, wallet, cuenta en Argentina, Airtm o Payoneer). */
export default function EnviarMoneda() {
  const router = useRouter();
  const { moneda } = useLocalSearchParams<{ moneda: string }>();
  if (moneda !== 'ars' && moneda !== 'usd') return <Redirect href="/enviar" />;
  const id = moneda as SendCurrency;

  return (
    <View style={styles.root}>
      <Screen>
        <BackButton fallback="/inicio" />
        <View style={styles.head}>
          <AppText variant="title">{id === 'ars' ? 'Enviar pesos' : 'Enviar dólares digitales'}</AppText>
          <AppText tone="muted">¿A dónde los querés enviar?</AppText>
        </View>
        <View style={styles.list}>
          {METHODS[id].map((m) => (
            <ListRow
              key={m.id}
              badge={m.badge}
              title={m.title}
              detail={m.detail}
              onPress={() =>
                m.id === 'wallet'
                  ? router.push('/enviar/wallet')
                  : router.push({ pathname: '/enviar/destino', params: { moneda: id, metodo: m.id } })
              }
            />
          ))}
        </View>
        <AppText variant="caption" tone="dim" style={styles.note}>
          {CURRENCIES[id].name}: lo que envíes sale de tu saldo en {CURRENCIES[id].label}.
        </AppText>
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  head: { gap: spacing.xxs, marginTop: spacing.md, marginBottom: spacing.lg },
  list: { gap: spacing.xs },
  note: { marginTop: spacing.lg },
});
