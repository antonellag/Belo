import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View, type LayoutChangeEvent, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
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

function Smile() {
  return (
    <Svg width={36} height={14} viewBox="0 0 36 14">
      <Path d="M3 3q15 14 30 0" fill="none" stroke={colors.mint} strokeWidth={5} strokeLinecap="round" />
    </Svg>
  );
}

export default function Bienvenida() {
  const router = useRouter();
  // Se mide el ancho real del contenedor: en la web la app vive dentro de un marco de celular.
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState(0);
  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (!width) return;
    const i = Math.round(e.nativeEvent.contentOffset.x / width);
    if (i !== index) setIndex(i);
  };

  return (
    <View style={styles.root}>
      <ScrollView
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={32}
        style={styles.pager}
        onLayout={onLayout}>
        {SLIDES.map((s, i) => (
          <View key={s.key} style={[styles.slide, { width }]} accessibilityLabel={`Paso ${i + 1} de ${SLIDES.length}: ${s.title}`}>
            <Image source={s.image} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition="top" transition={motion.base} accessible={false} />
            <LinearGradient colors={[colors.transparent, colors.bg]} locations={[0.45, 0.92]} style={StyleSheet.absoluteFill} pointerEvents="none" />
            <View style={styles.copy}>
              <Smile />
              <AppText variant="display">{s.title}</AppText>
            </View>
          </View>
        ))}
      </ScrollView>

      <SafeAreaView edges={['bottom']} style={styles.bottom}>
        <View style={styles.dots}>
          {SLIDES.map((s, i) => (
            <View key={s.key} style={[styles.dot, i === index && styles.dotOn]} />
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
  pager: { flex: 1 },
  slide: { flex: 1, justifyContent: 'flex-end' },
  copy: { gap: spacing.sm, paddingHorizontal: spacing.lg, paddingBottom: spacing.xs },
  bottom: { backgroundColor: colors.bg },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: spacing.xs, paddingVertical: spacing.md },
  dot: { width: sizes.dot, height: sizes.dot, borderRadius: radius.pill, backgroundColor: colors.borderStrong },
  dotOn: { backgroundColor: colors.mint, width: sizes.dot * 2.5 },
  actions: { paddingHorizontal: spacing.lg, paddingBottom: spacing.sm, gap: spacing.xxs },
});
