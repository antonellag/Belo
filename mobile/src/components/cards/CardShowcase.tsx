import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import type { BeliColor } from '@/theme/tokens';

import { CardArt, type CardKind } from './CardArt';

/** Cada cuánto gira a la tarjeta siguiente y cuánto dura cada mitad del giro. */
const HOLD = 2600;
const HALF = 320;

/**
 * Vitrina 3D (como la de Revolut): una tarjeta que flota inclinada y gira sobre su eje
 * para mostrar la siguiente. Tocarla abre esa tarjeta.
 */
export function CardShowcase({ kinds, paused, beliColor, onPress }: { kinds: CardKind[]; paused: (k: CardKind) => boolean; beliColor: BeliColor; onPress: (k: CardKind) => void }) {
  const reduceMotion = useReducedMotion();
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState(0);
  const turn = useSharedValue(0);
  const sway = useSharedValue(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  // Balanceo suave permanente.
  useEffect(() => {
    if (reduceMotion) return;
    sway.value = withRepeat(withTiming(1, { duration: 3200, easing: Easing.inOut(Easing.sin) }), -1, true);
    return () => cancelAnimation(sway);
  }, [reduceMotion, sway]);

  // Giro: la tarjeta rota hasta quedar de canto, cambia de diseño y termina de girar.
  useEffect(() => {
    if (reduceMotion || kinds.length < 2) return;
    const list = timers.current;
    const loop = setInterval(() => {
      turn.value = withTiming(90, { duration: HALF, easing: Easing.in(Easing.quad) });
      list.push(
        setTimeout(() => {
          setIndex((i) => (i + 1) % kinds.length);
          turn.value = -90;
          turn.value = withTiming(0, { duration: HALF + 80, easing: Easing.out(Easing.back(1.4)) });
        }, HALF),
      );
    }, HOLD);
    return () => {
      clearInterval(loop);
      list.forEach(clearTimeout);
    };
  }, [reduceMotion, kinds.length, turn]);

  const style = useAnimatedStyle(() => ({
    transform: [{ perspective: 900 }, { rotateX: `${10 - sway.value * 4}deg` }, { rotateY: `${turn.value - 8 + sway.value * 16}deg` }, { rotateZ: '-6deg' }, { translateY: -6 * sway.value }],
  }));

  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);
  const cardWidth = Math.min(300, width * 0.78);
  const kind = kinds[index];

  return (
    <View style={styles.stage} onLayout={onLayout}>
      <View style={styles.glow} />
      {width ? (
        <Pressable onPress={() => onPress(kind)} accessibilityRole="button" accessibilityLabel={`Abrir ${kind === 'local' ? 'Tarjeta Local' : kind === 'lux' ? 'Tarjeta Global LUX' : 'Beli Card'}`}>
          <Animated.View style={[styles.card, style]}>
            <CardArt kind={kind} width={cardWidth} paused={paused(kind)} beliColor={beliColor} />
          </Animated.View>
        </Pressable>
      ) : null}
      <View style={styles.dots}>
        {kinds.map((k, i) => (
          <View key={k} style={[styles.dot, i === index && styles.dotOn]} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { alignItems: 'center', justifyContent: 'center', paddingVertical: 28, gap: 22 },
  glow: { position: 'absolute', width: 260, height: 160, borderRadius: 130, backgroundColor: 'rgba(123,77,255,0.18)', top: '25%' },
  card: { shadowColor: '#000', shadowOpacity: 0.5, shadowRadius: 24, shadowOffset: { width: 0, height: 16 } },
  dots: { flexDirection: 'row', gap: 6 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.2)' },
  dotOn: { width: 18, backgroundColor: '#FFFFFF' },
});
