import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Image, Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { AirGlow, AirRadar, HowButton, HowSheet } from '@/components/air/AirParts';
import { AppText } from '@/components/ui/AppText';
import { BackButton } from '@/components/ui/BackButton';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import type { AgentMessage, AirPlan, Currency } from '@/data/beli-types';
import { authenticate } from '@/lib/biometrics';
import { formatNumber } from '@/lib/format';
import { beli, ensureWorld } from '@/state/beli';
import { colors, noFocusRing, radius, spacing } from '@/theme/tokens';

type Local = { currency: 'ARS' | 'BRL' | 'COP' | 'USD'; amount: number };
const MONEY = (c: Currency, n: number) => (c === 'USD' ? `USD ${formatNumber(n, Number.isInteger(n) ? 0 : 2)}` : `$ ${formatNumber(n, 0)}`);
const LOCAL = (l: Local) => (l.currency === 'BRL' ? `R$ ${formatNumber(l.amount, 2)}` : l.currency === 'COP' ? `COP ${formatNumber(l.amount, 0)}` : MONEY(l.currency, l.amount));
const FROM = (l: Local) => (l.currency === 'BRL' ? 'sus reales' : l.currency === 'COP' ? 'sus pesos colombianos' : 'su cuenta');
const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const monthEs = (ym: string) => MONTHS[Number(ym.slice(5, 7)) - 1];

/** Ejemplos para tocar: uno por cada tipo de pedido. */
const EXAMPLES = [
  { label: 'Dividir el ticket del bar', text: 'Yo pedí la milanesa, Lu la hamburguesa y Cami la ensalada. Lo demás, entre las tres.', sample: true },
  { label: 'Vaquita para el asado', text: 'Cobrales 15 lucas a cada una para el asado del sábado.', sample: false },
  { label: 'Prestarle a Cami', text: 'Le presto USD 20 a Cami y me los devuelve en 2 cuotas.', sample: false },
];

type Step = 'form' | 'review' | 'waiting' | 'done';
type Photo = { uri: string; data: string; mediaType: string };
/** Lo que llega de cada una por Air (dividir y vaquita). */
type Incoming = { memberId: string; name: string; flag: string; currency: Currency; amount: number; local: Local };

