import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View, type ScrollViewInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BeliCard } from '@/components/beli/BeliCards';
import { Beli } from '@/components/brand/Beli';
import { AppText } from '@/components/ui/AppText';
import { BackButton } from '@/components/ui/BackButton';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import type { Answer } from '@/data/beli-api';
import type { BeliReply, Mood, Question, TraceStep } from '@/data/beli-types';
import { beli, ensureWorld, useBeli, type ChatMessage } from '@/state/beli';
import { useSession } from '@/state/session';
import { colors, fonts, radius, sizes, spacing, type BeliColor, noFocusRing } from '@/theme/tokens';

const SUGGESTIONS = ['Quiero comprarme una licuadora', '¿Me alcanza para Floripa en enero?', '¿Cuánto separé este mes?'];

export const beliFace = (mood?: Mood) => (mood === 'contento' || mood === 'festeja' ? 'happy' : 'idle');

/** Beli: la charla con el agente. Acá llegan sus avisos, lo que hizo, lo que espera tu OK y sus preguntas. */
export default function BeliScreen() {
  const { session } = useSession();
  const { world, messages, busy, diagnosis, engine, error } = useBeli();
  const toast = useToast(sizes.field + spacing.xl);
  const scroll = useRef<ScrollViewInstance>(null);
  const [text, setText] = useState('');
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [goalForm, setGoalForm] = useState<{ name: string; amount: string } | null>(null);
  const color = (world?.profile.beliColor ?? 'violeta') as BeliColor;

  const router = useRouter();

  useEffect(() => {
    ensureWorld().catch(() => toast.show('No me pude conectar con el backend.'));
  }, [toast]);

  // Solo cuenta como leído si la charla está a la vista (puede quedar abierta debajo de otra pantalla).
  // Los mensajes nuevos se marcan como vistos de a uno, cuando aparecen en pantalla:
  // así el número del globito va bajando mientras la persona lee.
  const layouts = useRef<Record<string, { y: number; h: number }>>({});
  const view = useRef({ y: 0, h: 0 });
  useFocusEffect(
    useCallback(() => {
      const t = setInterval(() => {
        const { y, h } = view.current;
        if (!h) return;
        const next = beli.unseenIds().find((id) => {
          const l = layouts.current[id];
          return l && l.y + Math.min(l.h, 80) <= y + h && l.y + l.h >= y;
        });
        if (next) beli.markSeen([next]);
      }, 600);
      return () => clearInterval(t);
    }, []),
  );

  useEffect(() => {
    const t = setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 80);
    return () => clearTimeout(t);
  }, [messages.length, busy, answers.length]);

  // Preguntas del diagnóstico que faltan para armar el plan (paso 5).
  const questions = world?.plan.status === 'none' ? (diagnosis?.questions ?? []) : [];
  const current: Question | undefined = questions[answers.length];
  const lastBeli = useMemo(() => [...messages].reverse().find((m): m is ChatMessage & { role: 'beli' } => m.role === 'beli'), [messages]);

  const fail = () => toast.show(error ?? 'Beli no pudo responder. Probá de nuevo.');

  const answer = async (value: string) => {
    if (!current) return;
    beli.say(value);
    const next = [...answers, { questionId: current.id, answer: value }];
    setAnswers(next);
    if (next.length === questions.length) {
      try {
        await beli.proposePlan(next);
      } catch {
        fail();
      }
    }
  };

  const send = async (value: string) => {
    const msg = value.trim();
    if (!msg || busy) return;
    setText('');
    if (current) return answer(msg);
    try {
      await beli.chat(msg);
    } catch {
      fail();
    }
  };

  const onQuick = (q: string) => {
    if (/meta nueva|próxima meta/i.test(q)) return setGoalForm({ name: '', amount: '' });
    if (/ver mi plan/i.test(q)) return router.push('/plan');
    if (/armemos el plan/i.test(q)) return router.push('/cuenta');
    if (/ver qué hiciste/i.test(q)) return scroll.current?.scrollToEnd({ animated: true });
    if (/más tarde|ahora no|está bien/i.test(q)) return beli.say(q);
    void send(q);
  };

  const onOption = (q: Question, option: string) => {
    if (q.id === 'q_new_goal') return setGoalForm({ name: option, amount: '' });
    if (current && q.id === current.id) return answer(option);
    void send(option);
  };

  const saveGoal = async () => {
    if (!goalForm) return;
    const amount = Number(goalForm.amount.replace(/[^\d]/g, ''));
    if (!goalForm.name.trim() || !(amount > 0)) return toast.show('Poné un nombre y un monto en dólares.');
    beli.say(`Mi próxima meta: ${goalForm.name.trim()}, USD ${amount}`);
    setGoalForm(null);
    try {
      await beli.decide({ type: 'add_goal', name: goalForm.name.trim(), targetUsd: amount, productQuery: goalForm.name.trim() });
    } catch {
      fail();
    }
  };

  return (
    <View style={styles.root}>
      <SafeAreaView edges={['top', 'bottom']} style={styles.flex}>
        <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={styles.header}>
            <BackButton fallback="/inicio" />
            <Beli size={40} mood={beliFace(lastBeli?.reply.mood)} color={color} />
            <View style={styles.flex}>
              <AppText variant="bodyStrong">Beli</AppText>
              <AppText variant="caption" tone="dim">
                {busy ? 'Pensando…' : engine === 'claude' ? 'Agente con IA · el agente propone, vos decidís' : 'Modo demo · el agente propone, vos decidís'}
              </AppText>
            </View>
          </View>

          <ScrollView
            ref={scroll}
            style={styles.flex}
            contentContainerStyle={styles.list}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            scrollEventThrottle={32}
            onLayout={(e) => {
              view.current.h = e.nativeEvent.layout.height;
            }}
            onScroll={(e) => {
              view.current.y = e.nativeEvent.contentOffset.y;
            }}>
            {messages.length === 0 ? (
              <View style={styles.empty}>
                <Beli size={96} mood="happy" color={color} float alive />
                <AppText variant="title" align="center">
                  Hola, {session?.name}
                </AppText>
                <AppText tone="muted" align="center">
                  Conozco tu plata y, con tu permiso, la ordeno por vos. Preguntame lo que quieras.
                </AppText>
              </View>
            ) : null}

            {messages.map((m) =>
              m.role === 'user' ? (
                <View key={m.id} style={[styles.bubble, styles.user]}>
                  <AppText>{m.text}</AppText>
                </View>
              ) : (
                <View
                  key={m.id}
                  onLayout={(e) => {
                    layouts.current[m.id] = { y: e.nativeEvent.layout.y, h: e.nativeEvent.layout.height };
                  }}>
                  <BeliMessage reply={m.reply} trace={m.trace} unseen={m.seen === false} isLast={m.id === lastBeli?.id && !current} world={world} onToast={toast.show} onQuick={onQuick} onOption={onOption} />
                </View>
              ),
            )}

            {current && !busy ? (
              <View style={styles.question}>
                <AppText variant="caption" tone="dim">
                  Pregunta {answers.length + 1} de {questions.length}
                </AppText>
                <AppText variant="bodyStrong">{current.text}</AppText>
                <Chips options={current.options} onPick={(o) => answer(o)} />
              </View>
            ) : null}

            {goalForm ? (
              <View style={styles.question}>
                <AppText variant="bodyStrong">Tu próxima meta</AppText>
                <TextInput value={goalForm.name} onChangeText={(name) => setGoalForm({ ...goalForm, name })} placeholder="Qué querés lograr" placeholderTextColor={colors.textDim} style={styles.input} accessibilityLabel="Nombre de la meta" />
                <TextInput value={goalForm.amount} onChangeText={(amount) => setGoalForm({ ...goalForm, amount })} placeholder="Cuánto, en dólares" keyboardType="number-pad" placeholderTextColor={colors.textDim} style={styles.input} accessibilityLabel="Monto en dólares" />
                <Button label="Guardar meta" onPress={saveGoal} />
              </View>
            ) : null}

            {busy ? (
              <View style={styles.thinking} accessibilityLabel="Beli está pensando">
                <ActivityIndicator color={colors.mint} />
                <AppText variant="caption" tone="muted">
                  Beli está pensando…
                </AppText>
              </View>
            ) : null}

            {messages.length === 0 && !busy ? <Chips options={SUGGESTIONS} onPick={send} /> : null}
          </ScrollView>

          <View style={styles.composer}>
            <TextInput
              value={text}
              onChangeText={setText}
              onSubmitEditing={() => send(text)}
              placeholder={current ? 'O escribí tu respuesta' : 'Escribile a Beli'}
              placeholderTextColor={colors.textDim}
              style={[styles.input, styles.flex]}
              returnKeyType="send"
              editable={!busy}
              accessibilityLabel="Mensaje para Beli"
            />
            <Pressable onPress={() => send(text)} disabled={busy || !text.trim()} accessibilityRole="button" accessibilityLabel="Enviar" style={[styles.send, (busy || !text.trim()) && styles.dim]}>
              <AppText variant="bodyStrong" tone="inverse">
                ↑
              </AppText>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
      {toast.node}
    </View>
  );
}

