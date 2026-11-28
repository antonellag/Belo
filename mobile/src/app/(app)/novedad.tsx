import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Beli } from '@/components/brand/Beli';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { useToast } from '@/components/ui/Toast';
import { beli } from '@/state/beli';
import { beliPalettes, colors, radius, sizes, spacing, type BeliColor } from '@/theme/tokens';

const COLORS: { id: BeliColor; label: string }[] = [
  { id: 'violeta', label: 'Violeta' },
  { id: 'menta', label: 'Menta' },
  { id: 'coral', label: 'Coral' },
  { id: 'cielo', label: 'Cielo' },
  { id: 'ambar', label: 'Ámbar' },
];

const RULES = [
  'Solo mira: no mueve nada sin tus reglas firmadas.',
  'Lo grande siempre te lo pregunta antes.',
  'Te explica qué hizo, por qué y con cuánta plata.',
  'Todo queda registrado y lo podés deshacer.',
];

/**
 * Novedad: la primera vez que entrás después de que llega Beli. Explica qué es y elegís su color.
 * Diseño provisorio hasta tener la pantalla de Figma.
 */
export default function Novedad() {
  const router = useRouter();
  const [color, setColor] = useState<BeliColor>('violeta');
  const [saving, setSaving] = useState(false);
  const toast = useToast(sizes.button + spacing.md);

  const go = async () => {
    setSaving(true);
    try {
      await beli.chooseColor(color);
      router.replace('/inicio');
    } catch {
      toast.show('No me pude conectar. Probá de nuevo.');
      setSaving(false);
    }
  };

  return (
    <View style={styles.root}>
      <Screen footer={<Button variant="violet" label="Continuar" onPress={go} loading={saving} />}>
        <View style={styles.head}>
          <Beli size={140} mood="happy" color={color} float alive />
          <AppText variant="display" align="center">
            ¡Conocé a Beli!
          </AppText>
          <AppText tone="muted" align="center">
            Tu nueva asistente conoce tu plata, te arma un plan y, con tu permiso, paga, ahorra y cambia de moneda por vos.
          </AppText>
        </View>

        <AppText variant="bodyStrong">Elegí su color</AppText>
        <View style={styles.colors}>
          {COLORS.map((c) => (
            <Pressable
              key={c.id}
              onPress={() => setColor(c.id)}
              accessibilityRole="radio"
              accessibilityState={{ selected: color === c.id }}
              accessibilityLabel={c.label}
              style={[styles.swatch, color === c.id && styles.swatchOn]}>
              <Iridescent id={c.id} />
            </Pressable>
          ))}
        </View>

        <AppText variant="bodyStrong" style={styles.gap}>
          Sus reglas
        </AppText>
        <View style={styles.rules}>
          {RULES.map((r) => (
            <View key={r} style={styles.rule}>
              <View style={styles.dot} />
              <AppText variant="caption" tone="muted" style={styles.flex}>
                {r}
              </AppText>
            </View>
          ))}
        </View>
      </Screen>
      {toast.node}
    </View>
  );
}

/** Color tornasolado: los mismos tonos que la orbe de Beli en degradado, con un brillo de vidrio arriba. */
function Iridescent({ id }: { id: BeliColor }) {
  const p = beliPalettes[id];
  return (
    <View style={styles.iri}>
      {/* El color principal manda; los otros tonos de la paleta aparecen en los bordes, como un reflejo. */}
      <LinearGradient colors={[p.c2, p.base, p.base, p.c4]} locations={[0, 0.25, 0.7, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <LinearGradient colors={[`${p.c1}66`, `${p.c1}00`]} start={{ x: 0, y: 0.2 }} end={{ x: 0.35, y: 0.45 }} style={StyleSheet.absoluteFill} />
      <LinearGradient colors={[`${p.c3}99`, `${p.c3}00`]} start={{ x: 1, y: 0.95 }} end={{ x: 0.55, y: 0.5 }} style={StyleSheet.absoluteFill} />
      <LinearGradient colors={['rgba(255,255,255,0.45)', 'rgba(255,255,255,0)']} start={{ x: 0.3, y: 0 }} end={{ x: 0.5, y: 0.5 }} style={styles.sheen} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  head: { alignItems: 'center', gap: spacing.md, paddingVertical: spacing.lg },
  colors: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  swatch: { width: 48, height: 48, padding: 3, borderRadius: radius.pill, borderWidth: 2, borderColor: colors.transparent },
  swatchOn: { borderColor: colors.white },
  iri: { flex: 1, borderRadius: radius.pill, overflow: 'hidden' },
  sheen: { position: 'absolute', top: 0, left: 0, right: 0, height: '60%', borderRadius: radius.pill },
  gap: { marginTop: spacing.lg },
  rules: { gap: spacing.sm, marginTop: spacing.sm },
  rule: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
  dot: { width: 8, height: 8, borderRadius: radius.pill, backgroundColor: colors.mint, marginTop: 6 },
  flex: { flex: 1 },
});
