import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { CardIcon, ChevronRightIcon, LaptopIcon, PlusIcon, ShieldIcon, SproutIcon, SunIcon } from '@/components/brand/Icons';
import { Illustration } from '@/components/brand/Illustration';
import { AssetLogo, BlobPattern } from '@/components/finanzas/Art';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import type { Pocket, World } from '@/data/beli-types';
import { holdingsWith, marketById } from '@/data/market';
import { formatNumber } from '@/lib/format';
import { beli } from '@/state/beli';
import { colors, radius, sizes, spacing } from '@/theme/tokens';

const usd = (n: number, d = 0) => `USD ${formatNumber(n, d)}`;
const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const monthYear = (iso: string) => `${MONTHS[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`;

function goalIcon(p: Pocket) {
  const n = p.name.toLowerCase();
  if (p.category === 'laptop' || /notebook|compu/.test(n)) return <LaptopIcon size={sizes.icon} />;
  if (/viaje|floripa|vacacion/.test(n) || p.category === 'trip') return <SunIcon size={sizes.icon} />;
  return <SproutIcon size={sizes.icon} />;
}

/**
 * Pestaña Alcancía: el plan de Beli hecho plata, como una alcancía con compartimentos.
 * Objetivos (metas con fecha), reservas (fondo de emergencia, jubilación, impuestos, colchón),
 * la Beli Card e inversiones. Arriba, el total guardado y lo que rinde.
 */
