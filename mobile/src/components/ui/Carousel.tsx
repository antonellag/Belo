import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { PanResponder, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

import { motion, spacing } from '@/theme/tokens';

type CarouselProps = {
  count: number;
  /**
   * Dibuja cada tarjeta. `guard` envuelve los onPress: si la persona estaba arrastrando,
   * soltar no cuenta como toque.
   */
  renderItem: (index: number, width: number, guard: (fn: () => void) => () => void) => ReactNode;
  /** Ancho de cada tarjeta respecto del carrusel. Menos de 1 deja asomar la siguiente: así se entiende que se desliza. */
  itemRatio?: number;
  gap?: number;
  accessibilityLabel: string;
  /** Avisa qué tarjeta quedó a la vista. */
  onIndexChange?: (index: number) => void;
};

/** Hora actual, para saber si se acaba de soltar un arrastre (solo se usa dentro de gestos). */
const now = () => Date.now();

/** Fracción de la tarjeta que hay que arrastrar para pasar a la siguiente. */
const SWIPE_THRESHOLD = 0.18;

/** Carrusel horizontal que se arrastra con el dedo (teléfono) o con el mouse (web). La tarjeta siguiente asoma al costado. */
export function Carousel({ count, renderItem, itemRatio = 0.86, gap = spacing.sm, accessibilityLabel, onIndexChange }: CarouselProps) {
  const reduceMotion = useReducedMotion();
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState(0);
  const x = useSharedValue(0);
  const stepRef = useRef(0);
  const indexRef = useRef(0);
  const lastRef = useRef(count - 1);
  const draggedAt = useRef(0);
  useEffect(() => {
    lastRef.current = count - 1;
  }, [count]);

  const itemWidth = Math.round(width * itemRatio);

  const goTo = useCallback(
    (i: number) => {
      const next = Math.max(0, Math.min(lastRef.current, i));
      indexRef.current = next;
      setIndex(next);
      onIndexChange?.(next);
      x.set(withTiming(-next * stepRef.current, { duration: reduceMotion ? 0 : motion.carouselSlide, easing: Easing.out(Easing.cubic) }));
    },
    [x, reduceMotion, onIndexChange],
  );

  const onLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    stepRef.current = Math.round(w * itemRatio) + gap;
    setWidth(w);
    if (indexRef.current > lastRef.current) indexRef.current = Math.max(0, lastRef.current);
    x.set(-indexRef.current * stepRef.current);
  };

  // Los manejadores solo leen las refs durante el gesto, nunca durante el render.
  const pan = useMemo(
    () =>
      // eslint-disable-next-line react-hooks/refs
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy),
        onPanResponderTerminationRequest: () => false,
        onPanResponderMove: (_, g) => {
          const base = -indexRef.current * stepRef.current;
          const atEdge = (indexRef.current === 0 && g.dx > 0) || (indexRef.current >= lastRef.current && g.dx < 0);
          x.set(base + (atEdge ? g.dx * 0.3 : g.dx));
        },
        onPanResponderRelease: (_, g) => {
          draggedAt.current = now();
          const passed = Math.abs(g.dx) > stepRef.current * SWIPE_THRESHOLD || Math.abs(g.vx) > 0.4;
          goTo(passed ? indexRef.current + (g.dx < 0 ? 1 : -1) : indexRef.current);
        },
        onPanResponderTerminate: () => {
          draggedAt.current = now();
          goTo(indexRef.current);
        },
      }),
    [goTo, x],
  );

  const guard = useCallback(
    (fn: () => void) => () => {
      if (now() - draggedAt.current > 250) fn();
    },
    [],
  );

  const trackStyle = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  const safeIndex = Math.min(index, Math.max(0, count - 1));

  return (
    <View accessibilityLabel={accessibilityLabel}>
      <View style={styles.viewport} onLayout={onLayout} {...pan.panHandlers}>
        <Animated.View style={[styles.track, { gap }, trackStyle]}>
          {width > 0
            ? Array.from({ length: count }, (_, i) => (
                <View key={i} style={{ width: itemWidth }} aria-hidden={i !== safeIndex} importantForAccessibility={i === safeIndex ? 'auto' : 'no-hide-descendants'}>
                  {renderItem(i, itemWidth, guard)}
                </View>
              ))
            : null}
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  viewport: { overflow: 'hidden' },
  track: { flexDirection: 'row' },
});
