import { useEffect, useId } from 'react';
import { View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { beliPalettes, motion, type BeliColor } from '@/theme/tokens';

export type BeliMood = 'idle' | 'happy';

type BeliProps = {
  size?: number;
  mood?: BeliMood;
  color?: BeliColor;
  /** Flotar suave. Apagarlo cuando Beli no es la animación protagonista de la pantalla. */
  float?: boolean;
  /**
   * Orbe viva: los colores de adentro se mueven despacio y, cada tanto, parpadea, mira a un costado
   * o sonríe un poco más. Prenderlo solo donde Beli es la protagonista de la pantalla.
   */
  alive?: boolean;
};

const ACircle = Animated.createAnimatedComponent(Circle);
const ARect = Animated.createAnimatedComponent(Rect);
const AEllipse = Animated.createAnimatedComponent(Ellipse);
const APath = Animated.createAnimatedComponent(Path);

/** Cada mancha de color gira despacio alrededor de su lugar. La fase hace que no se muevan juntas. */
const BLOBS = [
  { key: 'c1', cx: 18, cy: 30, r: 40, ax: 12, ay: 9, speed: 1, phase: 0 },
  { key: 'c2', cx: 88, cy: 18, r: 38, ax: 10, ay: 12, speed: -0.8, phase: 1.7 },
  { key: 'c3', cx: 86, cy: 88, r: 36, ax: 11, ay: 9, speed: 1.2, phase: 3.1 },
  { key: 'c4', cx: 48, cy: 58, r: 40, ax: 8, ay: 10, speed: -1, phase: 4.4 },
] as const;

function Blob({ id, b, swirl }: { id: string; b: (typeof BLOBS)[number]; swirl: SharedValue<number> }) {
  const props = useAnimatedProps(() => {
    const a = swirl.value * b.speed + b.phase;
    // Se resta la posición inicial para que, quieta, quede en su lugar de siempre.
    return { cx: b.cx + b.ax * (Math.sin(a) - Math.sin(b.phase)), cy: b.cy + b.ay * (Math.cos(a * 1.3) - Math.cos(b.phase * 1.3)) };
  });
  return <ACircle r={b.r} fill={`url(#${id}-${b.key})`} animatedProps={props} />;
}

/**
 * Beli: cuerpo esmerilado tipo malla, ojos blancos con brillo y la sonrisa de belo.
 * Se dibuja en SVG para poder cambiar color, tamaño y emoción sin imágenes.
 */
export function Beli({ size = 96, mood = 'idle', color = 'violeta', float = false, alive = false }: BeliProps) {
  const p = beliPalettes[color];
  const reduceMotion = useReducedMotion();
  const live = alive && !reduceMotion;
  const y = useSharedValue(0);
  const swirl = useSharedValue(0);
  /** 0 = ojos abiertos, 1 = cerrados. */
  const blink = useSharedValue(0);
  /** Hacia dónde mira, en unidades del dibujo. */
  const look = useSharedValue(0);
  /** 0 = sonrisa normal, 1 = un poco más ancha. */
  const grin = useSharedValue(0);

  useEffect(() => {
    if (float && !reduceMotion) y.value = withRepeat(withTiming(-size * 0.05, { duration: motion.float / 2, easing: Easing.inOut(Easing.sin) }), -1, true);
    return () => cancelAnimation(y);
  }, [float, reduceMotion, size, y]);

  // Colores que se mueven adentro de la orbe.
  useEffect(() => {
    if (!live) return;
    swirl.value = withRepeat(withTiming(Math.PI * 2, { duration: 14000, easing: Easing.linear }), -1, false);
    return () => cancelAnimation(swirl);
  }, [live, swirl]);

  // Gestos de la cara, de vez en cuando y sin patrón fijo.
  useEffect(() => {
    if (!live) return;
    let timer: ReturnType<typeof setTimeout>;
    const close = () => withSequence(withTiming(1, { duration: 80 }), withTiming(0, { duration: 140 }));
    const next = () => {
      const r = Math.random();
      if (r < 0.45) blink.value = close();
      else if (r < 0.6) blink.value = withSequence(close(), withDelay(120, close()));
      else if (r < 0.85) {
        const side = Math.random() < 0.5 ? -1 : 1;
        look.value = withSequence(withTiming(side * 3.5, { duration: 280, easing: Easing.out(Easing.quad) }), withDelay(900, withTiming(0, { duration: 320 })));
      } else grin.value = withSequence(withTiming(1, { duration: 320 }), withDelay(1100, withTiming(0, { duration: 420 })));
      timer = setTimeout(next, 2200 + Math.random() * 3200);
    };
    timer = setTimeout(next, 1200);
    return () => {
      clearTimeout(timer);
      blink.value = 0;
      look.value = 0;
      grin.value = 0;
    };
  }, [live, blink, look, grin]);

  const floatStyle = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));

  // Ojos abiertos (pastillas): se achican de alto al parpadear y se corren al mirar.
  const eyeL = useAnimatedProps(() => {
    const h = 16 * (1 - blink.value * 0.85);
    return { x: 32 + look.value, y: 45 - h / 2, height: h };
  });
  const eyeR = useAnimatedProps(() => {
    const h = 16 * (1 - blink.value * 0.85);
    return { x: 58.5 + look.value, y: 45 - h / 2, height: h };
  });
  const glowL = useAnimatedProps(() => ({ cx: 36.75 + look.value, ry: 14 * (1 - blink.value * 0.6) }));
  const glowR = useAnimatedProps(() => ({ cx: 63.25 + look.value, ry: 14 * (1 - blink.value * 0.6) }));
  // Ojos contentos (arcos): se aplanan al parpadear.
  const happyL = useAnimatedProps(() => ({ d: `M${31.5 + look.value} 48q5.25 ${-8.5 * (1 - blink.value * 0.8)} 10.5 0` }));
  const happyR = useAnimatedProps(() => ({ d: `M${58 + look.value} 48q5.25 ${-8.5 * (1 - blink.value * 0.8)} 10.5 0` }));
  const mouth = useAnimatedProps(() => {
    const g = grin.value;
    if (mood === 'happy') return { d: `M${34 - 2 * g} 63q${16 + 2 * g} ${15 + 3 * g} ${32 + 4 * g} 0` };
    return { d: `M${38 - 3 * g} 66q${12 + 3 * g} ${9 + 4 * g} ${24 + 6 * g} 0` };
  });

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
            {BLOBS.map((b) => (
              <Blob key={b.key} id={id} b={b} swirl={swirl} />
            ))}
            <Rect x="10" y="12" width="80" height="78" rx="34" fill={`url(#${id}-rim)`} />
          </G>

          {mood === 'happy' ? (
            <G fill="none" stroke="#FFFFFF" strokeWidth="4.5" strokeLinecap="round">
              <APath animatedProps={happyL} />
              <APath animatedProps={happyR} />
            </G>
          ) : (
            <G>
              <AEllipse rx="11" cy="45" fill={`url(#${id}-eye)`} animatedProps={glowL} />
              <AEllipse rx="11" cy="45" fill={`url(#${id}-eye)`} animatedProps={glowR} />
              <ARect width="9.5" rx="4.75" fill="#FFFFFF" animatedProps={eyeL} />
              <ARect width="9.5" rx="4.75" fill="#FFFFFF" animatedProps={eyeR} />
            </G>
          )}

          <APath fill="none" stroke={p.smile} strokeWidth="5.5" strokeLinecap="round" animatedProps={mouth} />
        </Svg>
      </View>
    </Animated.View>
  );
}
