import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ChevronRightIcon } from '@/components/brand/Icons';
import { AppText } from '@/components/ui/AppText';
import { colors, fonts, motion, radius, sizes, spacing } from '@/theme/tokens';

type ListRowProps = {
  /** Texto corto en el círculo de la izquierda: "ARS", "$", "CBU". */
  badge: string;
  title: string;
  detail?: string;
  /** Algo a la derecha antes del chevron (ej.: un saldo). */
  right?: ReactNode;
  onPress: () => void;
  accessibilityLabel?: string;
  /** Líneas del detalle. Con 1, los textos largos (direcciones, CBU) se cortan por el medio. */
  detailLines?: number;
};

/** Fila tocable de las listas (Ingresar, Enviar): círculo con un código, título, detalle y chevron. */
export function ListRow({ badge, title, detail, right, onPress, accessibilityLabel, detailLines = 1 }: ListRowProps) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? `${title}. ${detail ?? ''}`} style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <View style={styles.badge}>
        <AppText variant="caption" style={styles.code} numberOfLines={1} adjustsFontSizeToFit>
          {badge}
        </AppText>
      </View>
      <View style={styles.flex}>
        <AppText variant="bodyStrong">{title}</AppText>
        {detail ? (
          <AppText variant="caption" tone="muted" numberOfLines={detailLines} ellipsizeMode={detailLines === 1 ? 'middle' : 'tail'}>
            {detail}
          </AppText>
        ) : null}
      </View>
      {right}
      <ChevronRightIcon size={sizes.icon} color={colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.surface },
  pressed: { backgroundColor: colors.surfacePressed, transform: [{ scale: motion.pressScale }] },
  badge: { width: 44, height: 44, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceRaised, paddingHorizontal: 4 },
  code: { color: colors.text, fontSize: 12, fontFamily: fonts.medium },
  flex: { flex: 1, minWidth: 0 },
});
