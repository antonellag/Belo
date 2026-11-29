import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { AirRadar, HowButton, HowSheet } from '@/components/air/AirParts';
import { PeoplePicker, type Picked } from '@/components/air/PeoplePicker';
import { AirIcon, AtIcon } from '@/components/brand/Icons';
import { AppText } from '@/components/ui/AppText';
import { BackButton } from '@/components/ui/BackButton';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { air, meOf } from '@/lib/airRelay';
import { authenticate } from '@/lib/biometrics';
import { formatNumber } from '@/lib/format';
import { airInbox, useAirInbox } from '@/state/airInbox';
import { ensureWorld, useBeli } from '@/state/beli';
import { useSession } from '@/state/session';
import { colors, noFocusRing, radius, sizes, spacing } from '@/theme/tokens';

type Ccy = 'ARS' | 'USD';
const fmt = (c: Ccy, n: number) => (c === 'USD' ? `USD ${formatNumber(n, Number.isInteger(n) ? 0 : 2)}` : `$ ${formatNumber(n, 0)}`);
const parse = (t: string) => Number(t.replace(/\./g, '').replace(',', '.')) || 0;

/**
 * Belo Air · Enviar dinero, de verdad: elegís a quién (cerca por Beli Air o por su belotag), el monto y
 * confirmás con Face ID. A su Beli le llega el aviso; cuando lo acepta, la plata sale sola de tu cuenta.
 */
export default function AirEnviar() {
  const router = useRouter();
  const { session } = useSession();
  const me = useMemo(() => (session ? meOf(session) : null), [session]);
  const { world } = useBeli();
  const { outgoing } = useAirInbox();
  const [how, setHow] = useState(false);
  const [ccy, setCcy] = useState<Ccy>('ARS');
  const [text, setText] = useState('');
  const [picker, setPicker] = useState<'air' | 'belotag' | null>(null);
  const [to, setTo] = useState<Picked | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentId, setSentId] = useState<string | null>(null);

  useEffect(() => {
    ensureWorld().catch(() => undefined);
  }, []);

  const amount = parse(text);
  const have = world?.balances[ccy] ?? 0;
  const sent = outgoing.find((r) => r.id === sentId);

  const send = async () => {
    if (!me || !to || !(amount > 0)) return;
    if (have + 0.001 < amount) return setError(`No te alcanza: tenés ${fmt(ccy, have)}.`);
    setBusy(true);
    setError(null);
    try {
      const auth = await authenticate(`Enviarle ${fmt(ccy, amount)} a ${to.name}`);
      if (!auth.ok) return setError('No se confirmó con Face ID.');
      const r = await air.send(me, { to: { tag: to.tag, name: to.name }, kind: 'pay', currency: ccy, amount, purpose: '', via: to.via });
      setSentId(r.id);
      void airInbox.refresh();
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : 'No pude mandarlo. Probá de nuevo.');
    } finally {
      setBusy(false);
    }
  };

  if (!me) return null;

  const status = !sent ? 'Mandando…' : sent.status === 'pending' ? `Esperando que ${to?.name ?? 'la otra persona'} lo acepte` : sent.status === 'approved' ? 'Aceptó · saliendo de tu cuenta' : sent.status === 'paid' ? 'Enviado · acreditando' : sent.status === 'done' ? '¡Le llegó!' : 'Lo rechazó';
  const finished = sent?.status === 'done' || sent?.status === 'rejected';

  return (
    <View style={styles.root}>
      <Screen footer={sentId ? <Button label={finished ? 'Listo' : 'Seguir en segundo plano'} variant={finished ? 'primary' : 'secondary'} onPress={() => router.dismissTo('/inicio')} /> : <Button label={busy ? 'Un momento…' : to ? `Enviar ${amount > 0 ? fmt(ccy, amount) : ''} con Face ID` : 'Elegí a quién'} onPress={send} disabled={busy || !to || !(amount > 0)} />}>
        <View style={styles.top}>
          <BackButton fallback="/inicio" />
          <HowButton onPress={() => setHow(true)} />
        </View>
        {sentId ? (
          <View style={styles.hero}>
            <AirRadar size={170} found={finished} />
            <AppText variant="title" align="center">
              {fmt(ccy, amount)} para {to?.name}
            </AppText>
            <AppText tone={sent?.status === 'done' ? 'mint' : sent?.status === 'rejected' ? 'danger' : 'muted'} align="center">
              {status}
            </AppText>
          </View>
        ) : (
          <View style={styles.form}>
            <AppText variant="title">Enviar dinero</AppText>
            <View style={styles.ccys}>
              {(['ARS', 'USD'] as const).map((c) => (
                <Pressable key={c} onPress={() => setCcy(c)} style={[styles.ccy, ccy === c && styles.ccyOn]} accessibilityRole="radio" accessibilityState={{ selected: ccy === c }}>
                  <AppText variant="caption" tone={ccy === c ? 'default' : 'muted'}>
                    {c === 'ARS' ? 'Pesos' : 'Dólares'}
                  </AppText>
                </Pressable>
              ))}
            </View>
            <TextInput value={text} onChangeText={(t) => setText(t.replace(/[^\d,]/g, ''))} placeholder={ccy === 'USD' ? 'USD 0' : '$ 0'} placeholderTextColor={colors.textDim} keyboardType="decimal-pad" style={[styles.amount, noFocusRing]} accessibilityLabel="Monto" />
            <AppText variant="caption" tone="dim">
              Tenés {fmt(ccy, have)} disponibles.
            </AppText>
            {to ? (
              <Pressable onPress={() => setPicker(to.via)} style={styles.to} accessibilityRole="button" accessibilityLabel="Cambiar a quién">
                <View style={styles.flex}>
                  <AppText variant="bodyStrong">{to.name}</AppText>
                  <AppText variant="caption" tone="dim">
                    ${to.tag} · {to.via === 'air' ? 'cerca' : 'por belotag'}
                  </AppText>
                </View>
                <AppText variant="caption" tone="mint">
                  Cambiar
                </AppText>
              </Pressable>
            ) : (
              <View style={styles.choose}>
                <Button label="Usar Beli Air" icon={<AirIcon size={20} color={colors.bg} />} onPress={() => setPicker('air')} />
                <Button label="Usar belotag" variant="secondary" icon={<AtIcon size={20} />} onPress={() => setPicker('belotag')} />
              </View>
            )}
            <AppText variant="caption" tone="dim">
              A su Beli le llega el aviso. Cuando lo acepta, la plata sale de tu cuenta y le llega al instante.
            </AppText>
            {error ? (
              <AppText variant="caption" tone="danger">
                {error}
              </AppText>
            ) : null}
          </View>
        )}
      </Screen>
      {picker ? (
        <PeoplePicker
          me={me}
          mode={picker}
          single
          onClose={() => setPicker(null)}
          onDone={(p) => {
            setTo(p[0] ?? null);
            setPicker(null);
          }}
        />
      ) : null}
      <HowSheet open={how} onClose={() => setHow(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  hero: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.lg },
  form: { gap: spacing.sm, paddingTop: spacing.md },
  ccys: { flexDirection: 'row', alignSelf: 'flex-start', padding: 4, borderRadius: radius.pill, backgroundColor: colors.surface },
  ccy: { paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: radius.pill },
  ccyOn: { backgroundColor: colors.surfacePressed },
  amount: { fontSize: 44, fontWeight: '300', color: colors.text, paddingVertical: spacing.sm, height: sizes.button + 24 },
  to: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.mint },
  choose: { gap: spacing.xs, marginTop: spacing.xs },
});
