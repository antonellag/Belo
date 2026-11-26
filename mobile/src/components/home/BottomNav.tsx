import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';

import { CardIcon, DollarIcon, HomeIcon, MenuIcon, QrIcon } from '@/components/brand/Icons';
import { AppText } from '@/components/ui/AppText';
import { colors, motion, radius, sizes, spacing } from '@/theme/tokens';

export type NavTab = 'inicio' | 'dinero' | 'tarjeta' | 'menu';

type Item = { key: NavTab; label: string; icon: (color: string) => ReactNode; href: '/inicio' | '/menu' | null };

const LEFT: Item[] = [
  { key: 'inicio', label: 'Inicio', icon: (c) => <HomeIcon color={c} />, href: '/inicio' },
  { key: 'dinero', label: 'Mi dinero', icon: (c) => <DollarIcon color={c} />, href: null },
];
const RIGHT: Item[] = [
  { key: 'tarjeta', label: 'Tarjeta', icon: (c) => <CardIcon color={c} />, href: null },
  { key: 'menu', label: 'Menú', icon: (c) => <MenuIcon color={c} />, href: '/menu' },
];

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
        <Pressable
          onPress={onQr}
          accessibilityRole="button"
          accessibilityLabel="Pagar con QR"
          style={({ pressed }) => [styles.qr, pressed && { transform: [{ scale: motion.pressScale }] }]}>
          <Svg width={sizes.qr} height={sizes.qr} style={StyleSheet.absoluteFill}>
            <Circle cx={sizes.qr / 2} cy={sizes.qr / 2} r={sizes.qr / 2 - 2} stroke={colors.borderStrong} strokeWidth={2} fill="none" />
            <Circle
              cx={sizes.qr / 2}
              cy={sizes.qr / 2}
              r={sizes.qr / 2 - 2}
              stroke={colors.mint}
              strokeWidth={3}
              fill="none"
              strokeLinecap="round"
              strokeDasharray={`${Math.PI * (sizes.qr - 4) * 0.42} ${Math.PI * (sizes.qr - 4)}`}
              transform={`rotate(-120 ${sizes.qr / 2} ${sizes.qr / 2})`}
            />
          </Svg>
          <QrIcon size={28} />
        </Pressable>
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
  qr: {
    width: sizes.qr,
    height: sizes.qr,
    borderRadius: radius.pill,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: spacing.xxs + 2,
    borderColor: colors.bg,
  },
});
