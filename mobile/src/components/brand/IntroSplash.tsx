import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { colors, motion } from '@/theme/tokens';

import { BeloLogo } from './BeloLogo';

/**
 * Pantalla de carga al abrir la app: fondo violeta con el logo de belo al medio.
 * Continúa la pantalla de inicio nativa (mismo color y logo) y después se desvanece.
 */
export function IntroSplash({ onDone }: { onDone: () => void }) {
  const fade = useSharedValue(1);
  const logo = useSharedValue(0);

  useEffect(() => {
    logo.value = withTiming(1, { duration: motion.slow, easing: Easing.out(Easing.cubic) });
    const hold = setTimeout(() => {
      fade.value = withTiming(0, { duration: motion.splashFade });
    }, motion.splashHold);
    const done = setTimeout(onDone, motion.splashHold + motion.splashFade);
    return () => {
      clearTimeout(hold);
      clearTimeout(done);
    };
  }, [fade, logo, onDone]);

  const rootStyle = useAnimatedStyle(() => ({ opacity: fade.value }));
  const logoStyle = useAnimatedStyle(() => ({ opacity: logo.value, transform: [{ scale: 0.96 + logo.value * 0.04 }] }));

  return (
    <Animated.View style={[styles.root, rootStyle]} accessibilityLabel="Cargando belo">
      <Animated.View style={logoStyle}>
        <BeloLogo width={170} />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { ...StyleSheet.absoluteFill, backgroundColor: colors.violet, alignItems: 'center', justifyContent: 'center', zIndex: 10 },
});