function BeliMessage({
  reply,
  trace,
  unseen,
  isLast,
  world,
  onToast,
  onQuick,
  onOption,
}: {
  reply: BeliReply;
  trace: TraceStep[];
  unseen: boolean;
  isLast: boolean;
  world: ReturnType<typeof useBeli>['world'];
  onToast: (m: string) => void;
  onQuick: (q: string) => void;
  onOption: (q: Question, o: string) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <View style={styles.beliMsg}>
      <View style={styles.row}>
        <View style={[styles.bubble, styles.beli]}>
          <AppText>{reply.text}</AppText>
        </View>
        {unseen ? <View style={styles.newDot} accessibilityLabel="Nuevo" /> : null}
      </View>
      {trace.length ? (
        <Pressable onPress={() => setOpen((o) => !o)} accessibilityRole="button" accessibilityState={{ expanded: open }} style={styles.traceToggle}>
          <AppText variant="caption" tone="dim">
            {open ? 'Ocultar' : 'Cómo lo hice'} · {trace.length} {trace.length === 1 ? 'paso' : 'pasos'}
          </AppText>
        </Pressable>
      ) : null}
      {open ? (
        <View style={styles.trace}>
          {trace.map((t, i) => (
            <View key={i} style={styles.traceRow}>
              <AppText variant="caption" tone={t.ok ? 'muted' : 'danger'} style={styles.flex}>
                {t.label}
              </AppText>
              <AppText variant="caption" style={[styles.mcp, t.mcpStatus === 'belo' ? styles.mcpBelo : null]}>
                {t.mcp}
              </AppText>
            </View>
          ))}
        </View>
      ) : null}
      {world ? reply.cards.map((c, i) => <BeliCard key={i} card={c} world={world} onToast={onToast} />) : null}
      {isLast && reply.question ? (
        <View style={styles.question}>
          <AppText variant="bodyStrong">{reply.question.text}</AppText>
          <Chips options={reply.question.options} onPick={(o) => onOption(reply.question!, o)} />
        </View>
      ) : null}
      {isLast && reply.quickReplies.length ? <Chips options={reply.quickReplies} onPick={onQuick} /> : null}
    </View>
  );
}

