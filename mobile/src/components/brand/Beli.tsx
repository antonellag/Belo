import { useEffect, useId } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { beliPalettes, motion, type BeliColor } from '@/theme/tokens';

export type BeliMood = 'idle' | 'happy';

type BeliProps = {
  size?: number;
  mood?: BeliMood;
  color?: BeliColor;
  /** Flotar suave. Apagarlo cuando Beli no es la animación protagonista de la pantalla. */
  float?: boolean;
};

/**
 * Beli: cuerpo esmerilado tipo malla, ojos blancos con brillo y la sonrisa de belo.
 * Se dibuja en SVG para poder cambiar color, tamaño y emoción sin imágenes.
 */
export function Beli({ size = 96, mood = 'idle', color = 'violeta', float = false }: BeliProps) {
  const p = beliPalettes[color];
  const y = useSharedValue(0);

  useEffect(() => {
    if (float) y.value = withRepeat(withTiming(-size * 0.05, { duration: motion.float / 2, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [float, size, y]);

  const floatStyle = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  // Nombre único por Beli: en la web varias pantallas quedan montadas a la vez y, si comparten
  // el nombre de los degradados, una Beli toma los de otra oculta y se dibuja como un cuadrado.
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const id = `beli-${color}-${uid}`;

  return (
    <Animated.View style={[{ width: size, height: size }, floatStyle]} accessibilityRole="image" accessibilityLabel="Beli">
      <View pointerEvents="none" style={{ flex: 1 }}>
        <Svg width={size} height={size} viewBox="-10 -10 120 120">
          <Defs>
            <RadialGradient id={`${id}-glow`} cx="50" cy="52" r="60" gradientUnits="userSpaceOnUse">
              <Stop offset="0.45" stopColor={p.base} stopOpacity="0.55" />
              <Stop offset="1" stopColor={p.base} stopOpacity="0" />
            </RadialGradient>
            {(['c1', 'c2', 'c3', 'c4'] as const).map((k) => (
              <RadialGradient key={k} id={`${id}-${k}`} cx="0.5" cy="0.5" r="0.5">
                <Stop offset="0" stopColor={p[k]} stopOpacity="0.95" />
                <Stop offset="1" stopColor={p[k]} stopOpacity="0" />
              </RadialGradient>
            ))}
            <RadialGradient id={`${id}-eye`} cx="0.5" cy="0.5" r="0.5">
              <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.75" />
              <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
            </RadialGradient>
            <RadialGradient id={`${id}-rim`} cx="0.5" cy="0.5" r="0.5">
              <Stop offset="0.72" stopColor="#FFFFFF" stopOpacity="0" />
              <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0.32" />
            </RadialGradient>
            <ClipPath id={`${id}-clip`}>
              <Rect x="10" y="12" width="80" height="78" rx="34" />
            </ClipPath>
          </Defs>

          <Circle cx="50" cy="52" r="60" fill={`url(#${id}-glow)`} />
          <G clipPath={`url(#${id}-clip)`}>
            <Rect x="0" y="0" width="100" height="100" fill={p.base} />
            <Circle cx="18" cy="30" r="40" fill={`url(#${id}-c1)`} />
            <Circle cx="88" cy="18" r="38" fill={`url(#${id}-c2)`} />
            <Circle cx="86" cy="88" r="36" fill={`url(#${id}-c3)`} />
            <Circle cx="48" cy="58" r="40" fill={`url(#${id}-c4)`} />
            <Rect x="10" y="12" width="80" height="78" rx="34" fill={`url(#${id}-rim)`} />
          </G>

          {mood === 'happy' ? (
            <G fill="none" stroke="#FFFFFF" strokeWidth="4.5" strokeLinecap="round">
              <Path d="M31.5 48q5.25-8.5 10.5 0" />
              <Path d="M58 48q5.25-8.5 10.5 0" />
            </G>
          ) : (
            <G>
              <Ellipse cx="36.75" cy="45" rx="11" ry="14" fill={`url(#${id}-eye)`} />
              <Ellipse cx="63.25" cy="45" rx="11" ry="14" fill={`url(#${id}-eye)`} />
              <Rect x="32" y="37" width="9.5" height="16" rx="4.75" fill="#FFFFFF" />
              <Rect x="58.5" y="37" width="9.5" height="16" rx="4.75" fill="#FFFFFF" />
            </G>
          )}

          <Path d={mood === 'happy' ? 'M34 63q16 15 32 0' : 'M38 66q12 9 24 0'} fill="none" stroke={p.smile} strokeWidth="5.5" strokeLinecap="round" />
        </Svg>
      </View>
    </Animated.View>
  );
}
