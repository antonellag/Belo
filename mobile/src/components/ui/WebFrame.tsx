import type { ReactNode } from 'react';
import { Platform, StyleSheet, useWindowDimensions, View } from 'react-native';

import { colors, webFrame } from '@/theme/tokens';

/**
 * En la web con pantalla grande, muestra la app dentro de un marco de celular centrado.
 * En el teléfono (y en la web angosta) no hace nada.
 */
export function WebFrame({ children }: { children: ReactNode }) {
  const { width, height } = useWindowDimensions();
  if (Platform.OS !== 'web' || width < webFrame.minWindowWidth) return <>{children}</>;

  const frameHeight = Math.min(webFrame.height, height - webFrame.margin * 2);
  return (
    <View style={styles.page}>
      <View style={[styles.bezel, { height: frameHeight + webFrame.bezel * 2 }]}>
        <View style={styles.screen}>{children}</View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: webFrame.pageColor },
  bezel: {
    width: webFrame.width + webFrame.bezel * 2,
    padding: webFrame.bezel,
    borderRadius: webFrame.radius + webFrame.bezel,
    backgroundColor: webFrame.bezelColor,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  screen: { flex: 1, borderRadius: webFrame.radius, overflow: 'hidden', backgroundColor: colors.bg },
});
