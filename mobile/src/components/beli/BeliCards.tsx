/**
 * Tarjetas que acompañan los mensajes de Beli: lo que hizo, lo que espera tu aprobación, ofertas, metas y plan.
 * El estado de cada operación se lee en vivo de la cuenta (una operación pendiente puede pasar a aprobada).
 *
 * Diseño provisorio: Anto está diseñando estas pantallas en Figma; la lógica ya está conectada.
 */
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import type { Card, Money, Operation, World } from '@/data/beli-types';
import { authenticate } from '@/lib/biometrics';
import { formatNumber } from '@/lib/format';
import { beli } from '@/state/beli';
import { colors, radius, spacing } from '@/theme/tokens';

export const money = (m: Money) => (m.currency === 'USD' ? `USD ${formatNumber(m.amount, Number.isInteger(m.amount) ? 0 : 2)}` : `$ ${formatNumber(m.amount, 0)}`);
const usd = (n: number) => money({ currency: 'USD', amount: n });

const STATUS: Record<Operation['status'], { label: string; color: string }> = {
  executed: { label: 'Hecho', color: colors.mint },
  pending: { label: 'Espera tu OK', color: colors.amber },
  rejected: { label: 'Rechazada', color: colors.textDim },
  undone: { label: 'Deshecha', color: colors.textDim },
  blocked: { label: 'Bloqueada por tus reglas', color: colors.danger },
};

type Props = { card: Card; world: World; onToast: (msg: string) => void };

export function BeliCard({ card, world, onToast }: Props) {
  switch (card.type) {
    case 'operation':
    case 'approval': {
      const live = world.operations.find((o) => o.id === card.operation.id) ?? card.operation;
      return <OperationCard op={live} onToast={onToast} />;
    }
    case 'offers':
      return <OffersCard card={card} world={world} onToast={onToast} />;
    case 'goal_reached':
      return (
        <View style={[styles.card, styles.celebrate]}>
          <AppText variant="caption" tone="mint">
            Meta juntada
          </AppText>
          <AppText variant="bodyStrong">{card.pocket.name}</AppText>
          <AppText variant="caption" tone="muted">
            Llegaste a {usd(card.pocket.targetUsd ?? card.pocket.balanceUsd)}. Busco el mejor precio.
          </AppText>
        </View>
      );
    case 'goal_done':
      return (
        <View style={[styles.card, styles.celebrate]}>
          <AppText variant="caption" tone="mint">
            Meta cumplida
          </AppText>
          <AppText variant="bodyStrong">{card.pocket.name}</AppText>
          <AppText variant="caption" tone="muted">
            Lo que sobró volvió a tu colchón.
          </AppText>
        </View>
      );
    case 'plan':
      return <PlanCard card={card} fx={world.fx.usdArsSell} />;
    case 'finding':
      return (
        <View style={styles.card}>
          <AppText variant="title">{card.finding.figure}</AppText>
          <AppText variant="bodyStrong">{card.finding.title}</AppText>
          <AppText variant="caption" tone="muted">
            {card.finding.text}
          </AppText>
          {card.finding.proposal ? (
            <AppText variant="caption" tone="mint">
              {card.finding.proposal}
            </AppText>
          ) : null}
        </View>
      );
    case 'bill_impact':
      return (
        <View style={styles.card}>
          <AppText variant="caption" tone="muted">
            {card.bill.provider} · {card.bill.name}
          </AppText>
          <View style={styles.row}>
            <AppText tone="dim" style={styles.strike}>
              {money({ currency: 'ARS', amount: card.bill.previousAmount ?? 0 })}
            </AppText>
            <AppText variant="bodyStrong">{money(card.bill.amount)}/mes</AppText>
          </View>
          <AppText variant="caption" tone="muted">
            +{money({ currency: 'ARS', amount: card.deltaArs })} por mes · {formatNumber(card.deltaPctOfIncome, 1)}% de lo que cobrás
          </AppText>
        </View>
      );
    case 'monotributo':
      return <MonotributoCard status={card.status} />;
    case 'weekly':
      return <WeeklyCard summary={card.summary} />;
    case 'shared_goal': {
      const live = world.sharedGoals?.find((g) => g.id === card.goal.id) ?? card.goal;
      return <SharedGoalCard goal={live} onToast={onToast} />;
    }
  }
}

type SharedGoalT = Extract<Card, { type: 'shared_goal' }>['goal'];

