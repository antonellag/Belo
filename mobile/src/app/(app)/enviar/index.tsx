import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { BackButton } from '@/components/ui/BackButton';
import { ListRow } from '@/components/ui/ListRow';
import { Screen } from '@/components/ui/Screen';
import { CURRENCIES, type SendCurrency } from '@/data/send';
import { formatNumber } from '@/lib/format';
import { ensureWorld, useBeli } from '@/state/beli';
import { colors, spacing } from '@/theme/tokens';

/** Enviar, paso 1: qué moneda. */
export default function Enviar() {
  const router = useRouter();
  const { world } = useBeli();

  useEffect(() => {
    ensureWorld().catch(() => undefined);
  }, []);

  return (
    <View style={styles.root}>
      <Screen>
        <BackButton fallback="/inicio" />
        <View style={styles.head}>
          <AppText variant="title">Enviar</AppText>
          <AppText tone="muted">¿Qué moneda querés enviar?</AppText>
        </View>
        <View style={styles.list}>
          {(Object.keys(CURRENCIES) as SendCurrency[]).map((id) => {
            const c = CURRENCIES[id];
            const have = world?.balances[c.code];
            return (
              <ListRow
                key={id}
                badge={c.label}
                title={c.name}
                detail={have !== undefined ? `Tenés ${c.symbol} ${formatNumber(have, c.code === 'ARS' ? 0 : 2)}` : c.label}
                onPress={() => router.push({ pathname: '/enviar/[moneda]', params: { moneda: id } })}
              />
            );
          })}
        </View>
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  head: { gap: spacing.xxs, marginTop: spacing.md, marginBottom: spacing.lg },
  list: { gap: spacing.xs },
});
