import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AirIcon, ArrowInIcon, ArrowOutIcon, ChevronRightIcon, DocIcon, SwapIcon } from '@/components/brand/Icons';
import { IncomeChart, KnownDonut } from '@/components/cuenta/Charts';
import { AssetLogo } from '@/components/finanzas/Art';
import { MovementRow, QuickAction } from '@/components/home/HomeParts';
import { AppText } from '@/components/ui/AppText';
import { movementOf } from '@/data/account';
import type { MovementCategory, World } from '@/data/beli-types';
import type { BeliDiagnosis } from '@/data/types';
import { formatNumber } from '@/lib/format';
import { colors, radius, spacing } from '@/theme/tokens';

export type AccountCcy = 'ARS' | 'USD';

const CATEGORY_LABEL: Record<MovementCategory, string> = {
  clientes: 'Cobros',
  alquiler: 'Alquiler',
  supermercado: 'Supermercado',
  delivery: 'Delivery',
  transporte: 'Transporte',
  servicios: 'Servicios',
  suscripciones: 'Suscripciones',
  monotributo: 'Monotributo',
  salidas: 'Salidas',
  salud: 'Salud',
  compras: 'Compras',
  ahorro: 'Apartados de Beli',
  inversion: 'Inversiones',
  cambio: 'Cambio de moneda',
  otros: 'Otros',
};

type Who = 'todos' | 'vos' | 'beli';
const WHO: { id: Who; label: string }[] = [
  { id: 'todos', label: 'Todos' },
  { id: 'vos', label: 'Tuyos' },
  { id: 'beli', label: 'De Beli' },
];

const money = (ccy: AccountCcy, n: number, d = 2) => `${ccy === 'USD' ? 'USD ' : '$ '}${formatNumber(n, d)}`;
const daysBetween = (a: string, b: string) => (Date.parse(b) - Date.parse(a)) / 86_400_000;

/**
 * Pestaña Cuenta: tu cuenta en pesos o en dólares. Saldo, atajos, la cotización (en dólares),
 * los movimientos tuyos y de Beli, y el análisis de lo que entra y sale.
 */
