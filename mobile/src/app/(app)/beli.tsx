import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View, type ScrollViewInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BeliCard } from '@/components/beli/BeliCards';
import { BeliHelpSheet } from '@/components/beli/BeliHelpSheet';
import { Notifications } from '@/components/beli/Notifications';
import { Beli } from '@/components/brand/Beli';
import { AppText } from '@/components/ui/AppText';
import { BackButton } from '@/components/ui/BackButton';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import type { BeliReply, Mood, Question, TraceStep } from '@/data/beli-types';
import { beli, ensureWorld, useBeli, type ChatMessage } from '@/state/beli';
import { useSession } from '@/state/session';
import { colors, fonts, radius, sizes, spacing, type BeliColor, noFocusRing } from '@/theme/tokens';

const SUGGESTIONS = ['Quiero comprarme una licuadora', '¿Me alcanza para Floripa en enero?', '¿Cuánto separé este mes?'];

export const beliFace = (mood?: Mood) => (mood === 'contento' || mood === 'festeja' ? 'happy' : 'idle');

const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const dayKey = (at?: string) => (at ? at.slice(0, 10) : 'antes');

/** "Hoy", "Ayer" o "24 nov" para los separadores de la charla. */
function dayLabel(key: string) {
  if (key === 'antes') return 'Antes';
  const d = new Date(`${key}T12:00:00`);
  const today = new Date();
  const diff = Math.round((new Date(today.toDateString()).getTime() - new Date(d.toDateString()).getTime()) / 86400000);
  if (diff === 0) return 'Hoy';
  if (diff === 1) return 'Ayer';
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

type Tab = 'chat' | 'avisos';

/**
 * Beli: la sección que une al agente, las notificaciones y el soporte.
 * Pestaña Beli: la charla (con separadores por día y "Nuevo" donde empieza lo que no leíste).
 * Pestaña Notificaciones: lo que necesita tu OK y los avisos de la cuenta. El soporte es preguntarle a Beli.
 */
export default function BeliScreen() {
  const { session } = useSession();
  const { world, messages, busy, diagnosis, engine, error, unread, unreadNotices, answers } = useBeli();
  const [tab, setTab] = useState<Tab>('chat');
  const [help, setHelp] = useState(false);
  // Dónde empieza lo nuevo, tomado al entrar: la línea "Nuevo" no se mueve mientras se lee.
  const [newFrom] = useState(() => beli.unseenIds()[0] ?? null);
  const firstScroll = useRef(!!newFrom);
  const tabsH = useRef(0);
  const titleH = useRef(0);
  const [collapsed, setCollapsed] = useState(false);
  const collapsedRef = useRef(false);
  const toast = useToast(sizes.field + spacing.xl);
  const scroll = useRef<ScrollViewInstance>(null);
  const [text, setText] = useState('');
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
      if (tab !== 'chat') return;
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
    }, [tab]),
  );

  // Al entrar con mensajes sin leer, la charla arranca en la línea "Nuevo" (ver onLayout del separador).
  // Después, cada mensaje nuevo baja hasta el final.
  useEffect(() => {
    if (firstScroll.current) return;
    const t = setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 80);
    return () => clearTimeout(t);
  }, [messages.length, busy, answers.length, tab]);

  // Preguntas del diagnóstico que faltan para armar el plan (paso 5).
  const questions = world?.plan.status === 'none' ? (diagnosis?.questions ?? []) : [];
  const current: Question | undefined = questions[answers.length];
  const lastBeli = useMemo(() => [...messages].reverse().find((m): m is ChatMessage & { role: 'beli' } => m.role === 'beli'), [messages]);

  const fail = () => toast.show(error ?? 'Beli no pudo responder. Probá de nuevo.');

  const answer = async (value: string) => {
    if (!current) return;
    beli.say(value);
    const next = [...answers, { questionId: current.id, answer: value }];
    beli.addAnswer(next[next.length - 1]);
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

  // Al cambiar de pestaña, se vuelve a ver el título; la charla después baja al último mensaje.
  const switchTab = (t: Tab) => {
    setTab(t);
    if (t === 'avisos') scroll.current?.scrollTo({ y: 0, animated: false });
  };

  // Una consulta de soporte va siempre a Beli, aunque haya preguntas del diagnóstico pendientes.
  const ask = async (q: string) => {
    if (busy) return;
    try {
      await beli.chat(q);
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

  const tabsBar = (
    <View key="tabs" style={styles.tabsWrap} onLayout={(e) => (tabsH.current = e.nativeEvent.layout.height)}>
      <View style={styles.tabs} accessibilityRole="tablist">
        {(['chat', 'avisos'] as Tab[]).map((t) => {
          const count = t === 'chat' ? unread : unreadNotices;
          return (
            <Pressable key={t} onPress={() => switchTab(t)} accessibilityRole="tab" accessibilityState={{ selected: tab === t }} accessibilityLabel={`${t === 'chat' ? 'Beli' : 'Notificaciones'}${count ? `, ${count} sin leer` : ''}`} style={[styles.tab, tab === t && styles.tabOn]}>
              <AppText variant="bodyStrong" tone={tab === t ? 'default' : 'muted'}>
                {t === 'chat' ? 'Beli' : 'Notificaciones'}
              </AppText>
              {count ? (
                <View style={styles.badge}>
                  <AppText variant="caption" tone="inverse" style={styles.badgeText}>
                    {count}
                  </AppText>
                </View>
              ) : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );

  // El título grande y la bajada se van con el scroll; las pestañas quedan fijas debajo de la barra.
  const titleBlock = (
    <View key="title" style={styles.titleBlock} onLayout={(e) => (titleH.current = e.nativeEvent.layout.height)}>
      <View style={styles.titleRow}>
        <Beli size={48} mood={beliFace(lastBeli?.reply.mood)} color={color} />
        <AppText variant="display">Beli</AppText>
      </View>
      <AppText variant="caption" tone="dim">
        {busy ? 'Pensando…' : engine === 'claude' ? 'Agente con IA · el agente propone, vos decidís' : 'Modo demo · el agente propone, vos decidís'}
      </AppText>
    </View>
  );

  const chatItems = [
    messages.length === 0 ? (
      <View key="empty" style={styles.empty}>
        <Beli size={96} mood="happy" color={color} float alive />
        <AppText variant="title" align="center">
          Hola, {session?.name}
        </AppText>
        <AppText tone="muted" align="center">
          Conozco tu plata y, con tu permiso, la ordeno por vos. Preguntame lo que quieras.
        </AppText>
      </View>
    ) : null,
    ...messages.map((m, i) => {
      const day = dayKey(m.at);
      const newDay = i === 0 || dayKey(messages[i - 1].at) !== day;
      return (
        <View
          key={m.id}
          style={styles.msgGroup}
          onLayout={(e) => {
            const { y, height } = e.nativeEvent.layout;
            // Posición dentro de toda la charla: sirve para marcar el mensaje como visto al aparecer.
            if (m.role === 'beli') layouts.current[m.id] = { y, h: height };
            // Primera vez: arrancar la charla en la línea "Nuevo", justo debajo de las pestañas fijas.
            if (m.id === newFrom && firstScroll.current) {
              firstScroll.current = false;
              setTimeout(() => scroll.current?.scrollTo({ y: Math.max(0, y - tabsH.current - spacing.sm), animated: false }), 60);
            }
          }}>
          {newDay ? <Divider label={dayLabel(day)} /> : null}
          {m.id === newFrom ? <Divider label="Nuevo" accent /> : null}
          {m.role === 'user' ? (
            <View style={[styles.bubble, styles.user]}>
              <AppText>{m.text}</AppText>
            </View>
          ) : (
            <BeliMessage reply={m.reply} trace={m.trace} unseen={m.seen === false} isLast={m.id === lastBeli?.id && !current} world={world} onToast={toast.show} onQuick={onQuick} onOption={onOption} />
          )}
        </View>
      );
    }),
    current && !busy ? (
      <View key="question" style={styles.question}>
        <AppText variant="caption" tone="dim">
          Pregunta {answers.length + 1} de {questions.length}
        </AppText>
        <AppText variant="bodyStrong">{current.text}</AppText>
        <QuestionChips key={current.id} question={current} onAnswer={(o) => answer(o)} />
        {current.allowFreeText ? (
          <AppText variant="caption" tone="dim">
            O escribime con tus palabras abajo.
          </AppText>
        ) : null}
      </View>
    ) : null,
    // Si armar el plan falló con todas las respuestas guardadas, se puede reintentar (antes quedaba trabado).
    !current && questions.length > 0 && answers.length >= questions.length && !busy ? (
      <View key="retry-plan" style={styles.question}>
        <AppText tone="muted">Ya tengo tus respuestas. No pude armar el plan esta vez.</AppText>
        <Button label="Armar mi plan" onPress={() => beli.proposePlan(answers.slice(0, questions.length)).catch(fail)} />
      </View>
    ) : null,
    goalForm ? (
      <View key="goal" style={styles.question}>
        <AppText variant="bodyStrong">Tu próxima meta</AppText>
        <TextInput value={goalForm.name} onChangeText={(name) => setGoalForm({ ...goalForm, name })} placeholder="Qué querés lograr" placeholderTextColor={colors.textDim} style={styles.input} accessibilityLabel="Nombre de la meta" />
        <TextInput value={goalForm.amount} onChangeText={(amount) => setGoalForm({ ...goalForm, amount })} placeholder="Cuánto, en dólares" keyboardType="number-pad" placeholderTextColor={colors.textDim} style={styles.input} accessibilityLabel="Monto en dólares" />
        <Button label="Guardar meta" onPress={saveGoal} />
      </View>
    ) : null,
    busy ? (
      <View key="thinking" style={styles.thinking} accessibilityLabel="Beli está pensando">
        <ActivityIndicator color={colors.mint} />
        <AppText variant="caption" tone="muted">
          Beli está pensando…
        </AppText>
      </View>
    ) : null,
    messages.length === 0 && !busy ? <Chips key="suggestions" options={SUGGESTIONS} onPick={send} /> : null,
  ];

  const avisosItems = [world ? <Notifications key="notifications" world={world} onToast={toast.show} /> : null];

  return (
    <View style={styles.root}>
      <SafeAreaView edges={['top', 'bottom']} style={styles.flex}>
        <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          {/* Barra fija: volver y ayuda a la misma altura. Al subir el título, aparece "Beli" chico al medio. */}
          <View style={styles.topBar}>
            <BackButton fallback="/inicio" />
            <View style={[styles.compact, !collapsed && styles.hidden]} accessibilityElementsHidden={!collapsed}>
              <Beli size={24} mood={beliFace(lastBeli?.reply.mood)} color={color} />
              <AppText variant="bodyStrong">Beli</AppText>
            </View>
            <Pressable onPress={() => setHelp(true)} accessibilityRole="button" accessibilityLabel="¿Cómo funciona Beli? Agente, notificaciones y soporte" hitSlop={8} style={styles.helpBtn}>
              <AppText variant="bodyStrong">?</AppText>
            </Pressable>
          </View>

          <ScrollView
            ref={scroll}
            style={styles.flex}
            contentContainerStyle={styles.list}
            stickyHeaderIndices={[1]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            scrollEventThrottle={32}
            onLayout={(e) => {
              view.current.h = e.nativeEvent.layout.height;
            }}
            onScroll={(e) => {
              const y = e.nativeEvent.contentOffset.y;
              view.current.y = y;
              const next = y > titleH.current - spacing.sm;
              if (next !== collapsedRef.current) {
                collapsedRef.current = next;
                setCollapsed(next);
              }
            }}>
            {[titleBlock, tabsBar, ...(tab === 'avisos' ? avisosItems : chatItems)]}
          </ScrollView>

          {tab === 'chat' ? (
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
          ) : null}
        </KeyboardAvoidingView>
      </SafeAreaView>
      <BeliHelpSheet
        open={help}
        onClose={() => setHelp(false)}
        onAsk={(q) => {
          switchTab('chat');
          void ask(q);
        }}
      />
      {toast.node}
    </View>
  );
}

/** Línea divisoria con un texto al medio: el día ("Hoy") o "Nuevo". */
function Divider({ label, accent = false }: { label: string; accent?: boolean }) {
  return (
    <View style={styles.divider} accessibilityRole="header" accessibilityLabel={label}>
      <View style={[styles.dividerLine, accent && styles.dividerAccent]} />
      <AppText variant="caption" tone={accent ? 'mint' : 'dim'}>
        {label}
      </AppText>
      <View style={[styles.dividerLine, accent && styles.dividerAccent]} />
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
          <QuestionChips key={reply.question.id} question={reply.question} onAnswer={(o) => onOption(reply.question!, o)} />
        </View>
      ) : null}
      {isLast && reply.quickReplies.length ? <Chips options={reply.quickReplies} onPick={onQuick} /> : null}
    </View>
  );
}

/** Opciones de una pregunta. Si admite varias (ej.: qué suscripciones ya no usás), se marcan y se confirma con «Listo». */
function QuestionChips({ question, onAnswer }: { question: Question; onAnswer: (answer: string) => void }) {
  const [picked, setPicked] = useState<string[]>([]);
  // También para preguntas guardadas antes de que existiera «multiple».
  const multiple = question.multiple || /^¿?\s*cu[aá]les\b/i.test(question.text);
  if (!multiple) return <Chips options={question.options} onPick={onAnswer} />;
  // «Las uso todas» o «Ninguna» no se combinan con otras opciones.
  const exclusive = (o: string) => /todas|ninguna|^no$/i.test(o);
  const toggle = (o: string) =>
    setPicked((p) => (p.includes(o) ? p.filter((x) => x !== o) : exclusive(o) ? [o] : [...p.filter((x) => !exclusive(x)), o]));
  return (
    <View style={styles.multi}>
      <AppText variant="caption" tone="dim">
        Podés elegir más de una.
      </AppText>
      <View style={styles.chips}>
        {question.options.map((o) => {
          const on = picked.includes(o);
          return (
            <Pressable key={o} onPress={() => toggle(o)} accessibilityRole="checkbox" accessibilityState={{ checked: on }} style={({ pressed }) => [styles.chip, on && styles.chipOn, pressed && styles.chipPressed]}>
              <AppText variant="caption" tone={on ? 'mint' : 'default'}>
                {on ? '✓ ' : ''}
                {o}
              </AppText>
            </Pressable>
          );
        })}
      </View>
      <Button label="Listo" onPress={() => onAnswer(picked.join(', '))} disabled={!picked.length} />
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
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingVertical: spacing.xs, backgroundColor: colors.bg, zIndex: 2 },
  compact: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  hidden: { opacity: 0 },
  titleBlock: { gap: spacing.xxs, paddingTop: spacing.xs },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  tabsWrap: { backgroundColor: colors.bg, paddingVertical: spacing.xs },
  helpBtn: { width: sizes.iconButton, height: sizes.iconButton, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface },
  tabs: { flexDirection: 'row', padding: 4, borderRadius: radius.pill, backgroundColor: colors.surface },
  tab: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs, paddingVertical: spacing.xs, borderRadius: radius.pill },
  tabOn: { backgroundColor: colors.surfacePressed },
  badge: { minWidth: 18, height: 18, paddingHorizontal: 5, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.mint },
  badgeText: { fontSize: 11, lineHeight: 14 },
  msgGroup: { gap: spacing.md },
  divider: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginVertical: spacing.xs },
  dividerLine: { flex: 1, height: 1, backgroundColor: colors.border },
  dividerAccent: { backgroundColor: colors.mint },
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
  chipOn: { borderColor: colors.mint },
  multi: { gap: spacing.sm },
  thinking: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  composer: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border },
  input: { minHeight: 44, paddingHorizontal: spacing.md, borderRadius: radius.pill, backgroundColor: colors.surface, color: colors.text, fontFamily: fonts.regular, fontSize: 16, ...noFocusRing },
  send: { width: 44, height: 44, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.mint },
  dim: { opacity: 0.4 },
});
