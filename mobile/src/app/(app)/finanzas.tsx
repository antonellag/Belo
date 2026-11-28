import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AssetLogo } from '@/components/finanzas/Art';
import { Mercado } from '@/components/finanzas/Mercado';
import { BottomNav } from '@/components/home/BottomNav';
import { AppText } from '@/components/ui/AppText';
import { useToast } from '@/components/ui/Toast';
import type { World } from '@/data/beli-types';
import { CLASS_LABEL, holdingsWith, marketById, type AssetClass } from '@/data/market';
import { formatNumber } from '@/lib/format';
import { beli, ensureWorld, useBeli } from '@/state/beli';
import { colors, radius, sizes, spacing, type BeliColor } from '@/theme/tokens';

type Tab = 'portfolio' | 'mercado';
const TABS: { id: Tab; label: string }[] = [
  { id: 'portfolio', label: 'Portfolio' },
  { id: 'mercado', label: 'Mercado' },
];

const usd = (n: number, d = 0) => `USD ${formatNumber(n, d)}`;
const ars = (n: number) => `$ ${formatNumber(n, 0)}`;
const pct = (n: number) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${formatNumber(Math.abs(n), 1)}%`;

/**
 * Finanzas: primero Portfolio (todo lo que tenés) y después Mercado (qué te conviene comprar e invertir,
 * lo que hacen otros, tendencias y categorías). Tu plata del día a día y sus movimientos viven en Tu cuenta.
 */
export default function Finanzas() {
  const router = useRouter();
  const toast = useToast(sizes.nav + spacing.lg);
  const { world } = useBeli();
  const [tab, setTab] = useState<Tab>('portfolio');
  const soon = (what: string) => toast.show(`${what} llega en el próximo paso del prototipo.`);
  const scroll = useRef<ScrollViewInstance>(null);
  const askBeli = (q: string) => {
    beli.chat(q).catch(() => toast.show('Beli no está disponible ahora.'));
    router.push('/beli');
  };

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
        <ScrollView ref={scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {!world ? null : tab === 'portfolio' ? (
            <Portfolio world={world} onAsset={soon} />
          ) : (
            <Mercado beliColor={(world.profile.beliColor ?? 'violeta') as BeliColor} onAsset={soon} onAskBeli={askBeli} onScrollTo={(y) => scroll.current?.scrollTo({ y, animated: true })} />
          )}
        </ScrollView>
      </SafeAreaView>
      <View style={styles.nav}>
        <BottomNav active="dinero" onUnavailable={soon} onQr={() => router.push('/qr')} />
      </View>
      {toast.node}
    </View>
  );
}

// ── Portfolio ────────────────────────────────────────────────────────────────

function Portfolio({ world: w, onAsset }: { world: World; onAsset: (s: string) => void }) {
  const sell = w.fx.usdArsSell;
  const pocketsUsd = w.pockets.filter((p) => p.status !== 'done').reduce((s, p) => s + p.balanceUsd, 0);
  const holdings = holdingsWith(w.holdings).map((h) => ({ ...h, asset: marketById(h.assetId), value: h.amount * marketById(h.assetId).priceUsd }));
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

function AssetRow({ badge, title, subtitle, value, sub, subTone = 'muted', onPress }: { badge: string; title: string; subtitle: string; value: string; sub: string; subTone?: 'muted' | 'mint' | 'danger'; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${title}, ${value}`} style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <AssetLogo id={badge.toLowerCase()} />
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
  alloc: { flexDirection: 'row', height: 10, borderRadius: radius.pill, overflow: 'hidden', gap: 2, marginTop: spacing.xs },
  allocLegend: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: spacing.xxs },
  dot: { width: 8, height: 8, borderRadius: 4 },
  list: { gap: spacing.xs },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.surface },
  pressed: { backgroundColor: colors.surfacePressed },
  right: { alignItems: 'flex-end' },
  nav: { position: 'absolute', left: 0, right: 0, bottom: 0 },
});
