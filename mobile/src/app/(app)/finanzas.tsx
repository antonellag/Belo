import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Polyline } from 'react-native-svg';

import { BottomNav } from '@/components/home/BottomNav';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Carousel } from '@/components/ui/Carousel';
import { useToast } from '@/components/ui/Toast';
import type { Pocket, World } from '@/data/beli-types';
import { CLASS_LABEL, HOLDINGS, IDEAS, MARKET, marketById, type AssetClass, type MarketAsset } from '@/data/market';
import { formatNumber } from '@/lib/format';
import { ensureWorld, useBeli } from '@/state/beli';
import { colors, radius, sizes, spacing } from '@/theme/tokens';

type Tab = 'cuenta' | 'portfolio' | 'mercado';
const TABS: { id: Tab; label: string }[] = [
  { id: 'cuenta', label: 'Cuenta' },
  { id: 'portfolio', label: 'Portfolio' },
  { id: 'mercado', label: 'Mercado' },
];

const usd = (n: number, d = 0) => `USD ${formatNumber(n, d)}`;
const ars = (n: number) => `$ ${formatNumber(n, 0)}`;
const pct = (n: number) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${formatNumber(Math.abs(n), 1)}%`;
const MONTHS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

/**
 * Finanzas (antes "Mi dinero"): Cuenta (rendimiento, métricas y el plan de Beli con sus resultados),
 * Portfolio (todo lo que tenés) y Mercado (explorar, las más elegidas, tendencias e ideas).
 */
export default function Finanzas() {
  const router = useRouter();
  const toast = useToast(sizes.nav + spacing.lg);
  const { world } = useBeli();
  const [tab, setTab] = useState<Tab>('cuenta');
  const soon = (what: string) => toast.show(`${what} llega en el próximo paso del prototipo.`);

  useEffect(() => {
    ensureWorld().catch(() => toast.show('No me pude conectar. Revisá que el backend esté prendido.'));
  }, [toast]);

  return (
    <View style={styles.root}>
      <SafeAreaView edges={['top']} style={styles.flex}>
        <View style={styles.header}>
          <AppText variant="title">Finanzas</AppText>
          <View style={styles.tabs} accessibilityRole="tablist">
            {TABS.map((t) => (
              <Pressable key={t.id} onPress={() => setTab(t.id)} accessibilityRole="tab" accessibilityState={{ selected: tab === t.id }} style={[styles.tab, tab === t.id && styles.tabOn]}>
                <AppText variant="bodyStrong" tone={tab === t.id ? 'default' : 'muted'}>
                  {t.label}
                </AppText>
              </Pressable>
            ))}
          </View>
        </View>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {!world ? null : tab === 'cuenta' ? <Cuenta world={world} onPlan={() => router.push('/cuenta')} /> : tab === 'portfolio' ? <Portfolio world={world} onAsset={soon} /> : <Mercado onAsset={soon} />}
        </ScrollView>
      </SafeAreaView>
      <View style={styles.nav}>
        <BottomNav active="dinero" onUnavailable={soon} onQr={() => router.push('/qr')} />
      </View>
      {toast.node}
    </View>
  );
}

// ── Cuenta ───────────────────────────────────────────────────────────────────

function Cuenta({ world: w, onPlan }: { world: World; onPlan: () => void }) {
  const sell = w.fx.usdArsSell;
  const pockets = w.pockets.filter((p) => p.status !== 'done');
  const pocketsUsd = pockets.reduce((s, p) => s + p.balanceUsd, 0);
  const totalUsd = w.balances.USD + pocketsUsd + w.balances.ARS / sell;
  const yieldMonthUsd = ((w.balances.USD + pocketsUsd) * w.fx.apyEstimated.USD) / 100 / 12 + ((w.balances.ARS / sell) * w.fx.apyEstimated.ARS) / 100 / 12;

  // Ingresos y gastos por mes, de los movimientos (mayo a noviembre).
  const months = ['2026-05', '2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11'];
  const toUsd = (c: string, a: number) => (c === 'USD' ? a : a / sell);
  const income = months.map((m) => w.movements.filter((x) => x.date.startsWith(m) && x.category === 'clientes').reduce((s, x) => s + toUsd(x.amount.currency, x.amount.amount), 0));
  const spend = months.map((m) => w.movements.filter((x) => x.date.startsWith(m) && x.amount.amount < 0 && !['ahorro', 'cambio'].includes(x.category)).reduce((s, x) => s + Math.abs(toUsd(x.amount.currency, x.amount.amount)), 0));
  const full = income.slice(0, 6);
  const avgIncome = full.reduce((s, v) => s + v, 0) / full.length;
  const avgSpend = spend.slice(0, 6).reduce((s, v) => s + v, 0) / 6;
  const max = Math.max(...income, ...spend, 1);

  const separated = w.pockets.reduce((s, p) => s + p.filledThisMonthUsd, 0);
  const done = w.operations.filter((o) => o.status === 'executed' && !o.rule.startsWith('La hiciste') && !o.rule.startsWith('Lo confirmaste'));
  const cancelled = w.subscriptions.filter((s) => !s.active);
  const savedSubsUsd = cancelled.reduce((s, x) => s + toUsd(x.amount.currency, x.amount.amount), 0);
  const active = w.plan.status === 'active';

  return (
    <View style={styles.stack}>
      <View style={styles.card}>
        <AppText variant="caption" tone="muted">
          Tu plata en belo
        </AppText>
        <AppText variant="display">{usd(totalUsd, 2)}</AppText>
        <AppText variant="caption" tone="muted">
          ≈ {ars(totalUsd * sell)}
        </AppText>
        <AppText variant="caption" tone="mint">
          Rinde ≈ {usd(yieldMonthUsd, 2)} por mes (estimado)
        </AppText>
      </View>

      <View style={styles.tiles}>
        <Tile label="Ingreso promedio" value={usd(avgIncome)} />
        <Tile label="Gasto promedio" value={usd(avgSpend)} />
        <Tile label="Separado este mes" value={usd(separated)} />
        <Tile label="Rendimiento del mes" value={usd(yieldMonthUsd, 2)} tone="mint" />
      </View>

      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <AppText variant="bodyStrong">Ingresos y gastos</AppText>
          <View style={styles.legend}>
            <Dot color={colors.violet} />
            <AppText variant="caption" tone="muted">
              Cobrado
            </AppText>
            <Dot color={colors.textDim} />
            <AppText variant="caption" tone="muted">
              Gastado
            </AppText>
          </View>
        </View>
        <View style={styles.chart} accessibilityLabel={`Ingresos por mes: ${income.map((v, i) => `${MONTHS[i + 4]} ${usd(v)}`).join(', ')}`}>
          {months.map((m, i) => (
            <View key={m} style={styles.chartCol}>
              <View style={styles.bars}>
                <View style={[styles.bar, { height: `${(income[i] / max) * 100}%`, backgroundColor: colors.violet }]} />
                <View style={[styles.bar, { height: `${(spend[i] / max) * 100}%`, backgroundColor: colors.surfacePressed }]} />
              </View>
              <AppText variant="caption" tone="dim">
                {MONTHS[Number(m.slice(5, 7)) - 1]}
              </AppText>
            </View>
          ))}
        </View>
      </View>

      <AppText variant="bodyStrong">Tu plan con Beli</AppText>
      {active ? (
        <>
          <View style={styles.card}>
            <View style={styles.rowBetween}>
              <AppText>Sueldo propio</AppText>
              <AppText variant="bodyStrong">{usd(w.plan.salaryUsd)} / mes</AppText>
            </View>
            {w.pockets
              .filter((p) => p.kind !== 'cushion' && p.status !== 'done')
              .map((p) => (
                <PocketRow key={p.id} p={p} />
              ))}
            {w.pockets
              .filter((p) => p.kind === 'cushion')
              .map((p) => (
                <View key={p.id} style={styles.rowBetween}>
                  <AppText>Colchón</AppText>
                  <AppText variant="bodyStrong">{usd(p.balanceUsd)}</AppText>
                </View>
              ))}
          </View>
          <AppText variant="bodyStrong">Lo que logró Beli</AppText>
          <View style={styles.tiles}>
            <Tile label="Movimientos que hizo sola" value={String(done.length)} />
            <Tile label="Metas cumplidas" value={String(w.pockets.filter((p) => p.status === 'done').length)} tone="mint" />
            <Tile label="Ahorro en suscripciones" value={`${usd(savedSubsUsd, 2)}/mes`} />
            <Tile label="Separado en total" value={usd(w.pockets.reduce((s, p) => s + p.balanceUsd, 0))} />
          </View>
        </>
      ) : (
        <View style={styles.card}>
          <AppText>Todavía no tenés un plan. Beli lo arma con lo que sabe de tu plata.</AppText>
          <Button variant="violet" label="Armar mi plan" onPress={onPlan} />
        </View>
      )}
    </View>
  );
}

function PocketRow({ p }: { p: Pocket }) {
  const target = p.targetUsd ?? 0;
  return (
    <View style={styles.pocket}>
      <View style={styles.rowBetween}>
        <AppText>{p.name}</AppText>
        <AppText variant="caption" tone="muted">
          {target ? `${usd(p.balanceUsd)} de ${usd(target)}` : `${usd(p.balanceUsd)} · ${usd(p.monthlyUsd)}/mes`}
        </AppText>
      </View>
      {target ? (
        <View style={styles.progress}>
          <View style={[styles.progressFill, { width: `${Math.min(100, (p.balanceUsd / target) * 100)}%` }]} />
        </View>
      ) : null}
    </View>
  );
}

// ── Portfolio ────────────────────────────────────────────────────────────────

function Portfolio({ world: w, onAsset }: { world: World; onAsset: (s: string) => void }) {
  const sell = w.fx.usdArsSell;
  const pocketsUsd = w.pockets.filter((p) => p.status !== 'done').reduce((s, p) => s + p.balanceUsd, 0);
  const holdings = HOLDINGS.map((h) => ({ ...h, asset: marketById(h.assetId), value: h.amount * marketById(h.assetId).priceUsd }));
  const byClass = (c: AssetClass) => holdings.filter((h) => h.asset.cls === c).reduce((s, h) => s + h.value, 0);
  const groups = [
    { key: 'ars', label: 'Pesos', value: w.balances.ARS / sell, color: '#7FB2FF' },
    { key: 'usd', label: 'Dólar digital', value: w.balances.USD + pocketsUsd, color: colors.mint },
    { key: 'crypto', label: 'Cripto', value: byClass('crypto'), color: colors.amber },
    { key: 'stock', label: 'Acciones', value: byClass('stock'), color: colors.violet },
    { key: 'gold', label: 'Oro digital', value: byClass('gold'), color: '#E8C872' },
  ];
  const total = groups.reduce((s, g) => s + g.value, 0);
  const change = holdings.reduce((s, h) => s + (h.value * h.asset.change24h) / 100, 0);

  return (
    <View style={styles.stack}>
      <View style={styles.card}>
        <AppText variant="caption" tone="muted">
          Tu portfolio
        </AppText>
        <AppText variant="display">{usd(total, 2)}</AppText>
        <AppText variant="caption" tone={change >= 0 ? 'mint' : 'danger'}>
          {change >= 0 ? '+' : '−'}
          {usd(Math.abs(change), 2)} hoy · ≈ {ars(total * sell)}
        </AppText>
        <View style={styles.alloc} accessibilityLabel={groups.map((g) => `${g.label} ${formatNumber((g.value / total) * 100, 0)}%`).join(', ')}>
          {groups.map((g) => (g.value > 0 ? <View key={g.key} style={{ flex: g.value, backgroundColor: g.color }} /> : null))}
        </View>
        <View style={styles.allocLegend}>
          {groups.map((g) => (
            <View key={g.key} style={styles.legendItem}>
              <Dot color={g.color} />
              <AppText variant="caption" tone="muted">
                {g.label} {formatNumber((g.value / total) * 100, 0)}%
              </AppText>
            </View>
          ))}
        </View>
      </View>

      <AppText variant="bodyStrong">Pesos y dólar digital</AppText>
      <View style={styles.list}>
        <AssetRow badge="ARS" title="Pesos" subtitle={`Rinde ${w.fx.apyEstimated.ARS}% anual estimado`} value={ars(w.balances.ARS)} sub={usd(w.balances.ARS / sell, 2)} onPress={() => onAsset('Pesos')} />
        <AssetRow badge="USDT" title="Dólar digital" subtitle={`Libre ${usd(w.balances.USD, 2)} · apartados ${usd(pocketsUsd, 2)}`} value={usd(w.balances.USD + pocketsUsd, 2)} sub={`Rinde ${w.fx.apyEstimated.USD}% anual est.`} onPress={() => onAsset('Dólar digital')} />
      </View>

      {(['crypto', 'stock', 'gold'] as AssetClass[]).map((c) => {
        const list = holdings.filter((h) => h.asset.cls === c);
        if (!list.length) return null;
        return (
          <View key={c} style={styles.stack}>
            <AppText variant="bodyStrong">{CLASS_LABEL[c]}</AppText>
            <View style={styles.list}>
              {list.map((h) => (
                <AssetRow
                  key={h.assetId}
                  badge={h.asset.symbol}
                  title={h.asset.name}
                  subtitle={`${formatNumber(h.amount, h.amount < 1 ? 4 : 0)} ${h.asset.symbol}`}
                  value={usd(h.value, 2)}
                  sub={pct(h.asset.change24h)}
                  subTone={h.asset.change24h >= 0 ? 'mint' : 'danger'}
                  onPress={() => onAsset(h.asset.name)}
                />
              ))}
            </View>
          </View>
        );
      })}
      <AppText variant="caption" tone="dim">
        Precios de ejemplo. Las acciones se operan con un socio registrado en la CNV.
      </AppText>
    </View>
  );
}

// ── Mercado ──────────────────────────────────────────────────────────────────

type Filter = 'explorar' | 'stock' | 'stable' | 'crypto';
const FILTERS: { id: Filter; label: string }[] = [
  { id: 'explorar', label: 'Explorar' },
  { id: 'stock', label: 'Acciones' },
  { id: 'stable', label: 'Dólar digital' },
  { id: 'crypto', label: 'Cripto' },
];

function Mercado({ onAsset }: { onAsset: (s: string) => void }) {
  const [filter, setFilter] = useState<Filter>('explorar');
  const row = (a: MarketAsset) => <MarketRow key={a.id} a={a} onPress={() => onAsset(a.name)} />;
  const popular = [...MARKET].sort((a, b) => b.popularity - a.popularity).slice(0, 5);
  const trending = [...MARKET].filter((a) => a.cls !== 'stable').sort((a, b) => Math.abs(b.change24h) - Math.abs(a.change24h)).slice(0, 4);

  return (
    <View style={styles.stack}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        {FILTERS.map((f) => (
          <Pressable key={f.id} onPress={() => setFilter(f.id)} accessibilityRole="button" accessibilityState={{ selected: filter === f.id }} style={[styles.chip, filter === f.id && styles.chipOn]}>
            <AppText variant="caption" tone={filter === f.id ? 'inverse' : 'default'}>
              {f.label}
            </AppText>
          </Pressable>
        ))}
      </ScrollView>

      {filter === 'explorar' ? (
        <>
          <AppText variant="bodyStrong">Las más elegidas</AppText>
          <View style={styles.list}>{popular.map(row)}</View>

          <AppText variant="bodyStrong">Tendencias de hoy</AppText>
          <View style={styles.list}>{trending.map(row)}</View>

          <AppText variant="bodyStrong">Ideas para invertir</AppText>
          <Carousel
            accessibilityLabel="Ideas para invertir"
            count={IDEAS.length}
            renderItem={(i, _w, guard) => (
              <Pressable onPress={guard(() => onAsset(IDEAS[i].title))} accessibilityRole="button" style={styles.idea}>
                <View style={styles.ideaTag}>
                  <AppText variant="caption" tone="mint">
                    {IDEAS[i].tag}
                  </AppText>
                </View>
                <AppText variant="bodyStrong">{IDEAS[i].title}</AppText>
                <AppText variant="caption" tone="muted">
                  {IDEAS[i].text}
                </AppText>
              </Pressable>
            )}
          />
        </>
      ) : (
        <View style={styles.list}>{MARKET.filter((a) => a.cls === filter || (filter === 'crypto' && a.cls === 'gold')).map(row)}</View>
      )}
      <AppText variant="caption" tone="dim">
        Información general, no son recomendaciones. Precios de ejemplo. Las acciones (CEDEARs) se operan con un socio registrado en la CNV.
      </AppText>
    </View>
  );
}

function MarketRow({ a, onPress }: { a: MarketAsset; onPress: () => void }) {
  const up = a.change24h >= 0;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${a.name}, ${usd(a.priceUsd, 2)}, ${a.apy ? `rinde ${a.apy}% anual estimado` : `${pct(a.change24h)} hoy`}`} style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <View style={styles.badge}>
        <AppText variant="caption" style={styles.badgeText} numberOfLines={1} adjustsFontSizeToFit>
          {a.symbol}
        </AppText>
      </View>
      <View style={styles.flex}>
        <AppText variant="bodyStrong">{a.name}</AppText>
        <AppText variant="caption" tone="muted">
          {CLASS_LABEL[a.cls]}
        </AppText>
      </View>
      {a.cls !== 'stable' ? <Spark data={a.spark} up={up} /> : null}
      <View style={styles.right}>
        <AppText variant="bodyStrong">{usd(a.priceUsd, a.priceUsd < 100 ? 2 : 0)}</AppText>
        <AppText variant="caption" tone={a.apy ? 'mint' : up ? 'mint' : 'danger'}>
          {a.apy ? `${formatNumber(a.apy, 1)}% anual` : pct(a.change24h)}
        </AppText>
      </View>
    </Pressable>
  );
}