/** Dictado en la web (Chrome y Safari lo traen). En el celular, el teclado ya tiene su micrófono. */
type Recognition = { lang: string; interimResults: boolean; onresult: (e: { results: { 0: { transcript: string } }[] }) => void; onend: () => void; start: () => void; stop: () => void };
function speechCtor(): (new () => Recognition) | null {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
  const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

/** Achica la foto antes de mandarla: alcanza para leer el ticket y el pedido pesa poco. */
async function prepare(asset: ImagePicker.ImagePickerAsset): Promise<Photo> {
  const out = await manipulateAsync(asset.uri, asset.width > 1400 ? [{ resize: { width: 1400 } }] : [], { compress: 0.6, format: SaveFormat.JPEG, base64: true });
  return { uri: out.uri, data: out.base64 ?? '', mediaType: 'image/jpeg' };
}

function incomingOf(plan: AirPlan): Incoming[] {
  if (plan.kind === 'split') return plan.split.parts.filter((p) => p.memberId !== 'anto' && p.amountArs > 0).map((p) => ({ memberId: p.memberId, name: p.name, flag: p.flag, currency: 'ARS', amount: p.amountArs, local: p.local }));
  if (plan.kind === 'pool') return plan.parts.filter((p) => p.memberId !== 'anto').map((p) => ({ memberId: p.memberId, name: p.name, flag: p.flag, currency: plan.currency, amount: p.amount, local: p.local }));
  return [];
}

/** Belo Air · Pedile algo a Beli: dividir un ticket o un monto, una vaquita o un préstamo con cuotas. */
export default function AirPedido() {
  const router = useRouter();
  const [how, setHow] = useState(false);
  const [step, setStep] = useState<Step>('form');
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [useSample, setUseSample] = useState(false);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [question, setQuestion] = useState<string | null>(null);
  const [plan, setPlan] = useState<AirPlan | null>(null);
  const [showLog, setShowLog] = useState(false);
  const [paid, setPaid] = useState<string[]>([]);
  const [listening, setListening] = useState(false);
  const rec = useRef<Recognition | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const Speech = speechCtor();

  useEffect(() => {
    ensureWorld().catch(() => undefined);
    const list = timers.current;
    return () => {
      list.forEach(clearTimeout);
      rec.current?.stop();
    };
  }, []);

  const pick = async (camera: boolean) => {
    setError(null);
    try {
      if (camera) {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) return setError('Sin permiso de cámara. Podés subir una foto o usar el ticket de ejemplo.');
      }
      const res = camera ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 1 }) : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
      if (res.canceled || !res.assets[0]) return;
      setPhoto(await prepare(res.assets[0]));
      setUseSample(false);
    } catch {
      setError('No pude abrir la foto. Probá con otra o usá el ticket de ejemplo.');
    }
  };

  const dictate = () => {
    if (!Speech) return;
    if (listening) return rec.current?.stop();
    const r = new Speech();
    r.lang = 'es-AR';
    r.interimResults = false;
    r.onresult = (e) => setText((t) => `${t ? `${t} ` : ''}${e.results[0][0].transcript}`.trim());
    r.onend = () => setListening(false);
    rec.current = r;
    setListening(true);
    r.start();
  };

  const ask = async () => {
    setBusy(true);
    setError(null);
    setQuestion(null);
    try {
      const p = await beli.airPlan(text, { image: photo && !useSample ? { data: photo.data, mediaType: photo.mediaType } : undefined, sampleTicket: useSample });
      if (p.kind === 'unclear') setQuestion(p.question);
      else {
        setPlan(p);
        setShowLog(false);
        setStep('review');
      }
    } catch {
      setError('Beli no pudo entender el pedido. Probá de nuevo.');
    } finally {
      setBusy(false);
    }
  };

  // Demo: las Belis de cada una le muestran su parte, cada una aprueba con Face ID y la plata llega por Air.
  const send = () => {
    if (!plan) return;
    const incoming = incomingOf(plan);
    setStep('waiting');
    setPaid([]);
    incoming.forEach((p, i) => {
      const t = setTimeout(async () => {
        try {
          await beli.airReceive(p.currency, p.amount, `${p.name} ${p.flag}`);
        } catch {
          // Si el backend no responde, se muestra igual: es la simulación de la otra app.
        }
        setPaid((x) => [...x, p.memberId]);
        if (i === incoming.length - 1) setTimeout(() => setStep('done'), 900);
      }, 2200 + i * 2000);
      timers.current.push(t);
    });
  };

  const lend = async () => {
    if (!plan || plan.kind !== 'loan') return;
    const auth = await authenticate(`Prestale ${MONEY(plan.currency, plan.amount)} a ${plan.to.name}`);
    if (!auth.ok) {
      if (auth.reason !== 'cancelled') setError('No pude confirmar con Face ID.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await beli.decide({ type: 'air_loan', memberId: plan.to.memberId, currency: plan.currency, amount: plan.amount, installments: plan.installments.length, purpose: plan.purpose });
      setStep('done');
    } catch {
      setError('No pude hacer el préstamo. Revisá tu saldo y probá de nuevo.');
    } finally {
      setBusy(false);
    }
  };

  const top = (
    <View style={styles.top}>
      <BackButton fallback="/inicio" />
      <HowButton onPress={() => setHow(true)} />
    </View>
  );

  // Préstamo hecho.
  if (step === 'done' && plan?.kind === 'loan') {
    return (
      <View style={styles.root}>
        <Screen footer={<Button variant="violet" label="Listo" onPress={() => router.dismissTo('/inicio')} />}>
          {top}
          <View style={styles.hero}>
            <AirRadar found />
            <AppText variant="title" align="center">
              Le prestaste {MONEY(plan.currency, plan.amount)} a {plan.to.name}
            </AppText>
            <AppText tone="muted" align="center">
              {plan.to.name} lo aprobó en su app. Su Beli te lo devuelve sola:
            </AppText>
          </View>
          <View style={styles.card}>
            {plan.installments.map((c, i) => (
              <View key={c.month} style={styles.rowBetween}>
                <AppText>
                  Cuota {i + 1} · 1° de {monthEs(c.month)}
                </AppText>
                <AppText tone="mint">+{MONEY(plan.currency, c.amount)}</AppText>
              </View>
            ))}
          </View>
        </Screen>
        <AirGlow found />
        <HowSheet open={how} onClose={() => setHow(false)} />
      </View>
    );
  }

  // Esperando que las demás aprueben (dividir y vaquita).
  if ((step === 'waiting' || step === 'done') && plan) {
    const incoming = incomingOf(plan);
    const total = incoming.reduce((s, p) => s + p.amount, 0);
    const ccy = incoming[0]?.currency ?? 'ARS';
    return (
      <View style={styles.root}>
        <Screen footer={step === 'done' ? <Button variant="violet" label="Listo" onPress={() => router.dismissTo('/inicio')} /> : null}>
          {top}
          <View style={styles.hero}>
            <AirRadar found={paid.length > 0} />
            <AppText variant="title" align="center">
              {step === 'done' ? `¡Te llegaron ${MONEY(ccy, total)}!` : 'Sus Belis les están mostrando su parte'}
            </AppText>
            <AppText tone="muted" align="center">
              Cada una aprueba en su app con Face ID. Nadie paga sin aprobar.
            </AppText>
          </View>
          <View style={styles.card}>
            {incoming.map((p) => {
              const ok = paid.includes(p.memberId);
              return (
                <View key={p.memberId} style={styles.rowBetween}>
                  <View style={styles.flex}>
                    <AppText variant="bodyStrong">
                      {p.flag} {p.name}
                    </AppText>
                    <AppText variant="caption" tone={ok ? 'mint' : 'dim'}>
                      {ok ? `Aprobó con Face ID · pagó ${LOCAL(p.local)}` : 'Esperando que apruebe…'}
                    </AppText>
                  </View>
                  <AppText variant="bodyStrong" tone={ok ? 'mint' : 'muted'}>
                    {ok ? '+' : ''}
                    {MONEY(p.currency, p.amount)}
                  </AppText>
                </View>
              );
            })}
          </View>
        </Screen>
        <AirGlow found={paid.length > 0} />
        <HowSheet open={how} onClose={() => setHow(false)} />
      </View>
    );
  }

  if (step === 'review' && plan && plan.kind !== 'unclear') {
    const notes = plan.kind === 'split' ? plan.split.notes : plan.notes;
    const log = plan.kind === 'split' ? plan.split.log : plan.log;
    const footer =
      plan.kind === 'loan' ? (
        <View style={styles.footer}>
          <Button variant="violet" label="Prestar con Face ID" onPress={lend} loading={busy} disabled={!plan.canAfford || busy} />
          <Button variant="link" label="Cambiar el pedido" onPress={() => setStep('form')} />
        </View>
      ) : (
        <View style={styles.footer}>
          <Button variant="violet" label="Mandar a sus Belis" onPress={send} />
          <Button variant="link" label="Cambiar el pedido" onPress={() => setStep('form')} />
        </View>
      );
    return (
      <View style={styles.root}>
        <Screen footer={footer}>
          {top}
          {plan.kind === 'split' ? <SplitReview plan={plan} /> : plan.kind === 'pool' ? <PoolReview plan={plan} /> : <LoanReview plan={plan} />}
          <View style={styles.notes}>
            {notes.map((n) => (
              <AppText key={n} variant="caption" tone="dim">
                · {n}
              </AppText>
            ))}
          </View>
          {error ? (
            <AppText variant="caption" tone="danger">
              {error}
            </AppText>
          ) : null}
          <Button variant="link" label={showLog ? 'Ocultar la charla entre Belis' : 'Ver qué se dijeron las Belis'} onPress={() => setShowLog((v) => !v)} />
          {showLog ? <Log log={log} /> : null}
        </Screen>
        <HowSheet open={how} onClose={() => setHow(false)} />
      </View>
    );
  }

  const ready = !!text.trim() || !!photo || useSample;
  return (
    <View style={styles.root}>
      <Screen footer={<Button variant="violet" label="Pedírselo a Beli" onPress={ask} loading={busy} disabled={!ready || busy} />}>
        {top}
        <View style={styles.head}>
          <AppText variant="title">Pedile algo a Beli</AppText>
          <AppText tone="muted">Dividir un ticket, armar una vaquita o prestar plata, con quien tenés cerca. Beli habla con sus Belis y cada una aprueba lo suyo.</AppText>
        </View>

        <View style={styles.card}>
          <View style={styles.inputRow}>
            <TextInput value={text} onChangeText={setText} placeholder={Platform.OS === 'web' ? 'Escribí o dictá tu pedido' : 'Escribí o usá el micrófono del teclado'} placeholderTextColor={colors.textDim} multiline style={styles.input} accessibilityLabel="Pedido para Beli" />
            {Speech ? (
              <Pressable onPress={dictate} accessibilityRole="button" accessibilityLabel={listening ? 'Dejar de dictar' : 'Dictar el pedido'} style={[styles.mic, listening && styles.micOn]}>
                <AppText variant="bodyStrong" tone={listening ? 'inverse' : 'default'}>
                  {listening ? '■' : '🎙'}
                </AppText>
              </Pressable>
            ) : null}
          </View>
          <View style={styles.chips}>
            {EXAMPLES.map((e) => (
              <Pressable
                key={e.label}
                onPress={() => {
                  setText(e.text);
                  setUseSample(e.sample);
                  if (e.sample) setPhoto(null);
                  setQuestion(null);
                }}
                accessibilityRole="button"
                accessibilityHint={e.text}
                style={styles.chip}>
                <AppText variant="caption">{e.label}</AppText>
              </Pressable>
            ))}
          </View>
          {question ? (
            <View style={styles.question}>
              <AppText variant="caption" tone="mint">
                Beli
              </AppText>
              <AppText variant="caption">{question}</AppText>
            </View>
          ) : null}
        </View>

        <View style={styles.card}>
          <AppText variant="bodyStrong">¿Es un ticket? Sumá la foto</AppText>
          {photo && !useSample ? <Image source={{ uri: photo.uri }} style={styles.photo} resizeMode="contain" accessibilityLabel="Foto del ticket" /> : null}
          {useSample ? (
            <View style={styles.sample}>
              <AppText variant="caption" tone="muted">
                Ticket de ejemplo: Cervecería del Puerto · Palermo · $ 83.600
              </AppText>
              <AppText variant="caption" tone="dim">
                Milanesa, hamburguesa, ensalada, papas, 3 pintas y agua, con servicio de mesa.
              </AppText>
            </View>
          ) : null}
          <View style={styles.actions}>
            {Platform.OS !== 'web' ? (
              <View style={styles.flex}>
                <Button variant="secondary" label="Sacar foto" onPress={() => pick(true)} />
              </View>
            ) : null}
            <View style={styles.flex}>
              <Button variant="secondary" label={Platform.OS === 'web' ? 'Subir foto' : 'Elegir foto'} onPress={() => pick(false)} />
            </View>
          </View>
          <Button variant="link" label={useSample ? 'Usando el ticket de ejemplo · quitar' : 'Usar el ticket de ejemplo'} onPress={() => setUseSample((v) => !v)} />
          <AppText variant="caption" tone="dim">
            Lu y Cami están cerca por Belo Air (simulado).
          </AppText>
        </View>
        {error ? (
          <AppText variant="caption" tone="danger">
            {error}
          </AppText>
        ) : null}
      </Screen>
      <HowSheet open={how} onClose={() => setHow(false)} />
    </View>
  );
}

