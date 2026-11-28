import { LinearGradient } from 'expo-linear-gradient';
import { useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, type ViewInstance } from 'react-native';
import Svg, { Polyline } from 'react-native-svg';

import { Beli } from '@/components/brand/Beli';
import { ChevronRightIcon } from '@/components/brand/Icons';
import { Illustration, type IllustrationName } from '@/components/brand/Illustration';
import { AssetLogo, BlobPattern, CategoryArt, type CategoryArtKind } from '@/components/finanzas/Art';
import { AppText } from '@/components/ui/AppText';
import { Carousel } from '@/components/ui/Carousel';
import { CLASS_LABEL, COMMUNITY, CROWD, holdingsWith, MARKET, marketById, type AssetClass, type MarketAsset } from '@/data/market';
import { formatNumber } from '@/lib/format';
import { useBeli } from '@/state/beli';
import { colors, noFocusRing, radius, spacing, type BeliColor } from '@/theme/tokens';

const usd = (n: number, d = 0) => `USD ${formatNumber(n, d)}`;
const pct = (n: number) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${formatNumber(Math.abs(n), 1)}%`;
const VIOLET_TEXT = '#B49BFF';

type Holding = { assetId: string; amount: number; asset: MarketAsset; value: number };
type Verdict = 'seguir' | 'sumar' | 'mantener';
const VERDICT: Record<Verdict, { label: string; tone: 'mint' | 'violet' | 'amber' }> = {
  seguir: { label: 'Seguí comprando', tone: 'mint' },
  sumar: { label: 'Te conviene sumar', tone: 'violet' },
  mantener: { label: 'Mantené, no sumes', tone: 'amber' },
};
type Pick = { id: string; asset: MarketAsset; verdict: Verdict; title: string; why: string; ask: string };

/**
 * Qué le conviene a la persona seguir comprando, sumar o frenar, a partir de lo que ya tiene.
 * Reglas simples y explicables (SIMULADO): compra fija mensual de lo que ya acumula, diversificar si una clase
 * pesa más del 40%, y no seguir sumando a una acción que ya es más del 15%.
 */
function buildPicks(holdings: Holding[], total: number, monthlyUsd: number): Pick[] {
  const share = (cls: AssetClass) => holdings.filter((h) => h.asset.cls === cls).reduce((s, h) => s + h.value, 0) / Math.max(1, total);
  const picks: Pick[] = [];
  const btc = holdings.find((h) => h.assetId === 'btc');
  if (btc) {
    picks.push({
      id: 'p_btc',
      asset: btc.asset,
      verdict: 'seguir',
      title: `Bitcoin, USD ${formatNumber(monthlyUsd, 0)} por mes`,
      why: `Ya tenés ${usd(btc.value)}. Comprar un monto fijo cada mes suaviza las subas y bajas, y entra en tu plan sin tocar el colchón.`,
      ask: `¿Me armás una compra de Bitcoin de USD ${formatNumber(monthlyUsd, 0)} por mes?`,
    });
  }
  const crypto = share('crypto');
  if (crypto > 0.4 && !holdings.some((h) => h.assetId === 'spy')) {
    picks.push({
      id: 'p_spy',
      asset: marketById('spy'),
      verdict: 'sumar',
      title: 'S&P 500 para equilibrar',
      why: `El ${formatNumber(crypto * 100, 0)}% de lo que invertiste está en cripto. El S&P 500 reparte tu plata entre 500 empresas y baja el riesgo.`,
      ask: '¿Conviene sumar S&P 500 para equilibrar lo que tengo en cripto?',
    });
  }
  const top = [...holdings].filter((h) => h.asset.cls === 'stock').sort((a, b) => b.value - a.value)[0];
  if (top && top.value / total > 0.15) {
    picks.push({
      id: 'p_hold',
      asset: top.asset,
      verdict: 'mantener',
      title: `${top.asset.name}: ya tenés bastante`,
      why: `Es el ${formatNumber((top.value / total) * 100, 0)}% de tus inversiones. Sumar más te concentra en una sola empresa.`,
      ask: `¿Por qué no me conviene seguir comprando ${top.asset.name}?`,
    });
  }
  return picks;
}

type Filter = 'todo' | 'tuyo' | AssetClass;
const FILTERS: { id: Filter; label: string }[] = [
  { id: 'todo', label: 'Todo' },
  { id: 'tuyo', label: 'Lo que tenés' },
  { id: 'stock', label: 'Acciones' },
  { id: 'stable', label: 'Dólar digital' },
  { id: 'crypto', label: 'Cripto' },
  { id: 'gold', label: 'Oro' },
];

/** Escenario de las ilustraciones de belo: azul noche que se va a violeta. */
const BELO_STAGE: [string, string] = ['#0A0628', '#4B1FD8'];

/**
 * `size`: alto del dibujo. Acciones y Cripto llenan su caja (sin aire alrededor), así que van más chicos
 * para que las cuatro pesen parecido.
 */
const CATEGORIES: { kind: CategoryArtKind; label: string; illustration?: IllustrationName; size: number }[] = [
  { kind: 'stock', label: 'Acciones', size: 100 },
  { kind: 'stable', label: 'Dólar digital', illustration: 'celular-dolar', size: 150 },
  { kind: 'crypto', label: 'Cripto', illustration: 'cupula-cripto', size: 106 },
  { kind: 'gold', label: 'Oro digital', size: 130 },
];

type MercadoProps = {
  beliColor: BeliColor;
  onAsset: (name: string) => void;
  onAskBeli: (question: string) => void;
  /** Lleva el scroll de la pantalla hasta esa altura (dentro de Mercado). */
  onScrollTo: (y: number) => void;
};

/**
 * Mercado: explorar para decidir qué comprar e invertir, sin perder de vista lo tuyo.
 * Bandas de color con distinta jerarquía: lo que te conviene (Beli), lo más elegido, tendencias,
 * lo que hacen otros, categorías ilustradas y todos los activos.
 */
export function Mercado({ beliColor, onAsset, onAskBeli, onScrollTo }: MercadoProps) {
  const [filter, setFilter] = useState<Filter>('todo');
  const [trend, setTrend] = useState<'up' | 'down'>('up');
  const rootRef = useRef<ViewInstance>(null);
  const listRef = useRef<ViewInstance>(null);

  const { world } = useBeli();
  const rules = world?.investRules ?? [];
  const holdings: Holding[] = holdingsWith(world?.holdings).map((h) => ({ ...h, asset: marketById(h.assetId), value: h.amount * marketById(h.assetId).priceUsd }));
  const held = new Map(holdings.map((h) => [h.assetId, h.value]));
  const total = holdings.reduce((s, h) => s + h.value, 0);
  const change = holdings.reduce((s, h) => s + (h.value * h.asset.change24h) / 100, 0);
  const picks = buildPicks(holdings, total, 30);

  const popular = [...MARKET].sort((a, b) => b.popularity - a.popularity).slice(0, 4);
  const risky = MARKET.filter((a) => a.cls !== 'stable');
  const trending = [...risky].sort((a, b) => (trend === 'up' ? b.change24h - a.change24h : a.change24h - b.change24h)).filter((a) => (trend === 'up' ? a.change24h > 0 : a.change24h < 0)).slice(0, 4);
  const mostBought = [...MARKET].sort((a, b) => CROWD[b.id].buyPct - CROWD[a.id].buyPct).slice(0, 3);
  const alsoChosen = ['spy', 'nvda', 'sol'].map(marketById);
  const list = MARKET.filter((a) => (filter === 'todo' ? true : filter === 'tuyo' ? held.has(a.id) : a.cls === filter));

  const goCategory = (kind: CategoryArtKind) => {
    setFilter(kind);
    // Se mide al tocar: en la web onLayout no avisa cuando algo de arriba cambia de alto.
    const root = rootRef.current;
    if (root) listRef.current?.measureLayout(root, (_x: number, y: number) => onScrollTo(y));
  };

  return (
    <View ref={rootRef} style={styles.stack}>
      {/* Lo tuyo, chico: para decidir sin ir y volver. */}
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <View>
            <AppText variant="caption" tone="muted">
              Tus inversiones
            </AppText>
            <AppText variant="bodyStrong" style={styles.total}>
              {usd(total, 2)}
            </AppText>
          </View>
          <AppText variant="caption" tone={change >= 0 ? 'mint' : 'danger'}>
            {change >= 0 ? '+' : '−'}
            {usd(Math.abs(change), 2)} hoy
          </AppText>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hList}>
          {holdings.map((h) => (
            <Pressable key={h.assetId} onPress={() => onAsset(h.asset.name)} accessibilityRole="button" accessibilityLabel={`${h.asset.name}, ${usd(h.value, 2)}, ${pct(h.asset.change24h)} hoy`} style={styles.holding}>
              <AssetLogo id={h.assetId} size={28} />
              <View>
                <AppText variant="caption">{usd(h.value)}</AppText>
                <AppText variant="caption" tone={h.asset.change24h >= 0 ? 'mint' : 'danger'}>
                  {pct(h.asset.change24h)}
                </AppText>
              </View>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      {/* Banda violeta: lo que te conviene, el foco. */}
      <View style={styles.band}>
        <LinearGradient colors={['#6E3CFF', '#4320D6']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
        <BlobPattern />
        <View style={styles.bandHead}>
          <Beli size={40} color={beliColor} />
          <View style={styles.flex}>
            <AppText variant="title">Lo que te conviene</AppText>
            <AppText style={styles.onBand}>Beli lo piensa con lo que tenés y con tu plan.</AppText>
          </View>
        </View>
        <View style={styles.bandBody}>
          <Carousel
            accessibilityLabel="Lo que te conviene comprar o invertir"
            count={picks.length}
            itemRatio={0.86}
            renderItem={(i, _w, guard) => {
              const p = picks[i];
              return (
                <View style={styles.pick}>
                  <View style={styles.rowBetween}>
                    <View style={[styles.tag, styles[`tag_${VERDICT[p.verdict].tone}`]]}>
                      <AppText variant="caption" tone={VERDICT[p.verdict].tone}>
                        {VERDICT[p.verdict].label}
                      </AppText>
                    </View>
                    <AssetLogo id={p.asset.id} size={36} />
                  </View>
                  <AppText variant="bodyStrong">{p.title}</AppText>
                  <AppText variant="caption" tone="muted" style={styles.flex}>
                    {p.why}
                  </AppText>
                  <AppText variant="caption" tone="dim">
                    {CROWD[p.asset.id].similarPct}% de los perfiles como el tuyo lo tiene · {p.asset.symbol} {pct(p.asset.change24h)} hoy
                  </AppText>
                  {rules.some((r) => r.assetId === p.asset.id && r.status === 'active') ? (
                    <AppText variant="caption" tone="mint">
                      Ya lo comprás todos los meses con Beli · USD {formatNumber(rules.find((r) => r.assetId === p.asset.id)!.amountUsd, 0)} por mes
                    </AppText>
                  ) : (
                    <Pressable onPress={guard(() => onAskBeli(p.ask))} accessibilityRole="button" style={styles.pickAction}>
                      <AppText variant="caption" tone="violet">
                        {p.verdict === 'mantener' ? 'Preguntale a Beli por qué' : 'Que Beli lo arme'}
                      </AppText>
                      <ChevronRightIcon size={16} color={VIOLET_TEXT} />
                    </Pressable>
                  )}
                </View>
              );
            }}
          />
        </View>
        <AppText variant="caption" align="center" style={styles.bandFoot}>
          Información para decidir, no es asesoramiento. Beli no compra nada sin tu OK. Los % de perfiles parecidos son de ejemplo.
        </AppText>
      </View>

      {/* Lo más elegido. */}
      <View style={styles.card}>
        <AppText variant="bodyStrong">Lo más elegido hoy</AppText>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hList}>
          {popular.map((a) => (
            <Pressable key={a.id} onPress={() => onAsset(a.name)} accessibilityRole="button" accessibilityLabel={`${a.name}, ${pct(a.change24h)} hoy`} style={styles.tile}>
              <AssetLogo id={a.id} size={52} />
              <AppText variant="bodyStrong">{a.symbol}</AppText>
              <AppText variant="caption" tone={a.cls === 'stable' ? 'mint' : a.change24h >= 0 ? 'mint' : 'danger'}>
                {a.apy ? `${formatNumber(a.apy, 1)}% anual` : pct(a.change24h)}
              </AppText>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      {/* Tendencias. */}
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <AppText variant="bodyStrong">Tendencias</AppText>
          <AppText variant="caption" tone="muted">
            Últimas 24 horas
          </AppText>
        </View>
        <View style={styles.segment} accessibilityRole="tablist">
          {(['up', 'down'] as const).map((k) => (
            <Pressable key={k} onPress={() => setTrend(k)} accessibilityRole="tab" accessibilityState={{ selected: trend === k }} style={[styles.segmentItem, trend === k && styles.segmentOn]}>
              <AppText variant="caption" tone={trend === k ? 'inverse' : 'muted'}>
                {k === 'up' ? 'Más subieron' : 'Más bajaron'}
              </AppText>
            </Pressable>
          ))}
        </View>
        {trending.map((a) => (
          <MarketRow key={a.id} a={a} heldUsd={held.get(a.id)} onPress={() => onAsset(a.name)} flat />
        ))}
      </View>

      {/* Banda menta: lo que hacen otros. */}
      <View style={[styles.band, styles.bandMint]}>
        <LinearGradient colors={['#2BF5B4', '#13B98A']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
        <BlobPattern color="rgba(255,255,255,0.16)" />
        <View style={styles.bandHeadPlain}>
          <AppText variant="title" tone="inverse">
            Lo que hacen otros
          </AppText>
          <AppText tone="inverse">Freelancers que cobran en dólares, como vos.</AppText>
          <AppText variant="caption" tone="inverse" style={styles.example}>
            Datos de ejemplo: belo los podría calcular con datos agregados y anónimos de sus usuarios.
          </AppText>
        </View>
        <View style={styles.bandBody}>
          <Carousel
            accessibilityLabel="Lo que hacen otros usuarios de belo"
            count={COMMUNITY.length}
            itemRatio={0.78}
            renderItem={(i) => (
              <View style={styles.community}>
                <AppText variant="title" tone="mint">
                  {COMMUNITY[i].stat}
                </AppText>
                <AppText variant="caption" tone="muted">
                  {COMMUNITY[i].text}
                </AppText>
              </View>
            )}
          />
        </View>
        <View style={styles.crowdCard}>
          <AppText variant="caption" tone="muted">
            Lo más comprado hoy en belo
          </AppText>
          {mostBought.map((a) => (
            <View key={a.id} style={styles.crowdRow} accessibilityLabel={`${a.name}: ${CROWD[a.id].buyPct}% compra, ${100 - CROWD[a.id].buyPct}% vende`}>
              <AssetLogo id={a.id} size={28} />
              <View style={styles.flex}>
                <View style={styles.rowBetween}>
                  <AppText variant="caption">
                    {a.name}
                    {held.has(a.id) ? ' · lo tenés' : ''}
                  </AppText>
                  <AppText variant="caption" tone="mint">
                    {CROWD[a.id].buyPct}% compra
                  </AppText>
                </View>
                <View style={styles.crowdBar}>
                  <View style={[styles.crowdBuy, { flex: CROWD[a.id].buyPct }]} />
                  <View style={[styles.crowdSell, { flex: 100 - CROWD[a.id].buyPct }]} />
                </View>
              </View>
            </View>
          ))}
        </View>
      </View>

      {/* Quienes tienen lo mismo que vos. */}
      <View style={styles.card}>
        <AppText variant="bodyStrong">Quienes tienen Bitcoin, como vos</AppText>
        <AppText variant="caption" tone="muted">
          También eligieron estas para no tener todo en cripto.
        </AppText>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hList}>
          {alsoChosen.map((a) => (
            <Pressable key={a.id} onPress={() => onAsset(a.name)} accessibilityRole="button" accessibilityLabel={a.name} style={[styles.tile, styles.tileWide]}>
              <AssetLogo id={a.id} size={44} />
              <AppText variant="bodyStrong">{a.name}</AppText>
              <AppText variant="caption" tone="muted">
                {CROWD[a.id].similarPct}% lo tiene
              </AppText>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      {/* Categorías ilustradas. */}
      <AppText variant="bodyStrong">Explorá por categoría</AppText>
      <View style={styles.grid}>
        {CATEGORIES.map((c) => (
          <Pressable key={c.kind} onPress={() => goCategory(c.kind)} accessibilityRole="button" accessibilityLabel={`Ver ${c.label}`} style={styles.category}>
            {/* El fondo se recorta a la tarjeta; la ilustración no: asoma por arriba. */}
            <View style={styles.categoryBg}>
              <LinearGradient colors={BELO_STAGE} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
              <BlobPattern color="rgba(43,245,180,0.06)" />
            </View>
            <View style={styles.categoryArt}>{c.illustration ? <Illustration name={c.illustration} width={c.size * 1.12} height={c.size} /> : <CategoryArt kind={c.kind} size={c.size} />}</View>
            <AppText variant="bodyStrong">{c.label}</AppText>
          </Pressable>
        ))}
      </View>

      {/* Todos los activos. */}
      <View ref={listRef} style={styles.stack}>
        <AppText variant="bodyStrong">Todos los activos</AppText>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hList}>
          {FILTERS.map((f) => (
            <Pressable key={f.id} onPress={() => setFilter(f.id)} accessibilityRole="button" accessibilityState={{ selected: filter === f.id }} style={[styles.chip, filter === f.id && styles.chipOn]}>
              <AppText variant="caption" tone={filter === f.id ? 'inverse' : 'default'}>
                {f.label}
              </AppText>
            </Pressable>
          ))}
        </ScrollView>
        <View style={styles.list}>
          {list.map((a) => (
            <MarketRow key={a.id} a={a} heldUsd={held.get(a.id)} onPress={() => onAsset(a.name)} />
          ))}
        </View>
      </View>

      <AppText variant="caption" tone="dim">
        Información para decidir, no es asesoramiento financiero. Precios y datos de la comunidad de ejemplo. Las acciones (CEDEARs) se operan con un socio registrado en la CNV.
      </AppText>
    </View>
  );
}

function MarketRow({ a, heldUsd, onPress, flat = false }: { a: MarketAsset; heldUsd?: number; onPress: () => void; flat?: boolean }) {
  const up = a.change24h >= 0;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${a.name}, ${usd(a.priceUsd, 2)}, ${a.apy ? `rinde ${a.apy}% anual estimado` : `${pct(a.change24h)} hoy`}`} style={({ pressed }) => [styles.row, flat && styles.rowFlat, pressed && styles.pressed]}>
      <AssetLogo id={a.id} />
      <View style={styles.flex}>
        <AppText variant="bodyStrong" numberOfLines={1}>
          {a.name}
        </AppText>
        <AppText variant="caption" tone={heldUsd ? 'violet' : 'muted'}>
          {heldUsd ? `Tenés ${usd(heldUsd)}` : CLASS_LABEL[a.cls]}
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

