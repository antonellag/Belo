import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { BeliCard } from '@/components/beli/BeliCards';
import { AppText } from '@/components/ui/AppText';
import type { Notice, World } from '@/data/beli-types';
import { beli } from '@/state/beli';
import { colors, radius, spacing } from '@/theme/tokens';

const ICON: Record<Notice['tone'], string> = { success: '✅', attention: '⚠️', info: '🔔' };
const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

/** Adónde lleva cada aviso al tocarlo. Sin destino, solo se marca como leído. */
function targetOf(n: Notice): '/beli-card' | '/finanzas' | '/servicios/pagar' | null {
  const t = `${n.title} ${n.body}`;
  if (/Beli Card/i.test(t)) return '/beli-card';
  if (/subió|servicio|vence/i.test(t)) return '/servicios/pagar';
  if (/plan|meta/i.test(t)) return '/finanzas';
  return null;
}

function dayLabel(date: string, today: string) {
  if (date === today) return 'Hoy';
  return `${Number(date.slice(8, 10))} ${MONTHS[Number(date.slice(5, 7)) - 1]}`;
}

/**
 * Notificaciones del sistema, separadas de la charla: arriba lo que necesita tu OK (no se puede perder),
 * debajo los avisos de la cuenta con un puntito en los que no leíste.
 */
export function Notifications({ world, onToast }: { world: World; onToast: (m: string) => void }) {
  const router = useRouter();
  const pending = world.operations.filter((o) => o.status === 'pending');
  const unread = world.notices.filter((n) => !n.read).length;

  const open = (n: Notice) => {
    beli.markNoticesRead([n.id]);
    const to = targetOf(n);
    if (to) router.push(to);
  };

  return (
    <View style={styles.wrap}>
      {pending.length ? (
        <View style={styles.section}>
          <AppText variant="bodyStrong">Necesitan tu OK</AppText>
          {pending.map((op) => (
            <BeliCard key={op.id} card={{ type: 'approval', operation: op }} world={world} onToast={onToast} />
          ))}
        </View>
      ) : null}

      <View style={styles.section}>
        <View style={styles.rowBetween}>
          <AppText variant="bodyStrong">Avisos</AppText>
          {unread ? (
            <Pressable onPress={() => beli.markNoticesRead()} accessibilityRole="button" hitSlop={8}>
              <AppText variant="caption" tone="mint">
                Marcar todas como leídas
              </AppText>
            </Pressable>
          ) : null}
        </View>

        {world.notices.length ? (
          world.notices.map((n) => (
            <Pressable
              key={n.id}
              onPress={() => open(n)}
              accessibilityRole="button"
              accessibilityLabel={`${n.read ? '' : 'Sin leer. '}${n.title}. ${n.body}`}
              style={({ pressed }) => [styles.item, !n.read && styles.itemUnread, pressed && styles.pressed]}>
              <View style={styles.icon}>
                <AppText style={styles.emoji}>{ICON[n.tone]}</AppText>
              </View>
              <View style={styles.flex}>
                <View style={styles.rowBetween}>
                  <AppText variant="bodyStrong" style={styles.flex} numberOfLines={1}>
                    {n.title}
                  </AppText>
                  <AppText variant="caption" tone="dim">
                    {dayLabel(n.date, world.today)}
                  </AppText>
                </View>
                <AppText variant="caption" tone="muted">
                  {n.body}
                </AppText>
              </View>
              {!n.read ? <View style={styles.dot} /> : null}
            </Pressable>
          ))
        ) : (
          <AppText tone="muted">No tenés avisos. Cuando pase algo en tu cuenta, te lo cuento acá.</AppText>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.lg },
  section: { gap: spacing.sm },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  item: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.surface },
  itemUnread: { backgroundColor: colors.surfaceRaised },
  pressed: { backgroundColor: colors.surfacePressed },
  icon: { width: 36, height: 36, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg },
  emoji: { fontSize: 16, lineHeight: 20 },
  flex: { flex: 1, minWidth: 0 },
  dot: { width: 9, height: 9, borderRadius: 5, backgroundColor: colors.mint, marginTop: 6 },
});