const LOCAL = (c: SharedGoalT['costs'][number]) =>
  c.amount.currency === 'USD' ? usd(c.amount.amount) : c.amount.currency === 'BRL' ? `R$ ${formatNumber(c.amount.amount, 0)}` : c.amount.currency === 'COP' ? `COP ${formatNumber(c.amount.amount, 0)}` : money(c.amount as Money);

/**
 * Meta compartida entre países: las Belis de cada una negocian (se ve la charla), muestran el acuerdo,
 * y nada se mueve hasta que firman las tres. Al volver, la compensación y lo que costó contra lo tradicional.
 */
function SharedGoalCard({ goal, onToast }: { goal: SharedGoalT; onToast: (msg: string) => void }) {
  const [busy, setBusy] = useState<'approve' | 'reject' | null>(null);
  const [showLog, setShowLog] = useState(goal.status === 'proposed');
  const total = goal.costs.reduce((s, c) => s + c.usd, 0);
  const name = (id: string) => goal.members.find((m) => m.id === id)?.name ?? id;
  const tone = goal.status === 'proposed' ? colors.amber : goal.status === 'rejected' ? colors.textDim : colors.mint;
  const label = goal.status === 'proposed' ? 'Espera tu firma' : goal.status === 'active' ? 'Firmado por las tres' : goal.status === 'settled' ? 'Cuentas cerradas' : 'Rechazado';
  const date = `${Number(goal.date.slice(8, 10))} de ${MONTHS_ES[Number(goal.date.slice(5, 7)) - 1]}`;

  const act = async (kind: 'approve' | 'reject') => {
    if (kind === 'approve') {
      // Ocupado desde antes del Face ID: un segundo toque no abre otra verificación.
      setBusy(kind);
      const auth = await authenticate('Firmá el acuerdo con Lu y Cami');
      if (!auth.ok) {
        setBusy(null);
        onToast(auth.reason === 'cancelled' ? 'No se confirmó con Face ID. Probá de nuevo.' : 'No pude confirmar con Face ID.');
        return;
      }
    }
    setBusy(kind);
    try {
      await beli.decide(kind === 'approve' ? { type: 'shared_approve', goalId: goal.id } : { type: 'shared_reject', goalId: goal.id });
    } catch {
      onToast('No pude hacerlo. Probá de nuevo.');
    } finally {
      setBusy(null);
    }
  };

  return (
    <View style={[styles.card, goal.status === 'proposed' && styles.pending]}>
      <View style={styles.rowBetween}>
        <View style={[styles.pill, { borderColor: tone }]}>
          <AppText variant="caption" style={{ color: tone }}>
            {label}
          </AppText>
        </View>
        <AppText variant="bodyStrong">{usd(Math.round(total * 100) / 100)}</AppText>
      </View>
      <AppText variant="bodyStrong">
        {goal.name} · {date}
      </AppText>

      <View style={styles.sharedMembers}>
        {goal.members.map((m) => (
          <View key={m.id} style={styles.sharedMember} accessible accessibilityLabel={`${m.name}, ${m.country}. ${m.approved ? 'Firmó' : 'Falta firmar'}.`}>
            <AppText variant="title">{m.flag}</AppText>
            <AppText variant="caption">{m.name}</AppText>
            <AppText variant="caption" tone={m.approved ? 'mint' : 'dim'}>
              {m.approved ? 'Firmó ✓' : 'Falta firmar'}
            </AppText>
          </View>
        ))}
      </View>

      <View style={styles.weekGoals}>
        {goal.costs.map((c) => (
          <AppText key={c.id} variant="caption" tone="muted">
            {name(c.payerId)} paga {c.label[0].toLowerCase() + c.label.slice(1)}: {LOCAL(c)} con {c.method}
          </AppText>
        ))}
      </View>

      {goal.status !== 'settled' ? (
        <View style={styles.sharedDeal}>
          <AppText variant="caption" tone="muted">
            Acuerdo · {usd(goal.shareUsd)} cada una
          </AppText>
          {goal.members.map((m) => (
            <AppText key={m.id} variant="caption">
              {m.flag} {m.name}: {usd(goal.monthlyUsd[m.id] ?? 0)} por mes hasta el viaje
            </AppText>
          ))}
          {goal.advance ? (
            <AppText variant="caption" tone="mint">
              {name(goal.advance.fromId)} le adelanta {usd(goal.advance.amountUsd)} a {name(goal.advance.toId)}, que lo devuelve en 2 cuotas sin interés.
            </AppText>
          ) : null}
          {goal.status === 'active' ? (
            <>
              <AppText variant="caption" tone="muted">
                Pozo en dólar digital: {usd(goal.potUsd)} de {usd(Math.round(total * 100) / 100)}
              </AppText>
              <View style={styles.meter}>
                <View style={[styles.meterFill, { width: `${Math.min(100, (goal.potUsd / total) * 100)}%`, backgroundColor: colors.mint }]} />
              </View>
            </>
          ) : null}
        </View>
      ) : null}

      {goal.settlement ? (
        <View style={styles.weekGoals}>
          {goal.settlement.lines.map((l) => (
            <AppText key={l} variant="caption">
              · {l}
            </AppText>
          ))}
          <View style={styles.weekRow}>
            <View style={[styles.weekCell, styles.sharedFee, styles.offerBest]}>
              <AppText variant="caption" tone="muted">
                Con belo
              </AppText>
              <AppText variant="bodyStrong" tone="mint">
                {usd(goal.settlement.feeBeloUsd)}
              </AppText>
            </View>
            <View style={[styles.weekCell, styles.sharedFee]}>
              <AppText variant="caption" tone="muted">
                Transferencias tradicionales
              </AppText>
              <AppText variant="bodyStrong" style={styles.strike}>
                {usd(goal.settlement.feeTraditionalUsd)}
              </AppText>
            </View>
          </View>
          <AppText variant="caption" tone="dim">
            Costos estimados de mover la plata entre países. Los de las transferencias tradicionales varían según el banco.
          </AppText>
        </View>
      ) : null}

      <Button variant="link" label={showLog ? 'Ocultar la charla entre Belis' : 'Ver cómo negociaron las Belis'} onPress={() => setShowLog((v) => !v)} />
      {showLog ? (
        <View style={styles.weekGoals}>
          {goal.log.map((m, i) => {
            const mine = !/\b(Lu|Cami)$/.test(m.from); // la Beli de quien usa la demo
            return (
              <View key={i} style={[styles.bubble, mine ? styles.bubbleMine : styles.bubbleOther]}>
                <AppText variant="caption" tone={mine ? 'mint' : 'muted'}>
                  {m.from}
                </AppText>
                <AppText variant="caption">{m.text}</AppText>
              </View>
            );
          })}
        </View>
      ) : null}

      {goal.status === 'proposed' ? (
        <>
          <AppText variant="caption" tone="dim">
            Lu y Cami firman en sus apps. Nada se mueve hasta que firmen las tres.
          </AppText>
          <View style={styles.actions}>
            <View style={styles.flex}>
              <Button label="Firmar" onPress={() => act('approve')} loading={busy === 'approve'} disabled={!!busy} accessibilityHint="Se confirma con Face ID" />
            </View>
            <View style={styles.flex}>
              <Button label="Rechazar" variant="secondary" onPress={() => act('reject')} loading={busy === 'reject'} disabled={!!busy} />
            </View>
          </View>
        </>
      ) : null}
    </View>
  );
}

