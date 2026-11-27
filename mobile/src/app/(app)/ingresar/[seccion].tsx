import { Redirect, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { DepositRow } from '@/components/deposit/DepositRow';
import { AppText } from '@/components/ui/AppText';
import { BackButton } from '@/components/ui/BackButton';
import { Screen } from '@/components/ui/Screen';
import { useToast } from '@/components/ui/Toast';
import { DEPOSIT_SECTIONS, depositSummary } from '@/data/deposit';
import { colors, spacing } from '@/theme/tokens';

/** Lista completa de una categoría de Ingresar (monedas fiat, plataformas digitales, etc.). */
export default function IngresarSeccion() {
  const { seccion } = useLocalSearchParams<{ seccion: string }>();
  const toast = useToast();
  const section = DEPOSIT_SECTIONS.find((s) => s.id === seccion);
  if (!section) return <Redirect href="/ingresar" />;

  return (
    <View style={styles.root}>
      <Screen>
        <BackButton fallback="/inicio" />
        <View style={styles.head}>
          <AppText variant="title">{section.title}</AppText>
          <AppText tone="muted">{depositSummary(section)}</AppText>
        </View>
        <View style={styles.list}>
          {section.options.map((o) => (
            <DepositRow key={o.id} option={o} onPress={() => toast.show(`Ingresar ${o.name} llega en el próximo paso del prototipo.`)} />
          ))}
        </View>
        {section.options.some((o) => o.yieldPct !== undefined) ? (
          <AppText variant="caption" tone="dim" style={styles.note}>
            Rendimientos anuales estimados: pueden cambiar y no están garantizados.
          </AppText>
        ) : null}
      </Screen>
      {toast.node}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  head: { gap: spacing.xxs, marginTop: spacing.md, marginBottom: spacing.lg },
  list: { gap: spacing.xs },
  note: { marginTop: spacing.lg },
});