export function CuentaTab({ world: w, diagnosis, ccy, onCcy, onAlcancia }: { world: World; diagnosis: BeliDiagnosis | null; ccy: AccountCcy; onCcy: (c: AccountCcy) => void; onAlcancia: () => void }) {
  const router = useRouter();
  const [who, setWho] = useState<Who>('todos');
  const [all, setAll] = useState(false);

  const sell = w.fx.usdArsSell;
  const buy = w.fx.usdArsBuy;
  const balance = ccy === 'ARS' ? w.balances.ARS : w.balances.USD;
  const other = ccy === 'ARS' ? `≈ USD ${formatNumber(balance / sell)}` : `≈ $ ${formatNumber(balance * sell, 0)}`;
  const saved = w.pockets.filter((p) => p.status !== 'done').reduce((s, p) => s + p.balanceUsd, 0);

  const isBeli = (m: World['movements'][number]) => Boolean(m.operationId) || m.category === 'ahorro';
  const mine = w.movements.filter((m) => (m.amount.currency === 'USD' ? 'USD' : 'ARS') === ccy);
  const shown = mine.filter((m) => (who === 'todos' ? true : who === 'beli' ? isBeli(m) : !isBeli(m)));
  const visible = all ? shown : shown.slice(0, 5);

  // Análisis de los últimos 30 días, en esta moneda.
  const recent = mine.filter((m) => daysBetween(m.date, w.today) <= 30);
  const inflow = recent.filter((m) => m.amount.amount > 0).reduce((s, m) => s + m.amount.amount, 0);
  // Separar en la Alcancía o cambiar de moneda no es gastar: se muestran aparte.
  const spent = recent.filter((m) => m.amount.amount < 0 && !['ahorro', 'cambio', 'inversion'].includes(m.category));
  const outflow = spent.reduce((s, m) => s - m.amount.amount, 0);
  const toAlcancia = recent.filter((m) => m.category === 'ahorro' && m.amount.amount < 0).reduce((s, m) => s - m.amount.amount, 0);
  const byCat = new Map<MovementCategory, number>();
  spent.forEach((m) => byCat.set(m.category, (byCat.get(m.category) ?? 0) - m.amount.amount));
  const cats = [...byCat.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4);
  const pending = diagnosis?.tasks.filter((t) => !t.done) ?? [];

  return (
    <View style={styles.stack}>
      {/* Cuenta en pesos o en dólares. */}
      <View style={styles.switch} accessibilityRole="tablist">
        {(['ARS', 'USD'] as const).map((c) => (
          <Pressable key={c} onPress={() => onCcy(c)} accessibilityRole="tab" accessibilityState={{ selected: ccy === c }} style={[styles.switchItem, ccy === c && styles.switchOn]}>
            <AssetLogo id={c === 'ARS' ? 'ars' : 'usdt'} size={22} />
            <AppText variant="bodyStrong" tone={ccy === c ? 'default' : 'muted'}>
              {c === 'ARS' ? 'Pesos' : 'Dólares'}
            </AppText>
          </Pressable>
        ))}
      </View>

      <View style={styles.hero}>
        <AppText variant="caption" tone="muted">
          {ccy === 'ARS' ? 'Pesos disponibles' : 'Dólares digitales disponibles'}
        </AppText>
        <AppText variant="display">{money(ccy, balance)}</AppText>
        <AppText variant="caption" tone="muted">
          {other}
        </AppText>
        <AppText variant="caption" tone="mint">
          Rinde {formatNumber(w.fx.apyEstimated[ccy], 1)}% anual estimado
        </AppText>
        {ccy === 'USD' && saved > 0 ? (
          <Pressable onPress={onAlcancia} accessibilityRole="button" style={styles.inline}>
            <AppText variant="caption" tone="violet">
              + USD {formatNumber(saved)} en tu Alcancía
            </AppText>
            <ChevronRightIcon size={14} color="#B49BFF" />
          </Pressable>
        ) : null}
      </View>

      <View style={styles.actions}>
        <QuickAction label="Ingresar" icon={<ArrowInIcon />} onPress={() => router.push('/ingresar')} />
        <QuickAction label="Enviar" icon={<ArrowOutIcon />} onPress={() => router.push('/enviar')} />
        <QuickAction label="Cambiar" icon={<SwapIcon />} onPress={() => router.push('/cambiar')} />
        {ccy === 'ARS' ? <QuickAction label="Pagar" icon={<DocIcon />} onPress={() => router.push('/servicios/pagar')} /> : <QuickAction label="Air" icon={<AirIcon />} onPress={() => router.push('/air')} />}
      </View>

      {ccy === 'USD' ? (
        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <AppText variant="bodyStrong">Cotización del dólar digital</AppText>
            <AppText variant="caption" tone="dim">
              Hoy
            </AppText>
          </View>
          <View style={styles.fx}>
            <View style={styles.flex}>
              <AppText variant="caption" tone="muted">
                Comprás a
              </AppText>
              <AppText variant="bodyStrong" style={styles.fxValue}>
                $ {formatNumber(buy, 2)}
              </AppText>
            </View>
            <View style={styles.flex}>
              <AppText variant="caption" tone="muted">
                Vendés a
              </AppText>
              <AppText variant="bodyStrong" style={styles.fxValue}>
                $ {formatNumber(sell, 2)}
              </AppText>
            </View>
          </View>
          <View style={styles.fxNote}>
            <AppText variant="caption" tone="muted" style={styles.flex}>
              Costo del cambio ≈ {formatNumber((((buy - sell) / 2) / ((buy + sell) / 2)) * 100, 2)}%. Sin otras comisiones.
            </AppText>
            <Pressable onPress={() => router.push('/cambiar')} accessibilityRole="button" style={styles.inline}>
              <AppText variant="caption" tone="mint">
                Cambiar
              </AppText>
              <ChevronRightIcon size={14} color={colors.mint} />
            </Pressable>
          </View>
        </View>
      ) : null}

      {/* Movimientos tuyos y de Beli. */}
      <View style={styles.rowBetween}>
        <AppText variant="bodyStrong">Movimientos</AppText>
        <AppText variant="caption" tone="dim">
          {shown.length} en {ccy === 'ARS' ? 'pesos' : 'dólares'}
        </AppText>
      </View>
      <View style={styles.chips}>
        {WHO.map((o) => (
          <Pressable key={o.id} onPress={() => setWho(o.id)} accessibilityRole="button" accessibilityState={{ selected: who === o.id }} style={[styles.chip, who === o.id && styles.chipOn]}>
            <AppText variant="caption" tone={who === o.id ? 'inverse' : 'default'}>
              {o.label}
            </AppText>
          </Pressable>
        ))}
      </View>
      <View style={styles.list}>
        {visible.length ? (
          visible.map((m) => <MovementRow key={m.id} movement={movementOf(m, w.today)} />)
        ) : (
          <AppText variant="caption" tone="muted">
            {who === 'beli' ? 'Beli todavía no hizo movimientos en esta cuenta.' : 'No hay movimientos.'}
          </AppText>
        )}
      </View>
      {shown.length > 5 ? (
        <Pressable onPress={() => setAll((a) => !a)} accessibilityRole="button" style={styles.more}>
          <AppText variant="caption" tone="mint">
            {all ? 'Ver menos' : `Ver todos (${shown.length})`}
          </AppText>
        </Pressable>
      ) : null}

      {/* Análisis. */}
      <AppText variant="bodyStrong" style={styles.section}>
        Análisis
      </AppText>
      <View style={styles.tiles}>
        <Tile label="Entró (30 días)" value={money(ccy, inflow, 0)} tone="mint" />
        <Tile label="Gastaste (30 días)" value={money(ccy, outflow, 0)} />
      </View>
      {toAlcancia > 0 ? (
        <Pressable onPress={onAlcancia} accessibilityRole="button" style={styles.task}>
          <AppText variant="caption" style={styles.flex}>
            Beli separó {money(ccy, toAlcancia, 0)} en tu Alcancía
          </AppText>
          <ChevronRightIcon size={14} />
        </Pressable>
      ) : null}
      {cats.length ? (
        <View style={styles.card}>
          <AppText variant="caption" tone="muted">
            En qué gastaste
          </AppText>
          {cats.map(([c, v]) => (
            <View key={c} style={styles.cat}>
              <View style={styles.rowBetween}>
                <AppText variant="caption">{CATEGORY_LABEL[c]}</AppText>
                <AppText variant="caption" tone="muted">
                  {money(ccy, v, 0)}
                </AppText>
              </View>
              <View style={styles.bar}>
                <View style={[styles.barFill, { width: `${(v / cats[0][1]) * 100}%` }]} />
              </View>
            </View>
          ))}
        </View>
      ) : null}

      {diagnosis ? (
        <>
          <View style={[styles.card, styles.know]}>
            <KnownDonut pct={diagnosis.knownPct} />
            <View style={styles.flex}>
              <AppText variant="bodyStrong">Qué tan bien te conoce Beli</AppText>
              <AppText variant="caption" tone="muted">
                Cuanto más sabe, mejores son sus consejos.
              </AppText>
            </View>
          </View>
          {pending.map((t) => (
            <Pressable key={t.id} onPress={() => router.push('/beli')} accessibilityRole="button" accessibilityLabel={`${t.label}. Suma ${t.gain}%`} style={styles.task}>
              <AppText variant="caption" style={styles.flex}>
                {t.label}
              </AppText>
              <AppText variant="caption" tone="mint">
                +{t.gain}%
              </AppText>
            </Pressable>
          ))}
          <View style={styles.rowBetween}>
            <AppText variant="bodyStrong">Tus ingresos</AppText>
            <AppText variant="caption" tone="dim">
              {diagnosis.period}
            </AppText>
          </View>
          <View style={styles.card}>
            <IncomeChart months={diagnosis.incomeUsd} spendUsd={diagnosis.spendUsd} />
          </View>
          {diagnosis.findings.map((f) => (
            <View key={f.id} style={[styles.card, styles.finding]}>
              <AppText style={styles.figure}>{f.figure}</AppText>
              <AppText variant="caption" tone="muted" style={styles.flex}>
                {f.text}
                {f.proposal ? <AppText variant="caption">{` ${f.proposal}`}</AppText> : null}
              </AppText>
            </View>
          ))}
        </>
      ) : null}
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
  switch: { flexDirection: 'row', gap: spacing.xs },
  switchItem: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs, paddingVertical: spacing.sm, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  switchOn: { backgroundColor: colors.surfaceRaised, borderColor: colors.borderStrong },
  hero: { gap: spacing.xxs, paddingVertical: spacing.sm },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 2, alignSelf: 'flex-start', marginTop: spacing.xxs },
  actions: { flexDirection: 'row', justifyContent: 'space-between' },
  card: { gap: spacing.sm, padding: spacing.md, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  fx: { flexDirection: 'row', gap: spacing.md },
  fxValue: { fontSize: 22, lineHeight: 28 },
  fxNote: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.sm, borderRadius: radius.md, backgroundColor: colors.surfaceRaised },
  chips: { flexDirection: 'row', gap: spacing.xs },
  chip: { paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: radius.pill, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.borderStrong },
  chipOn: { backgroundColor: colors.mint, borderColor: colors.mint },
  list: { gap: spacing.xs },
  more: { alignSelf: 'center', paddingVertical: spacing.xs },
  tiles: { flexDirection: 'row', gap: spacing.sm },
  tile: { flex: 1, gap: spacing.xxs, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.surface },
  cat: { gap: spacing.xxs },
  bar: { height: 6, borderRadius: radius.pill, backgroundColor: colors.surfacePressed, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: radius.pill, backgroundColor: colors.violet },
  know: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  task: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.sm, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  finding: { flexDirection: 'row', alignItems: 'flex-start' },
  figure: { fontSize: 22, lineHeight: 26, minWidth: 72, color: colors.text },
});