/** Resumen de la semana: lo que entró, lo que se gastó contra lo habitual, lo que hizo Beli, lo que viene y las metas. */
function WeeklyCard({ summary: s }: { summary: Extract<Card, { type: 'weekly' }>['summary'] }) {
  const over = s.spentUsd > s.usualSpentUsd * 1.15;
  const day = (iso: string) => `${Number(iso.slice(8, 10))}/${Number(iso.slice(5, 7))}`;
  return (
    <View style={styles.card} accessible accessibilityLabel={`Resumen de la semana: entraron ${usd(s.inUsd)}, gastaste ${usd(s.spentUsd)}, Beli hizo ${s.beliDid.length} movimientos.`}>
      <AppText variant="caption" tone="muted">
        Tu semana · del {day(s.from)} al {day(s.to)}
      </AppText>
      <View style={styles.weekRow}>
        <View style={styles.weekCell}>
          <AppText variant="caption" tone="muted">
            Entró
          </AppText>
          <AppText variant="bodyStrong" tone="mint">
            {usd(s.inUsd)}
          </AppText>
        </View>
        <View style={styles.weekCell}>
          <AppText variant="caption" tone="muted">
            Gastaste
          </AppText>
          <AppText variant="bodyStrong" tone={over ? 'amber' : 'default'}>
            {usd(s.spentUsd)}
          </AppText>
          <AppText variant="caption" tone="dim">
            solés {usd(s.usualSpentUsd)}
          </AppText>
        </View>
        <View style={styles.weekCell}>
          <AppText variant="caption" tone="muted">
            Hice sola
          </AppText>
          <AppText variant="bodyStrong">{s.beliDid.length}</AppText>
          {s.pendingCount ? (
            <AppText variant="caption" tone="amber">
              {s.pendingCount} esperan tu OK
            </AppText>
          ) : null}
        </View>
      </View>
      {s.topCategories.length ? (
        <AppText variant="caption" tone="muted">
          Lo que más se llevó: {s.topCategories.map((c) => `${c.category} ${usd(c.spentUsd)}`).join(' · ')}
        </AppText>
      ) : null}
      {s.goals.length ? (
        <View style={styles.weekGoals}>
          {s.goals.map((g) => (
            <View key={g.name} style={styles.weekGoal}>
              <View style={[styles.row, styles.between]}>
                <AppText variant="caption">{g.name}</AppText>
                <AppText variant="caption" tone="mint">
                  {g.pct}%
                </AppText>
              </View>
              <View style={styles.meter}>
                <View style={[styles.meterFill, { width: `${g.pct}%`, backgroundColor: colors.mint }]} />
              </View>
            </View>
          ))}
        </View>
      ) : null}
      {s.upcoming.length ? (
        <AppText variant="caption" tone="muted">
          Lo que viene: {s.upcoming.join(' · ')}
        </AppText>
      ) : null}
    </View>
  );
}

