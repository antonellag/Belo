import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { ChevronRightIcon } from '@/components/brand/Icons';
import { DepositRow } from '@/components/deposit/DepositRow';
import { AppText } from '@/components/ui/AppText';
import { BackButton } from '@/components/ui/BackButton';
import { Screen } from '@/components/ui/Screen';
import { useToast } from '@/components/ui/Toast';
import { DEPOSIT_SECTIONS, depositSummary, MOST_USED, type DepositOption } from '@/data/deposit';
import { colors, motion, radius, sizes, spacing } from '@/theme/tokens';

/**
 * Ingresar: arriba las dos opciones más usadas; abajo, cada categoría es un botón que abre su lista completa.
 */
export default function Ingresar() {
  const router = useRouter();
  const toast = useToast();
  const soon = (o: DepositOption) => toast.show(`Ingresar ${o.name} llega en el próximo paso del prototipo.`);

  return (
    <View style={styles.root}>
      <Screen>
        <BackButton fallback="/inicio" />
        <View style={styles.head}>
          <AppText variant="title">Ingresar</AppText>
          <AppText tone="muted">¿Qué querés ingresar?</AppText>
        </View>

        <View style={styles.section}>
          <AppText variant="bodyStrong">Las más usadas</AppText>
          <View style={styles.list}>
            {MOST_USED.map((o) => (
              <DepositRow key={o.id} option={o} onPress={() => soon(o)} />
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <AppText variant="bodyStrong">Más opciones</AppText>
          <View style={styles.list}>
            {DEPOSIT_SECTIONS.map((section) => (
              <Pressable
                key={section.id}
                onPress={() => router.push({ pathname: '/ingresar/[seccion]', params: { seccion: section.id } })}
                accessibilityRole="button"
                accessibilityLabel={`${section.title}. ${depositSummary(section)}`}
                style={({ pressed }) => [styles.category, pressed && styles.pressed]}>
                <View style={styles.flex}>
                  <AppText variant="bodyStrong">{section.title}</AppText>
                  <AppText variant="caption" tone="muted">
                    {depositSummary(section)}
                  </AppText>
                </View>
                <ChevronRightIcon size={sizes.icon} color={colors.textMuted} />
              </Pressable>
            ))}
          </View>
        </View>

        <AppText variant="caption" tone="dim" style={styles.note}>
          Rendimientos anuales estimados: pueden cambiar y no están garantizados.
        </AppText>
      </Screen>
      {toast.node}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  head: { gap: spacing.xxs, marginTop: spacing.md, marginBottom: spacing.sm },
  section: { gap: spacing.sm, marginTop: spacing.lg },
  list: { gap: spacing.xs },
  category: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: sizes.button + 8, paddingHorizontal: spacing.md, borderRadius: radius.md, backgroundColor: colors.surface },
  pressed: { backgroundColor: colors.surfacePressed, transform: [{ scale: motion.pressScale }] },
  flex: { flex: 1 },
  note: { marginTop: spacing.lg },
});
