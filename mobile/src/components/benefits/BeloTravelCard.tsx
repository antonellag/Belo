import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, View } from 'react-native';

import { BeloLogo } from '@/components/brand/BeloLogo';
import { ChevronRightIcon } from '@/components/brand/Icons';
import { Illustration } from '@/components/brand/Illustration';
import { AppText } from '@/components/ui/AppText';
import { colors, radius, spacing } from '@/theme/tokens';

/**
 * Tarjeta destacada de belo travel, la app de viajes de belo: hoteles y alquileres con beneficio.
 * Las valijas van a la derecha (la ilustración trae su fondo) y un degradado deja leer el texto.
 */
export function BeloTravelCard({ onPress }: { onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel="belo travel. Hoteles y alquileres con 15% de descuento. Reservá tu viaje" style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <View style={styles.art}>
        <Illustration name="valijas" width="100%" height="100%" fit="cover" />
      </View>
      <LinearGradient colors={['#05021A', 'rgba(5,2,26,0.85)', 'rgba(5,2,26,0)']} locations={[0, 0.45, 0.75]} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={StyleSheet.absoluteFill} />
      <View style={styles.text}>
        <View style={styles.brand}>
          <BeloLogo width={52} />
          <AppText variant="bodyStrong" tone="mint">
            travel
          </AppText>
        </View>
        <AppText variant="bodyStrong">Tu próximo viaje, con beneficio</AppText>
        <AppText variant="caption" tone="muted">
          15% en hoteles y alquileres reservando desde la app de viajes de belo.
        </AppText>
        <View style={styles.cta}>
          <AppText variant="caption" tone="mint">
            Reservá tu viaje
          </AppText>
          <ChevronRightIcon size={14} color={colors.mint} />
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { height: 168, borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(43,245,180,0.35)', backgroundColor: '#05021A', justifyContent: 'center' },
  pressed: { opacity: 0.85 },
  art: { position: 'absolute', top: 0, bottom: 0, right: -100, width: 320 },
  text: { width: '58%', gap: spacing.xxs, paddingLeft: spacing.md },
  brand: { flexDirection: 'row', alignItems: 'center', gap: spacing.xxs, marginBottom: spacing.xxs },
  cta: { flexDirection: 'row', alignItems: 'center', gap: 2, marginTop: spacing.xxs },
});
