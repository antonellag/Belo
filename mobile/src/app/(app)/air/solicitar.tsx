import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Switch, TextInput, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';

import { AirGlow, AirRadar, HowButton, HowSheet } from '@/components/air/AirParts';
import { CheckIcon, ChevronDownIcon } from '@/components/brand/Icons';
import { AppText } from '@/components/ui/AppText';
import { BackButton } from '@/components/ui/BackButton';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { Sheet } from '@/components/ui/Sheet';
import { newRequestId, payLink, verifyCode, type AirRequest } from '@/lib/airLink';
import { formatNumber } from '@/lib/format';
import { beli, ensureWorld, useBeli } from '@/state/beli';
import { colors, motion, noFocusRing, radius, spacing, type } from '@/theme/tokens';

type Ccy = 'ARS' | 'USD';
const CCY: Record<Ccy, { code: string; symbol: string; name: string; dec: number }> = {
  ARS: { code: 'ARS', symbol: '$', name: 'Pesos', dec: 0 },
  USD: { code: 'USDT', symbol: '₮', name: 'Dólar digital', dec: 2 },
};
const fmt = (c: Ccy, n: number) => `${CCY[c].symbol} ${formatNumber(n, CCY[c].dec)}`;

/** Personas de la demo que "acercan su celular" y pagan la solicitud. */
const PAYERS = ['Lucía Fernández', 'Martín Gómez', 'Carolina Ríos', 'Juli Benítez', 'Tomás Acosta', 'Sofi Herrera', 'Nico Paz', 'Vale Castro', 'Fede Luna', 'Agus Ríos'];
/** En monto abierto, lo que elige pagar cada persona en la demo. */
const OPEN_AMOUNT: Record<Ccy, number> = { ARS: 15000, USD: 20 };

