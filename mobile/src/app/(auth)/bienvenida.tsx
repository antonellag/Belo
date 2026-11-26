import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View, type LayoutChangeEvent, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { Beli } from '@/components/brand/Beli';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { colors, radius, sizes, spacing } from '@/theme/tokens';

const SLIDES = [
  { key: 'card', title: 'Una nueva forma de manejar tus finanzas.' },
  { key: 'monedas', title: 'Pagá, cobrá y mové tu plata con libertad.' },
  { key: 'beli', title: 'Todo lo que necesitás, y alguien que te conoce.' },
] as const;

/** Tarjeta holográfica, como la de las fotos actuales de belo. */
function HoloCard() {
  return (
    <View style={styles.cardTilt}>
      <LinearGradient
        colors={['#C9B8FF', '#8FE7FF', '#B8FFE4', '#FFC9EE', '#A98BFF']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.card}>
        <AppText variant="bodyStrong" style={styles.cardText}>
          Beli Card
        </AppText>
      </LinearGradient>
    </View>
  );
}

const CURRENCIES = [
  { code: 'ARS', top: '8%', left: '12%' },
  { code: 'USD', top: '16%', left: '62%' },
  { code: 'BRL', top: '58%', left: '6%' },
  { code: 'USDT', top: '64%', left: '58%' },
] as const;

function Currencies() {
  return (
    <View style={styles.currencies}>
      {CURRENCIES.map((c) => (
        <View key={c.code} style={[styles.coin, { top: c.top, left: c.left }]}>
          <AppText variant="bodyStrong">{c.code}</AppText>
        </View>
      ))}
      <View style={styles.coinCenter}>
        <AppText variant="display" tone="inverse">
          $
        </AppText>
      </View>
    </View>
  );
}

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
  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);
  const [index, setIndex] = useState(0);

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (!width) return;
    const i = Math.round(e.nativeEvent.contentOffset.x / width);
    if (i !== index) setIndex(i);
  };

  return (
    <View style={styles.root}>
      <LinearGradient colors={[colors.violetGlow, colors.transparent]} style={styles.glow} pointerEvents="none" />
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} onScroll={onScroll} scrollEventThrottle={32} style={styles.pager} onLayout={onLayout}>
          {SLIDES.map((s, i) => (
            <View key={s.key} style={[styles.slide, { width }]} accessibilityLabel={`Paso ${i + 1} de ${SLIDES.length}`}>
              <View style={styles.visual}>
                {s.key === 'card' && <HoloCard />}
                {s.key === 'monedas' && <Currencies />}
                {s.key === 'beli' && <Beli size={200} mood="happy" float={index === 2} />}
              </View>
              <View style={styles.copy}>
                <Smile />
                <AppText variant="display">{s.title}</AppText>
              </View>
            </View>
          ))}
        </ScrollView>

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
  glow: { position: 'absolute', top: 0, left: 0, right: 0, height: '55%' },
  safe: { flex: 1 },
  pager: { flex: 1 },
  slide: { flex: 1, paddingHorizontal: spacing.lg, justifyContent: 'space-between', paddingBottom: spacing.md },
  visual: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  copy: { gap: spacing.sm },
  cardTilt: { transform: [{ rotate: '-10deg' }] },
  card: { width: 200, height: 300, borderRadius: radius.lg, padding: spacing.md, justifyContent: 'flex-end' },
  cardText: { color: colors.mintInk },
  currencies: { width: 280, height: 260 },
  coin: {
    position: 'absolute',
    width: 88,
    height: 88,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceRaised,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  coinCenter: {
    position: 'absolute',
    top: '34%',
    left: '34%',
    width: 92,
    height: 92,
    borderRadius: radius.pill,
    backgroundColor: colors.mint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: spacing.xs, paddingVertical: spacing.md },
  dot: { width: sizes.dot, height: sizes.dot, borderRadius: radius.pill, backgroundColor: colors.borderStrong },
  dotOn: { backgroundColor: colors.mint, width: sizes.dot * 2.5 },
  actions: { paddingHorizontal: spacing.lg, paddingBottom: spacing.sm, gap: spacing.xxs },
});