export function AlcanciaTab({ world: w }: { world: World }) {
  const router = useRouter();
  const active = w.plan.status === 'active';
  const live = w.pockets.filter((p) => p.status !== 'done');
  const goals = live.filter((p) => p.kind === 'goal');
  const reached = w.pockets.filter((p) => p.kind === 'goal' && p.status === 'done');
  const reserves = live.filter((p) => p.kind === 'base' || p.kind === 'cushion');
  const card = live.find((p) => p.kind === 'card');
  const holdings = holdingsWith(w.holdings).map((h) => ({ ...h, asset: marketById(h.assetId), value: h.amount * marketById(h.assetId).priceUsd }));
  const invested = holdings.reduce((s, h) => s + h.value, 0);
  const saved = live.reduce((s, p) => s + p.balanceUsd, 0);
  const total = saved + invested;
  const yieldMonth = (saved * w.fx.apyEstimated.USD) / 100 / 12;
  const thisMonth = w.pockets.reduce((s, p) => s + p.filledThisMonthUsd, 0);

  const done = w.operations.filter((o) => o.status === 'executed' && !o.rule.startsWith('La hiciste') && !o.rule.startsWith('Lo confirmaste'));
  const cancelled = w.subscriptions.filter((s) => !s.active);
  const savedSubs = cancelled.reduce((s, x) => s + (x.amount.currency === 'USD' ? x.amount.amount : x.amount.amount / w.fx.usdArsSell), 0);

  const newGoal = () => {
    beli.chat('Quiero armar un objetivo nuevo').catch(() => undefined);
    router.push('/beli');
  };

  return (
    <View style={styles.stack}>
      {/* Escenario de belo con la alcancía holográfica, que asoma por arriba. */}
      <View style={styles.hero}>
        <View style={styles.heroBg}>
          <LinearGradient colors={['#0A0628', '#4B1FD8']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
          <BlobPattern color="rgba(43,245,180,0.06)" />
        </View>
        <Illustration name="alcancia-holograma" width={210} height={210} style={styles.heroArt} />
        <AppText variant="caption" tone="muted">
          Tenés guardado
        </AppText>
        <AppText variant="display">{usd(total, 2)}</AppText>
        <AppText variant="caption" tone="mint" style={styles.heroLine}>
          Rinde ≈ {usd(yieldMonth, 2)} por mes · este mes Beli separó {usd(thisMonth)}
        </AppText>
        <View style={styles.split} accessibilityLabel={`Objetivos ${usd(goals.reduce((s, p) => s + p.balanceUsd, 0))}, reservas ${usd(reserves.reduce((s, p) => s + p.balanceUsd, 0))}, inversiones ${usd(invested)}`}>
          <Part label="Objetivos" value={goals.reduce((s, p) => s + p.balanceUsd, 0)} />
          <Part label="Reservas" value={reserves.reduce((s, p) => s + p.balanceUsd, 0)} />
          <Part label="Inversiones" value={invested} />
        </View>
      </View>

      {!active ? (
        <View style={styles.card}>
          <AppText variant="bodyStrong">Beli todavía no armó tu plan</AppText>
          <AppText variant="caption" tone="muted">
            Lo arma con lo que sabe de tu plata: tu sueldo, tus reservas y tus objetivos, y lo va llenando solo cada vez que cobrás.
          </AppText>
          <Button variant="violet" label="Armar mi plan" onPress={() => router.push(beli.pendingQuestions().length ? '/beli' : '/plan')} />
        </View>
      ) : (
        <Pressable onPress={() => router.push('/plan')} accessibilityRole="button" style={styles.salary}>
          <View style={styles.flex}>
            <AppText variant="caption" tone="muted">
              Tu sueldo propio
            </AppText>
            <AppText variant="bodyStrong">
              $ {formatNumber(Math.round((w.plan.salaryUsd * w.fx.usdArsSell) / 1000) * 1000, 0)} por mes · {usd(w.plan.salaryUsd)}
            </AppText>
          </View>
          <AppText variant="caption" tone="mint">
            Ver plan
          </AppText>
          <ChevronRightIcon size={16} color={colors.mint} />
        </Pressable>
      )}

      {/* Objetivos. */}
      <View style={styles.rowBetween}>
        <AppText variant="bodyStrong">Objetivos</AppText>
        <Pressable onPress={newGoal} accessibilityRole="button" style={styles.inline}>
          <PlusIcon size={16} color={colors.mint} />
          <AppText variant="caption" tone="mint">
            Nuevo
          </AppText>
        </Pressable>
      </View>
      {goals.length ? (
        goals.map((p) => {
          const target = p.targetUsd ?? 0;
          const pct = target ? Math.min(100, (p.balanceUsd / target) * 100) : 0;
          return (
            <View key={p.id} style={styles.goal}>
              {p.category === 'trip' ? (
                <View style={styles.goalBanner}>
                  <Illustration name="valijas" width="100%" height="100%" fit="cover" />
                </View>
              ) : null}
              <View style={styles.row}>
                <View style={[styles.icon, styles.iconGoal]}>{goalIcon(p)}</View>
                <View style={styles.flex}>
                  <AppText variant="bodyStrong">{p.name}</AppText>
                  <AppText variant="caption" tone="muted">
                    {p.status === 'paused' ? 'Fuera de tu plan: Beli no le suma plata' : p.status === 'reached' ? '¡Juntaste todo!' : `${usd(p.monthlyUsd)} por mes${p.dueDate ? ` · para ${monthYear(p.dueDate)}` : ''}`}
                  </AppText>
                </View>
                <AppText variant="caption" tone="mint">
                  {formatNumber(pct, 0)}%
                </AppText>
              </View>
              <View style={styles.progress}>
                <View style={[styles.progressFill, { width: `${pct}%` }]} />
              </View>
              <AppText variant="caption" tone="muted">
                {usd(p.balanceUsd)} de {usd(target)}
              </AppText>
            </View>
          );
        })
      ) : (
        <AppText variant="caption" tone="muted">
          Todavía no tenés objetivos. Contale a Beli para qué querés juntar.
        </AppText>
      )}
      {reached.length ? (
        <AppText variant="caption" tone="dim">
          Cumplidos: {reached.map((p) => p.name).join(', ')}
        </AppText>
      ) : null}

      {/* Reservas. */}
      <AppText variant="bodyStrong" style={styles.section}>
        Reservas
      </AppText>
      <View style={styles.list}>
        {reserves.map((p) => (
          <Row
            key={p.id}
            icon={<ShieldIcon size={sizes.icon} />}
            title={p.kind === 'cushion' ? 'Colchón' : p.name}
            subtitle={p.kind === 'cushion' ? 'Lo que sobra cada mes, por si algo se complica' : p.status === 'paused' ? 'Fuera de tu plan' : `${usd(p.monthlyUsd)} por mes`}
            value={usd(p.balanceUsd)}
          />
        ))}
        {card ? (
          <Row icon={<CardIcon size={sizes.icon} />} title="Beli Card" subtitle={card.frozen ? 'Congelada' : 'Lo que paga Beli por vos'} value={usd(card.balanceUsd, 2)} onPress={() => router.push('/beli-card')} />
        ) : null}
      </View>

      {/* Inversiones. */}
      <View style={[styles.rowBetween, styles.section]}>
        <AppText variant="bodyStrong">Inversiones</AppText>
        <Pressable onPress={() => router.push('/finanzas')} accessibilityRole="button" style={styles.inline}>
          <AppText variant="caption" tone="mint">
            Ver en Finanzas
          </AppText>
          <ChevronRightIcon size={14} color={colors.mint} />
        </Pressable>
      </View>
      {w.investRules.length ? (
        <View style={styles.list}>
          {w.investRules.map((r) => (
            <View key={r.id} style={styles.rule}>
              <AssetLogo id={r.assetId} size={sizes.movementIcon} />
              <View style={styles.flex}>
                <AppText variant="bodyStrong">
                  {usd(r.amountUsd)} por mes en {r.assetName}
                </AppText>
                <AppText variant="caption" tone="muted">
                  {r.status === 'active' ? `Beli compra sola el 1° de cada mes${r.fundFrom === 'beli_card' ? ' con la Beli Card' : ''}` : 'En pausa'} · llevás {usd(r.investedUsd)} en {r.boughtCount} {r.boughtCount === 1 ? 'compra' : 'compras'}
                </AppText>
              </View>
              <Pressable onPress={() => beli.investPause(r.id, r.status === 'active').catch(() => undefined)} accessibilityRole="button" accessibilityLabel={r.status === 'active' ? `Pausar la inversión en ${r.assetName}` : `Reactivar la inversión en ${r.assetName}`} style={styles.ruleBtn}>
                <AppText variant="caption" tone={r.status === 'active' ? 'muted' : 'mint'}>
                  {r.status === 'active' ? 'Pausar' : 'Reactivar'}
                </AppText>
              </Pressable>
            </View>
          ))}
        </View>
      ) : null}
      <View style={styles.list}>
        {holdings.map((h) => (
          <Row
            key={h.assetId}
            icon={<AssetLogo id={h.assetId} size={sizes.movementIcon} />}
            title={h.asset.name}
            subtitle={`${h.asset.change24h >= 0 ? '+' : '−'}${formatNumber(Math.abs(h.asset.change24h), 1)}% hoy`}
            value={usd(h.value, 2)}
            bare
          />
        ))}
      </View>

      {/* Lo que logró Beli. */}
      {active ? (
        <>
          <AppText variant="bodyStrong" style={styles.section}>
            Lo que logró Beli
          </AppText>
          <View style={styles.tiles}>
            <Tile label="Movimientos que hizo sola" value={String(done.length)} />
            <Tile label="Objetivos cumplidos" value={String(reached.length)} tone="mint" />
            <Tile label="Ahorro en suscripciones" value={`${usd(savedSubs, 2)}/mes`} />
            <Tile label="Separado este mes" value={usd(thisMonth)} />
          </View>
        </>
      ) : null}
    </View>
  );
}

function Part({ label, value }: { label: string; value: number }) {
  return (
    <View style={styles.part}>
      <AppText variant="caption" style={styles.partLabel}>
        {label}
      </AppText>
      <AppText variant="bodyStrong" style={styles.partValue}>
        {usd(value)}
      </AppText>
    </View>
  );
}

function Row({ icon, title, subtitle, value, onPress, bare = false }: { icon: ReactNode; title: string; subtitle: string; value: string; onPress?: () => void; bare?: boolean }) {
  const body = (
    <>
      <View style={[styles.icon, bare && styles.iconBare]}>{icon}</View>
      <View style={styles.flex}>
        <AppText variant="bodyStrong">{title}</AppText>
        <AppText variant="caption" tone="muted" numberOfLines={1}>
          {subtitle}
        </AppText>
      </View>
      <AppText variant="bodyStrong">{value}</AppText>
      {onPress ? <ChevronRightIcon size={16} /> : null}
    </>
  );
  return onPress ? (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${title}, ${value}`} style={styles.rowCard}>
      {body}
    </Pressable>
  ) : (
    <View style={styles.rowCard} accessible accessibilityLabel={`${title}, ${value}`}>
      {body}
    </View>
  );
}

function Tile({ label, value, tone = 'default' }: { label: string; value: string; tone?: 'default' | 'mint' }) {
  return (
    <View style={styles.tile}>
      <AppText variant="caption" tone="muted">
        {label}
      </AppText>
      <AppText variant="bodyStrong" tone={tone}>
        {value}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  stack: { gap: spacing.md },
  section: { marginTop: spacing.sm },
  hero: { gap: spacing.xxs, padding: spacing.lg, marginTop: spacing.xxl },
  heroBg: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(43,245,180,0.35)' },
  heroArt: { position: 'absolute', right: -34, top: -52 },
  heroLine: { maxWidth: '62%' },
  goalBanner: { height: 110, marginHorizontal: -spacing.md, marginTop: -spacing.md, marginBottom: spacing.xs, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, overflow: 'hidden' },
  split: { flexDirection: 'row', gap: spacing.xs, marginTop: spacing.sm },
  part: { flex: 1, gap: 2, padding: spacing.sm, borderRadius: radius.md, backgroundColor: 'rgba(255,255,255,0.08)' },
  partLabel: { color: colors.textMuted },
  partValue: { fontSize: 14, lineHeight: 18 },
  card: { gap: spacing.sm, padding: spacing.md, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  salary: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, padding: spacing.md, borderRadius: radius.lg, backgroundColor: colors.surface },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  goal: { gap: spacing.xs, padding: spacing.md, borderRadius: radius.lg, backgroundColor: colors.surface, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  icon: { width: sizes.movementIcon, height: sizes.movementIcon, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceRaised },
  iconGoal: { backgroundColor: 'rgba(123,77,255,0.22)' },
  iconBare: { backgroundColor: colors.transparent },
  progress: { height: 8, borderRadius: radius.pill, backgroundColor: colors.surfacePressed, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: radius.pill, backgroundColor: colors.mint },
  list: { gap: spacing.xs },
  rule: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.sm, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: 'rgba(43,245,180,0.35)' },
  ruleBtn: { paddingHorizontal: spacing.sm, paddingVertical: spacing.xxs, borderRadius: radius.pill, backgroundColor: colors.surfaceRaised },
  rowCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.sm, borderRadius: radius.lg, backgroundColor: colors.surface },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  tile: { flexBasis: '47%', flexGrow: 1, gap: spacing.xxs, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.surface },
});
