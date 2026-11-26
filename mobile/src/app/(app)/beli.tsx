import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { HelpList } from '@/components/beli/HelpList';
import { Beli } from '@/components/brand/Beli';
import { AppText } from '@/components/ui/AppText';
import { BackButton } from '@/components/ui/BackButton';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { getBeliNotices } from '@/data/account';
import { HELP_IN_APP } from '@/data/help';
import type { BeliNotice } from '@/data/types';
import { useSession } from '@/state/session';
import { colors, radius, spacing } from '@/theme/tokens';

/** Beli: acá viven los avisos y la ayuda. */
export default function BeliScreen() {
  const { session } = useSession();
  const [notices, setNotices] = useState<BeliNotice[] | null>(null);
  const [error, setError] = useState(false);

  const load = () => {
    setError(false);
    getBeliNotices()
      .then(setNotices)
      .catch(() => setError(true));
  };

  useEffect(() => {
    getBeliNotices()
      .then(setNotices)
      .catch(() => setError(true));
  }, []);

  return (
    <Screen>
      <BackButton fallback="/inicio" />
      <View style={styles.head}>
        <Beli size={96} mood="happy" />
        <AppText variant="title">Hola, {session?.name}</AppText>
        <AppText tone="muted">Te cuento lo que encontré de tu plata. Si necesitás algo, preguntame.</AppText>
      </View>

      <AppText variant="bodyStrong">Avisos</AppText>
      {error ? (
        <Button variant="link" label="No pude cargar los avisos. Reintentar" onPress={load} />
      ) : !notices ? (
        <ActivityIndicator color={colors.mint} />
      ) : notices.length === 0 ? (
        <AppText tone="muted">No tengo avisos para vos. Todo en orden.</AppText>
      ) : (
        <View style={styles.list}>
          {notices.map((n) => (
            <View key={n.id} style={styles.notice} accessible accessibilityLabel={`${n.title}. ${n.body}`}>
              <View style={[styles.tone, { backgroundColor: n.tone === 'attention' ? colors.mint : colors.violet }]} />
              <View style={styles.noticeText}>
                <AppText variant="bodyStrong">{n.title}</AppText>
                <AppText variant="caption" tone="muted">
                  {n.body}
                </AppText>
              </View>
            </View>
          ))}
        </View>
      )}

      <AppText variant="bodyStrong" style={styles.section}>
        ¿En qué te ayudo?
      </AppText>
      <HelpList topics={HELP_IN_APP} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { gap: spacing.sm, paddingTop: spacing.md, paddingBottom: spacing.sm },
  list: { gap: spacing.sm },
  notice: { flexDirection: 'row', gap: spacing.sm, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.surface },
  tone: { width: 8, height: 8, borderRadius: radius.pill, marginTop: 7 },
  noticeText: { flex: 1, gap: spacing.xxs },
  section: { marginTop: spacing.sm },
});