function SplitReview({ plan }: { plan: Extract<AirPlan, { kind: 'split' }> }) {
  const { ticket: t, parts } = plan.split;
  return (
    <>
      <View style={styles.head}>
        <AppText variant="title">Así queda la cuenta</AppText>
        <AppText tone="muted">
          {t.store} · total {MONEY('ARS', t.totalArs)}
        </AppText>
      </View>
      <View style={styles.card}>
        {parts.map((p) => (
          <View key={p.memberId} style={styles.part}>
            <View style={styles.rowBetween}>
              <AppText variant="bodyStrong">
                {p.flag} {p.memberId === 'anto' ? 'Vos' : p.name}
              </AppText>
              <AppText variant="bodyStrong">{MONEY('ARS', p.amountArs)}</AppText>
            </View>
            {t.source !== 'monto' ? (
              <AppText variant="caption" tone="muted">
                {p.items.join(' · ')}
              </AppText>
            ) : null}
            {p.local.currency !== 'ARS' ? (
              <AppText variant="caption" tone="mint">
                Lo paga desde {FROM(p.local)}: {LOCAL(p.local)} (cotización de ejemplo)
              </AppText>
            ) : p.memberId === 'anto' ? (
              <AppText variant="caption" tone="dim">
                Ya lo pagaste vos.
              </AppText>
            ) : null}
          </View>
        ))}
      </View>
      {t.source !== 'monto' ? (
        <View style={styles.card}>
          <AppText variant="caption" tone="muted">
            Ticket {t.source === 'foto' ? '(leído de tu foto)' : '(de ejemplo)'}
          </AppText>
          {t.items.map((i) => (
            <View key={i.id} style={styles.rowBetween}>
              <AppText variant="caption" style={styles.flex}>
                {i.qty > 1 ? `${i.qty} × ` : ''}
                {i.name}
              </AppText>
              <AppText variant="caption">{MONEY('ARS', i.amountArs)}</AppText>
            </View>
          ))}
          {t.tipArs ? (
            <View style={styles.rowBetween}>
              <AppText variant="caption" tone="muted">
                Servicio / propina
              </AppText>
              <AppText variant="caption" tone="muted">
                {MONEY('ARS', t.tipArs)}
              </AppText>
            </View>
          ) : null}
        </View>
      ) : null}
    </>
  );
}