function Spark({ data, up }: { data: number[]; up: boolean }) {
  const W = 48;
  const H = 22;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const points = data.map((v, i) => `${((i / (data.length - 1)) * W).toFixed(1)},${(H - ((v - min) / Math.max(1e-9, max - min)) * H).toFixed(1)}`).join(' ');
  return (
    <Svg width={W} height={H}>
      <Polyline points={points} fill="none" stroke={up ? colors.mint : colors.danger} strokeWidth={1.6} strokeLinejoin="round" strokeLinecap="round" />
    </Svg>
  );
}

const styles = StyleSheet.create({
  example: { opacity: 0.75 },
  flex: { flex: 1, minWidth: 0 },
  stack: { gap: spacing.md },
  card: { gap: spacing.sm, padding: spacing.md, borderRadius: radius.lg, backgroundColor: colors.surface },
  total: { fontSize: 20, lineHeight: 26 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  hList: { gap: spacing.xs },
  holding: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: radius.md, backgroundColor: colors.surfaceRaised },
  // Bandas de color a todo el ancho (salen del margen de la pantalla).
  band: { marginHorizontal: -spacing.lg, paddingVertical: spacing.lg, gap: spacing.md, overflow: 'hidden' },
  bandMint: { marginTop: spacing.xs },
  bandHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.lg },
  bandHeadPlain: { gap: spacing.xxs, paddingHorizontal: spacing.lg },
  bandBody: { paddingLeft: spacing.lg },
  bandFoot: { color: 'rgba(255,255,255,0.75)', paddingHorizontal: spacing.lg },
  onBand: { color: 'rgba(255,255,255,0.85)' },
  pick: { gap: spacing.xs, height: 248, padding: spacing.md, borderRadius: radius.lg, backgroundColor: 'rgba(5,5,7,0.78)' },
  tag: { alignSelf: 'flex-start', paddingHorizontal: spacing.sm, paddingVertical: 2, borderRadius: radius.pill },
  tag_mint: { backgroundColor: colors.mintSoft },
  tag_violet: { backgroundColor: 'rgba(123,77,255,0.22)' },
  tag_amber: { backgroundColor: 'rgba(255,193,94,0.14)' },
  pickAction: { flexDirection: 'row', alignItems: 'center', gap: 2, alignSelf: 'flex-start', ...noFocusRing },
  tile: { alignItems: 'center', gap: spacing.xxs, width: 96, paddingVertical: spacing.md, borderRadius: radius.lg, backgroundColor: colors.surfaceRaised },
  tileWide: { width: 128, paddingHorizontal: spacing.xs },
  segment: { flexDirection: 'row', padding: 4, borderRadius: radius.pill, backgroundColor: colors.surfaceRaised },
  segmentItem: { flex: 1, alignItems: 'center', paddingVertical: spacing.xs, borderRadius: radius.pill },
  segmentOn: { backgroundColor: colors.mint },
  community: { gap: spacing.xs, height: 128, padding: spacing.md, borderRadius: radius.lg, backgroundColor: 'rgba(3,20,14,0.86)' },
  crowdCard: { gap: spacing.sm, marginHorizontal: spacing.lg, padding: spacing.md, borderRadius: radius.lg, backgroundColor: 'rgba(3,20,14,0.86)' },
  crowdRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  crowdBar: { flexDirection: 'row', height: 6, gap: 2, marginTop: spacing.xxs, borderRadius: radius.pill, overflow: 'hidden' },
  crowdBuy: { backgroundColor: colors.mint },
  crowdSell: { backgroundColor: colors.surfacePressed },
  // Más aire entre filas: las ilustraciones asoman por arriba de cada tarjeta.
  grid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing.sm, rowGap: spacing.xl, paddingTop: spacing.lg },
  category: { flexBasis: '47%', flexGrow: 1, height: 176, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: spacing.md },
  categoryBg: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(43,245,180,0.35)' },
  categoryArt: { position: 'absolute', top: -36, left: 0, right: 0, height: 160, alignItems: 'center', justifyContent: 'center' },
  list: { gap: spacing.xs },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.surface },
  rowFlat: { paddingHorizontal: 0, backgroundColor: colors.transparent },
  pressed: { backgroundColor: colors.surfacePressed },
  right: { alignItems: 'flex-end' },
  chip: { paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: radius.pill, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.borderStrong },
  chipOn: { backgroundColor: colors.mint, borderColor: colors.mint },
});
