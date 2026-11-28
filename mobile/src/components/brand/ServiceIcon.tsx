import { useId } from 'react';
import Svg, { Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

/**
 * Ícono de cada servicio de Descubrir, con la misma estética que las promos de arriba (PromoCard):
 * degradado de noche a violeta, borde menta fino y el dibujo en línea menta. Los trazos están en una grilla de 24.
 */
const GLYPHS: Record<string, string> = {
  servicios: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.8.8 1 1.5 1 2.5h6c0-1 .2-1.7 1-2.5A6 6 0 0 0 12 3z',
  arca: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6M9 16h3',
  recarga: 'M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM11 18h2',
  sube: 'M5 4h14a2 2 0 0 1 2 2v10H3V6a2 2 0 0 1 2-2zM3 11h18M7 19v-3M17 19v-3',
  patentes: 'M3 16v-3l2-5h14l2 5v3zM3 16h18M7 19.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM17 19.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z',
  hospedajes: 'M3 19V6M3 14h18v5M21 14a3 3 0 0 0-3-3h-7v3M7 12.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z',
  vuelos: 'M22 2L11 13M22 2l-7 20-4-9-9-4z',
  uber: 'M12 22s7-6.5 7-12a7 7 0 0 0-14 0c0 5.5 7 12 7 12zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  pix: 'M12 3l9 9-9 9-9-9zM8.5 12L12 8.5 15.5 12 12 15.5z',
  juegos: 'M6 8h12a4 4 0 0 1 4 4v1a4 4 0 0 1-7 2.6L14 14h-4l-1 1.6A4 4 0 0 1 2 13v-1a4 4 0 0 1 4-4zM7 10.5v3M5.5 12h3M16 11h.01M18 13h.01',
  streaming: 'M4 4h16v12H4zM10 8l4 2-4 2zM8 20h8',
  compras: 'M5 8h14l-1 13H6zM9 8V6a3 3 0 0 1 6 0v2',
  entradas: 'M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4zM14 7v10',
};

const MENTA = '#2BF5B4';

export function ServiceIcon({ id, size = 68 }: { id: string; size?: number }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const glyph = GLYPHS[id] ?? GLYPHS.compras;
  return (
    <Svg width={size} height={size} viewBox="0 0 68 68">
      <Defs>
        <LinearGradient id={`face${uid}`} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#0A0628" />
          <Stop offset="1" stopColor="#4B1FD8" />
        </LinearGradient>
      </Defs>
      {/* Como la card de promo: degradado y un borde menta sutil. */}
      <Rect x={0.5} y={0.5} width={67} height={67} rx={20} fill={`url(#face${uid})`} stroke={MENTA} strokeOpacity={0.35} strokeWidth={1} />
      <G transform="translate(20 20) scale(1.17)">
        <Path d={glyph} stroke={MENTA} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </G>
    </Svg>
  );
}
