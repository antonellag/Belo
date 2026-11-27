import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ChevronRightIcon } from '@/components/brand/Icons';
import { CardArt, type CardKind } from '@/components/cards/CardArt';
import { CardShowcase } from '@/components/cards/CardShowcase';
import { usePausedCards } from '@/components/cards/usePausedCards';
import { BottomNav } from '@/components/home/BottomNav';
import { AppText } from '@/components/ui/AppText';
import { useToast } from '@/components/ui/Toast';
import { CARDS, FORMAT_LABEL } from '@/data/cards';
import { ensureWorld, useBeli } from '@/state/beli';
import { colors, radius, sizes, spacing, type BeliColor } from '@/theme/tokens';

/** Tarjetas: vitrina 3D con las tres y la lista para entrar a cada una. */
export default function Tarjetas() {
  const router = useRouter();
  const toast = useToast(sizes.nav + spacing.lg);
  const { world } = useBeli();
  const { paused } = usePausedCards();
  const soon = (what: string) => toast.show(`${what} llega en el próximo paso del prototipo.`);

  useEffect(() => {
    ensureWorld().catch(() => undefined);
  }, []);

  const color = (world?.profile.beliColor ?? 'violeta') as BeliColor;
  const beliFrozen = !!world?.pockets.find((p) => p.kind === 'card')?.frozen;
  const isPaused = (k: CardKind) => (k === 'beli' ? beliFrozen : !!paused[k] && (k !== 'local' || !!paused['local-fisica']));
  const open = (k: CardKind) => router.push({ pathname: '/tarjetas/[id]', params: { id: k } });

  return (
    <View style={styles.root}>
      <SafeAreaView edges={['top']} style={styles.flex}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <AppText variant="title" style={styles.title}>
            Tarjetas
          </AppText>

          <CardShowcase kinds={CARDS.map((c) => c.kind)} paused={isPaused} beliColor={color} onPress={open} />

          <AppText variant="bodyStrong">Tus tarjetas</AppText>
          <View style={styles.list}>
            {CARDS.map((c) => {
              const off = c.kind === 'beli' ? beliFrozen : c.formats.every((f) => paused[f === 'virtual' ? c.kind : `${c.kind}-fisica`]);
              return (
                <Pressable key={c.kind} onPress={() => open(c.kind)} accessibilityRole="button" accessibilityLabel={`${c.name}, ${c.formats.map((f) => FORMAT_LABEL[f]).join(' y ')}`} style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
                  <CardArt kind={c.kind} width={64} beliColor={color} mini />
                  <View style={styles.flex}>
                    <AppText variant="bodyStrong">{c.name}</AppText>
                    <AppText variant="caption" tone="muted">
                      {c.formats.map((f) => FORMAT_LABEL[f]).join(' y ')} · {c.network}
                    </AppText>
                  </View>
                  {off ? (
                    <AppText variant="caption" tone="muted">
                      {c.kind === 'beli' ? 'Congelada' : 'Pausada'}
                    </AppText>
                  ) : null}
                  <ChevronRightIcon size={sizes.icon} color={colors.textMuted} />
                </Pressable>
              );
            })}
          </View>
        </ScrollView>
      </SafeAreaView>
      <View style={styles.nav}>
        <BottomNav active="tarjeta" onUnavailable={soon} onQr={() => router.push('/qr')} />
      </View>
      {toast.node}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1, minWidth: 0 },
  content: { paddingHorizontal: spacing.lg, paddingBottom: sizes.nav + sizes.qr, gap: spacing.md },
  title: { marginTop: spacing.sm },
  list: { gap: spacing.xs },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.surface },
  pressed: { backgroundColor: colors.surfacePressed },
  nav: { position: 'absolute', left: 0, right: 0, bottom: 0 },
});
