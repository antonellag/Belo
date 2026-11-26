import { useRef, useState, type ComponentRef } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { colors, radius, sizes, spacing } from '@/theme/tokens';

import { AppText } from './AppText';

type CodeInputProps = {
  value: string;
  onChange: (value: string) => void;
  length?: number;
  error?: boolean;
  autoFocus?: boolean;
};

/** Código de verificación en casillas. Un solo campo oculto recibe el teclado y el autocompletado del SMS o mail. */
export function CodeInput({ value, onChange, length = 6, error, autoFocus = true }: CodeInputProps) {
  const ref = useRef<ComponentRef<typeof TextInput>>(null);
  const [focused, setFocused] = useState(false);
  const digits = Array.from({ length }, (_, i) => value[i] ?? '');
  const active = Math.min(value.length, length - 1);

  return (
    <Pressable onPress={() => ref.current?.focus()} accessibilityLabel={`Código de ${length} dígitos`} accessibilityRole="none">
      <View style={styles.row}>
        {digits.map((d, i) => (
          <View
            key={i}
            style={[styles.box, focused && i === active && styles.active, error && styles.error]}
            aria-hidden
            importantForAccessibility="no">
            <AppText variant="code">{d}</AppText>
          </View>
        ))}
      </View>
      <TextInput
        ref={ref}
        value={value}
        onChangeText={(t) => onChange(t.replace(/\D/g, '').slice(0, length))}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="one-time-code"
        maxLength={length}
        autoFocus={autoFocus}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        accessibilityLabel="Código de verificación"
        style={styles.hidden}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.xs },
  box: {
    flex: 1,
    height: sizes.codeBox,
    borderRadius: radius.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  active: { borderColor: colors.mint },
  error: { borderColor: colors.danger },
  hidden: { position: 'absolute', opacity: 0, width: 1, height: 1 },
});
