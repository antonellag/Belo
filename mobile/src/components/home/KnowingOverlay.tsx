import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { Beli } from '@/components/brand/Beli';
import { AppText } from '@/components/ui/AppText';
import { colors, motion, radius, spacing, type BeliColor } from '@/theme/tokens';

/**
 * La primera vez: mientras Beli analiza la cuenta, un cartel que dice qué está haciendo.
 * Se cierra solo cuando termina y la app lleva a la charla, donde ya está su mensaje.
 */
export function KnowingOverlay({ color }: { color: BeliColor }) {
  useEffect(() => {
    if (typeof document === 'undefined') return;
    // En la web, que la pantalla de atrás no se mueva mientras está el cartel.
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);
  return (
    <Animated.View entering={FadeIn.duration(motion.base)} exiting={FadeOut.duration(motion.base)} style={styles.backdrop} accessibilityViewIsModal accessibilityLiveRegion="polite">
      <View style={styles.card}>
        <Beli size={96} mood="idle" color={color} float alive />
        <AppText variant="title" align="center">
          Beli te está conociendo
        </AppText>
        <AppText tone="muted" align="center">
          Está revisando tu cuenta de los últimos 6 meses para empezar a aconsejarte.
        </AppText>
        <ActivityIndicator color={colors.mint} style={styles.spinner} />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  backdrop: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, zIndex: 100, elevation: 100, alignItems: 'center', justifyContent: 'center', padding: spacing.lg, backgroundColor: 'rgba(8,8,10,0.78)' },
  card: { width: '100%', maxWidth: 360, alignItems: 'center', gap: spacing.md, padding: spacing.xl, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  spinner: { marginTop: spacing.xs },
});
