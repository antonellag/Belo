import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';

import { CardIcon, DollarIcon, HomeIcon, MenuIcon, QrIcon } from '@/components/brand/Icons';
import { AppText } from '@/components/ui/AppText';
import { colors, motion, radius, sizes, spacing } from '@/theme/tokens';

export type NavTab = 'inicio' | 'dinero' | 'tarjeta' | 'menu';

type Item = { key: NavTab; label: string; icon: (color: string) => ReactNode; href: '/inicio' | '/menu' | '/finanzas' | '/tarjetas' | null };

const LEFT: Item[] = [
  { key: 'inicio', label: 'Inicio', icon: (c) => <HomeIcon color={c} />, href: '/inicio' },
  { key: 'dinero', label: 'Finanzas', icon: (c) => <DollarIcon color={c} />, href: '/finanzas' },
];
const RIGHT: Item[] = [
  { key: 'tarjeta', label: 'Tarjetas', icon: (c) => <CardIcon color={c} />, href: '/tarjetas' },
  { key: 'menu', label: 'Descubrir', icon: (c) => <MenuIcon color={c} />, href: '/menu' },
];

/** Margen oscuro que separa el botón de QR de la barra. */
const QR_GAP = spacing.xxs + 2;
const QR_INNER = sizes.qr - QR_GAP * 2;
const RING_R = QR_INNER / 2 - 2;

/** Arco menta del botón de QR: arranca arriba a la izquierda y recorre el 42 % del círculo en sentido horario. */
function arcPath(size: number, r: number, startDeg: number, fraction: number) {
  const c = size / 2;
  const a0 = (startDeg * Math.PI) / 180;
  const a1 = a0 + fraction * 2 * Math.PI;
  const point = (a: number) => `${(c + r * Math.cos(a)).toFixed(2)} ${(c + r * Math.sin(a)).toFixed(2)}`;
  return `M ${point(a0)} A ${r} ${r} 0 ${fraction > 0.5 ? 1 : 0} 1 ${point(a1)}`;
}
const RING_ARC = arcPath(QR_INNER, RING_R, -120, 0.42);

type BottomNavProps = { active: NavTab; onUnavailable: (label: string) => void; onQr: () => void };

/** Barra inferior del diseño de Figma, con el botón de QR al centro. */
export function BottomNav({ active, onUnavailable, onQr }: BottomNavProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const renderItem = (it: Item) => {
    const on = it.key === active;
    const color = on ? colors.mint : colors.text;
    return (
      <Pressable
        key={it.key}
        style={styles.item}
        accessibilityRole="tab"
        accessibilityState={{ selected: on }}
        accessibilityLabel={it.label}
        onPress={() => (it.href ? router.replace(it.href) : onUnavailable(it.label))}>
        {it.icon(color)}
        <AppText variant="caption" style={{ color }}>
          {it.label}
        </AppText>
      </Pressable>
    );
  };

  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, spacing.sm) }]} accessibilityRole="tablist">
      {LEFT.map(renderItem)}
      <View style={styles.qrSlot} />
      {RIGHT.map(renderItem)}

      <View style={styles.qrNotch} pointerEvents="box-none">
        <View style={styles.qrCutout}>
          <Pressable
            onPress={onQr}
            accessibilityRole="button"
            accessibilityLabel="Pagar con QR"
            style={({ pressed }) => [styles.qr, pressed && { transform: [{ scale: motion.pressScale }] }]}>
            <Svg width={QR_INNER} height={QR_INNER} style={StyleSheet.absoluteFill}>
              <Circle cx={QR_INNER / 2} cy={QR_INNER / 2} r={RING_R} stroke={colors.borderStrong} strokeWidth={2} fill="none" />
              <Path d={RING_ARC} stroke={colors.mint} strokeWidth={3} strokeLinecap="round" fill="none" />
            </Svg>
            <QrIcon size={28} />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingTop: spacing.sm,
    paddingHorizontal: spacing.xs,
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    minHeight: sizes.nav,
  },
  item: { flex: 1, alignItems: 'center', gap: spacing.xxs, paddingVertical: spacing.xxs },
  qrSlot: { width: sizes.qr + spacing.md },
  qrNotch: {
    position: 'absolute',
    top: -sizes.qr / 2,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  qrCutout: { width: sizes.qr, height: sizes.qr, padding: QR_GAP, borderRadius: radius.pill, backgroundColor: colors.bg },
  qr: { flex: 1, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
});
