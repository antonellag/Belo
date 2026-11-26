import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, Pressable, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { colors, motion, radius, sizes, spacing } from '@/theme/tokens';

/** Fotos oficiales de belo con los mensajes de la app actual. */
const SLIDES = [
  { key: 'tarjeta', image: require('@/assets/images/bienvenida-1.jpg'), title: 'Una nueva forma de manejar tus finanzas.' },
  { key: 'pagar', image: require('@/assets/images/bienvenida-2.jpg'), title: 'Pagá, cobrá y mové tu plata con libertad.' },
  { key: 'viaje', image: require('@/assets/images/bienvenida-3.jpg'), title: 'Todo lo que necesitás, en un solo lugar.' },
] as const;
const LAST = SLIDES.length - 1;
/** Fracción del ancho que hay que arrastrar para pasar de foto. */
const SWIPE_THRESHOLD = 0.18;

function Smile() {
  return (
    <Svg width={36} height={14} viewBox="0 0 36 14">
      <Path d="M3 3q15 14 30 0" fill="none" stroke={colors.mint} strokeWidth={5} strokeLinecap="round" />
    </Svg>
  );
}

export default function Bienvenida() {
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  // Se mide el ancho real del contenedor: en la web la app vive dentro de un marco de celular.
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const x = useSharedValue(0);
  const widthRef = useRef(0);
  const indexRef = useRef(0);

  const goTo = useCallback(
    (i: number) => {
      const next = Math.max(0, Math.min(LAST, i));
      indexRef.current = next;
      setIndex(next);
      x.set(withTiming(-next * widthRef.current, { duration: reduceMotion ? 0 : motion.carouselSlide, easing: Easing.out(Easing.cubic) }));
    },
    [x, reduceMotion],
  );

  const onLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    widthRef.current = w;
    setWidth(w);
    x.set(-indexRef.current * w);
  };

  // Avanza solo cada unos segundos. Se pausa mientras la persona arrastra.
  useEffect(() => {
    if (paused || reduceMotion || !width) return;
    const t = setInterval(() => goTo(indexRef.current === LAST ? 0 : indexRef.current + 1), motion.carouselInterval);
    return () => clearInterval(t);
  }, [paused, reduceMotion, width, goTo]);

  // Arrastre con el dedo (teléfono) o con el mouse (web).
  // Los manejadores solo leen las refs durante el gesto, nunca durante el render.
  const pan = useMemo(
    () =>
      // eslint-disable-next-line react-hooks/refs
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy),
        onPanResponderGrant: () => setPaused(true),
        onPanResponderMove: (_, g) => {
          const base = -indexRef.current * widthRef.current;
          const atEdge = (indexRef.current === 0 && g.dx > 0) || (indexRef.current === LAST && g.dx < 0);
          x.set(base + (atEdge ? g.dx * 0.3 : g.dx));
        },
        onPanResponderRelease: (_, g) => {
          const passed = Math.abs(g.dx) > widthRef.current * SWIPE_THRESHOLD || Math.abs(g.vx) > 0.4;
          goTo(passed ? indexRef.current + (g.dx < 0 ? 1 : -1) : indexRef.current);
          setPaused(false);
        },
        onPanResponderTerminate: () => {
          goTo(indexRef.current);
          setPaused(false);
        },
      }),
    [goTo, x],
  );

  const trackStyle = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));

  return (
    <View style={styles.root}>
      <View style={styles.pager} onLayout={onLayout} {...pan.panHandlers}>
        <Animated.View style={[styles.track, { width: width * SLIDES.length }, trackStyle]}>
          {SLIDES.map((s, i) => (
            <View
              key={s.key}
              style={[styles.slide, { width }]}
              accessibilityLabel={`Paso ${i + 1} de ${SLIDES.length}: ${s.title}`}
              aria-hidden={i !== index}
              importantForAccessibility={i === index ? 'auto' : 'no-hide-descendants'}>
              <Image source={s.image} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition="top" accessible={false} draggable={false} />
              <LinearGradient colors={[colors.transparent, colors.bg]} locations={[0.45, 0.92]} style={StyleSheet.absoluteFill} pointerEvents="none" />
              <View style={styles.copy}>
                <Smile />
                <AppText variant="display">{s.title}</AppText>
              </View>
            </View>
          ))}
        </Animated.View>
      </View>

      <SafeAreaView edges={['bottom']} style={styles.bottom}>
        <View style={styles.dots}>
          {SLIDES.map((s, i) => (
            <Pressable
              key={s.key}
              onPress={() => goTo(i)}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel={`Ver paso ${i + 1}`}
              accessibilityState={{ selected: i === index }}>
              <View style={[styles.dot, i === index && styles.dotOn]} />
            </Pressable>
          ))}
        </View>
        <View style={styles.actions}>
          <Button label="Crear cuenta" onPress={() => router.push({ pathname: '/iniciar-sesion', params: { modo: 'crear' } })} />
          <Button label="Iniciar sesión" variant="link" onPress={() => router.push('/iniciar-sesion')} />
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  pager: { flex: 1, overflow: 'hidden' },
  track: { flex: 1, flexDirection: 'row' },
  slide: { height: '100%', justifyContent: 'flex-end' },
  copy: { gap: spacing.sm, paddingHorizontal: spacing.lg, paddingBottom: spacing.xs },
  bottom: { backgroundColor: colors.bg },
  dots: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: spacing.xs, paddingVertical: spacing.md },
  dot: { width: sizes.dot, height: sizes.dot, borderRadius: radius.pill, backgroundColor: colors.borderStrong },
  dotOn: { backgroundColor: colors.mint, width: sizes.dot * 2.5 },
  actions: { paddingHorizontal: spacing.lg, paddingBottom: spacing.sm, gap: spacing.xxs },
});
