import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';
import { useId } from 'react';
import Svg, { Circle, Defs, LinearGradient as LinearGradientSvg, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { AppText } from '@/components/ui/AppText';
import { colors, fonts, radius, type BeliColor } from '@/theme/tokens';

export type CardKind = 'local' | 'lux' | 'beli';

const LOGO = require('@/assets/images/belo-logo.png');
const RATIO = 1.586;

function Logo({ width = 64 }: { width?: number }) {
  return <Image source={LOGO} style={{ width, height: width / (331 / 183) }} contentFit="contain" />;
}

function Mastercard({ size = 30 }: { size?: number }) {
  return (
    <Svg width={size * 1.6} height={size}>
      <Circle cx={size / 2} cy={size / 2} r={size / 2} fill="#EB001B" />
      <Circle cx={size * 1.1} cy={size / 2} r={size / 2} fill="#F79E1B" opacity={0.9} />
    </Svg>
  );
}

function Chip() {
  return (
    <Svg width={36} height={28}>
      <Rect x={0.5} y={0.5} width={35} height={27} rx={6} fill="#C9CBD3" stroke="#9EA1AC" />
      <Path d="M12 1v26M24 1v26M1 10h11M24 10h11M1 18h11M24 18h11" stroke="#9EA1AC" strokeWidth={1} />
    </Svg>
  );
}

function Contactless({ color = '#FFFFFF' }: { color?: string }) {
  return (
    <Svg width={20} height={22}>
      <Path d="M5 5a9 9 0 0 1 0 12M9.5 2.5a13 13 0 0 1 0 17M14 0.5a17 17 0 0 1 0 21" stroke={color} strokeWidth={1.8} fill="none" strokeLinecap="round" />
    </Svg>
  );
}

/** Dibujo de cada tarjeta. Paused la apaga y muestra "Pausada". */
export function CardArt({
  kind,
  width,
  paused = false,
  beliColor = 'violeta',
  mini = false,
  tag,
}: {
  kind: CardKind;
  width: number;
  paused?: boolean;
  beliColor?: BeliColor;
  /** Versión chiquita para listas: solo los colores de la tarjeta. */
  mini?: boolean;
  /** Etiqueta de la Tarjeta Local (por ejemplo "Física"). */
  tag?: string;
}) {
  const height = width / RATIO;
  if (mini) return <Mini kind={kind} width={width} paused={paused} />;
  const label = kind === 'local' ? 'Tarjeta Local Mastercard' : kind === 'lux' ? 'Tarjeta Global LUX Visa Platinum' : 'Beli Card';
  return (
    <View style={[styles.wrap, { width, height }, paused && styles.paused]} accessibilityRole="image" accessibilityLabel={`${label}${paused ? ', pausada' : ''}`}>
      {kind === 'local' ? <Local tag={tag} /> : kind === 'lux' ? <Lux /> : <BeliVip />}
      {paused ? (
        <View style={styles.pausedPill}>
          <AppText variant="caption">Pausada</AppText>
        </View>
      ) : null}
    </View>
  );
}

/** Tarjeta Local: violeta belo con filo menta, chip, contactless y Mastercard. */
function Local({ tag = 'Local' }: { tag?: string }) {
  return (
    <View style={[styles.face, styles.localBorder]}>
      <LinearGradient colors={['#6E3CFF', '#5222E8', '#3B12BE']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      {/* Reflejos diagonales */}
      <LinearGradient colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.16)', 'rgba(255,255,255,0)']} start={{ x: 0.2, y: 0 }} end={{ x: 0.6, y: 0.5 }} style={StyleSheet.absoluteFill} />
      <View style={styles.row}>
        <View style={styles.rowGap}>
          <Chip />
          <Contactless />
        </View>
        <AppText variant="caption" style={styles.tag}>
          {tag}
        </AppText>
      </View>
      <View style={[styles.row, styles.bottom]}>
        <Logo width={66} />
        <Mastercard />
      </View>
    </View>
  );
}

/** Tarjeta Global LUX: holográfica, multicolor plateada, Visa Platinum. */
function Lux() {
  return (
    <View style={styles.face}>
      <LinearGradient colors={['#A7D8F2', '#C8C2F5', '#F1CFEA', '#CDEFF3', '#9FC2EF']} locations={[0, 0.3, 0.55, 0.78, 1]} start={{ x: 0, y: 0.2 }} end={{ x: 1, y: 0.8 }} style={StyleSheet.absoluteFill} />
      <LinearGradient colors={['rgba(255,255,255,0.55)', 'rgba(255,255,255,0)', 'rgba(255,255,255,0.35)', 'rgba(255,255,255,0)']} locations={[0, 0.35, 0.6, 1]} start={{ x: 1, y: 0 }} end={{ x: 0, y: 1 }} style={StyleSheet.absoluteFill} />
      <View style={styles.row}>
        <View style={styles.globalPill}>
          <AppText variant="caption" style={styles.globalText}>
            Global
          </AppText>
        </View>
        <Logo width={62} />
      </View>
      <View style={[styles.row, styles.bottom]}>
        <AppText variant="caption" style={styles.luxNumber}>
          Terminada en 2991
        </AppText>
        <View style={styles.visa}>
          <AppText style={styles.visaText}>VISA</AppText>
          <AppText style={styles.platinum}>Platinum</AppText>
        </View>
      </View>
    </View>
  );
}

/**
 * Beli Card: degradado de luz en el turquesa y menta de belo (estilo "glow"): una esquina oscura,
 * un brillo fuerte al centro y una luz clara abajo, con arcos sutiles. Chip y Mastercard plateados.
 */
function BeliVip() {
  // Nombres únicos: en la web varias tarjetas conviven y no pueden compartir los degradados.
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const g = (n: string) => `bc-${n}-${uid}`;
  return (
    <View style={styles.face}>
      <Svg style={StyleSheet.absoluteFill} viewBox="0 0 160 101" preserveAspectRatio="none">
        <Defs>
          <LinearGradientSvg id={g('base')} x1="0" y1="1" x2="1" y2="0">
            <Stop offset="0" stopColor="#020807" />
            <Stop offset="0.45" stopColor="#04322B" />
            <Stop offset="1" stopColor="#0A5C63" />
          </LinearGradientSvg>
          <RadialGradient id={g('glow')} cx="104" cy="44" r="82" gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor="#3DFFC8" stopOpacity="1" />
            <Stop offset="0.4" stopColor="#14D4B8" stopOpacity="0.8" />
            <Stop offset="1" stopColor="#0A5C63" stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id={g('light')} cx="92" cy="96" r="38" gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor="#F2FFF9" stopOpacity="0.7" />
            <Stop offset="1" stopColor="#F2FFF9" stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id={g('teal')} cx="150" cy="0" r="55" gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor="#1AA6C9" stopOpacity="0.55" />
            <Stop offset="1" stopColor="#1AA6C9" stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id={g('dark')} cx="0" cy="101" r="80" gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor="#000000" stopOpacity="0.85" />
            <Stop offset="1" stopColor="#000000" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="160" height="101" fill={`url(#${g('base')})`} />
        <Rect x="0" y="0" width="160" height="101" fill={`url(#${g('glow')})`} />
        <Rect x="0" y="0" width="160" height="101" fill={`url(#${g('teal')})`} />
        <Rect x="0" y="0" width="160" height="101" fill={`url(#${g('light')})`} />
        <Rect x="0" y="0" width="160" height="101" fill={`url(#${g('dark')})`} />
        {/* Arcos finos, como en la referencia */}
        <Path d="M-20 70 Q 80 20 190 40" stroke="#FFFFFF" strokeOpacity="0.09" strokeWidth="0.4" fill="none" />
        <Path d="M-20 95 Q 70 55 190 75" stroke="#FFFFFF" strokeOpacity="0.07" strokeWidth="0.4" fill="none" />
      </Svg>
      <View style={styles.row}>
        <View style={styles.virtualPill}>
          <AppText variant="caption" style={styles.virtualText}>
            Virtual ✦
          </AppText>
        </View>
        <Logo width={60} />
      </View>
      <View style={styles.rowGap}>
        <SilverChip />
      </View>
      <View style={[styles.row, styles.bottom]}>
        <View>
          <AppText style={styles.vipTitle}>Beli Card</AppText>
          <AppText variant="caption" style={styles.vipNumber}>
            •••• 4822
          </AppText>
        </View>
        <SilverMastercard />
      </View>
    </View>
  );
}

function SilverChip() {
  return (
    <Svg width={30} height={24}>
      <Rect x={0.5} y={0.5} width={29} height={23} rx={5} fill="#B9C2C0" stroke="#8D9997" />
      <Path d="M10 1v22M20 1v22M1 8h9M20 8h9M1 16h9M20 16h9" stroke="#8D9997" strokeWidth={0.9} />
    </Svg>
  );
}

function SilverMastercard({ size = 26 }: { size?: number }) {
  return (
    <Svg width={size * 1.6} height={size}>
      <Circle cx={size / 2} cy={size / 2} r={size / 2} fill="#E6ECEB" opacity={0.9} />
      <Circle cx={size * 1.1} cy={size / 2} r={size / 2} fill="#FFFFFF" opacity={0.6} />
    </Svg>
  );
}

/** Miniatura para listas: los colores de cada tarjeta, sin textos. */
function Mini({ kind, width, paused }: { kind: CardKind; width: number; paused: boolean }) {
  const colorsFor: Record<CardKind, [string, string, ...string[]]> = {
    local: ['#6E3CFF', '#3B12BE'],
    lux: ['#A7D8F2', '#C8C2F5', '#F1CFEA', '#9FC2EF'],
    beli: ['#04322B', '#12C9B0', '#0A5C63'],
  };
  return (
    <View
      style={[
        { width, height: width / RATIO, borderRadius: 8, overflow: 'hidden', borderWidth: kind === 'local' ? 1.5 : 0, borderColor: colors.mint },
        paused && styles.paused,
      ]}>
      <LinearGradient colors={colorsFor[kind]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { borderRadius: radius.lg, overflow: 'hidden' },
  paused: { opacity: 0.55 },
  face: { flex: 1, padding: 18, justifyContent: 'space-between', borderRadius: radius.lg, overflow: 'hidden' },
  localBorder: { borderWidth: 2, borderColor: colors.mint },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rowGap: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  bottom: { alignItems: 'flex-end' },
  tag: { color: 'rgba(255,255,255,0.8)', letterSpacing: 1 },
  globalPill: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999, backgroundColor: 'rgba(90,100,120,0.35)' },
  globalText: { color: '#FFFFFF' },
  luxNumber: { color: '#FFFFFF', fontSize: 13 },
  visa: { alignItems: 'flex-end' },
  visaText: { color: '#FFFFFF', fontFamily: fonts.medium, fontSize: 26, lineHeight: 28, fontStyle: 'italic', letterSpacing: 1 },
  platinum: { color: '#FFFFFF', fontSize: 10, lineHeight: 12 },
  vipTitle: { color: '#FFFFFF', fontFamily: fonts.display, fontSize: 18, lineHeight: 22, letterSpacing: 0.3 },
  virtualPill: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, backgroundColor: 'rgba(255,255,255,0.12)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)' },
  virtualText: { color: 'rgba(255,255,255,0.9)', fontSize: 11, lineHeight: 15 },
  vipNumber: { color: 'rgba(255,255,255,0.8)', letterSpacing: 2 },
  pausedPill: { position: 'absolute', alignSelf: 'center', top: '42%', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 999, backgroundColor: 'rgba(0,0,0,0.6)' },
});
