import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Beli } from '@/components/brand/Beli';
import { AppText } from '@/components/ui/AppText';
import { BackButton } from '@/components/ui/BackButton';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { colors, radius, spacing } from '@/theme/tokens';

const TOPICS = [
  { q: 'No me llega el código', a: 'Revisá la carpeta de spam o promociones. Si pasaron 30 segundos, podés pedir otro desde la misma pantalla.' },
  { q: 'Ya no uso ese email', a: 'Entrá con Google o Apple si los usaste al crear la cuenta. Si no, te paso con una persona del equipo con tu caso ya armado.' },
  { q: 'Mi cuenta está pausada', a: 'Te digo qué documentación falta y cuánto suele tardar. No hace falta que lo expliques de nuevo cuando te atienda una persona.' },
] as const;

/** La ayuda vive en Beli, también antes de iniciar sesión. */
export default function Ayuda() {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <Screen>
      <BackButton />
      <View style={styles.head}>
        <Beli size={96} mood="idle" />
        <AppText variant="title">Hola, soy Beli</AppText>
        <AppText tone="muted">¿Qué te está pasando? Elegí una opción y te digo qué hacer.</AppText>
      </View>
      <View style={styles.list}>
        {TOPICS.map((t, i) => (
          <View key={t.q} style={styles.item}>
            <Button variant="secondary" label={t.q} onPress={() => setOpen(open === i ? null : i)} />
            {open === i ? (
              <View style={styles.answer} accessibilityLiveRegion="polite">
                <AppText>{t.a}</AppText>
              </View>
            ) : null}
          </View>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { gap: spacing.sm, paddingTop: spacing.md },
  list: { gap: spacing.sm, paddingTop: spacing.sm },
  item: { gap: spacing.xs },
  answer: { padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
});
