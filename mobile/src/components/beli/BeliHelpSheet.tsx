import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Sheet } from '@/components/ui/Sheet';
import { colors, radius, spacing } from '@/theme/tokens';

/** Dudas frecuentes: al tocarlas se le preguntan a Beli en el chat (el soporte es Beli). */
const QUESTIONS = ['¿Dónde está mi plata?', '¿Cuánto me cuesta cambiar de moneda?', '¿Qué puede hacer Beli sola?', '¿Cómo deshago algo que hizo Beli?'];

const SECTIONS = [
  {
    emoji: '✨',
    title: 'Beli, tu agente',
    lines: [
      'Conoce tu plata, te arma un plan y lo cumple por vos: separa, cambia de moneda y paga.',
      'Solo actúa dentro de las reglas que firmaste. Lo que se pasa de tus límites te lo pregunta antes.',
      'Te explica qué hizo, por qué y con cuánta plata, y casi todo se puede deshacer.',
    ],
  },
  {
    emoji: '🔔',
    title: 'Notificaciones',
    lines: [
      'Los avisos de tu cuenta, separados de la charla para que no se pierdan.',
      'Arriba de todo, lo que necesita tu OK. El puntito marca lo que todavía no leíste.',
    ],
  },
  {
    emoji: '💬',
    title: 'Soporte',
    lines: ['Cualquier duda, preguntásela a Beli en el chat: te responde al momento con los datos de tu cuenta.'],
  },
];

/** Hoja "¿Cómo funciona?" de la sección Beli: el agente, las notificaciones y el soporte. */
export function BeliHelpSheet({ open, onClose, onAsk }: { open: boolean; onClose: () => void; onAsk: (q: string) => void }) {
  return (
    <Sheet open={open} onClose={onClose}>
      <AppText variant="title">¿Cómo funciona?</AppText>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.sections} showsVerticalScrollIndicator={false}>
        {SECTIONS.map((s) => (
          <View key={s.title} style={styles.section}>
            <View style={styles.icon}>
              <AppText style={styles.emoji}>{s.emoji}</AppText>
            </View>
            <View style={styles.flex}>
              <AppText variant="bodyStrong">{s.title}</AppText>
              {s.lines.map((l) => (
                <AppText key={l} variant="caption" tone="muted">
                  {l}
                </AppText>
              ))}
            </View>
          </View>
        ))}
        <View style={styles.chips}>
          {QUESTIONS.map((q) => (
            <Pressable
              key={q}
              onPress={() => {
                onClose();
                onAsk(q);
              }}
              accessibilityRole="button"
              accessibilityLabel={`Preguntarle a Beli: ${q}`}
              style={({ pressed }) => [styles.chip, pressed && styles.chipPressed]}>
              <AppText variant="caption">{q}</AppText>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  scroll: { maxHeight: 460 },
  sections: { gap: spacing.md },
  section: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start' },
  icon: { width: 36, height: 36, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceRaised },
  emoji: { fontSize: 18, lineHeight: 22 },
  flex: { flex: 1, gap: 2 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginTop: spacing.xs },
  chip: { paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: radius.pill, backgroundColor: colors.surfaceRaised, borderWidth: 1, borderColor: colors.borderStrong },
  chipPressed: { backgroundColor: colors.surfacePressed },
});