const parse = (t: string) => {
  const n = Number(t.replace(/\./g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : 0;
};

type Step = 'form' | 'waiting' | 'done';

/** Belo Air · Solicitar dinero: monto cerrado o abierto, en pesos o dólares, y se puede dividir entre personas. */
export default function AirSolicitar() {
  const router = useRouter();
  const [mode, setMode] = useState<'closed' | 'open'>('closed');
  const [ccy, setCcy] = useState<Ccy>('ARS');
  const [text, setText] = useState('');
  const [split, setSplit] = useState(false);
  const [people, setPeople] = useState(2);
  const [picker, setPicker] = useState(false);
  const [how, setHow] = useState(false);
  const [step, setStep] = useState<Step>('form');
  const [paid, setPaid] = useState<{ name: string; amount: number }[]>([]);
  const [found, setFound] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const { world } = useBeli();
  // Pedido real por QR: otro celular lo escanea, paga y le da un código a quien pide.
  const [request, setRequest] = useState<AirRequest | null>(null);
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [usedCodes, setUsedCodes] = useState<string[]>([]);
  const [simulating, setSimulating] = useState(false);

  useEffect(() => {
    ensureWorld().catch(() => undefined);
    const list = timers.current;
    return () => list.forEach(clearTimeout);
  }, []);

  const amount = parse(text);
  const payers = mode === 'closed' && split ? people : 1;
  const each = mode === 'closed' ? amount / payers : OPEN_AMOUNT[ccy];
  const valid = mode === 'open' || amount > 0;

  const onChange = (t: string) => {
    const clean = t.replace(/[^\d,]/g, '').replace(/,(?=.*,)/g, '');
    const [int, d] = clean.split(',');
    setText(d !== undefined ? `${int},${d.slice(0, CCY[ccy].dec)}` : int);
  };

  // Con monto cerrado, el pedido sale como QR para que otro celular lo pague de verdad.
  const start = () => {
    if (mode === 'open') return simulate();
    setPaid([]);
    setCode('');
    setCodeError(null);
    setUsedCodes([]);
    setSimulating(false);
    setRequest({ id: newRequestId(), name: world?.profile.name ?? 'Anto', tag: world?.profile.handle ?? '', amount: Math.round(each * 100) / 100, currency: ccy, concept: '' });
    setStep('waiting');
  };

  /** Quien pide escribe el código que le muestra el otro celular: si cierra, le llega la plata. */
  const confirmCode = async () => {
    if (!request || confirming) return;
    const clean = code.replace(/\D/g, '');
    if (usedCodes.includes(clean)) return setCodeError('Ese código ya lo usaste.');
    if (!verifyCode(request, clean)) return setCodeError('El código no coincide. Revisalo en el otro celular.');
    setConfirming(true);
    setCodeError(null);
    try {
      await beli.airReceive(ccy, request.amount, 'Pago por Belo Air');
      setUsedCodes((u) => [...u, clean]);
      setPaid((p) => [...p, { name: `Pago ${p.length + 1} · código ${clean}`, amount: request.amount }]);
      setCode('');
      setFound(true);
      timers.current.push(setTimeout(() => setFound(false), 1400));
      if (paid.length + 1 >= payers) setStep('done');
    } catch {
      setCodeError('No pude acreditarlo. Probá de nuevo.');
    } finally {
      setConfirming(false);
    }
  };

  // Simulación de la demo (un solo celular): cada tanto alguien acerca su celular y paga.
  const simulate = () => {
    setSimulating(true);
    setStep('waiting');
    setPaid([]);
    const pay = (i: number) => {
      const t = setTimeout(async () => {
        setFound(true);
        const value = Math.round(each * 100) / 100;
        try {
          await beli.airReceive(ccy, value, PAYERS[i]);
          setPaid((p) => [...p, { name: PAYERS[i], amount: value }]);
        } catch {
          // Si el backend no responde, la solicitud sigue esperando.
        }
        const t2 = setTimeout(() => {
          setFound(false);
          if (i + 1 < payers) pay(i + 1);
          else setStep('done');
        }, 1400);
        timers.current.push(t2);
      }, i === 0 ? 5000 : 3000);
      timers.current.push(t);
    };
    pay(0);
  };

  const cancel = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setFound(false);
    setRequest(null);
    setSimulating(false);
    setStep('form');
  };

  const total = paid.reduce((s, p) => s + p.amount, 0);
  const requestText = mode === 'open' ? `Monto abierto en ${CCY[ccy].name.toLowerCase()}` : split ? `${fmt(ccy, amount)} entre ${people}: ${fmt(ccy, each)} cada uno` : `Solicitás ${fmt(ccy, amount)}`;

  if (step !== 'form') {
    return (
      <View style={styles.root}>
        <Screen footer={step === 'done' ? <Button variant="violet" label="Listo" onPress={() => router.dismissTo('/inicio')} /> : <Button variant="secondary" label="Cancelar" onPress={cancel} />}>
          <View style={styles.top}>
            <BackButton fallback="/inicio" />
            <HowButton onPress={() => setHow(true)} />
          </View>
          <View style={styles.hero}>
            {request && !simulating && step === 'waiting' ? null : <AirRadar found={found || step === 'done'} />}
            <AppText variant="title" align="center">
              {step === 'done' ? `¡Recibiste ${fmt(ccy, total)}!` : request && !simulating ? 'Mostrale este QR a quien te paga' : 'Acercá tu celular al de la otra persona'}
            </AppText>
            <AppText tone="muted" align="center">
              {requestText}
            </AppText>
            {payers > 1 && step === 'waiting' ? (
              <AppText variant="caption" tone="mint">
                {paid.length} de {payers} ya te enviaron
              </AppText>
            ) : null}
          </View>
          {request && !simulating && step === 'waiting' ? (
            <View style={styles.qrBlock}>
              <View style={styles.qrCard} accessibilityLabel="Código QR del pedido para pagar desde otro celular">
                <QRCode value={payLink(request)} size={200} color="#050507" backgroundColor="#FFFFFF" />
              </View>
              <AppText variant="caption" tone="muted" align="center">
                Pedile que lo escanee con la cámara de su celular. Cuando pague, le aparece un código de 6 números.
              </AppText>
              <View style={styles.codeRow}>
                <TextInput
                  value={code}
                  onChangeText={(t) => {
                    setCode(t.replace(/\D/g, '').slice(0, 6));
                    setCodeError(null);
                  }}
                  placeholder="Código"
                  placeholderTextColor={colors.textDim}
                  keyboardType="number-pad"
                  maxLength={6}
                  onSubmitEditing={confirmCode}
                  style={styles.codeInput}
                  accessibilityLabel="Código de confirmación del pago"
                />
                <Button label="Confirmar" onPress={confirmCode} loading={confirming} disabled={code.length !== 6} />
              </View>
              {codeError ? (
                <AppText variant="caption" tone="danger" align="center" accessibilityLiveRegion="polite">
                  {codeError}
                </AppText>
              ) : null}
              <Button variant="link" label="Simular que alguien paga (demo con un solo celular)" onPress={() => { setRequest(null); simulate(); }} />
            </View>
          ) : null}
          {paid.length ? (
            <View style={styles.paid}>
              {paid.map((p) => (
                <View key={p.name} style={styles.paidRow}>
                  <AppText>{p.name}</AppText>
                  <AppText tone="mint">+{fmt(ccy, p.amount)}</AppText>
                </View>
              ))}
            </View>
          ) : null}
        </Screen>
        <AirGlow found={found || step === 'done'} />
      <HowSheet open={how} onClose={() => setHow(false)} />
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <Screen footer={<Button variant="violet" label="Solicitar" onPress={start} disabled={!valid} />}>
        <View style={styles.top}>
          <BackButton fallback="/inicio" />
          <HowButton onPress={() => setHow(true)} />
        </View>
        <View style={styles.head}>
          <AppText variant="title">¿Cuánto querés recibir?</AppText>
          <AppText tone="muted">Elegí el monto y la moneda</AppText>
        </View>

        <View style={styles.segment} accessibilityRole="tablist">
          {(['closed', 'open'] as const).map((m) => (
            <Pressable key={m} onPress={() => setMode(m)} accessibilityRole="tab" accessibilityState={{ selected: mode === m }} style={[styles.segItem, mode === m && styles.segOn]}>
              <AppText variant="bodyStrong" tone={mode === m ? 'default' : 'muted'}>
                {m === 'closed' ? 'Monto cerrado' : 'Monto abierto'}
              </AppText>
            </Pressable>
          ))}
        </View>

        <View style={styles.card}>
          {mode === 'closed' ? (
            <View style={styles.amountRow}>
              <TextInput value={text} onChangeText={onChange} placeholder="0" placeholderTextColor={colors.textDim} keyboardType="decimal-pad" style={styles.input} accessibilityLabel={`Monto en ${CCY[ccy].code}`} />
              <CcyPill ccy={ccy} onPress={() => setPicker(true)} />
            </View>
          ) : (
            <View style={styles.amountRow}>
              <AppText style={styles.flex} tone="muted">
                La otra persona elige cuánto te envía.
              </AppText>
              <CcyPill ccy={ccy} onPress={() => setPicker(true)} />
            </View>
          )}
        </View>

        {mode === 'closed' ? (
          <View style={styles.card}>
            <View style={styles.amountRow}>
              <View style={styles.flex}>
                <AppText variant="bodyStrong">Dividir entre personas</AppText>
                <AppText variant="caption" tone="muted">
                  Cada una acerca su celular y paga su parte
                </AppText>
              </View>
              <Switch value={split} onValueChange={setSplit} trackColor={{ true: colors.mint, false: colors.surfacePressed }} thumbColor={colors.white} accessibilityLabel="Dividir entre personas" />
            </View>
            {split ? (
              <View style={styles.amountRow}>
                <View style={styles.stepper}>
                  <Pressable onPress={() => setPeople((p) => Math.max(2, p - 1))} accessibilityRole="button" accessibilityLabel="Una persona menos" style={styles.stepBtn}>
                    <AppText variant="title">−</AppText>
                  </Pressable>
                  <AppText variant="bodyStrong" accessibilityLabel={`${people} personas`}>
                    {people} personas
                  </AppText>
                  <Pressable onPress={() => setPeople((p) => Math.min(10, p + 1))} accessibilityRole="button" accessibilityLabel="Una persona más" style={styles.stepBtn}>
                    <AppText variant="title">+</AppText>
                  </Pressable>
                </View>
                <AppText tone="mint">{amount > 0 ? `${fmt(ccy, each)} c/u` : ''}</AppText>
              </View>
            ) : null}
          </View>
        ) : null}
      </Screen>

      <Sheet open={picker} onClose={() => setPicker(false)}>
        <AppText variant="title">Elegí la moneda</AppText>
        <View style={styles.list}>
          {(['ARS', 'USD'] as Ccy[]).map((c) => (
            <Pressable
              key={c}
              onPress={() => {
                setCcy(c);
                setText('');
                setPicker(false);
              }}
              accessibilityRole="radio"
              accessibilityState={{ selected: ccy === c }}
              style={[styles.option, ccy === c && styles.optionOn]}>
              <AppText variant="bodyStrong" style={styles.flex}>
                {CCY[c].name} · {CCY[c].code}
              </AppText>
              {ccy === c ? <CheckIcon size={16} color={colors.mint} /> : null}
            </Pressable>
          ))}
        </View>
      </Sheet>
      <HowSheet open={how} onClose={() => setHow(false)} />
    </View>
  );
}

function CcyPill({ ccy, onPress }: { ccy: Ccy; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`Moneda: ${CCY[ccy].name}. Cambiar`} style={styles.pill}>
      <AppText variant="bodyStrong">{CCY[ccy].code}</AppText>
      <ChevronDownIcon size={16} color={colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  head: { gap: spacing.xxs, marginTop: spacing.md, marginBottom: spacing.lg },
  hero: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.lg },
  segment: { flexDirection: 'row', padding: 4, borderRadius: radius.pill, backgroundColor: colors.surface, marginBottom: spacing.md },
  segItem: { flex: 1, alignItems: 'center', paddingVertical: spacing.sm, borderRadius: radius.pill },
  segOn: { backgroundColor: colors.surfacePressed },
  card: { gap: spacing.md, padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.surface, marginBottom: spacing.sm },
  amountRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  input: { flex: 1, minWidth: 0, ...type.amount, color: colors.text, padding: 0, ...noFocusRing },
  pill: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingHorizontal: spacing.md, height: 40, borderRadius: radius.pill, backgroundColor: colors.surfaceRaised },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  stepBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceRaised },
  list: { gap: spacing.sm },
  option: { flexDirection: 'row', alignItems: 'center', padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.surfaceRaised, borderWidth: 1, borderColor: colors.transparent },
  optionOn: { borderColor: colors.mint },
  paid: { gap: spacing.xs, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.surface },
  qrBlock: { alignItems: 'center', gap: spacing.md, marginBottom: spacing.md },
  qrCard: { padding: spacing.md, borderRadius: radius.lg, backgroundColor: colors.white },
  codeRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, alignSelf: 'stretch' },
  codeInput: { flex: 1, minWidth: 0, height: 52, paddingHorizontal: spacing.md, borderRadius: radius.pill, backgroundColor: colors.surface, color: colors.text, fontSize: 18, letterSpacing: 2, ...noFocusRing },
  paidRow: { flexDirection: 'row', justifyContent: 'space-between' },
  flex: { flex: 1 },
  pressed: { transform: [{ scale: motion.pressScale }] },
});
