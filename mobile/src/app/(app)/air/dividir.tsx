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
import type { SplitPart, TicketSplit } from '@/data/beli-types';
import { formatNumber } from '@/lib/format';
import { beli, ensureWorld } from '@/state/beli';
import { colors, noFocusRing, radius, spacing } from '@/theme/tokens';

const ARS = (n: number) => `$ ${formatNumber(n, 0)}`;
const LOCAL = (p: SplitPart) => (p.local.currency === 'BRL' ? `R$ ${formatNumber(p.local.amount, 2)}` : p.local.currency === 'COP' ? `COP ${formatNumber(p.local.amount, 0)}` : ARS(p.local.amount));
const SUGGESTION = 'Yo pedí la milanesa, Lu la hamburguesa y Cami la ensalada. Lo demás, entre las tres.';

type Step = 'form' | 'review' | 'waiting' | 'done';
type Photo = { uri: string; data: string; mediaType: string };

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

/** Belo Air · Dividir un ticket: foto + indicación → Beli arma la parte de cada una y se la manda a sus Belis. */
export default function AirDividir() {
  const router = useRouter();
  const [how, setHow] = useState(false);
  const [step, setStep] = useState<Step>('form');
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [useSample, setUseSample] = useState(false);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [split, setSplit] = useState<TicketSplit | null>(null);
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

  const divide = async () => {
    setBusy(true);
    setError(null);
    try {
      const s = await beli.splitTicket(text || 'Dividilo entre las tres.', photo && !useSample ? { data: photo.data, mediaType: photo.mediaType } : undefined);
      setSplit(s);
      setStep('review');
    } catch {
      setError('Beli no pudo leer el ticket. Probá de nuevo.');
    } finally {
      setBusy(false);
    }
  };

  // Demo: las Belis de Lu y Cami le muestran su parte a cada una, que aprueba con Face ID, y la plata llega por Air.
  const send = () => {
    if (!split) return;
    setStep('waiting');
    setPaid([]);
    const others = split.parts.filter((p) => p.memberId !== 'anto');
    others.forEach((p, i) => {
      const t = setTimeout(async () => {
        try {
          await beli.airReceive('ARS', p.amountArs, `${p.name} ${p.flag}`);
        } catch {
          // Si el backend no responde, se muestra igual: es la simulación de la otra app.
        }
        setPaid((x) => [...x, p.memberId]);
        if (i === others.length - 1) setTimeout(() => setStep('done'), 900);
      }, 2200 + i * 2000);
      timers.current.push(t);
    });
  };

  const total = split ? split.parts.filter((p) => p.memberId !== 'anto').reduce((s, p) => s + p.amountArs, 0) : 0;

  if (step === 'waiting' || step === 'done') {
    const others = split!.parts.filter((p) => p.memberId !== 'anto');
    return (
      <View style={styles.root}>
        <Screen footer={step === 'done' ? <Button variant="violet" label="Listo" onPress={() => router.dismissTo('/inicio')} /> : null}>
          <View style={styles.top}>
            <BackButton fallback="/inicio" />
            <HowButton onPress={() => setHow(true)} />
          </View>
          <View style={styles.hero}>
            <AirRadar found={paid.length > 0} />
            <AppText variant="title" align="center">
              {step === 'done' ? `¡Te devolvieron ${ARS(total)}!` : 'Las Belis de Lu y Cami les están mostrando su parte'}
            </AppText>
            <AppText tone="muted" align="center">
              Cada una aprueba en su app con Face ID. Nadie paga sin aprobar.
            </AppText>
          </View>
          <View style={styles.card}>
            {others.map((p) => {
              const ok = paid.includes(p.memberId);
              return (
                <View key={p.memberId} style={styles.rowBetween}>
                  <View style={styles.flex}>
                    <AppText variant="bodyStrong">
                      {p.flag} {p.name}
                    </AppText>
                    <AppText variant="caption" tone={ok ? 'mint' : 'dim'}>
                      {ok ? `Aprobó con Face ID · pagó ${LOCAL(p)}` : 'Esperando que apruebe…'}
                    </AppText>
                  </View>
                  <AppText variant="bodyStrong" tone={ok ? 'mint' : 'muted'}>
                    {ok ? '+' : ''}
                    {ARS(p.amountArs)}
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

  if (step === 'review' && split) {
    const t = split.ticket;
    return (
      <View style={styles.root}>
        <Screen
          footer={
            <View style={styles.footer}>
              <Button variant="violet" label="Mandar a sus Belis" onPress={send} />
              <Button variant="link" label="Cambiar la indicación" onPress={() => setStep('form')} />
            </View>
          }>
          <View style={styles.top}>
            <BackButton fallback="/inicio" />
            <HowButton onPress={() => setHow(true)} />
          </View>
          <View style={styles.head}>
            <AppText variant="title">Así queda la cuenta</AppText>
            <AppText tone="muted">
              {t.store} · total {ARS(t.totalArs)}
            </AppText>
          </View>

          <View style={styles.card}>
            {split.parts.map((p) => (
              <View key={p.memberId} style={styles.part}>
                <View style={styles.rowBetween}>
                  <AppText variant="bodyStrong">
                    {p.flag} {p.memberId === 'anto' ? 'Vos' : p.name}
                  </AppText>
                  <AppText variant="bodyStrong">{ARS(p.amountArs)}</AppText>
                </View>
                <AppText variant="caption" tone="muted">
                  {p.items.join(' · ')}
                </AppText>
                {p.local.currency !== 'ARS' ? (
                  <AppText variant="caption" tone="mint">
                    Lo paga desde {p.local.currency === 'BRL' ? 'sus reales' : 'sus pesos colombianos'}: {LOCAL(p)} (cotización de ejemplo)
                  </AppText>
                ) : p.memberId === 'anto' ? (
                  <AppText variant="caption" tone="dim">
                    Ya lo pagaste con la cuenta.
                  </AppText>
                ) : null}
              </View>
            ))}
          </View>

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
                <AppText variant="caption">{ARS(i.amountArs)}</AppText>
              </View>
            ))}
            {t.tipArs ? (
              <View style={styles.rowBetween}>
                <AppText variant="caption" tone="muted">
                  Servicio / propina
                </AppText>
                <AppText variant="caption" tone="muted">
                  {ARS(t.tipArs)}
                </AppText>
              </View>
            ) : null}
          </View>

          <View style={styles.notes}>
            {split.notes.map((n) => (
              <AppText key={n} variant="caption" tone="dim">
                · {n}
              </AppText>
            ))}
          </View>

          <Button variant="link" label={showLog ? 'Ocultar la charla entre Belis' : 'Ver qué se dijeron las Belis'} onPress={() => setShowLog((v) => !v)} />
          {showLog ? (
            <View style={styles.notes}>
              {split.log.map((m, i) => {
                const mine = m.from.endsWith('Anto');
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
          ) : null}
        </Screen>
        <HowSheet open={how} onClose={() => setHow(false)} />
      </View>
    );
  }

  const ready = !!photo || useSample;
  return (
    <View style={styles.root}>
      <Screen footer={<Button variant="violet" label="Dividir con Beli" onPress={divide} loading={busy} disabled={!ready || busy} />}>
        <View style={styles.top}>
          <BackButton fallback="/inicio" />
          <HowButton onPress={() => setHow(true)} />
        </View>
        <View style={styles.head}>
          <AppText variant="title">Dividir un ticket</AppText>
          <AppText tone="muted">Beli lee el ticket, arma la parte de cada una y se la pide a sus Belis por Belo Air.</AppText>
        </View>

        <View style={styles.card}>
          <AppText variant="bodyStrong">1. El ticket</AppText>
          {photo && !useSample ? <Image source={{ uri: photo.uri }} style={styles.photo} resizeMode="contain" accessibilityLabel="Foto del ticket" /> : null}
          {useSample ? (
            <View style={styles.sample}>
              <AppText variant="caption" tone="muted">
                Cervecería del Puerto · Palermo · total $ 83.600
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
          <Button
            variant="link"
            label={useSample ? 'Usando el ticket de ejemplo' : 'Usar el ticket de ejemplo'}
            onPress={() => {
              setUseSample(true);
              if (!text) setText(SUGGESTION);
            }}
          />
        </View>

        <View style={styles.card}>
          <AppText variant="bodyStrong">2. Decile a Beli quién pidió qué</AppText>
          <View style={styles.inputRow}>
            <TextInput value={text} onChangeText={setText} placeholder={Platform.OS === 'web' ? 'Escribí o dictá: «yo pedí la milanesa…»' : 'Escribí o usá el micrófono del teclado'} placeholderTextColor={colors.textDim} multiline style={styles.input} accessibilityLabel="Indicación para dividir" />
            {Speech ? (
              <Pressable onPress={dictate} accessibilityRole="button" accessibilityLabel={listening ? 'Dejar de dictar' : 'Dictar la indicación'} style={[styles.mic, listening && styles.micOn]}>
                <AppText variant="bodyStrong" tone={listening ? 'inverse' : 'default'}>
                  {listening ? '■' : '🎙'}
                </AppText>
              </Pressable>
            ) : null}
          </View>
          {!text ? (
            <Pressable onPress={() => setText(SUGGESTION)} accessibilityRole="button" style={styles.chip}>
              <AppText variant="caption">{SUGGESTION}</AppText>
            </Pressable>
          ) : null}
          <AppText variant="caption" tone="dim">
            Lo que no digas de quién es, se divide entre las tres. Lu y Cami están cerca por Belo Air (simulado).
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

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  head: { gap: spacing.xxs, marginTop: spacing.md, marginBottom: spacing.lg },
  hero: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.lg },
  card: { gap: spacing.sm, padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.surface, marginBottom: spacing.sm },
  footer: { gap: spacing.xs },
  actions: { flexDirection: 'row', gap: spacing.sm },
  photo: { width: '100%', height: 220, borderRadius: radius.md, backgroundColor: colors.surfaceRaised },
  sample: { gap: 2, padding: spacing.sm, borderRadius: radius.sm, backgroundColor: colors.surfaceRaised, borderWidth: 1, borderColor: colors.mint },
  inputRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  input: { flex: 1, minHeight: 104, padding: spacing.sm, borderRadius: radius.md, backgroundColor: colors.surfaceRaised, color: colors.text, fontSize: 15, textAlignVertical: 'top', ...noFocusRing },
  mic: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceRaised },
  micOn: { backgroundColor: colors.mint },
  chip: { padding: spacing.sm, borderRadius: radius.md, borderWidth: 1, borderColor: colors.borderStrong },
  part: { gap: 2, paddingVertical: spacing.xs },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  notes: { gap: spacing.xs, marginBottom: spacing.sm },
  bubble: { gap: 2, padding: spacing.sm, borderRadius: radius.sm, maxWidth: '88%' },
  bubbleMine: { alignSelf: 'flex-end', backgroundColor: colors.mintSoft },
  bubbleOther: { alignSelf: 'flex-start', backgroundColor: colors.surfaceRaised },
  flex: { flex: 1 },
});
