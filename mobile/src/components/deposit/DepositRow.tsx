import { Pressable, StyleSheet, View } from 'react-native';

import { ChevronRightIcon } from '@/components/brand/Icons';
import { AppText } from '@/components/ui/AppText';
import type { DepositOption } from '@/data/deposit';
import { formatNumber } from '@/lib/format';
import { colors, motion, radius, sizes, spacing } from '@/theme/tokens';

/** Fila de una opción para ingresar plata: código, nombre, detalle y rendimiento estimado. */
export function DepositRow({ option: o, onPress }: { option: DepositOption; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${o.name}, ${o.code}. ${o.yieldPct !== undefined ? `Rinde ${formatNumber(o.yieldPct, 1)}% anual estimado` : o.detail}`}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <View style={styles.badge}>
        <AppText variant="caption" style={styles.code} numberOfLines={1} adjustsFontSizeToFit>
          {o.code}
        </AppText>
      </View>
      <View style={styles.flex}>
        <AppText variant="bodyStrong">{o.name}</AppText>
        <AppText variant="caption" tone="muted">
          {o.detail}
        </AppText>
      </View>
      {o.yieldPct !== undefined ? (
        <View style={styles.yield}>
          <AppText variant="caption" tone="mint">
            {formatNumber(o.yieldPct, o.yieldPct % 1 ? 1 : 0)}%
          </AppText>
          <AppText variant="caption" tone="dim">
            anual
          </AppText>
        </View>
      ) : null}
      <ChevronRightIcon size={sizes.icon} color={colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.surface },
  pressed: { backgroundColor: colors.surfacePressed, transform: [{ scale: motion.pressScale }] },
  badge: { width: 44, height: 44, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceRaised, paddingHorizontal: 4 },
  code: { color: colors.text, fontSize: 11 },
  yield: { alignItems: 'flex-end' },
  flex: { flex: 1 },
});
