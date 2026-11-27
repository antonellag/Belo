import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, View } from 'react-native';

import { ChevronRightIcon } from '@/components/brand/Icons';
import { Illustration, type IllustrationName } from '@/components/brand/Illustration';
import { BlobPattern } from '@/components/finanzas/Art';
import { AppText } from '@/components/ui/AppText';
import { colors, radius, spacing } from '@/theme/tokens';

export type Promo = { id: string; title: string; text: string; cta: string; illustration: IllustrationName };

/**
 * Tarjeta publicitaria con el escenario de belo (azul noche a violeta, borde menta) y una ilustración
 * grande a la derecha. Para novedades, acciones y beneficios.
 */
export function PromoCard({ promo, onPress, width }: { promo: Promo; onPress: () => void; width?: number }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${promo.title}. ${promo.text}. ${promo.cta}`} style={({ pressed }) => [styles.card, width ? { width } : null, pressed && styles.pressed]}>
      <LinearGradient colors={['#0A0628', '#4B1FD8']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <BlobPattern color="rgba(43,245,180,0.06)" />
      <Illustration name={promo.illustration} width={150} height={140} style={styles.art} />
      <View style={styles.text}>
        <AppText variant="bodyStrong">{promo.title}</AppText>
        <AppText variant="caption" tone="muted">
          {promo.text}
        </AppText>
        <View style={styles.cta}>
          <AppText variant="caption" tone="mint">
            {promo.cta}
          </AppText>
          <ChevronRightIcon size={14} color={colors.mint} />
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { height: 140, borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(43,245,180,0.35)', justifyContent: 'center' },
  pressed: { opacity: 0.85 },
  art: { position: 'absolute', right: -14, bottom: -8 },
  text: { width: '60%', gap: spacing.xxs, paddingLeft: spacing.md },
  cta: { flexDirection: 'row', alignItems: 'center', gap: 2, marginTop: spacing.xxs },
});
