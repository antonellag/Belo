import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, spacing } from '@/theme/tokens';

type ScreenProps = {
  children: ReactNode;
  /** Contenido fijo abajo (botones principales). */
  footer?: ReactNode;
  /** Fondo decorativo detrás de todo (por ejemplo, un degradado). */
  background?: ReactNode;
  scroll?: boolean;
};

/** Contenedor base de cada pantalla: fondo, márgenes seguros y teclado. */
export function Screen({ children, footer, background, scroll = true }: ScreenProps) {
  const Body = scroll ? ScrollView : View;
  return (
    <View style={styles.root}>
      {background}
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <Body
            style={styles.flex}
            {...(scroll
              ? { contentContainerStyle: styles.content, keyboardShouldPersistTaps: 'handled' as const, showsVerticalScrollIndicator: false }
              : {})}>
            {scroll ? children : <View style={[styles.flex, styles.content]}>{children}</View>}
          </Body>
          {footer ? <View style={styles.footer}>{footer}</View> : null}
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  safe: { flex: 1 },
  flex: { flex: 1 },
  content: { flexGrow: 1, paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.lg, gap: spacing.md },
  footer: { paddingHorizontal: spacing.lg, paddingBottom: spacing.md, gap: spacing.sm },
});