const ARS = (n: number) => money({ currency: 'ARS', amount: n });
const MONTHS_ES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

/** Monotributo: lo facturado contra el tope de la categoría, la cuota y lo que conviene en la próxima recategorización. */
function MonotributoCard({ status: s }: { status: Extract<Card, { type: 'monotributo' }>['status'] }) {
  const tone = s.level === 'over' ? colors.danger : s.level === 'watch' ? colors.amber : colors.mint;
  const due = `${Number(s.nextDue.slice(8, 10))} de ${MONTHS_ES[Number(s.nextDue.slice(5, 7)) - 1]}`;
  return (
    <View style={styles.card} accessible accessibilityLabel={`Monotributo categoría ${s.category}: facturaste ${ARS(s.billedArs)}, el ${s.usedPct}% del tope de ${ARS(s.capArs)}.`}>
      <View style={[styles.row, styles.between]}>
        <AppText variant="caption" tone="muted">
          Monotributo · categoría {s.category}
        </AppText>
        <AppText variant="caption" style={{ color: tone }}>
          {s.level === 'over' ? 'Pasaste el tope' : s.level === 'watch' ? 'Cerca del tope' : 'Vas bien'}
        </AppText>
      </View>
      <AppText variant="title">{s.usedPct}%</AppText>
      <AppText variant="caption" tone="muted">
        del tope (estimado): {ARS(s.billedArs)} de {ARS(s.capArs)} en 12 meses
      </AppText>
      <View style={styles.meter}>
        <View style={[styles.meterFill, { width: `${Math.min(100, s.usedPct)}%`, backgroundColor: tone }]} />
      </View>
      <AppText variant="caption" tone="muted">
        Cuota {ARS(s.monthlyFeeArs)} · {s.paidThisMonth ? 'pagada este mes' : `vence el ${due}`} · en Impuestos tenés {usd(s.taxesPocketUsd)}
      </AppText>
      {s.suggestedCategory ? (
        <AppText variant="caption" tone="mint">
          En {s.recategorization} te conviene la categoría {s.suggestedCategory} (cuota {ARS(s.suggestedFeeArs ?? 0)}). La recategorización la hacés vos en ARCA.
        </AppText>
      ) : null}
      <AppText variant="caption" tone="dim">
        Estimado con lo que cobraste en belo: tus facturas están en ARCA, confirmalo ahí. Valores de las categorías de ejemplo.
      </AppText>
    </View>
  );
}

