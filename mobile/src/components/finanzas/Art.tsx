import { useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop, Text as SvgText } from 'react-native-svg';

import { AppText } from '@/components/ui/AppText';
import { fonts } from '@/theme/tokens';

/**
 * Arte de Finanzas: logos de cada activo, el patrón de manchas de las bandas de color
 * y las ilustraciones de las categorías. Todo dibujado acá (sin logos de marcas reales).
 */

// ── Logo de cada activo ──────────────────────────────────────────────────────

const LOGOS: Record<string, { bg: string; fg: string; mark: string }> = {
  ars: { bg: '#7FB2FF', fg: '#050507', mark: '$' },
  usdt: { bg: '#26A17B', fg: '#FFFFFF', mark: '₮' },
  usdc: { bg: '#2775CA', fg: '#FFFFFF', mark: '$' },
  btc: { bg: '#F7931A', fg: '#FFFFFF', mark: '₿' },
  eth: { bg: '#627EEA', fg: '#FFFFFF', mark: 'Ξ' },
  sol: { bg: '#1B1B2F', fg: '#14F195', mark: 'S' },
  xaut: { bg: '#E8C872', fg: '#5A4310', mark: 'Au' },
  meli: { bg: '#FFE600', fg: '#2D3277', mark: 'ML' },
  aapl: { bg: '#F5F3FA', fg: '#050507', mark: 'A' },
  nvda: { bg: '#76B900', fg: '#FFFFFF', mark: 'NV' },
  ypf: { bg: '#0047BA', fg: '#FFFFFF', mark: 'YPF' },
  spy: { bg: '#26262B', fg: '#2BF5B4', mark: '500' },
  ko: { bg: '#E41E2B', fg: '#FFFFFF', mark: 'KO' },
};

/** Círculo de color con la marca del activo. */
export function AssetLogo({ id, size = 40 }: { id: string; size?: number }) {
  const l = LOGOS[id] ?? { bg: '#26262B', fg: '#F5F3FA', mark: id.slice(0, 2).toUpperCase() };
  const fontSize = size * (l.mark.length > 2 ? 0.3 : l.mark.length > 1 ? 0.36 : 0.48);
  return (
    <View style={[styles.logo, { width: size, height: size, borderRadius: size / 2, backgroundColor: l.bg }]} aria-hidden>
      <AppText style={{ color: l.fg, fontSize, lineHeight: fontSize * 1.15, fontFamily: fonts.medium }}>{l.mark}</AppText>
    </View>
  );
}

// ── Patrón de manchas para las bandas de color ──────────────────────────────

/** Manchas orgánicas suaves, un tono más claro que el fondo de la banda. */
export function BlobPattern({ color = 'rgba(255,255,255,0.08)' }: { color?: string }) {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width="100%" height="100%" viewBox="0 0 400 400" preserveAspectRatio="xMidYMid slice">
        <Path d="M-40 60 C 40 10, 120 90, 200 50 S 330 -20, 440 40 L 440 110 C 350 70, 280 150, 190 120 S 30 100, -40 140 Z" fill={color} />
        <Path d="M-30 260 C 60 210, 110 300, 210 260 S 360 200, 440 250 L 440 300 C 360 270, 300 340, 200 320 S 40 300, -30 330 Z" fill={color} />
        <Path d="M250 160 C 300 130, 380 150, 400 200 S 350 260, 300 240 S 220 190, 250 160 Z" fill={color} />
      </Svg>
    </View>
  );
}

// ── Ilustraciones de las categorías ──────────────────────────────────────────

export type CategoryArtKind = 'stock' | 'stable' | 'crypto' | 'gold';

/** Ilustración de cada categoría: gráfico que sube, moneda de dólar, moneda cripto y lingotes. */
export function CategoryArt({ kind, size = 96 }: { kind: CategoryArtKind; size?: number }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const id = (n: string) => `${n}${uid}`;
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Defs>
        <LinearGradient id={id('bar')} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.95} />
          <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0.45} />
        </LinearGradient>
        <RadialGradient id={id('coin')} cx="0.35" cy="0.3" r="0.8">
          <Stop offset="0" stopColor={kind === 'crypto' ? '#FFD08A' : '#C9FFEA'} />
          <Stop offset="0.6" stopColor={kind === 'crypto' ? '#F7931A' : '#2BF5B4'} />
          <Stop offset="1" stopColor={kind === 'crypto' ? '#B35F00' : '#0C8A6A'} />
        </RadialGradient>
        <LinearGradient id={id('gold')} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#FFF1B8" />
          <Stop offset="0.5" stopColor="#E8C872" />
          <Stop offset="1" stopColor="#A9822B" />
        </LinearGradient>
      </Defs>
      <Ellipse cx="50" cy="90" rx="30" ry="5" fill="#000000" opacity={0.18} />
      {kind === 'stock' ? (
        <StocksArt />
      ) : kind === 'gold' ? (
        <GoldArt />
      ) : (
        <G>
          <Circle cx="50" cy="50" r="34" fill={`url(#${id('coin')})`} />
          <Circle cx="50" cy="50" r="26" fill="none" stroke="#FFFFFF" strokeOpacity={0.55} strokeWidth={2.5} />
          <SvgText x="50" y="62" fontSize="34" fontWeight="700" textAnchor="middle" fill="#FFFFFF">
            {kind === 'crypto' ? '₿' : '$'}
          </SvgText>
          <Path d="M24 26 a30 30 0 0 1 20 -10" stroke="#FFFFFF" strokeOpacity={0.7} strokeWidth={3} strokeLinecap="round" fill="none" />
          <Path d="M82 18 l2.5 6 6 2.5 -6 2.5 -2.5 6 -2.5 -6 -6 -2.5 6 -2.5 Z" fill="#FFFFFF" />
        </G>
      )}
    </Svg>
  );
}

