import * as Clipboard from 'expo-clipboard';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { QrIcon } from '@/components/brand/Icons';
import { AppText } from '@/components/ui/AppText';
import { BackButton } from '@/components/ui/BackButton';
import { Button } from '@/components/ui/Button';
import { ListRow } from '@/components/ui/ListRow';
import { Screen } from '@/components/ui/Screen';
import { DESTINATION_LABEL, QR_DEMO, SAVED, validate, WALLET_ASSETS, type Recipient, type SendMethod } from '@/data/send';
import { ensureWorld, useBeli } from '@/state/beli';
import { colors, fonts, radius, sizes, spacing, noFocusRing } from '@/theme/tokens';

const METHODS: SendMethod[] = ['belotag', 'transferencia', 'wallet', 'cuenta', 'airtm', 'payoneer'];

/** Enviar, paso 3: a quién. Se pega o se escanea el destino, o se elige uno que ya se usó. */
export default function EnviarDestino() {
  const router = useRouter();
  const { world } = useBeli();
  const { moneda, metodo, activo } = useLocalSearchParams<{ moneda: string; metodo: string; activo?: string }>();
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);

  // Si se entra directo a esta pantalla, la cuenta puede no estar cargada todavía.
  useEffect(() => {
    ensureWorld().catch(() => undefined);
  }, []);

  const method = metodo as SendMethod;
  const asset = WALLET_ASSETS.find((a) => a.id === activo);
  if ((moneda !== 'ars' && moneda !== 'usd') || !METHODS.includes(method) || (method === 'wallet' && !asset)) return <Redirect href="/enviar" />;
  const copy = DESTINATION_LABEL[method];

  // Destinatarios guardados + a quiénes ya les envió en esta demo por el mismo medio.
  const sentBefore: Recipient[] = (world?.operations ?? [])
    .filter((o) => o.type === 'transfer_to_person' && o.payload.kind === 'transfer_to_person' && o.payload.via === method && o.payload.destination)
    .map((o) => ({ id: o.id, name: o.to, value: o.payload.kind === 'transfer_to_person' ? (o.payload.destination ?? '') : '', detail: 'Le enviaste hoy' }));
  const saved = [...sentBefore, ...(SAVED[method] ?? []).filter((r) => !asset || r.kind === asset.kind)].filter((r, i, all) => all.findIndex((x) => x.value === r.value) === i);

  const next = (destination: string, name?: string) => {
    const clean = method === 'belotag' && !destination.trim().startsWith('$') ? `$${destination.trim()}` : destination.trim();
    const err = validate(method, clean, asset);
    if (err) return setError(err);
    // Las direcciones y los CBU son largos: como nombre se muestra una versión corta.
    const short = clean.length > 20 ? `${clean.slice(0, 6)}…${clean.slice(-4)}` : clean;
    router.push({ pathname: '/enviar/monto', params: { moneda, metodo: method, activo: asset?.id ?? '', destino: clean, nombre: name ?? short } });
  };

  const paste = async () => {
    const text = await Clipboard.getStringAsync().catch(() => '');
    if (text) {
      setValue(text.trim());
      setError(null);
    } else setError('No hay nada copiado para pegar.');
  };

  // QR simulado: en el teléfono se abriría la cámara.
  const scan = () => {
    setScanning(true);
    setTimeout(() => {
      const key = method === 'belotag' ? 'belotag' : `wallet_${asset?.kind}`;
      setValue(QR_DEMO[key] ?? '');
      setError(null);
      setScanning(false);
    }, 1200);
  };

  return (
    <View style={styles.root}>
      <Screen footer={<Button variant="violet" label="Continuar" onPress={() => next(value)} disabled={!value.trim()} />}>
        <BackButton fallback="/inicio" />
        <View style={styles.head}>
          <AppText variant="title">{copy.title}</AppText>
          {asset ? <AppText tone="muted">{`${asset.coin} · ${asset.network}`}</AppText> : null}
        </View>

        <View style={[styles.field, error && styles.fieldError]}>
          <TextInput
            value={value}
            onChangeText={(t) => {
              setValue(t);
              setError(null);
            }}
            placeholder={copy.placeholder}
            placeholderTextColor={colors.textDim}
            autoCapitalize="none"
            autoCorrect={false}
            style={styles.input}
            accessibilityLabel={copy.placeholder}
            onSubmitEditing={() => next(value)}
          />
          <Pressable onPress={paste} accessibilityRole="button" accessibilityLabel="Pegar" style={styles.action}>
            <AppText variant="caption" tone="mint">
              Pegar
            </AppText>
          </Pressable>
          {copy.qr ? (
            <Pressable onPress={scan} accessibilityRole="button" accessibilityLabel="Escanear código QR" style={styles.qr} disabled={scanning}>
              {scanning ? <ActivityIndicator color={colors.mint} /> : <QrIcon size={sizes.icon} />}
            </Pressable>
          ) : null}
        </View>
        {error ? (
          <AppText variant="caption" tone="danger" style={styles.error}>
            {error}
          </AppText>
        ) : null}
        {scanning ? (
          <AppText variant="caption" tone="muted" style={styles.error}>
            Leyendo el código QR…
          </AppText>
        ) : null}

        {saved.length ? (
          <View style={styles.section}>
            <AppText variant="bodyStrong">{copy.savedTitle}</AppText>
            <View style={styles.list}>
              {saved.map((r) => (
                <ListRow key={r.id} badge={r.name.charAt(0)} title={r.name} detail={`${r.value} · ${r.detail}`} onPress={() => next(r.value, r.name)} />
              ))}
            </View>
          </View>
        ) : null}
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  head: { gap: spacing.xxs, marginTop: spacing.md, marginBottom: spacing.lg },
  field: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, minHeight: sizes.field, paddingLeft: spacing.md, paddingRight: spacing.xs, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  fieldError: { borderColor: colors.danger },
  input: { flex: 1, minWidth: 0, color: colors.text, fontFamily: fonts.regular, fontSize: 16, paddingVertical: spacing.sm, ...noFocusRing },
  action: { paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: radius.pill, backgroundColor: colors.mintSoft },
  qr: { width: 40, height: 40, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceRaised },
  error: { marginTop: spacing.xs },
  section: { gap: spacing.sm, marginTop: spacing.xl },
  list: { gap: spacing.xs },
});
