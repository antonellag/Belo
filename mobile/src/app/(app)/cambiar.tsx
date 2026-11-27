import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { ChevronDownIcon, ChevronRightIcon, SwapIcon } from '@/components/brand/Icons';
import { AppText } from '@/components/ui/AppText';
import { BackButton } from '@/components/ui/BackButton';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { useToast } from '@/components/ui/Toast';
import { formatNumber } from '@/lib/format';
import { beli, ensureWorld, useBeli } from '@/state/beli';
import { colors, fonts, motion, radius, sizes, spacing, type, noFocusRing } from '@/theme/tokens';

type Ccy = 'ARS' | 'USD';

/** En la app los dólares de la cuenta son dólares digitales: se muestran como USDT. */
const LABEL: Record<Ccy, { code: string; symbol: string; name: string; color: string }> = {
  ARS: { code: 'ARS', symbol: '$', name: 'Pesos', color: colors.violet },
  USD: { code: 'USDT', symbol: '₮', name: 'Dólar digital', color: '#26A17B' },
};

const decimals = (c: Ccy) => (c === 'ARS' ? 0 : 2);
const fmt = (c: Ccy, n: number) => `${LABEL[c].symbol} ${formatNumber(n, decimals(c))}`;

/** "1.234,5" → 1234.5 */
function parse(text: string) {
  const n = Number(text.replace(/\./g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : 0;
}

/**
 * Cambiar: la persona convierte entre pesos y dólares digitales (exchange.fx).
 * Muestra la cotización y el costo del cambio para que no haya sorpresas.
 */
export default function Cambiar() {
  const router = useRouter();
  const toast = useToast(sizes.button + spacing.md);
  const { world } = useBeli();
  const [from, setFrom] = useState<Ccy>('USD');
  const [text, setText] = useState('');
  const [details, setDetails] = useState(false);
  const [saving, setSaving] = useState(false);
  const to: Ccy = from === 'USD' ? 'ARS' : 'USD';

  useEffect(() => {
    ensureWorld().catch(() => toast.show('No me pude conectar. Revisá que el backend esté prendido.'));
  }, [toast]);

  const sell = world?.fx.usdArsSell ?? 0;
  const buy = world?.fx.usdArsBuy ?? 0;
  const mid = (sell + buy) / 2;
  const amount = parse(text);
  const have = world?.balances[from] ?? 0;
  const haveTo = world?.balances[to] ?? 0;
  const receive = from === 'USD' ? amount * sell : buy ? amount / buy : 0;
  // Lo que cuesta el cambio: la diferencia contra la cotización del medio, en pesos.
  const costArs = from === 'USD' ? amount * (mid - sell) : buy ? (amount / buy) * (buy - mid) : 0;
  const costPct = mid ? ((buy - sell) / 2 / mid) * 100 : 0;
  const tooMuch = amount > have + 0.001;
  const valid = amount > 0 && !tooMuch && !!world;
  const equivalent = from === 'USD' ? amount * mid : mid ? amount / mid : 0;

  const flip = () => {
    setFrom(to);
    setText(receive > 0 ? formatNumber(receive, decimals(to)).replace(/\./g, '') : '');
  };

  const onChange = (t: string) => {
    // Solo números y una coma decimal.
    const clean = t.replace(/[^\d,]/g, '').replace(/,(?=.*,)/g, '');
    const [int, dec] = clean.split(',');
    setText(dec !== undefined ? `${int},${dec.slice(0, decimals(from))}` : int);
  };

  const max = () => setText(formatNumber(have, decimals(from)).replace(/\./g, ''));

  const confirm = async () => {
    setSaving(true);
    try {
      await beli.convert(from, to, amount);
      toast.show(`Listo: cambiaste ${fmt(from, amount)} y recibiste ${fmt(to, receive)}.`);
      setText('');
      setTimeout(() => router.back(), 1600);
    } catch {
      toast.show('No pude hacer el cambio. Probá de nuevo.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.root}>
      <Screen footer={<Button variant="violet" label="Cambiar" onPress={confirm} loading={saving} disabled={!valid} />}>
        <BackButton fallback="/inicio" />
        <AppText variant="title" style={styles.title}>
          Cambiar
        </AppText>

        <View>
          <View style={styles.card}>
            <AppText tone="muted">Pagás</AppText>
            <View style={styles.amountRow}>
              <TextInput
                value={text}
                onChangeText={onChange}
                placeholder="0"
                placeholderTextColor={colors.textDim}
                keyboardType="decimal-pad"
                style={styles.input}
                accessibilityLabel={`Monto a pagar en ${LABEL[from].code}`}
              />
              <Pill c={from} onPress={flip} />
            </View>
            <View style={styles.metaRow}>
              <AppText variant="caption" tone="muted">
                {amount > 0 ? `≈ ${fmt(to, equivalent)}` : ' '}
              </AppText>
              <View style={styles.have}>
                <AppText variant="caption" tone={tooMuch ? 'danger' : 'muted'}>
                  Tenés {formatNumber(have, decimals(from))}
                </AppText>
                <Pressable onPress={max} accessibilityRole="button" accessibilityLabel="Usar todo el saldo" style={styles.max}>
                  <AppText variant="caption" tone="mint">
                    MÁX
                  </AppText>
                </Pressable>
              </View>
            </View>
          </View>

          <Pressable onPress={flip} accessibilityRole="button" accessibilityLabel="Invertir las monedas" style={({ pressed }) => [styles.flip, pressed && styles.pressed]}>
            <View style={styles.flipIcon}>
              <SwapIcon size={sizes.icon} />
            </View>
          </Pressable>

          <View style={[styles.card, styles.cardBottom]}>
            <AppText tone="muted">Recibís</AppText>
            <View style={styles.amountRow}>
              <AppText style={[styles.input, receive > 0 ? null : styles.dim]} numberOfLines={1} adjustsFontSizeToFit>
                {receive > 0 ? `~${formatNumber(receive, decimals(to))}` : '0'}
              </AppText>
              <Pill c={to} onPress={flip} />
            </View>
            <View style={styles.metaRow}>
              <AppText variant="caption" tone="muted">
                {receive > 0 ? `≈ ${fmt(from, amount)}` : ' '}
              </AppText>
              <AppText variant="caption" tone="muted">
                Tenés {haveTo > 0 ? formatNumber(haveTo, decimals(to)) : 'nada'}
              </AppText>
            </View>
          </View>
        </View>

        <Pressable onPress={() => setDetails((d) => !d)} accessibilityRole="button" accessibilityState={{ expanded: details }} style={styles.rate}>
          <AppText variant="caption" tone="muted">
            {from === 'USD' ? `1 USDT = $ ${formatNumber(sell, 0)}` : `$ ${formatNumber(buy, 0)} = 1 USDT`}
          </AppText>
          {details ? <ChevronDownIcon size={18} color={colors.textMuted} /> : <ChevronRightIcon size={18} color={colors.textMuted} />}
        </Pressable>
        {details ? (
          <View style={styles.details}>
            <Line label="Vendés dólares a" value={`$ ${formatNumber(sell, 0)}`} />
            <Line label="Comprás dólares a" value={`$ ${formatNumber(buy, 0)}`} />
            <Line label="Costo del cambio" value={amount > 0 ? `$ ${formatNumber(costArs, 0)} (${formatNumber(costPct, 1)}%)` : `${formatNumber(costPct, 1)}%`} />
            <AppText variant="caption" tone="dim">
              El costo está incluido en la cotización. No hay otras comisiones.
            </AppText>
          </View>
        ) : null}
      </Screen>
      {toast.node}
    </View>
  );
}

/** Moneda elegida. Con dos monedas, tocarla invierte el cambio. */
function Pill({ c, onPress }: { c: Ccy; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${LABEL[c].name}, ${LABEL[c].code}. Cambiar de moneda`} style={({ pressed }) => [styles.pill, pressed && styles.pressed]}>
      <View style={[styles.coin, { backgroundColor: LABEL[c].color }]}>
        <AppText variant="caption" style={styles.coinText}>
          {LABEL[c].symbol}
        </AppText>
      </View>
      <AppText variant="bodyStrong">{LABEL[c].code}</AppText>
      <ChevronDownIcon size={16} color={colors.textMuted} />
    </Pressable>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.line}>
      <AppText variant="caption" tone="muted">
        {label}
      </AppText>
      <AppText variant="caption">{value}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  title: { marginTop: spacing.md, marginBottom: spacing.lg },
  card: { gap: spacing.sm, padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.surface },
  cardBottom: { marginTop: spacing.xs },
  amountRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  input: { flex: 1, minWidth: 0, ...type.amount, color: colors.text, padding: 0, ...noFocusRing },
  dim: { color: colors.textDim },
  metaRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  have: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  max: { paddingHorizontal: 6, paddingVertical: 1, borderRadius: radius.sm, backgroundColor: colors.mintSoft },
  pill: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingLeft: 6, paddingRight: spacing.sm, height: 40, borderRadius: radius.pill, backgroundColor: colors.surfaceRaised },
  coin: { width: 28, height: 28, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  coinText: { color: colors.white, fontFamily: fonts.medium },
  pressed: { transform: [{ scale: motion.pressScale }] },
  flip: { position: 'absolute', alignSelf: 'center', top: '50%', marginTop: -24, zIndex: 2 },
  flipIcon: { width: 48, height: 48, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceRaised, borderWidth: 4, borderColor: colors.bg, transform: [{ rotate: '90deg' }] },
  rate: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.xs, paddingVertical: spacing.md },
  details: { gap: spacing.xs, padding: spacing.md, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border },
  line: { flexDirection: 'row', justifyContent: 'space-between' },
});