function OperationCard({ op, onToast }: { op: Operation; onToast: (msg: string) => void }) {
  const [busy, setBusy] = useState<'approve' | 'reject' | 'undo' | null>(null);
  // Se toma la hora al mostrar la tarjeta: alcanza para saber si todavía se puede deshacer.
  const [shownAt] = useState(() => Date.now());
  const s = STATUS[op.status];
  const canUndo = op.status === 'executed' && !!op.undoUntil && new Date(op.undoUntil).getTime() > shownAt;

  const act = async (kind: 'approve' | 'reject' | 'undo') => {
    if (kind === 'approve') {
      // Ocupado desde antes del Face ID: un segundo toque no abre otra verificación ni aprueba dos veces.
      setBusy(kind);
      const auth = await authenticate('Aprobá la operación de Beli');
      if (!auth.ok) {
        setBusy(null);
        onToast(auth.reason === 'cancelled' ? 'No se confirmó con Face ID. Probá de nuevo.' : 'No pude confirmar con Face ID.');
        return;
      }
    }
    setBusy(kind);
    try {
      await beli.decide({ type: kind, operationId: op.id });
    } catch {
      onToast('No pude hacerlo. Probá de nuevo.');
    } finally {
      setBusy(null);
    }
  };

  return (
    <View style={[styles.card, op.status === 'pending' && styles.pending]} accessible={op.status !== 'pending'} accessibilityLabel={`${op.title}. ${s.label}. ${op.reason}`}>
      <View style={styles.rowBetween}>
        <View style={[styles.pill, { borderColor: s.color }]}>
          <AppText variant="caption" style={{ color: s.color }}>
            {s.label}
          </AppText>
        </View>
        <AppText variant="bodyStrong">{money(op.amount)}</AppText>
      </View>
      <AppText variant="bodyStrong">{op.title}</AppText>
      {op.received ? (
        <AppText variant="caption" tone="muted">
          Recibís {money(op.received)}
        </AppText>
      ) : null}
      <AppText variant="caption" tone="muted">
        {op.from} → {op.to}
      </AppText>
      <AppText variant="caption">Por qué: {op.reason}</AppText>
      <AppText variant="caption" tone="dim">
        Regla: {op.rule}
      </AppText>
      {op.status === 'pending' ? (
        <View style={styles.actions}>
          <View style={styles.flex}>
            <Button label="Aprobar" onPress={() => act('approve')} loading={busy === 'approve'} disabled={!!busy} accessibilityHint="Se confirma con Face ID" />
          </View>
          <View style={styles.flex}>
            <Button label="Rechazar" variant="secondary" onPress={() => act('reject')} loading={busy === 'reject'} disabled={!!busy} />
          </View>
        </View>
      ) : canUndo ? (
        <Button variant="link" label="Deshacer" onPress={() => act('undo')} loading={busy === 'undo'} />
      ) : null}
    </View>
  );
}

function OffersCard({ card, world, onToast }: { card: Extract<Card, { type: 'offers' }>; world: World; onToast: (msg: string) => void }) {
  const [busy, setBusy] = useState<string | null>(null);
  const live = world.catalog.find((p) => p.id === card.product.id);
  const offers = live ? [...live.offers].sort((a, b) => a.priceUsd - b.priceUsd) : card.offers;
  const best = offers[0];
  const goal = world.pockets.find((p) => p.status === 'reached' && p.productQuery && live?.keywords.includes(p.productQuery));
  const watching = world.watchlist.some((x) => x.productId === card.product.id);
  const history = live?.historyUsd ?? card.product.historyUsd;
  const max = Math.max(...history);
  const min = Math.min(...history);

  const buy = async (offerId: string) => {
    setBusy(offerId);
    try {
      await beli.decide({ type: 'buy_offer', offerId, pocketId: goal?.id });
    } catch {
      onToast('No pude hacer la compra.');
    } finally {
      setBusy(null);
    }
  };

  const watch = async () => {
    setBusy('watch');
    try {
      await beli.decide({ type: 'watch_product', productId: card.product.id, targetUsd: Math.round(best.priceUsd * 0.85), pocketId: goal?.id });
    } catch {
      onToast('No pude guardarlo.');
    } finally {
      setBusy(null);
    }
  };

  return (
    <View style={styles.card}>
      <AppText variant="bodyStrong">{card.product.name}</AppText>
      <View style={styles.spark} accessibilityLabel={`Precio de las últimas 8 semanas: de ${usd(history[0])} a ${usd(history[history.length - 1])}`}>
        {history.map((v, i) => (
          <View key={i} style={[styles.bar, { height: 8 + ((v - min) / Math.max(1, max - min)) * 28, backgroundColor: i === history.length - 1 ? colors.mint : colors.surfacePressed }]} />
        ))}
      </View>
      {offers.map((o) => (
        <View key={o.id} style={[styles.offer, o.id === best.id && styles.offerBest]}>
          <View style={styles.flex}>
            <AppText variant="caption" tone={o.id === best.id ? 'mint' : 'muted'}>
              {o.store}
              {o.abroad ? ' · afuera' : ''}
            </AppText>
            <AppText variant="bodyStrong">{money(o.price)}</AppText>
            <AppText variant="caption" tone="dim">
              {o.shipping}
              {o.note ? ` · ${o.note}` : ''}
            </AppText>
          </View>
          {o.id === best.id ? <Button label="Comprar" variant="secondary" onPress={() => buy(o.id)} loading={busy === o.id} disabled={!!busy} /> : null}
        </View>
      ))}
      {card.saleEvent ? (
        <AppText variant="caption" tone="mint">
          Se viene {card.saleEvent.name} ({card.saleEvent.start.slice(8, 10)}/{card.saleEvent.start.slice(5, 7)}): suele bajar alrededor de {card.saleEvent.expectedDiscountPct}% (estimado).
        </AppText>
      ) : null}
      {watching ? (
        <AppText variant="caption" tone="muted">
          Estoy atenta al precio.
        </AppText>
      ) : (
        <Button variant="link" label="Avisame si baja" onPress={watch} loading={busy === 'watch'} />
      )}
      <AppText variant="caption" tone="dim">
        Precios de ejemplo para la demo.
      </AppText>
    </View>
  );
}

