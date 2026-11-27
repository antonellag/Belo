import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Polyline } from 'react-native-svg';

import { Beli } from '@/components/brand/Beli';
import { ChevronRightIcon } from '@/components/brand/Icons';
import { BottomNav } from '@/components/home/BottomNav';
import { AppText } from '@/components/ui/AppText';
import { Carousel } from '@/components/ui/Carousel';
import { useToast } from '@/components/ui/Toast';
import { CLASS_LABEL, COMMUNITY, CROWD, HOLDINGS, MARKET, marketById, type AssetClass, type MarketAsset } from '@/data/market';
import { formatNumber } from '@/lib/format';
import { beli, ensureWorld, useBeli } from '@/state/beli';
import { colors, noFocusRing, radius, sizes, spacing, type BeliColor } from '@/theme/tokens';

const usd = (n: number, d = 0) => `USD ${formatNumber(n, d)}`;
const pct = (n: number) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${formatNumber(Math.abs(n), 1)}%`;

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
 * Reglas simples y explicables (SIMULADO): compra periódica de lo que ya acumula, diversificar si una clase
 * pesa demasiado, y no seguir sumando a lo que ya la concentra.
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

/**
 * Finanzas: explorar el mercado para decidir sin perder de vista lo tuyo.
 * Arriba un resumen chico de lo que tenés; el foco es qué te conviene seguir comprando o sumar (Beli),
 * lo que hacen otros usuarios y las oportunidades del día. El detalle de tu plata vive en Tu cuenta.
 */
export default function Finanzas() {
  const router = useRouter();
  const toast = useToast(sizes.nav + spacing.lg);
  const { world } = useBeli();
  const [filter, setFilter] = useState<Filter>('todo');
  const soon = (what: string) => toast.show(`${what} llega en el próximo paso del prototipo.`);

  useEffect(() => {
    ensureWorld().catch(() => toast.show('No me pude conectar. Revisá que el backend esté prendido.'));
  }, [toast]);

  const holdings: Holding[] = HOLDINGS.map((h) => ({ ...h, asset: marketById(h.assetId), value: h.amount * marketById(h.assetId).priceUsd }));
  const held = new Map(holdings.map((h) => [h.assetId, h.value]));
  const total = holdings.reduce((s, h) => s + h.value, 0);
  const change = holdings.reduce((s, h) => s + (h.value * h.asset.change24h) / 100, 0);
  const picks = buildPicks(holdings, total, 30);

  const askBeli = (q: string) => {
    beli.chat(q).catch(() => toast.show('Beli no está disponible ahora.'));
    router.push('/beli');
  };

  const movers = [...MARKET].filter((a) => a.cls !== 'stable').sort((a, b) => Math.abs(b.change24h) - Math.abs(a.change24h)).slice(0, 4);
  const mostBought = [...MARKET].sort((a, b) => CROWD[b.id].buyPct - CROWD[a.id].buyPct).slice(0, 4);
  const list = MARKET.filter((a) => (filter === 'todo' ? true : filter === 'tuyo' ? held.has(a.id) : a.cls === filter || (filter === 'crypto' && a.cls === 'gold')));
  const row = (a: MarketAsset) => <MarketRow key={a.id} a={a} heldUsd={held.get(a.id)} onPress={() => soon(a.name)} />;

  return (
    <View style={styles.root}>
      <SafeAreaView edges={['top']} style={styles.flex}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.headerText}>
            <AppText variant="title">Finanzas</AppText>
            <AppText tone="muted">Qué te conviene comprar e invertir, mirando lo que ya tenés.</AppText>
          </View>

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
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
              {holdings.map((h) => (
                <Pressable key={h.assetId} onPress={() => soon(h.asset.name)} accessibilityRole="button" accessibilityLabel={`${h.asset.name}, ${usd(h.value, 2)}, ${pct(h.asset.change24h)} hoy`} style={styles.holding}>
                  <AppText variant="caption">{h.asset.symbol}</AppText>
                  <AppText variant="caption" tone="muted">
                    {usd(h.value)}
                  </AppText>
                  <AppText variant="caption" tone={h.asset.change24h >= 0 ? 'mint' : 'danger'}>
                    {pct(h.asset.change24h)}
                  </AppText>
                </Pressable>
              ))}
            </ScrollView>
          </View>

          {/* El foco: qué te conviene. */}
          <View style={styles.sectionHead}>
            <Beli size={28} color={(world?.profile.beliColor ?? 'violeta') as BeliColor} />
            <View style={styles.flex}>
              <AppText variant="bodyStrong">Lo que te conviene</AppText>
              <AppText variant="caption" tone="muted">
                Beli lo piensa con lo que tenés y con tu plan
              </AppText>
            </View>
          </View>
          <View style={styles.list}>
            {picks.map((p) => (
              <View key={p.id} style={styles.pick}>
                <View style={styles.rowBetween}>
                  <View style={[styles.tag, styles[`tag_${VERDICT[p.verdict].tone}`]]}>
                    <AppText variant="caption" tone={VERDICT[p.verdict].tone}>
                      {VERDICT[p.verdict].label}
                    </AppText>
                  </View>
                  <AppText variant="caption" tone={p.asset.change24h >= 0 ? 'mint' : 'danger'}>
                    {p.asset.symbol} {pct(p.asset.change24h)}
                  </AppText>
                </View>
                <AppText variant="bodyStrong">{p.title}</AppText>
                <AppText variant="caption" tone="muted">
                  {p.why}
                </AppText>
                <View style={styles.crowdLine}>
                  <AppText variant="caption" tone="dim">
                    {CROWD[p.asset.id].similarPct}% de los perfiles como el tuyo lo tiene
                  </AppText>
                </View>
                <Pressable onPress={() => askBeli(p.ask)} accessibilityRole="button" style={styles.pickAction}>
                  <AppText variant="caption" tone="violet">
                    {p.verdict === 'mantener' ? 'Preguntale a Beli por qué' : 'Que Beli lo arme'}
                  </AppText>
                  <ChevronRightIcon size={16} color="#B49BFF" />
                </Pressable>
              </View>
            ))}
          </View>

          {/* Lo que hacen otros. */}
          <AppText variant="bodyStrong">Lo que hacen otros</AppText>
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
          <View style={styles.card}>
            <AppText variant="caption" tone="muted">
              Lo más comprado hoy en belo
            </AppText>
            {mostBought.map((a) => (
              <View key={a.id} style={styles.crowdRow} accessibilityLabel={`${a.name}: ${CROWD[a.id].buyPct}% compra, ${100 - CROWD[a.id].buyPct}% vende`}>
                <View style={styles.rowBetween}>
                  <AppText variant="caption">
                    {a.name}
                    {held.has(a.id) ? ' · lo tenés' : ''}
                  </AppText>
                  <AppText variant="caption" tone="muted">
                    {CROWD[a.id].buyPct}% compra
                  </AppText>
                </View>
                <View style={styles.crowdBar}>
                  <View style={[styles.crowdBuy, { flex: CROWD[a.id].buyPct }]} />
                  <View style={[styles.crowdSell, { flex: 100 - CROWD[a.id].buyPct }]} />
                </View>
              </View>
            ))}
          </View>

          {/* Oportunidades del día. */}
          <AppText variant="bodyStrong">Se están moviendo hoy</AppText>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            {movers.map((a) => (
              <Pressable key={a.id} onPress={() => soon(a.name)} accessibilityRole="button" accessibilityLabel={`${a.name}, ${pct(a.change24h)} hoy`} style={styles.mover}>
                <View style={styles.rowBetween}>
                  <AppText variant="bodyStrong">{a.symbol}</AppText>
                  {held.has(a.id) ? (
                    <AppText variant="caption" tone="violet">
                      Lo tenés
                    </AppText>
                  ) : null}
                </View>
                <Spark data={a.spark} up={a.change24h >= 0} width={120} height={36} />
                <AppText variant="caption" tone={a.change24h >= 0 ? 'mint' : 'danger'}>
                  {pct(a.change24h)} hoy
                </AppText>
              </Pressable>
            ))}
          </ScrollView>

          {/* Mercado completo. */}
          <AppText variant="bodyStrong">Mercado</AppText>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            {FILTERS.map((f) => (
              <Pressable key={f.id} onPress={() => setFilter(f.id)} accessibilityRole="button" accessibilityState={{ selected: filter === f.id }} style={[styles.chip, filter === f.id && styles.chipOn]}>
                <AppText variant="caption" tone={filter === f.id ? 'inverse' : 'default'}>
                  {f.label}
                </AppText>
              </Pressable>
            ))}
          </ScrollView>
          <View style={styles.list}>{list.map(row)}</View>

          <AppText variant="caption" tone="dim">
            Información para decidir, no es asesoramiento financiero. Beli no compra nada sin tu OK. Precios y datos de la comunidad de ejemplo. Las acciones (CEDEARs) se operan con un socio registrado en la CNV.
          </AppText>
        </ScrollView>
      </SafeAreaView>
      <View style={styles.nav}>
        <BottomNav active="dinero" onUnavailable={soon} onQr={() => router.push('/qr')} />
      </View>
      {toast.node}
    </View>
  );
}

type Filter = 'todo' | 'tuyo' | 'stock' | 'stable' | 'crypto';
const FILTERS: { id: Filter; label: string }[] = [
  { id: 'todo', label: 'Todo' },
  { id: 'tuyo', label: 'Lo que tenés' },
  { id: 'stock', label: 'Acciones' },
  { id: 'stable', label: 'Dólar digital' },
  { id: 'crypto', label: 'Cripto' },
];

function MarketRow({ a, heldUsd, onPress }: { a: MarketAsset; heldUsd?: number; onPress: () => void }) {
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

function Spark({ data, up, width: W = 56, height: H = 24 }: { data: number[]; up: boolean; width?: number; height?: number }) {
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
  root: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1, minWidth: 0 },
  content: { gap: spacing.md, paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: sizes.nav + sizes.qr },
  headerText: { gap: spacing.xxs, marginBottom: spacing.xs },
  card: { gap: spacing.sm, padding: spacing.md, borderRadius: radius.lg, backgroundColor: colors.surface },
  total: { fontSize: 20, lineHeight: 26 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  holding: { gap: 2, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: radius.md, backgroundColor: colors.surfaceRaised, minWidth: 72 },
  sectionHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.sm },
  list: { gap: spacing.xs },
  pick: { gap: spacing.xs, padding: spacing.md, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  tag: { alignSelf: 'flex-start', paddingHorizontal: spacing.sm, paddingVertical: 2, borderRadius: radius.pill },
  tag_mint: { backgroundColor: colors.mintSoft },
  tag_violet: { backgroundColor: 'rgba(123,77,255,0.16)' },
  tag_amber: { backgroundColor: 'rgba(255,193,94,0.14)' },
  crowdLine: { flexDirection: 'row' },
  pickAction: { flexDirection: 'row', alignItems: 'center', gap: 2, alignSelf: 'flex-start', paddingTop: spacing.xxs, ...noFocusRing },
  community: { gap: spacing.xs, height: 128, padding: spacing.md, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  crowdRow: { gap: spacing.xxs },
  crowdBar: { flexDirection: 'row', height: 6, gap: 2, borderRadius: radius.pill, overflow: 'hidden' },
  crowdBuy: { backgroundColor: colors.mint },
  crowdSell: { backgroundColor: colors.surfacePressed },
  mover: { gap: spacing.xs, width: 152, padding: spacing.md, borderRadius: radius.lg, backgroundColor: colors.surface },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.surface },
  pressed: { backgroundColor: colors.surfacePressed },
  badge: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceRaised, paddingHorizontal: 3 },
  badgeText: { color: colors.text, fontSize: 11 },
  right: { alignItems: 'flex-end' },
  chips: { gap: spacing.xs },
  chip: { paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: radius.pill, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.borderStrong },
  chipOn: { backgroundColor: colors.mint, borderColor: colors.mint },
  nav: { position: 'absolute', left: 0, right: 0, bottom: 0 },
});
