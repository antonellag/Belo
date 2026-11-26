import { StyleSheet, View } from 'react-native';

import { colors, spacing } from '@/theme/tokens';

import { AppText } from './AppText';

/** Separador con una palabra al medio, como el "o" entre opciones de acceso. */
export function Divider({ label }: { label?: string }) {
  return (
    <View style={styles.row} aria-hidden importantForAccessibility="no-hide-descendants">
      <View style={styles.line} />
      {label ? (
        <AppText variant="caption" tone="dim">
          {label}
        </AppText>
      ) : null}
      <View style={styles.line} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginVertical: spacing.xs },
  line: { flex: 1, height: StyleSheet.hairlineWidth * 2, backgroundColor: colors.borderStrong },
});