// ── Dibujos al estilo de belo: caras violeta, canto negro y contorno menta ───

const MENTA = '#2BF5B4';
const EDGE = '#050507';

/** Barra isométrica: frente, costado y tapa, con el contorno menta detrás. */
function IsoBar({ x, h, w = 14, d = 7, base = 84 }: { x: number; h: number; w?: number; d?: number; base?: number }) {
  const t = base - h;
  const silhouette = `M${x} ${base} L${x} ${t} L${x + d} ${t - 4} L${x + w + d} ${t - 4} L${x + w + d} ${base - 4} L${x + w} ${base} Z`;
  return (
    <G>
      <Path d={silhouette} fill={MENTA} stroke={MENTA} strokeWidth={6} strokeLinejoin="round" />
      <Path d={`M${x + w} ${t} L${x + w + d} ${t - 4} L${x + w + d} ${base - 4} L${x + w} ${base} Z`} fill="#2A0C8A" stroke={EDGE} strokeWidth={1.6} strokeLinejoin="round" />
      <Path d={`M${x} ${t} L${x + d} ${t - 4} L${x + w + d} ${t - 4} L${x + w} ${t} Z`} fill="#8A4DFF" stroke={EDGE} strokeWidth={1.6} strokeLinejoin="round" />
      <Rect x={x} y={t} width={w} height={h} fill="#6E1CFF" stroke={EDGE} strokeWidth={1.6} />
    </G>
  );
}

/** Acciones: tres barras que suben y una flecha menta con canto negro. */
function StocksArt() {
  const arrow = 'M8 50 L34 32 L50 40 L82 14';
  const head = 'M70 13 L83 13 L83 26';
  return (
    <G>
      <IsoBar x={14} h={22} />
      <IsoBar x={38} h={36} />
      <IsoBar x={62} h={52} />
      {[arrow, head].map((d) => (
        <G key={d}>
          <Path d={d} stroke={EDGE} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" fill="none" transform="translate(1.5 2)" />
          <Path d={d} stroke={MENTA} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </G>
      ))}
    </G>
  );
}

/** Lingote isométrico: frente, costado y tapa doradas, canto negro y contorno menta. */
function Ingot({ ox, oy }: { ox: number; oy: number }) {
  const silhouette = `M${ox} ${oy} L${ox + 30} ${oy} L${ox + 38} ${oy - 6} L${ox + 34} ${oy - 15} L${ox + 12} ${oy - 15} L${ox + 4} ${oy - 10} Z`;
  return (
    <G>
      <Path d={silhouette} fill={MENTA} stroke={MENTA} strokeWidth={6} strokeLinejoin="round" />
      <Path d={`M${ox + 30} ${oy} L${ox + 38} ${oy - 6} L${ox + 34} ${oy - 15} L${ox + 26} ${oy - 10} Z`} fill="#A9781F" stroke={EDGE} strokeWidth={1.6} strokeLinejoin="round" />
      <Path d={`M${ox + 4} ${oy - 10} L${ox + 26} ${oy - 10} L${ox + 34} ${oy - 15} L${ox + 12} ${oy - 15} Z`} fill="#FFE38A" stroke={EDGE} strokeWidth={1.6} strokeLinejoin="round" />
      <Path d={`M${ox} ${oy} L${ox + 30} ${oy} L${ox + 26} ${oy - 10} L${ox + 4} ${oy - 10} Z`} fill="#E8B93E" stroke={EDGE} strokeWidth={1.6} strokeLinejoin="round" />
      <Path d={`M${ox + 8} ${oy - 4} L${ox + 14} ${oy - 4}`} stroke="#FFFFFF" strokeOpacity={0.7} strokeWidth={1.6} strokeLinecap="round" />
    </G>
  );
}

/** Oro: tres lingotes apilados y un destello menta. */
function GoldArt() {
  return (
    <G>
      <Ingot ox={10} oy={86} />
      <Ingot ox={48} oy={86} />
      <Ingot ox={29} oy={70} />
      <Path d="M78 26 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3 Z" fill={MENTA} stroke={EDGE} strokeWidth={1.4} strokeLinejoin="round" />
      <Path d="M22 34 l2 4.5 4.5 2 -4.5 2 -2 4.5 -2 -4.5 -4.5 -2 4.5 -2 Z" fill="#FFFFFF" />
    </G>
  );
}

const styles = StyleSheet.create({
  logo: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
});
