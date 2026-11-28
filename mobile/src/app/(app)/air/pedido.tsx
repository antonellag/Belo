import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Image, Platform, Pressable, ScrollView, StyleSheet, TextInput, View, type ScrollViewInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { HowButton, HowSheet } from '@/components/air/AirParts';
import { PeoplePicker, type Picked } from '@/components/air/PeoplePicker';
import { Beli } from '@/components/brand/Beli';
import { AirIcon, AtIcon, CameraIcon, CheckIcon, ClipIcon, CloseIcon, MicIcon, SendIcon } from '@/components/brand/Icons';
import { AppText } from '@/components/ui/AppText';
import { BackButton } from '@/components/ui/BackButton';
import { Button } from '@/components/ui/Button';
import type { AirIntent, Currency } from '@/data/beli-types';
import { authenticate } from '@/lib/biometrics';
import { formatNumber } from '@/lib/format';
import { air, meOf, type AirRequest } from '@/lib/airRelay';
import { airInbox, useAirInbox } from '@/state/airInbox';
import { beli, ensureWorld, useBeli } from '@/state/beli';
import { useSession } from '@/state/session';
import { colors, noFocusRing, radius, sizes, spacing } from '@/theme/tokens';

const MONEY = (c: Currency, n: number) => (c === 'USD' ? `USD ${formatNumber(n, Number.isInteger(n) ? 0 : 2)}` : `$ ${formatNumber(Math.round(n), 0)}`);

/** Ejemplos para tocar: uno por tipo de pedido. Ninguno nombra a nadie: las personas se eligen después. */
const EXAMPLES = [
  { label: 'Dividir una cuenta', text: 'Dividí la cena de $ 60.000 entre los que estamos.' },
  { label: 'Armar una vaquita', text: 'Armá una vaquita de $ 15.000 cada uno para el asado.' },
  { label: 'Prestar plata', text: 'Le presto USD 20 a alguien y me los devuelve en 2 cuotas.' },
  { label: 'Leer un ticket de ejemplo', text: 'Dividí este ticket en partes iguales.', sample: true },
];

type Photo = { uri: string; data: string; mediaType: string };
type Msg = { id: string; from: 'me' | 'beli'; text: string; photo?: string };
type Ready = Extract<AirIntent, { kind: 'split' | 'pool' | 'loan' }>;
type Step = 'chat' | 'review' | 'sent';

