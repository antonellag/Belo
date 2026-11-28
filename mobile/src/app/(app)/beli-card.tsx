import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { CardArt } from '@/components/cards/CardArt';
import { AppText } from '@/components/ui/AppText';
import { BackButton } from '@/components/ui/BackButton';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { Sheet } from '@/components/ui/Sheet';
import { useToast } from '@/components/ui/Toast';
import { authenticate } from '@/lib/biometrics';
import { formatNumber } from '@/lib/format';
import { beli, ensureWorld, useBeli } from '@/state/beli';
import { colors, motion, radius, sizes, spacing } from '@/theme/tokens';

const usd = (n: number) => `USD ${formatNumber(n, Number.isInteger(Math.round(n * 100) / 100) ? 0 : 2)}`;
const TOP_UPS = [20, 50, 100];

/**
 * Beli Card: la plata que administra el agente. Paga suscripciones y metas dentro de su presupuesto,
 * rinde mientras espera y se puede congelar. Lo demás de la cuenta, Beli no lo toca sin tu OK.
 */
export default function BeliCardScreen() {
  const toast = useToast(sizes.button + spacing.md);
  const { world, busy } = useBeli();
  const [topUp, setTopUp] = useState(false);
  const [cardWidth, setCardWidth] = useState(0);

  useEffect(() => {
    ensureWorld().catch(() => toast.show('No me pude conectar. Revisá que el backend esté prendido.'));
  }, [toast]);

  const card = world?.pockets.find((p) => p.kind === 'card');
  if (!world || !card) return <View style={styles.root} />;

  const apy = world.fx.apyEstimated.USD;
  const monthlyYield = (card.balanceUsd * apy) / 100 / 12;
  const used = world.mandate.cardSpentThisMonthUsd;
  const budget = world.mandate.cardBudgetUsd;
  const goals = world.pockets.filter((p) => p.kind === 'goal' && p.status !== 'done');
  const ops = world.operations.filter((o) => o.from.startsWith('Beli Card')).slice(0, 5);

  const freeze = async () => {
    if (card.frozen) {
      const auth = await authenticate('Descongelar la Beli Card');
      if (!auth.ok) return;
    }
    try {
      await beli.cardFreeze(!card.frozen);
      toast.show(card.frozen ? 'La Beli Card vuelve a funcionar.' : 'Congelaste la Beli Card: Beli no puede usarla.');
    } catch {
      toast.show('No pude hacerlo. Probá de nuevo.');
    }
  };

  const load = async (amount: number) => {
    setTopUp(false);
    try {
      await beli.cardTopUp(amount);
      toast.show(`Le cargaste ${usd(amount)} a la Beli Card.`);
    } catch {
      toast.show(`No alcanza: tenés ${usd(world.balances.USD)} libres.`);
    }
  };

  return (
    <View style={styles.root}>
      <Screen>
        <BackButton fallback="/inicio" />
        <AppText variant="title" style={styles.title}>
          Beli Card
        </AppText>

        <View onLayout={(e) => setCardWidth(e.nativeEvent.layout.width)}>
          {cardWidth ? <CardArt kind="beli" width={cardWidth} paused={!!card.frozen} /> : null}
        </View>
        <View style={styles.balance}>
          <AppText variant="caption" tone="muted">
            Saldo que administra Beli
          </AppText>
          <AppText variant="display">{usd(card.balanceUsd)}</AppText>
        </View>

        <AppText variant="caption" tone="mint" style={styles.center}>
          Rinde ≈ {usd(monthlyYield)} por mes · {formatNumber(apy, 1)}% anual estimado
        </AppText>

        <View style={styles.actions}>
          <View style={styles.flex}>
            <Button variant="secondary" label="Cargar" onPress={() => setTopUp(true)} disabled={busy} />
          </View>
          <View style={styles.flex}>
            <Button variant="secondary" label={card.frozen ? 'Descongelar' : 'Congelar'} onPress={freeze} disabled={busy} />
          </View>
        </View>

        <View style={styles.box}>
          <View style={styles.rowBetween}>
            <AppText variant="bodyStrong">Presupuesto del mes</AppText>
            <AppText variant="caption" tone="muted">
              {usd(used)} de {usd(budget)}
            </AppText>
          </View>
          <View style={styles.bar}>
            <View style={[styles.barFill, { width: `${Math.min(100, (used / Math.max(1, budget)) * 100)}%` }]} />
          </View>
          <AppText variant="caption" tone="dim">
            Lo que pase de este monto, Beli te lo pregunta antes.
          </AppText>
        </View>

        <Section title="Qué paga Beli">
          {world.subscriptions.map((s) => (
            <View key={s.id} style={styles.rowBetween}>
              <AppText tone={s.active ? 'default' : 'dim'}>{s.name}</AppText>
              <AppText variant="caption" tone={s.active ? 'muted' : 'dim'}>
                {s.active ? `${s.amount.currency === 'USD' ? usd(s.amount.amount) : `$ ${formatNumber(s.amount.amount, 0)}`} · el ${s.day}` : 'Dada de baja'}
              </AppText>
            </View>
          ))}
          {(world.investRules ?? [])
            .filter((r) => r.fundFrom === 'beli_card')
            .map((r) => (
              <View key={r.id} style={styles.rowBetween}>
                <AppText tone={r.status === 'active' ? 'default' : 'dim'}>Inversión en {r.assetName}</AppText>
                <AppText variant="caption" tone={r.status === 'active' ? 'muted' : 'dim'}>
                  {r.status === 'active' ? `${usd(r.amountUsd)} · el 1°` : 'En pausa'}
                </AppText>
              </View>
            ))}
        </Section>

        {goals.length ? (
          <Section title="Metas que paga cuando se juntan">
            {goals.map((g) => (
              <View key={g.id} style={styles.goal}>
                <View style={styles.rowBetween}>
                  <AppText>{g.name}</AppText>
                  <AppText variant="caption" tone="muted">
                    {usd(g.balanceUsd)} de {usd(g.targetUsd ?? 0)}
                  </AppText>
                </View>
                <View style={styles.bar}>
                  <View style={[styles.barFill, { width: `${Math.min(100, (g.balanceUsd / Math.max(1, g.targetUsd ?? 1)) * 100)}%` }]} />
                </View>
              </View>
            ))}
          </Section>
        ) : null}

        {ops.length ? (
          <Section title="Lo último que hizo">
            {ops.map((o) => (
              <View key={o.id} style={styles.rowBetween}>
                <AppText style={styles.flex} numberOfLines={1}>
                  {o.title}
                </AppText>
                <AppText variant="caption" tone={o.status === 'executed' ? 'mint' : 'muted'}>
                  {o.status === 'executed' ? 'Hecho' : o.status === 'pending' ? 'Espera tu OK' : o.status === 'undone' ? 'Deshecho' : 'No se hizo'}
                </AppText>
              </View>
            ))}
          </Section>
        ) : null}

        <AppText variant="caption" tone="dim" style={styles.note}>
          La Beli Card es la plata que administra Beli. Lo que tenés en tu cuenta no lo toca sin tu OK.
        </AppText>
      </Screen>

      <Sheet open={topUp} onClose={() => setTopUp(false)}>
        <View style={styles.sheetHead}>
          <AppText variant="title">Cargar la Beli Card</AppText>
          <AppText tone="muted">Sale de tus dólares libres: tenés {usd(world.balances.USD)}.</AppText>
        </View>
        <View style={styles.chips}>
          {TOP_UPS.map((n) => (
            <Pressable key={n} onPress={() => load(n)} disabled={n > world.balances.USD} accessibilityRole="button" accessibilityLabel={`Cargar ${usd(n)}`} style={({ pressed }) => [styles.chip, n > world.balances.USD && styles.dim, pressed && styles.pressed]}>
              <AppText variant="bodyStrong">{usd(n)}</AppText>
            </Pressable>
          ))}
        </View>
      </Sheet>
      {toast.node}
    </View>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <AppText variant="bodyStrong">{title}</AppText>
      <View style={styles.box}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  title: { marginTop: spacing.md, marginBottom: spacing.md },
  card: { aspectRatio: 1.6, justifyContent: 'space-between', padding: spacing.lg, borderRadius: radius.lg + 4 },
  frozen: { opacity: 0.55 },
  cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cardDim: { color: colors.text, opacity: 0.8 },
  frozenPill: { paddingHorizontal: spacing.sm, paddingVertical: 2, borderRadius: radius.pill, backgroundColor: 'rgba(0,0,0,0.4)' },
  center: { textAlign: 'center', marginTop: spacing.xs },
  balance: { alignItems: 'center', marginTop: spacing.md },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  box: { gap: spacing.sm, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.surface, marginTop: spacing.sm },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  bar: { height: 6, borderRadius: radius.pill, backgroundColor: colors.surfacePressed, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: radius.pill, backgroundColor: colors.mint },
  goal: { gap: spacing.xs },
  section: { marginTop: spacing.lg },
  note: { marginTop: spacing.lg },
  sheetHead: { gap: spacing.xs },
  chips: { flexDirection: 'row', gap: spacing.sm },
  chip: { flex: 1, alignItems: 'center', paddingVertical: spacing.md, borderRadius: radius.md, backgroundColor: colors.surfaceRaised },
  dim: { opacity: 0.4 },
  pressed: { transform: [{ scale: motion.pressScale }] },
});
