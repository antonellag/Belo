import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import type { HelpTopic } from '@/data/help';
import { colors, radius, spacing } from '@/theme/tokens';

/** Preguntas frecuentes que Beli responde al tocarlas. */
export function HelpList({ topics }: { topics: HelpTopic[] }) {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <View style={styles.list}>
      {topics.map((t, i) => (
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
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.sm },
  item: { gap: spacing.xs },
  answer: { padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
});
