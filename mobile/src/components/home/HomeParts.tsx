import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient as SvgGradient, Stop } from 'react-native-svg';

import { Beli } from '@/components/brand/Beli';
import { ArrowInIcon, ArrowOutIcon, CardIcon, ChevronRightIcon, LaptopIcon } from '@/components/brand/Icons';
import { AppText } from '@/components/ui/AppText';
import type { Movement } from '@/data/types';
import { formatMoney } from '@/lib/format';
import { colors, gradients, motion, radius, sizes, spacing, type BeliColor } from '@/theme/tokens';

/** Botón redondo de acción rápida (Ingresar, Cambiar, Enviar, Más). */
export function QuickAction({ label, icon, onPress }: { label: string; icon: ReactNode; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={styles.action}>
      {({ pressed }) => (
        <>
          <View style={[styles.actionCircle, pressed && styles.actionPressed]}>{icon}</View>
          <AppText variant="caption" tone="muted">
            {label}
          </AppText>
        </>
      )}
    </Pressable>
  );
}

/** Tarjeta del diagnóstico de Beli: "Ya te conozco un poco". */
export function DiagnosisCard({
  onPress,
  title = 'Ya te conozco un poco',
  subtitle = 'Encontré 3 cosas de tu plata que te van a servir.',
  color,
}: {
  onPress: () => void;
  title?: string;
  subtitle?: string;
  color?: BeliColor;
}) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${title}. ${subtitle}`}>
      {({ pressed }) => (
        <LinearGradient colors={gradients.diagnosis} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={[styles.diag, pressed && styles.pressed]}>
          <Beli size={56} mood="happy" color={color} />
          <View style={styles.diagText}>
            <AppText variant="bodyStrong">{title}</AppText>
            <AppText variant="caption" style={styles.diagSub}>
              {subtitle}
            </AppText>
          </View>
          <ChevronRightIcon size={sizes.icon} />
        </LinearGradient>
      )}
    </Pressable>
  );
}

/** Pila de tarjetas metálicas para la Beli Card. */
function MetalCards() {
  return (
    <View style={styles.cards}>
      {[-14, -6, 4].map((deg, i) => (
        <LinearGradient
          key={deg}
          colors={gradients.metal}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.metal, { transform: [{ rotate: `${deg}deg` }, { translateX: i * 6 - 6 }], opacity: 0.6 + i * 0.2 }]}
        />
      ))}
    </View>
  );
}

function Ring() {
  return (
    <Svg width={64} height={64}>
      <Defs>
        <SvgGradient id="ring" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={colors.mint} />
          <Stop offset="1" stopColor={colors.violet} />
        </SvgGradient>
      </Defs>
      <Circle cx={32} cy={32} r={24} stroke="url(#ring)" strokeWidth={10} fill="none" />
    </Svg>
  );
}

type HighlightKind = 'card' | 'salary' | 'laptop';

/** Tarjeta del carrusel de la home. */
export function Highlight({ kind, title, subtitle, onPress, width }: { kind: HighlightKind; title: string; subtitle: string; onPress: () => void; width: number }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${title}, ${subtitle}`} style={({ pressed }) => [styles.highlight, { width }, pressed && styles.pressed]}>
      <View style={styles.highlightArt}>
        {kind === 'card' ? <MetalCards /> : kind === 'salary' ? <Ring /> : <LaptopIcon size={40} color={colors.mint} />}
      </View>
      <View style={styles.highlightText}>
        <AppText variant="bodyStrong">{title}</AppText>
        <AppText variant="bodyStrong">{subtitle}</AppText>
      </View>
      <ChevronRightIcon size={sizes.icon} />
    </Pressable>
  );
}

const MOVE_ICON: Record<Movement['kind'], (c: string) => ReactNode> = {
  withdrawal: (c) => <ArrowOutIcon size={sizes.icon} color={c} />,
  transfer: (c) => <ArrowOutIcon size={sizes.icon} color={c} />,
  income: (c) => <ArrowInIcon size={sizes.icon} color={c} />,
  subscription: (c) => <CardIcon size={sizes.icon} color={c} />,
};

/** Fila de movimiento: ícono, descripción y monto con signo. */
export function MovementRow({ movement }: { movement: Movement }) {
  const positive = movement.amount.amount > 0;
  const tone = positive ? colors.mint : colors.danger;
  return (
    <View style={styles.move} accessible accessibilityLabel={`${movement.title}, ${movement.detail}, ${formatMoney(movement.amount)}`}>
      <View style={styles.moveIcon}>{MOVE_ICON[movement.kind](tone)}</View>
      <View style={styles.moveText}>
        <AppText>{movement.title}</AppText>
        <AppText variant="caption" tone="dim">
          {movement.detail}
        </AppText>
      </View>
      <AppText style={{ color: tone }}>{formatMoney(movement.amount)}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  pressed: { transform: [{ scale: motion.pressScale }] },
  action: { flex: 1, alignItems: 'center', gap: spacing.xs },
  actionCircle: {
    width: sizes.action,
    height: sizes.action,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceRaised,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionPressed: { backgroundColor: colors.surfacePressed, transform: [{ scale: motion.pressScale }] },
  diag: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.lg, paddingHorizontal: spacing.md, borderRadius: radius.lg + 4 },
  diagText: { flex: 1, gap: spacing.xxs },
  diagSub: { color: colors.text, opacity: 0.85 },
  highlight: {
    height: sizes.highlight,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingRight: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    overflow: 'hidden',
  },
  highlightArt: { width: 120, height: '100%', alignItems: 'center', justifyContent: 'center' },
  highlightText: { flex: 1 },
  cards: { width: 110, height: 80, alignItems: 'center', justifyContent: 'center' },
  metal: { position: 'absolute', width: 92, height: 60, borderRadius: radius.sm - 4 },
  move: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.sm, borderRadius: radius.lg, backgroundColor: colors.surface },
  moveIcon: { width: sizes.movementIcon, height: sizes.movementIcon, borderRadius: radius.pill, backgroundColor: colors.surfaceRaised, alignItems: 'center', justifyContent: 'center' },
  moveText: { flex: 1 },
});
