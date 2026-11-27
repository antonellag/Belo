import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { BackButton } from '@/components/ui/BackButton';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { useToast } from '@/components/ui/Toast';
import { CURRENCIES, METHOD_NAME, WALLET_ASSETS, type SendCurrency, type SendMethod } from '@/data/send';
import { authenticate } from '@/lib/biometrics';
import { formatNumber } from '@/lib/format';
import { beli, ensureWorld, useBeli } from '@/state/beli';
import { colors, radius, sizes, spacing, type, noFocusRing } from '@/theme/tokens';

/** "1.234,5" → 1234.5 */
const parse = (t: string) => {
  const n = Number(t.replace(/\./g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : 0;
};

/** Enviar, paso 4: cuánto. Se confirma con Face ID y queda en los movimientos. */
export default function EnviarMonto() {
  const router = useRouter();
  const toast = useToast(sizes.button + spacing.md);
  const { world } = useBeli();
  const { moneda, metodo, activo, destino, nombre } = useLocalSearchParams<{ moneda: string; metodo: string; activo?: string; destino: string; nombre: string }>();
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);

  // Si se entra directo a esta pantalla, la cuenta puede no estar cargada todavía.
  useEffect(() => {
    ensureWorld().catch(() => undefined);
  }, []);

  if ((moneda !== 'ars' && moneda !== 'usd') || !destino) return <Redirect href="/enviar" />;
  const c = CURRENCIES[moneda as SendCurrency];
  const method = metodo as SendMethod;
  const asset = WALLET_ASSETS.find((a) => a.id === activo);
  const dec = c.code === 'ARS' ? 0 : 2;
  const amount = parse(text);
  const fee = asset?.fee ?? 0;
  const have = world?.balances[c.code] ?? 0;
  const total = amount + fee;
  const tooMuch = total > have + 0.001;
  const valid = amount > 0 && !tooMuch;

  const onChange = (t: string) => {
    const clean = t.replace(/[^\d,]/g, '').replace(/,(?=.*,)/g, '');
    const [int, d] = clean.split(',');
    setText(d !== undefined ? `${int},${d.slice(0, dec)}` : int);
  };

  const send = async () => {
    const auth = await authenticate(`Enviar ${c.symbol} ${formatNumber(amount, dec)} a ${nombre}`);
    if (!auth.ok) {
      if (auth.reason !== 'cancelled') toast.show('No pude confirmar con Face ID.');
      return;
    }
    setSending(true);
    try {
      await beli.send({ currency: c.code, amount: total, to: nombre, via: asset ? `${METHOD_NAME[method]} ${asset.coin} ${asset.network}` : METHOD_NAME[method], destination: destino });
      toast.show(`Listo: enviaste ${c.symbol} ${formatNumber(amount, dec)} a ${nombre}.`);
      setTimeout(() => router.dismissTo('/inicio'), 1600);
    } catch {
      toast.show('No pude hacer el envío. Probá de nuevo.');
      setSending(false);
    }
  };

  return (
    <View style={styles.root}>
      <Screen footer={<Button variant="violet" label="Enviar" onPress={send} loading={sending} disabled={!valid} accessibilityHint="Se confirma con Face ID" />}>
        <BackButton fallback="/inicio" />
        <AppText variant="title" style={styles.title}>
          ¿Cuánto querés enviar?
        </AppText>

        <View style={styles.to}>
          <View style={styles.avatar}>
            <AppText variant="bodyStrong">{nombre.charAt(0).toUpperCase()}</AppText>
          </View>
          <View style={styles.flex}>
            <AppText variant="bodyStrong">{nombre}</AppText>
            <AppText variant="caption" tone="muted" numberOfLines={1} ellipsizeMode="middle">
              {nombre !== destino ? `${destino} · ` : ''}
              {asset ? `${asset.coin} · ${asset.network}` : METHOD_NAME[method]}
            </AppText>
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.amountRow}>
            <AppText style={styles.symbol}>{c.symbol}</AppText>
            <TextInput value={text} onChangeText={onChange} placeholder="0" placeholderTextColor={colors.textDim} keyboardType="decimal-pad" style={styles.input} accessibilityLabel={`Monto en ${c.label}`} autoFocus />
          </View>
          <View style={styles.meta}>
            <AppText variant="caption" tone={tooMuch ? 'danger' : 'muted'}>
              Tenés {c.symbol} {formatNumber(have, dec)}
            </AppText>
            <Pressable onPress={() => setText(formatNumber(Math.max(0, have - fee), dec).replace(/\./g, ''))} accessibilityRole="button" accessibilityLabel="Enviar todo el saldo" style={styles.max}>
              <AppText variant="caption" tone="mint">
                MÁX
              </AppText>
            </Pressable>
          </View>
        </View>

        <View style={styles.details}>
          <Line label="Costo" value={fee ? `${c.symbol} ${formatNumber(fee, 2)} (red ${asset?.network})` : 'Sin costo'} />
          <Line label="Recibe" value={`${c.symbol} ${formatNumber(amount, dec)}`} />
          <Line label="Sale de tu cuenta" value={`${c.symbol} ${formatNumber(total, dec)}`} />
          <AppText variant="caption" tone="dim">
            {method === 'belotag' ? 'Llega al instante.' : method === 'wallet' ? 'Suele llegar en unos minutos, según la red.' : 'Suele llegar en el día hábil.'}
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
  title: { marginTop: spacing.md, marginBottom: spacing.lg },
  to: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.md },
  avatar: { width: 44, height: 44, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.violetDeep },
  flex: { flex: 1, minWidth: 0 },
  card: { gap: spacing.sm, padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.surface },
  amountRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  symbol: { ...type.amount, color: colors.textMuted },
  input: { flex: 1, minWidth: 0, ...type.amount, color: colors.text, padding: 0, ...noFocusRing },
  meta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  max: { paddingHorizontal: 6, paddingVertical: 1, borderRadius: radius.sm, backgroundColor: colors.mintSoft },
  details: { gap: spacing.xs, marginTop: spacing.md, padding: spacing.md, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border },
  line: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.sm },
});
