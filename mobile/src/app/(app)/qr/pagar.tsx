import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { CheckIcon } from '@/components/brand/Icons';
import { AppText } from '@/components/ui/AppText';
import { BackButton } from '@/components/ui/BackButton';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { useToast } from '@/components/ui/Toast';
import { ARS_PER_USDT, QR_COUNTRIES } from '@/data/qr';
import { authenticate } from '@/lib/biometrics';
import { formatNumber } from '@/lib/format';
import { beli, ensureWorld, useBeli } from '@/state/beli';
import { colors, motion, noFocusRing, radius, sizes, spacing, type } from '@/theme/tokens';

/** "1.234,5" → 1234.5 */
const parse = (t: string) => {
  const n = Number(t.replace(/\./g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : 0;
};

/**
 * Pagar con QR, paso 2: después de leer el QR del comercio, ponés cuánto pagás.
 * En Argentina sale de tus pesos; en otros países, de tus dólares digitales al tipo de cambio del país.
 * Se confirma con Face ID y queda en tus movimientos.
 */
export default function QrPagar() {
  const router = useRouter();
  const toast = useToast(sizes.button + spacing.md);
  const { world } = useBeli();
  const { pais } = useLocalSearchParams<{ pais: string }>();
  const [text, setText] = useState('');
  const [paying, setPaying] = useState(false);
  const [paid, setPaid] = useState<number | null>(null);

  useEffect(() => {
    ensureWorld().catch(() => undefined);
  }, []);

  const country = QR_COUNTRIES.find((c) => c.id === pais);
  if (!country) return <Redirect href="/qr" />;

  const isAr = country.id === 'ar';
  const local = (n: number) => `${country.symbol} ${formatNumber(n, country.decimals)}`;
  const amount = parse(text);
  const usdt = Math.round((amount / country.perUsdt) * 100) / 100;
  const have = isAr ? (world?.balances.ARS ?? 0) : (world?.balances.USD ?? 0);
  const tooMuch = (isAr ? amount : usdt) > have + 0.001;
  const valid = amount > 0 && !tooMuch;

  const onChange = (t: string) => {
    const clean = t.replace(/[^\d,]/g, '').replace(/,(?=.*,)/g, '');
    const [int, d] = clean.split(',');
    setText(d !== undefined && country.decimals ? `${int},${d.slice(0, country.decimals)}` : int);
  };

  const pay = async () => {
    const auth = await authenticate(`Pagar ${local(amount)} en ${country.demo.merchant}`);
    if (!auth.ok) {
      if (auth.reason !== 'cancelled') toast.show('No pude confirmar con Face ID.');
      return;
    }
    setPaying(true);
    try {
      await beli.send({ currency: isAr ? 'ARS' : 'USD', amount: isAr ? amount : usdt, to: country.demo.merchant, via: `QR ${country.network}`, destination: country.name });
      setPaid(amount);
    } catch {
      toast.show('No pude hacer el pago. Probá de nuevo.');
    } finally {
      setPaying(false);
    }
  };

  if (paid !== null) {
    return (
      <View style={styles.root}>
        <Screen footer={<Button variant="violet" label="Listo" onPress={() => router.dismissTo('/inicio')} />}>
          <Animated.View entering={FadeIn.duration(motion.base)} style={styles.done}>
            <View style={styles.check}>
              <CheckIcon size={36} />
            </View>
            <AppText variant="title" align="center">
              ¡Pagaste {local(paid)}!
            </AppText>
            <AppText tone="muted" align="center">
              {country.demo.merchant} · quedó en tus movimientos
            </AppText>
          </Animated.View>
        </Screen>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <Screen footer={<Button variant="violet" label="Pagar" onPress={pay} loading={paying} disabled={!valid} accessibilityHint="Se confirma con Face ID" />}>
        <BackButton fallback="/inicio" />
        <AppText variant="title" style={styles.title}>
          ¿Cuánto vas a pagar?
        </AppText>

        <View style={styles.to}>
          <View style={styles.avatar}>
            <AppText variant="bodyStrong">{country.demo.merchant.charAt(0)}</AppText>
          </View>
          <View style={styles.flex}>
            <AppText variant="bodyStrong">{country.demo.merchant}</AppText>
            <AppText variant="caption" tone="muted">
              {country.flag} {country.network} · {country.name}
            </AppText>
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.amountRow}>
            <AppText style={styles.symbol}>{country.symbol}</AppText>
            <TextInput value={text} onChangeText={onChange} placeholder="0" placeholderTextColor={colors.textDim} keyboardType="decimal-pad" style={styles.input} accessibilityLabel={`Monto en ${country.currency}`} autoFocus />
          </View>
          <AppText variant="caption" tone={tooMuch ? 'danger' : 'muted'}>
            {tooMuch ? 'No te alcanza el saldo. ' : ''}
            Tenés {isAr ? `$ ${formatNumber(have, 0)}` : `₮ ${formatNumber(have, 2)}`}
          </AppText>
        </View>

        <View style={styles.details}>
          {!isAr ? <Line label="Tipo de cambio" value={`1 USDT = ${local(country.perUsdt)}`} /> : null}
          <Line label="Costo" value="Sin costo" />
          <Line label="Sale de tu cuenta" value={isAr ? local(amount) : `₮ ${formatNumber(usdt, 2)} · ≈ $ ${formatNumber(usdt * ARS_PER_USDT, 0)}`} />
          <AppText variant="caption" tone="dim">
            {isAr ? 'QR interoperable: pagás en pesos, al instante.' : `Pagás en ${country.currency} con tus dólares digitales. La cotización se confirma al pagar.`}
          </AppText>
        </View>
      </Screen>
      {toast.node}
    </View>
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
  flex: { flex: 1, minWidth: 0 },
  title: { marginTop: spacing.md, marginBottom: spacing.lg },
  to: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.md },
  avatar: { width: 44, height: 44, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.violetDeep },
  card: { gap: spacing.sm, padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.surface },
  amountRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  symbol: { ...type.amount, color: colors.textMuted },
  input: { flex: 1, minWidth: 0, ...type.amount, color: colors.text, padding: 0, ...noFocusRing },
  details: { gap: spacing.xs, marginTop: spacing.md, padding: spacing.md, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border },
  line: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.sm },
  done: { alignItems: 'center', gap: spacing.md, marginTop: spacing.xxl },
  check: { width: 72, height: 72, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.mint },
});
