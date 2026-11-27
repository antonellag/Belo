import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { Easing, FadeIn, FadeOut, SlideInDown, SlideOutDown, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CheckIcon, ChevronDownIcon, ChevronRightIcon } from '@/components/brand/Icons';
import { AppText } from '@/components/ui/AppText';
import type { Currency } from '@/data/types';
import { colors, motion, radius, sizes, spacing } from '@/theme/tokens';

export const REFERENCE_CURRENCIES: { id: Currency; name: string; symbol: string }[] = [
  { id: 'ARS', name: 'Pesos argentinos', symbol: '$' },
  { id: 'USDT', name: 'Dólar digital', symbol: '₮' },
];

type Props = {
  open: boolean;
  value: Currency;
  onSelect: (c: Currency) => void;
  onClose: () => void;
};

/**
 * Hoja que sube desde abajo para elegir en qué moneda se muestra el saldo.
 * Vive dentro de la pantalla (no es un Modal del sistema) para que en la web quede dentro del marco del celular.
 */
export function CurrencySheet({ open, value, onSelect, onClose }: Props) {
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const [howOpen, setHowOpen] = useState(false);
  const close = () => {
    setHowOpen(false);
    onClose();
  };

  if (!open) return null;
  const enter = reduceMotion ? undefined : SlideInDown.duration(motion.slow).easing(Easing.out(Easing.cubic));
  const exit = reduceMotion ? undefined : SlideOutDown.duration(motion.base);

  return (
    <View style={StyleSheet.absoluteFill}>
      <Animated.View entering={FadeIn.duration(motion.base)} exiting={FadeOut.duration(motion.base)} style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityRole="button" accessibilityLabel="Cerrar" />
      </Animated.View>
      <Animated.View entering={enter} exiting={exit} style={[styles.sheet, { paddingBottom: insets.bottom + spacing.lg }]} accessibilityViewIsModal>
        <View style={styles.handle} />
        <View style={styles.head}>
          <AppText variant="title">Elegí la moneda de referencia</AppText>
          <AppText tone="muted">El saldo de tu cuenta se muestra en la moneda que selecciones.</AppText>
        </View>

        <View style={styles.list}>
          {REFERENCE_CURRENCIES.map((c) => {
            const on = c.id === value;
            return (
              <Pressable
                key={c.id}
                onPress={() => {
                  onSelect(c.id);
                  close();
                }}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                accessibilityLabel={`${c.name}, ${c.id}`}
                style={({ pressed }) => [styles.option, on && styles.optionOn, pressed && styles.pressed]}>
                <View style={styles.symbol}>
                  <AppText variant="bodyStrong">{c.symbol}</AppText>
                </View>
                <View style={styles.flex}>
                  <AppText variant="bodyStrong">{c.id}</AppText>
                  <AppText variant="caption" tone="muted">
                    {c.name}
                  </AppText>
                </View>
                <View style={[styles.radio, on && styles.radioOn]}>{on ? <CheckIcon size={14} /> : null}</View>
              </Pressable>
            );
          })}
        </View>

        <Pressable onPress={() => setHowOpen((o) => !o)} accessibilityRole="button" accessibilityState={{ expanded: howOpen }} style={styles.how}>
          <AppText>¿Cómo funciona?</AppText>
          {howOpen ? <ChevronDownIcon size={sizes.icon} color={colors.textMuted} /> : <ChevronRightIcon size={sizes.icon} color={colors.textMuted} />}
        </Pressable>
        {howOpen ? (
          <AppText variant="caption" tone="muted">
            Tu plata no se convierte: sigue en las monedas que tenés. Solo cambia cómo te mostramos el total, con la cotización del momento.
          </AppText>
        ) : null}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(0,0,0,0.6)' },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    gap: spacing.lg,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    borderTopLeftRadius: radius.lg + 4,
    borderTopRightRadius: radius.lg + 4,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  handle: { alignSelf: 'center', width: 40, height: 5, borderRadius: radius.pill, backgroundColor: colors.borderStrong },
  head: { gap: spacing.xs },
  list: { gap: spacing.sm },
  option: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.surfaceRaised, borderWidth: 1, borderColor: colors.transparent },
  optionOn: { borderColor: colors.mint },
  pressed: { transform: [{ scale: motion.pressScale }] },
  symbol: { width: 40, height: 40, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfacePressed },
  radio: { width: 24, height: 24, borderRadius: radius.pill, borderWidth: 2, borderColor: colors.borderStrong, alignItems: 'center', justifyContent: 'center' },
  radioOn: { backgroundColor: colors.mint, borderColor: colors.mint },
  how: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: spacing.xs },
  flex: { flex: 1 },
});