function Chips({ options, onPick }: { options: string[]; onPick: (o: string) => void }) {
  return (
    <View style={styles.chips}>
      {options.map((o) => (
        <Pressable key={o} onPress={() => onPick(o)} accessibilityRole="button" style={({ pressed }) => [styles.chip, pressed && styles.chipPressed]}>
          <AppText variant="caption">{o}</AppText>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
  list: { paddingHorizontal: spacing.lg, paddingBottom: spacing.lg, gap: spacing.md },
  empty: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xl },
  beliMsg: { gap: spacing.xs },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  newDot: { width: 8, height: 8, borderRadius: radius.pill, backgroundColor: colors.mint },
  bubble: { maxWidth: '88%', paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radius.md },
  beli: { alignSelf: 'flex-start', backgroundColor: colors.surfaceRaised, borderTopLeftRadius: 4 },
  user: { alignSelf: 'flex-end', backgroundColor: colors.violetDeep, borderTopRightRadius: 4 },
  traceToggle: { alignSelf: 'flex-start', paddingVertical: 2 },
  trace: { gap: 6, padding: spacing.sm, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.border },
  traceRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  mcp: { fontFamily: fonts.regular, fontSize: 11, color: colors.textDim, paddingHorizontal: 6, borderRadius: radius.pill, backgroundColor: colors.surface },
  mcpBelo: { color: colors.mint, backgroundColor: colors.mintSoft },
  question: { gap: spacing.sm, padding: spacing.md, borderRadius: radius.md, borderWidth: 1, borderColor: colors.violet },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  chip: { paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: radius.pill, backgroundColor: colors.surfaceRaised, borderWidth: 1, borderColor: colors.borderStrong },
  chipPressed: { backgroundColor: colors.surfacePressed },
  thinking: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  composer: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border },
  input: { minHeight: 44, paddingHorizontal: spacing.md, borderRadius: radius.pill, backgroundColor: colors.surface, color: colors.text, fontFamily: fonts.regular, fontSize: 16, ...noFocusRing },
  send: { width: 44, height: 44, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.mint },
  dim: { opacity: 0.4 },
});
