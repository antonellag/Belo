import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';

import { AirIcon } from '@/components/brand/Icons';
import { AppText } from '@/components/ui/AppText';
import { Sheet } from '@/components/ui/Sheet';
import { colors, radius, spacing } from '@/theme/tokens';

/** Un anillo del radar: crece y se apaga, una y otra vez. */
function Ring({ delay, size }: { delay: number; size: number }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withDelay(delay, withRepeat(withTiming(1, { duration: 2400, easing: Easing.out(Easing.quad) }), -1, false));
    return () => cancelAnimation(t);
  }, [delay, t]);
  const style = useAnimatedStyle(() => ({ opacity: 0.55 * (1 - t.value), transform: [{ scale: 0.35 + t.value * 1.1 }] }));
  return <Animated.View style={[styles.ring, { width: size, height: size, borderRadius: size / 2 }, style]} />;
}

/** Radar de búsqueda: anillos que salen del celular. Con "found", se queda quieto y brilla. */
export function AirRadar({ found = false, size = 240 }: { found?: boolean; size?: number }) {
  const reduceMotion = useReducedMotion();
  return (
    <View style={[styles.radar, { width: size, height: size }]} accessibilityLabel={found ? 'Celular encontrado' : 'Buscando celulares cerca'}>
      {!found && !reduceMotion ? [0, 800, 1600].map((d) => <Ring key={d} delay={d} size={size} />) : null}
      <View style={[styles.core, found && styles.coreFound]}>
        <AirIcon size={40} color={found ? colors.mintInk : colors.text} />
      </View>
    </View>
  );
}

/**
 * Brillo en el borde superior de la pantalla, como cuando se acercan dos iPhone: late suave mientras busca
 * y se enciende fuerte cuando encuentra el otro celular.
 */
export function AirGlow({ found = false }: { found?: boolean }) {
  const reduceMotion = useReducedMotion();
  const pulse = useSharedValue(0.5);
  useEffect(() => {
    if (found) {
      pulse.value = withSequence(withTiming(1, { duration: 220 }), withTiming(0.85, { duration: 600 }));
      return;
    }
    if (reduceMotion) return;
    pulse.value = withRepeat(withSequence(withTiming(0.9, { duration: 1300, easing: Easing.inOut(Easing.sin) }), withTiming(0.35, { duration: 1300, easing: Easing.inOut(Easing.sin) })), -1, false);
    return () => cancelAnimation(pulse);
  }, [found, reduceMotion, pulse]);
  const style = useAnimatedStyle(() => ({ opacity: pulse.value }));
  return (
    <Animated.View pointerEvents="none" style={[styles.glow, found && styles.glowFound, style]}>
      <LinearGradient colors={['rgba(43,245,180,0.85)', 'rgba(123,77,255,0.45)', 'rgba(5,5,7,0)']} locations={[0, 0.35, 1]} style={StyleSheet.absoluteFill} />
      <LinearGradient colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.95)', 'rgba(255,255,255,0)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.edge} />
    </Animated.View>
  );
}

const STEPS = [
  { title: 'Contale a Beli qué querés hacer', text: 'Cobrar, dividir una cuenta, armar una vaquita o prestar plata. Escribiendo, con audio o con la foto del ticket.' },
  { title: 'Elegí con quién', text: 'Beli Air encuentra a quien tiene la app abierta cerca tuyo (con la ubicación). Si no aparece, lo buscás por su belotag.' },
  { title: 'Su Beli le avisa', text: 'Le llega el pedido, lo aprueba con Face ID y la plata se mueve sola en las dos cuentas. También podés cobrar con un QR.' },
];

/** Botón "¿Cómo funciona?" a la altura del título. */
export function HowButton({ onPress }: { onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel="¿Cómo funciona Belo Air?" style={({ pressed }) => [styles.how, pressed && styles.howPressed]}>
      <AppText variant="caption">¿Cómo funciona?</AppText>
    </Pressable>
  );
}

/** Hoja con los 3 pasos de Belo Air. */
export function HowSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose}>
      <AppText variant="title">¿Cómo funciona?</AppText>
      <View style={styles.steps}>
        {STEPS.map((s, i) => (
          <View key={s.title} style={styles.step}>
            <View style={styles.num}>
              <AppText variant="bodyStrong" tone="inverse">
                {i + 1}
              </AppText>
            </View>
            <View style={styles.flex}>
              <AppText variant="bodyStrong">{s.title}</AppText>
              <AppText variant="caption" tone="muted">
                {s.text}
              </AppText>
            </View>
          </View>
        ))}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  radar: { alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', borderWidth: 2, borderColor: colors.mint },
  core: { width: 96, height: 96, borderRadius: 48, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceRaised, borderWidth: 1, borderColor: colors.borderStrong },
  coreFound: { backgroundColor: colors.mint, borderColor: colors.mint },
  glow: { position: 'absolute', top: 0, left: 0, right: 0, height: 150 },
  glowFound: { height: 260 },
  edge: { position: 'absolute', top: 0, left: '10%', right: '10%', height: 3, borderRadius: 3 },
  how: { paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: radius.pill, backgroundColor: colors.surfaceRaised, borderWidth: 1, borderColor: colors.borderStrong },
  howPressed: { backgroundColor: colors.surfacePressed },
  steps: { gap: spacing.md },
  step: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start' },
  num: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.mint },
  flex: { flex: 1 },
});
