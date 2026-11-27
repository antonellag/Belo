/**
 * Estado de Beli: la cuenta simulada (World), el diagnóstico y la conversación.
 *
 * Es un store chico fuera de React para que lo usen tanto los hooks de las pantallas (useBeli)
 * como las funciones de datos que ya existían (src/data/account.ts y plan.ts).
 * Se guarda en el teléfono para que la demo sobreviva a recargas; "Reiniciar demo" lo borra.
 */
import { useSyncExternalStore } from 'react';

import { beliApi, BeliApiError, type Answer, type ChatTurn } from '@/data/beli-api';
import type { AgentResult, BeliEvent, BeliReply, Decision, Diagnosis, Question, TraceStep, World } from '@/data/beli-types';
import { storage } from '@/lib/storage';

export const BELI_STATE_KEY = 'beli.state.v1';
const KEY = BELI_STATE_KEY;

export type ChatMessage =
  | { id: string; role: 'user'; text: string }
  | { id: string; role: 'beli'; reply: BeliReply; trace: TraceStep[]; engine: 'claude' | 'guion' };

export type BeliState = {
  ready: boolean;
  world: World | null;
  diagnosis: Diagnosis | null;
  messages: ChatMessage[];
  /** Mensajes de Beli que la persona todavía no vio (contador del globito). */
  unread: number;
  /** Último mensaje de Beli, para el globo de la home. */
  latest: (ChatMessage & { role: 'beli' }) | null;
  /** Beli está pensando. */
  busy: boolean;
  /** Qué motor respondió la última vez. */
  engine: 'claude' | 'guion' | null;
  error: string | null;
};

let state: BeliState = { ready: false, world: null, diagnosis: null, messages: [], unread: 0, latest: null, busy: false, engine: null, error: null };
const listeners = new Set<() => void>();
let msgSeq = 0;

function set(patch: Partial<BeliState>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
  if (patch.world || patch.messages || patch.diagnosis) {
    const { world, diagnosis, messages, unread } = state;
    void storage.set(KEY, JSON.stringify({ world, diagnosis, messages: messages.slice(-60), unread }));
  }
}

export const beliStore = {
  get: () => state,
  subscribe(l: () => void) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
};

export function useBeli() {
  return useSyncExternalStore(beliStore.subscribe, beliStore.get, beliStore.get);
}

let loading: Promise<World> | null = null;

/** Trae la cuenta: primero la guardada en el teléfono; si no hay, la inicial del backend. */
export function ensureWorld(): Promise<World> {
  if (state.world) return Promise.resolve(state.world);
  if (!loading) {
    loading = (async () => {
      const raw = await storage.get(KEY);
      if (raw) {
        try {
          const saved = JSON.parse(raw) as Pick<BeliState, 'world' | 'diagnosis' | 'messages' | 'unread'>;
          if (saved.world?.version === 1) {
            const latest = [...saved.messages].reverse().find((m): m is ChatMessage & { role: 'beli' } => m.role === 'beli') ?? null;
            msgSeq = saved.messages.length;
            set({ ready: true, world: saved.world, diagnosis: saved.diagnosis, messages: saved.messages, unread: saved.unread, latest });
            return saved.world;
          }
        } catch {
          // Guardado inválido: se arranca de cero.
        }
      }
      const { world, engine } = await beliApi.world();
      set({ ready: true, world, engine });
      return world;
    })().finally(() => {
      loading = null;
    });
  }
  return loading;
}

function pushBeli(result: AgentResult<unknown>, opts: { silent?: boolean } = {}) {
  const msg: ChatMessage & { role: 'beli' } = { id: `m${++msgSeq}`, role: 'beli', reply: result.reply, trace: result.trace, engine: result.engine };
  set({ world: result.world, messages: [...state.messages, msg], latest: msg, engine: result.engine, unread: opts.silent ? state.unread : state.unread + 1 });
  return msg;
}

function pushUser(text: string) {
  set({ messages: [...state.messages, { id: `m${++msgSeq}`, role: 'user', text }] });
}

/** Corre una acción con el indicador de "Beli piensa" y un error legible. */
async function run<T>(fn: (w: World) => Promise<T>): Promise<T> {
  const world = await ensureWorld();
  set({ busy: true, error: null });
  try {
    return await fn(world);
  } catch (e) {
    const message = e instanceof BeliApiError ? e.message : 'Algo salió mal. Probá de nuevo.';
    set({ error: message });
    throw e;
  } finally {
    set({ busy: false });
  }
}

const history = (): ChatTurn[] =>
  state.messages.slice(-8).map((m) => (m.role === 'user' ? { role: 'user', text: m.text } : { role: 'beli', text: m.reply.text }));

export const beli = {
  /** Paso 2: la persona elige el color de Beli en la novedad. */
  chooseColor: (color: string) => run(async (w) => pushBeli(await beliApi.decide(w, { type: 'set_color', color }), { silent: true })),

  /** Paso 4: Beli analiza la cuenta y deja su mensaje en la home. */
  diagnose: () =>
    run(async (w) => {
      const r = await beliApi.diagnosis(w);
      set({ diagnosis: r.data ?? null });
      return pushBeli(r);
    }),

  /** Paso 5: con las respuestas, Beli propone el plan. */
  proposePlan: (answers: Answer[]) =>
    run(async (w) => {
      const r = await beliApi.plan(w, answers);
      if (state.diagnosis && r.data) set({ diagnosis: { ...state.diagnosis, knownPct: r.data.knownPct, questions: [] } });
      return pushBeli(r);
    }),

  chat: (text: string) =>
    run(async (w) => {
      const h = history();
      pushUser(text);
      return pushBeli(await beliApi.chat(w, text, h));
    }),

  /** Algo que pasa en la cuenta (en la demo lo dispara el panel de demo). */
  event: (event: BeliEvent) => run(async (w) => pushBeli(await beliApi.event(w, event))),

  /** Decisiones de la persona: aprobar, rechazar, deshacer, activar plan, metas, reglas. */
  decide: (decision: Decision) => run(async (w) => pushBeli(await beliApi.decide(w, decision))),

  /** Agrega un mensaje de la persona sin llamar al backend (por ejemplo, la respuesta a una pregunta). */
  say: (text: string) => pushUser(text),

  markRead: () => set({ unread: 0 }),

  /** Preguntas del diagnóstico que faltan responder. */
  pendingQuestions: (): Question[] => state.diagnosis?.questions ?? [],

  async reset() {
    await storage.remove(KEY);
    msgSeq = 0;
    set({ world: null, diagnosis: null, messages: [], unread: 0, latest: null, error: null });
    await ensureWorld();
  },
};