function PlanCard({ card, fx }: { card: Extract<Card, { type: 'plan' }>; fx: number }) {
  const router = useRouter();
  const color = card.health.level === 'ok' ? colors.mint : card.health.level === 'warn' ? colors.amber : colors.danger;
  const selected = card.plan.items.filter((i) => card.plan.selectedIds.includes(i.id));
  return (
    <View style={styles.card}>
      <View style={styles.rowBetween}>
        <AppText variant="bodyStrong">Tu plan</AppText>
        <AppText variant="caption" style={{ color }}>
          {card.health.label}
        </AppText>
      </View>
      <AppText variant="caption" tone="muted">
        Sueldo propio: $ {formatNumber(Math.round((card.plan.salaryUsd * fx) / 1000) * 1000, 0)} por mes ({usd(card.plan.salaryUsd)})
      </AppText>
      {selected.map((i) => (
        <View key={i.id} style={styles.rowBetween}>
          <AppText variant="caption">{i.name}</AppText>
          <AppText variant="caption" tone="muted">
            {usd(i.monthlyUsd)}/mes
          </AppText>
        </View>
      ))}
      {card.plan.status !== 'active' ? <Button label="Ver y activar mi plan" onPress={() => router.push('/plan')} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  between: { justifyContent: 'space-between' },
  weekRow: { flexDirection: 'row', gap: spacing.sm },
  weekCell: { flex: 1, gap: 2 },
  weekGoals: { gap: spacing.xs },
  weekGoal: { gap: spacing.xxs },
  meter: { height: 8, borderRadius: radius.pill, backgroundColor: colors.surfacePressed, overflow: 'hidden' },
  meterFill: { height: '100%', borderRadius: radius.pill },
  sharedMembers: { flexDirection: 'row', gap: spacing.xs },
  sharedMember: { flex: 1, alignItems: 'center', gap: 2, paddingVertical: spacing.xs, borderRadius: radius.sm, backgroundColor: colors.surfaceRaised },
  sharedDeal: { gap: spacing.xxs, padding: spacing.sm, borderRadius: radius.sm, backgroundColor: colors.surfaceRaised },
  sharedFee: { padding: spacing.sm, borderRadius: radius.sm, backgroundColor: colors.surfaceRaised },
  bubble: { gap: 2, padding: spacing.sm, borderRadius: radius.sm, maxWidth: '88%' },
  bubbleMine: { alignSelf: 'flex-end', backgroundColor: colors.mintSoft },
  bubbleOther: { alignSelf: 'flex-start', backgroundColor: colors.surfaceRaised },
  card: { gap: spacing.xs, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  pending: { borderColor: colors.amber },
  celebrate: { borderColor: colors.mint, backgroundColor: colors.mintSoft },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  pill: { paddingHorizontal: spacing.sm, paddingVertical: 2, borderRadius: radius.pill, borderWidth: 1 },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xs },
  flex: { flex: 1 },
  strike: { textDecorationLine: 'line-through' },
  offer: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.sm, borderRadius: radius.sm, backgroundColor: colors.surfaceRaised },
  offerBest: { borderWidth: 1, borderColor: colors.mint },
  spark: { flexDirection: 'row', alignItems: 'flex-end', gap: 4, height: 40 },
  bar: { flex: 1, borderRadius: 3 },
});
