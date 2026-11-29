import { useId } from 'react';
import Svg, { Circle, ClipPath, Defs, G, LinearGradient, Path, Stop } from 'react-native-svg';

const MENTA = '#2BF5B4';

/**
 * Avatar de quien usa la demo sin foto: moneda de belo (violeta, borde menta y canto negro)
 * con la silueta de una persona en línea menta.
 */
export function UserAvatar({ size = 48, label }: { size?: number; label?: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" accessibilityRole="image" accessibilityLabel={label ?? 'Tu perfil'}>
      <Defs>
        <LinearGradient id={`face${uid}`} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#7A2BFF" />
          <Stop offset="1" stopColor="#4B1FD8" />
        </LinearGradient>
        <ClipPath id={`clip${uid}`}>
          <Circle cx={30} cy={30} r={26.5} />
        </ClipPath>
      </Defs>
      {/* Canto negro, cara violeta con brillo y borde menta. */}
      <Circle cx={33} cy={33} r={28} fill="#050507" />
      <Circle cx={30} cy={30} r={28} fill={`url(#face${uid})`} />
      <G clipPath={`url(#clip${uid})`}>
        <Path d="M8 22 L30 0 L36 0 L10 28 Z" fill="#FFFFFF" opacity={0.12} />
        <Path d="M40 60 L62 34 L64 40 L46 62 Z" fill="#FFFFFF" opacity={0.08} />
        {/* Silueta: cabeza y hombros, cortados por el borde como en una foto de perfil. */}
        <Circle cx={30} cy={25} r={8.5} fill="none" stroke={MENTA} strokeWidth={3.2} />
        <Path d="M13 54 C13 42.5 20.5 37 30 37 C39.5 37 47 42.5 47 54" fill="none" stroke={MENTA} strokeWidth={3.2} strokeLinecap="round" />
      </G>
      <Circle cx={30} cy={30} r={27} fill="none" stroke={MENTA} strokeWidth={2.4} />
    </Svg>
  );
}