function AssetRow({ badge, title, subtitle, value, sub, subTone = 'muted', onPress }: { badge: string; title: string; subtitle: string; value: string; sub: string; subTone?: 'muted' | 'mint' | 'danger'; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${title}, ${value}`} style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <View style={styles.badge}>
        <AppText variant="caption" style={styles.badgeText} numberOfLines={1} adjustsFontSizeToFit>
          {badge}
        </AppText>
      </View>
      <View style={styles.flex}>
        <AppText variant="bodyStrong">{title}</AppText>
        <AppText variant="caption" tone="muted" numberOfLines={1}>
          {subtitle}
        </AppText>
      </View>
      <View style={styles.right}>
        <AppText variant="bodyStrong">{value}</AppText>
        <AppText variant="caption" tone={subTone}>
          {sub}
        </AppText>
      </View>
    </Pressable>
  );
}

function Spark({ data, up }: { data: number[]; up: boolean }) {
  const W = 56;
  const H = 24;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const points = data.map((v, i) => `${((i / (data.length - 1)) * W).toFixed(1)},${(H - ((v - min) / Math.max(1e-9, max - min)) * H).toFixed(1)}`).join(' ');
  return (
    <Svg width={W} height={H}>
      <Polyline points={points} fill="none" stroke={up ? colors.mint : colors.danger} strokeWidth={1.6} strokeLinejoin="round" strokeLinecap="round" />
    </Svg>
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

const Dot = ({ color }: { color: string }) => <View style={[styles.dot, { backgroundColor: color }]} />;

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1, minWidth: 0 },
  header: { gap: spacing.md, paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.md },
  tabs: { flexDirection: 'row', padding: 4, borderRadius: radius.pill, backgroundColor: colors.surface },
  tab: { flex: 1, alignItems: 'center', paddingVertical: spacing.xs, borderRadius: radius.pill },
  tabOn: { backgroundColor: colors.surfacePressed },
  content: { paddingHorizontal: spacing.lg, paddingBottom: sizes.nav + sizes.qr },
  stack: { gap: spacing.md },
  card: { gap: spacing.sm, padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.surface },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  tile: { flexBasis: '47%', flexGrow: 1, gap: spacing.xxs, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.surface },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  legend: { flexDirection: 'row', alignItems: 'center', gap: spacing.xxs },
  chart: { flexDirection: 'row', height: 120, gap: spacing.xs, alignItems: 'flex-end' },
  chartCol: { flex: 1, alignItems: 'center', gap: spacing.xxs, height: '100%' },
  bars: { flex: 1, flexDirection: 'row', alignItems: 'flex-end', gap: 2, alignSelf: 'stretch' },
  bar: { flex: 1, borderTopLeftRadius: 3, borderTopRightRadius: 3, minHeight: 2 },
  pocket: { gap: spacing.xxs },
  progress: { height: 6, borderRadius: radius.pill, backgroundColor: colors.surfacePressed, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: radius.pill, backgroundColor: colors.mint },
  alloc: { flexDirection: 'row', height: 10, borderRadius: radius.pill, overflow: 'hidden', gap: 2, marginTop: spacing.xs },
  allocLegend: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: spacing.xxs },
  dot: { width: 8, height: 8, borderRadius: 4 },
  list: { gap: spacing.xs },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.surface },
  pressed: { backgroundColor: colors.surfacePressed },
  badge: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceRaised, paddingHorizontal: 3 },
  badgeText: { color: colors.text, fontSize: 11 },
  right: { alignItems: 'flex-end' },
  chips: { gap: spacing.xs },
  chip: { paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: radius.pill, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.borderStrong },
  chipOn: { backgroundColor: colors.mint, borderColor: colors.mint },
  idea: { gap: spacing.xs, height: 150, padding: spacing.md, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  ideaTag: { alignSelf: 'flex-start', paddingHorizontal: spacing.sm, paddingVertical: 2, borderRadius: radius.pill, backgroundColor: colors.mintSoft },
  nav: { position: 'absolute', left: 0, right: 0, bottom: 0 },
});