/** Dictado del navegador (Chrome y Safari). Si no está, se usa el micrófono del teclado. */
type Recognition = { lang: string; interimResults: boolean; continuous: boolean; onresult: (e: { results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean }> }) => void; onerror: (e: { error: string }) => void; onend: () => void; start: () => void; stop: () => void };
function speechCtor(): (new () => Recognition) | null {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
  const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

/** Achica la foto antes de mandarla: alcanza para leer el ticket y pesa poco. */
async function prepare(asset: ImagePicker.ImagePickerAsset): Promise<Photo> {
  const out = await manipulateAsync(asset.uri, asset.width > 1400 ? [{ resize: { width: 1400 } }] : [], { compress: 0.6, format: SaveFormat.JPEG, base64: true });
  return { uri: out.uri, data: out.base64 ?? '', mediaType: 'image/jpeg' };
}

const what = (it: Ready) =>
  it.kind === 'split' ? `dividir ${MONEY(it.currency, it.amount)}${it.purpose ? ` de ${it.purpose}` : ''}` : it.kind === 'pool' ? `una vaquita de ${MONEY(it.currency, it.amount)} cada uno${it.purpose ? ` para ${it.purpose}` : ''}` : `prestar ${MONEY(it.currency, it.amount)}${it.installments > 1 ? ` en ${it.installments} cuotas` : ''}${it.purpose ? ` para ${it.purpose}` : ''}`;

/**
 * Belo Air · Pedile algo a Beli. Le contás (escribiendo, con audio o con la foto del ticket) qué querés hacer,
 * elegís con quién (cerca por Beli Air, o por belotag) y a la Beli de cada persona le llega el pedido.
 * Cuando lo aprueba con Face ID, la plata se mueve sola en las dos cuentas.
 */
export default function AirPedido() {
  const router = useRouter();
  const { session } = useSession();
  const { world } = useBeli();
  const me = useMemo(() => (session ? meOf(session) : null), [session]);
  const { outgoing } = useAirInbox();
  const [how, setHow] = useState(false);
  const [step, setStep] = useState<Step>('chat');
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const { texto } = useLocalSearchParams<{ texto?: string }>();
  const [text, setText] = useState(typeof texto === 'string' ? texto.slice(0, 200) : '');
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [intent, setIntent] = useState<Ready | null>(null);
  const [picker, setPicker] = useState<'air' | 'belotag' | null>(null);
  const [people, setPeople] = useState<Picked[]>([]);
  const [meIn, setMeIn] = useState(true);
  const [sentIds, setSentIds] = useState<string[]>([]);
  const [listening, setListening] = useState(false);
  const rec = useRef<Recognition | null>(null);
  const scroll = useRef<ScrollViewInstance>(null);
  const Speech = speechCtor();

  useEffect(() => {
    ensureWorld().catch(() => undefined);
    return () => rec.current?.stop();
  }, []);

  useEffect(() => {
    const t = setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 60);
    return () => clearTimeout(t);
  }, [msgs.length, busy, step, intent]);

  const say = (from: Msg['from'], t: string, p?: string) => setMsgs((m) => [...m, { id: `${Date.now()}-${m.length}`, from, text: t, photo: p }]);

  const pick = async (camera: boolean) => {
    setError(null);
    try {
      if (camera && Platform.OS !== 'web') {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) return setError('Sin permiso de cámara. Podés adjuntar una foto.');
      }
      const res = camera ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 1 }) : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
      if (res.canceled || !res.assets[0]) return;
      setPhoto(await prepare(res.assets[0]));
    } catch {
      setError('No pude abrir la foto. Probá con otra.');
    }
  };

  const dictate = () => {
    setError(null);
    if (!Speech) return setError('Este navegador no deja dictar. Usá el micrófono del teclado.');
    if (listening) return rec.current?.stop();
    const r = new Speech();
    r.lang = 'es-AR';
    r.interimResults = false;
    r.continuous = false;
    r.onresult = (e) => {
      const said = Array.from(e.results)
        .map((x) => x[0].transcript)
        .join(' ')
        .trim();
      if (said) setText((t) => `${t ? `${t} ` : ''}${said}`);
    };
    r.onerror = (e) => setError(e.error === 'not-allowed' ? 'Sin permiso de micrófono. Activalo en el navegador o usá el del teclado.' : 'No te escuché bien. Probá de nuevo.');
    r.onend = () => setListening(false);
    rec.current = r;
    setListening(true);
    try {
      r.start();
    } catch {
      setListening(false);
    }
  };

  const ask = async (value: string, sample = false) => {
    const t = value.trim();
    if ((!t && !photo && !sample) || busy) return;
    setError(null);
    say('me', t || (sample ? 'Usá el ticket de ejemplo.' : 'Mirá esta foto.'), photo?.uri);
    const image = photo ? { data: photo.data, mediaType: photo.mediaType } : undefined;
    setText('');
    setPhoto(null);
    setIntent(null);
    setBusy(true);
    try {
      // Si ya había una pregunta, Beli lee todo lo que se dijo junto.
      const context = [...msgs.filter((m) => m.from === 'me').map((m) => m.text), t].join('. ').slice(-400);
      const it = await beli.airIntent(context, { image, sampleTicket: sample });
      if (it.kind === 'unclear') say('beli', it.question);
      else {
        setIntent(it);
        say('beli', `Entendí: ${what(it)}. ${it.kind === 'loan' ? '¿A quién se lo prestás?' : '¿Con quién?'} Buscalos cerca con Beli Air, o por su belotag.`);
      }
    } catch {
      say('beli', 'No pude entender el pedido. Probá de nuevo.');
    } finally {
      setBusy(false);
    }
  };

  // Lo que le toca a cada uno.
  const shares = useMemo(() => {
    if (!intent || !people.length) return [];
    if (intent.kind === 'loan') return people.slice(0, 1).map((p) => ({ person: p, amount: intent.amount }));
    if (intent.kind === 'pool') return people.map((p) => ({ person: p, amount: intent.amount }));
    const n = people.length + (meIn ? 1 : 0);
    const each = intent.currency === 'USD' ? Math.round((intent.amount / n) * 100) / 100 : Math.round(intent.amount / n);
    return people.map((p) => ({ person: p, amount: each }));
  }, [intent, people, meIn]);

  const send = async () => {
    if (!intent || !me || !shares.length) return;
    setBusy(true);
    setError(null);
    try {
      if (intent.kind === 'loan') {
        const bal = world?.balances[intent.currency] ?? 0;
        if (bal + 0.001 < intent.amount) return setError(`No te alcanza: tenés ${MONEY(intent.currency, bal)}.`);
        const auth = await authenticate(`Prestarle ${MONEY(intent.currency, intent.amount)} a ${shares[0].person.name}`);
        if (!auth.ok) return setError('No se confirmó con Face ID.');
      }
      const ids: string[] = [];
      for (const s of shares) {
        const r = await air.send(me, { to: { tag: s.person.tag, name: s.person.name }, kind: intent.kind === 'loan' ? 'loan' : 'charge', currency: intent.currency, amount: s.amount, purpose: intent.purpose, installments: intent.kind === 'loan' ? intent.installments : undefined, via: s.person.via });
        ids.push(r.id);
      }
      setSentIds(ids);
      setStep('sent');
      void airInbox.refresh();
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : 'No pude mandar los pedidos. Probá de nuevo.');
    } finally {
      setBusy(false);
    }
  };

  const sent: AirRequest[] = sentIds.map((id) => outgoing.find((r) => r.id === id)).filter((r): r is AirRequest => !!r);
  const finished = sent.length === sentIds.length && sent.every((r) => r.status === 'done' || r.status === 'rejected');

  if (!me) return null;

  return (
    <View style={styles.root}>
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <View style={styles.top}>
          <BackButton fallback="/inicio" />
          <AppText variant="bodyStrong">Pedile algo a Beli</AppText>
          <HowButton onPress={() => setHow(true)} />
        </View>

        <ScrollView ref={scroll} style={styles.flex} contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          {step === 'chat' ? (
            <>
              {msgs.length === 0 ? (
                <View style={styles.intro}>
                  <Beli size={64} mood="happy" color={(world?.profile.beliColor as never) ?? 'violeta'} float />
                  <AppText variant="title" align="center">
                    ¿Qué hacemos?
                  </AppText>
                  <AppText tone="muted" align="center">
                    Contame qué querés hacer con la gente que tenés cerca: dividir una cuenta, armar una vaquita o prestar plata. Podés escribir, mandarme un audio o sacarle una foto al ticket.
                  </AppText>
                  <View style={styles.examples}>
                    {EXAMPLES.map((e) => (
                      <Pressable key={e.label} onPress={() => (e.sample ? ask(e.text, true) : setText(e.text))} style={({ pressed }) => [styles.example, pressed && styles.pressed]} accessibilityRole="button">
                        <AppText variant="caption" tone="mint">
                          {e.label}
                        </AppText>
                        <AppText variant="caption" tone="muted">
                          «{e.text}»
                        </AppText>
                      </Pressable>
                    ))}
                  </View>
                </View>
              ) : null}
              {msgs.map((m) => (
                <View key={m.id} style={[styles.bubble, m.from === 'me' ? styles.mine : styles.beli]}>
                  {m.photo ? <Image source={{ uri: m.photo }} style={styles.bubblePhoto} accessibilityLabel="Foto del ticket" /> : null}
                  <AppText>{m.text}</AppText>
                </View>
              ))}
              {busy ? (
                <View style={[styles.bubble, styles.beli]}>
                  <AppText tone="muted">Beli está leyendo…</AppText>
                </View>
              ) : null}
              {intent && !busy ? (
                <View style={styles.choose}>
                  <Button label="Usar Beli Air" icon={<AirIcon size={20} color={colors.bg} />} onPress={() => setPicker('air')} />
                  <Button label="Usar belotag" variant="secondary" icon={<AtIcon size={20} />} onPress={() => setPicker('belotag')} />
                </View>
              ) : null}
            </>
          ) : null}

          {step === 'review' && intent ? (
            <View style={styles.review}>
              <AppText variant="caption" tone="mint">
                {intent.kind === 'split' ? 'Dividir' : intent.kind === 'pool' ? 'Vaquita' : 'Préstamo'}
                {intent.purpose ? ` · ${intent.purpose}` : ''}
              </AppText>
              <AppText variant="title">{intent.kind === 'loan' ? `Le prestás ${MONEY(intent.currency, intent.amount)}` : `Total ${MONEY(intent.currency, intent.kind === 'pool' ? intent.amount * (people.length + 1) : intent.amount)}`}</AppText>
              {intent.kind === 'split' ? (
                <Pressable onPress={() => setMeIn((v) => !v)} style={styles.toggle} accessibilityRole="checkbox" accessibilityState={{ checked: meIn }}>
                  <View style={[styles.check, meIn && styles.checkOn]}>{meIn ? <CheckIcon size={14} color={colors.bg} /> : null}</View>
                  <AppText>Yo también pongo mi parte</AppText>
                </Pressable>
              ) : null}
              {shares.map((s) => (
                <View key={s.person.tag} style={styles.share}>
                  <View style={styles.flex}>
                    <AppText variant="bodyStrong">{s.person.name}</AppText>
                    <AppText variant="caption" tone="dim">
                      ${s.person.tag} · {s.person.via === 'air' ? 'cerca' : 'por belotag'}
                    </AppText>
                  </View>
                  <AppText variant="bodyStrong">{MONEY(intent.currency, s.amount)}</AppText>
                </View>
              ))}
              <AppText variant="caption" tone="dim">
                {intent.kind === 'loan'
                  ? `Cuando lo acepte, sale de tu cuenta y le llega al instante.${intent.installments > 1 ? ` Te lo devuelve en ${intent.installments} cuotas sin interés.` : ''}`
                  : 'A la Beli de cada persona le llega el pedido. Cuando lo aprueba con Face ID, la plata entra sola a tu cuenta.'}
              </AppText>
              <Button label={busy ? 'Mandando…' : intent.kind === 'loan' ? 'Prestar con Face ID' : `Mandar ${shares.length === 1 ? 'el pedido' : `${shares.length} pedidos`}`} onPress={send} disabled={busy || !shares.length} />
              <Button label="Cambiar personas" variant="secondary" onPress={() => setPicker(people[0]?.via ?? 'air')} />
            </View>
          ) : null}

          {step === 'sent' ? (
            <View style={styles.review}>
              <Beli size={56} mood={finished ? 'happy' : 'idle'} color={(world?.profile.beliColor as never) ?? 'violeta'} float={!finished} />
              <AppText variant="title">{finished ? 'Listo' : 'Esperando que aprueben'}</AppText>
              <AppText tone="muted">{finished ? 'Ya está todo: la plata quedó en las cuentas.' : 'A la Beli de cada persona le llegó tu pedido. Esto se actualiza solo.'}</AppText>
              {sentIds.map((id) => {
                const r = sent.find((x) => x.id === id);
                const label = !r ? 'Mandando…' : r.status === 'pending' ? 'Esperando su OK' : r.status === 'approved' ? 'Aceptó · moviendo la plata' : r.status === 'paid' ? 'Pagó · acreditando' : r.status === 'done' ? (r.kind === 'loan' ? 'Le llegó' : 'Te llegó') : 'Rechazó';
                return (
                  <View key={id} style={styles.share}>
                    <View style={styles.flex}>
                      <AppText variant="bodyStrong">{r?.to.name ?? '…'}</AppText>
                      <AppText variant="caption" tone={r?.status === 'done' ? 'mint' : r?.status === 'rejected' ? 'danger' : 'dim'}>
                        {label}
                      </AppText>
                    </View>
                    {r ? <AppText variant="bodyStrong">{MONEY(r.currency, r.amount)}</AppText> : null}
                  </View>
                );
              })}
              <Button label={finished ? 'Volver a Air' : 'Seguir en segundo plano'} variant={finished ? 'primary' : 'secondary'} onPress={() => router.replace('/air')} />
            </View>
          ) : null}
          {error ? (
            <AppText variant="caption" tone="danger">
              {error}
            </AppText>
          ) : null}
        </ScrollView>

        {step === 'chat' ? (
          <View style={styles.composer}>
            {photo ? (
              <View style={styles.attached}>
                <Image source={{ uri: photo.uri }} style={styles.thumb} accessibilityLabel="Foto adjunta" />
                <AppText variant="caption" tone="muted" style={styles.flex}>
                  Foto lista para mandar
                </AppText>
                <Pressable onPress={() => setPhoto(null)} accessibilityRole="button" accessibilityLabel="Quitar la foto" style={styles.iconBtn}>
                  <CloseIcon size={18} />
                </Pressable>
              </View>
            ) : null}
            {/* El texto ocupa todo el ancho, arriba; los botones van abajo. */}
            <TextInput
              value={text}
              onChangeText={setText}
              placeholder={listening ? 'Te escucho…' : 'Escribile a Beli'}
              placeholderTextColor={colors.textDim}
              multiline
              style={[styles.input, noFocusRing]}
              onKeyPress={(e) => {
                const k = e.nativeEvent as unknown as { key: string; shiftKey?: boolean };
                if (Platform.OS === 'web' && k.key === 'Enter' && !k.shiftKey) {
                  (e as unknown as { preventDefault: () => void }).preventDefault();
                  void ask(text);
                }
              }}
              accessibilityLabel="Pedido para Beli"
            />
            <View style={styles.bar}>
              <Pressable onPress={() => pick(true)} style={styles.iconBtn} accessibilityRole="button" accessibilityLabel="Sacar una foto">
                <CameraIcon size={22} />
              </Pressable>
              <Pressable onPress={() => pick(false)} style={styles.iconBtn} accessibilityRole="button" accessibilityLabel="Adjuntar una foto">
                <ClipIcon size={22} />
              </Pressable>
              <View style={styles.flex} />
              <Pressable onPress={dictate} style={[styles.iconBtn, listening && styles.listening]} accessibilityRole="button" accessibilityLabel={listening ? 'Dejar de escuchar' : 'Dictar con la voz'}>
                <MicIcon size={22} color={listening ? colors.bg : colors.text} />
              </Pressable>
              <Pressable onPress={() => ask(text)} disabled={!text.trim() && !photo} style={[styles.iconBtn, styles.sendBtn, !text.trim() && !photo && styles.sendOff]} accessibilityRole="button" accessibilityLabel="Mandar">
                <SendIcon size={20} color={colors.bg} />
              </Pressable>
            </View>
          </View>
        ) : null}
      </SafeAreaView>

      {picker ? (
        <PeoplePicker
          me={me}
          mode={picker}
          single={intent?.kind === 'loan'}
          onClose={() => setPicker(null)}
          onDone={(p) => {
            setPeople(p);
            setPicker(null);
            setStep('review');
          }}
        />
      ) : null}
      <HowSheet open={how} onClose={() => setHow(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  safe: { flex: 1 },
  flex: { flex: 1 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingVertical: spacing.xs },
  body: { padding: spacing.lg, gap: spacing.sm, flexGrow: 1 },
  intro: { alignItems: 'center', gap: spacing.sm, paddingTop: spacing.md },
  examples: { alignSelf: 'stretch', gap: spacing.xs, marginTop: spacing.sm },
  example: { padding: spacing.sm, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, gap: 2 },
  pressed: { opacity: 0.8 },
  bubble: { maxWidth: '86%', padding: spacing.sm, paddingHorizontal: spacing.md, borderRadius: radius.md, gap: spacing.xs },
  mine: { alignSelf: 'flex-end', backgroundColor: colors.violet },
  beli: { alignSelf: 'flex-start', backgroundColor: colors.surface },
  bubblePhoto: { width: 180, height: 220, borderRadius: radius.sm },
  choose: { gap: spacing.xs, marginTop: spacing.xs },
  review: { gap: spacing.sm },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xs },
  check: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  checkOn: { backgroundColor: colors.mint, borderColor: colors.mint },
  share: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.sm, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  composer: { paddingHorizontal: spacing.md, paddingBottom: spacing.sm, paddingTop: spacing.xs, gap: spacing.xs, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.bg },
  attached: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  thumb: { width: 44, height: 44, borderRadius: radius.sm },
  bar: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  input: { minHeight: sizes.iconButton, maxHeight: 140, paddingHorizontal: spacing.md, paddingVertical: 11, borderRadius: radius.lg, backgroundColor: colors.surface, color: colors.text, fontSize: 16 },
  iconBtn: { width: sizes.iconButton, height: sizes.iconButton, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  sendBtn: { backgroundColor: colors.mint },
  listening: { backgroundColor: colors.mint },
  sendOff: { opacity: 0.35 },
});