function PoolReview({ plan }: { plan: Extract<AirPlan, { kind: 'pool' }> }) {
  return (
    <>
      <View style={styles.head}>
        <AppText variant="title">Vaquita · {plan.purpose[0].toUpperCase() + plan.purpose.slice(1)}</AppText>
        <AppText tone="muted">
          {MONEY(plan.currency, plan.perPerson)} cada una · {MONEY(plan.currency, plan.perPerson * plan.parts.length)} en total
        </AppText>
      </View>
      <View style={styles.card}>
        {plan.parts.map((p) => (
          <View key={p.memberId} style={styles.part}>
            <View style={styles.rowBetween}>
              <AppText variant="bodyStrong">
                {p.flag} {p.memberId === 'anto' ? 'Vos' : p.name}
              </AppText>
              <AppText variant="bodyStrong">{MONEY(plan.currency, p.amount)}</AppText>
            </View>
            {p.memberId === 'anto' ? (
              <AppText variant="caption" tone="dim">
                Juntás vos: tu parte ya está.
              </AppText>
            ) : p.local.currency !== plan.currency ? (
              <AppText variant="caption" tone="mint">
                Lo paga desde {FROM(p.local)}: {LOCAL(p.local)} (cotización de ejemplo)
              </AppText>
            ) : null}
          </View>
        ))}
      </View>
    </>
  );
}

