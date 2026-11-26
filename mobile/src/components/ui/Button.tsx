import * as Haptics from 'expo-haptics';
import type { ReactNode } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, View } from 'react-native';

import { colors, motion, radius, sizes, spacing } from '@/theme/tokens';

import { AppText } from './AppText';

type Variant = 'primary' | 'violet' | 'secondary' | 'link';

export type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: Variant;
  icon?: ReactNode;
  loading?: boolean;
  disabled?: boolean;
  accessibilityHint?: string;
};

const bg: Record<Variant, string> = {
  primary: colors.mint,
  violet: colors.violet,
  secondary: colors.surfaceRaised,
  link: colors.transparent,
};

/** Botón de la app. La única respuesta al toque es un leve achique y una vibración suave. */
export function Button({ label, onPress, variant = 'primary', icon, loading, disabled, accessibilityHint }: ButtonProps) {
  const inactive = disabled || loading;
  const textTone = variant === 'primary' ? 'inverse' : variant === 'link' ? 'mint' : 'default';

  const handlePress = () => {
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress();
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!inactive, busy: !!loading }}
      disabled={inactive}
      onPress={handlePress}
      style={({ pressed }) => [
        styles.base,
        variant === 'link' ? styles.link : styles.filled,
        { backgroundColor: pressed && variant === 'secondary' ? colors.surfacePressed : bg[variant] },
        pressed && { transform: [{ scale: motion.pressScale }] },
        inactive && styles.inactive,
      ]}>
      {loading ? (
        <ActivityIndicator color={variant === 'primary' ? colors.mintInk : colors.text} />
      ) : (
        <View style={styles.row}>
          {icon}
          <AppText variant="button" tone={textTone}>
            {label}
          </AppText>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' },
  filled: { height: sizes.button, borderRadius: radius.pill, paddingHorizontal: spacing.lg },
  link: { paddingVertical: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  inactive: { opacity: 0.5 },
});
