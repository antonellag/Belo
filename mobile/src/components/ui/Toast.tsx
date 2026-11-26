import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, FadeOut } from 'react-native-reanimated';

import { colors, motion, radius, spacing } from '@/theme/tokens';

import { AppText } from './AppText';

/** Aviso breve que aparece abajo y se va solo. */
export function useToast(bottomOffset = 0) {
  const [message, setMessage] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const show = useCallback((text: string) => {
    if (timer.current) clearTimeout(timer.current);
    setMessage(text);
    timer.current = setTimeout(() => setMessage(null), 2600);
  }, []);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const node = message ? (
    <View pointerEvents="none" style={[styles.wrap, { bottom: bottomOffset + spacing.md }]}>
      <Animated.View entering={FadeInDown.duration(motion.base)} exiting={FadeOut.duration(motion.fast)} style={styles.toast} accessibilityLiveRegion="polite">
        <AppText variant="caption" tone="inverse">
          {message}
        </AppText>
      </Animated.View>
    </View>
  ) : null;

  return { show, node };
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: spacing.md, right: spacing.md, alignItems: 'center', zIndex: 20 },
  toast: { backgroundColor: colors.text, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radius.md },
});