function LoanReview({ plan }: { plan: Extract<AirPlan, { kind: 'loan' }> }) {
  return (
    <>
      <View style={styles.head}>
        <AppText variant="title">
          Le prestás {MONEY(plan.currency, plan.amount)} a {plan.to.name} {plan.to.flag}
        </AppText>
        <AppText tone="muted">
          {plan.installments.length === 1 ? 'Te lo devuelve en 1 pago' : `Te lo devuelve en ${plan.installments.length} cuotas`}, sin interés. Lo hace su Beli sola.
        </AppText>
      </View>
      <View style={[styles.card, !plan.canAfford && styles.warn]}>
        {plan.installments.map((c, i) => (
          <View key={c.month} style={styles.rowBetween}>
            <AppText>
              Cuota {i + 1} · 1° de {monthEs(c.month)}
            </AppText>
            <AppText variant="bodyStrong">{MONEY(plan.currency, c.amount)}</AppText>
          </View>
        ))}
      </View>
    </>
  );
}

function Log({ log }: { log: AgentMessage[] }) {
  return (
    <View style={styles.notes}>
      {log.map((m, i) => {
        const mine = !/\b(Lu|Cami)$/.test(m.from); // la Beli de quien usa la demo
        return (
          <View key={i} style={[styles.bubble, mine ? styles.bubbleMine : styles.bubbleOther]}>
            <AppText variant="caption" tone={mine ? 'mint' : 'muted'}>
              {m.from}
            </AppText>
            <AppText variant="caption">{m.text}</AppText>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  head: { gap: spacing.xxs, marginTop: spacing.md, marginBottom: spacing.lg },
  hero: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.lg },
  card: { gap: spacing.sm, padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.surface, marginBottom: spacing.sm },
  warn: { borderWidth: 1, borderColor: colors.amber },
  footer: { gap: spacing.xs },
  actions: { flexDirection: 'row', gap: spacing.sm },
  photo: { width: '100%', height: 220, borderRadius: radius.md, backgroundColor: colors.surfaceRaised },
  sample: { gap: 2, padding: spacing.sm, borderRadius: radius.sm, backgroundColor: colors.surfaceRaised, borderWidth: 1, borderColor: colors.mint },
  inputRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  input: { flex: 1, minHeight: 104, padding: spacing.sm, borderRadius: radius.md, backgroundColor: colors.surfaceRaised, color: colors.text, fontSize: 15, textAlignVertical: 'top', ...noFocusRing },
  mic: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceRaised },
  micOn: { backgroundColor: colors.mint },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  chip: { paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.borderStrong },
  question: { gap: 2, padding: spacing.sm, borderRadius: radius.sm, backgroundColor: colors.mintSoft },
  part: { gap: 2, paddingVertical: spacing.xs },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  notes: { gap: spacing.xs, marginBottom: spacing.sm },
  bubble: { gap: 2, padding: spacing.sm, borderRadius: radius.sm, maxWidth: '88%' },
  bubbleMine: { alignSelf: 'flex-end', backgroundColor: colors.mintSoft },
  bubbleOther: { alignSelf: 'flex-start', backgroundColor: colors.surfaceRaised },
  flex: { flex: 1 },
});
