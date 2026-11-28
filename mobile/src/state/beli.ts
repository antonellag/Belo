/**
 * Estado de Beli: la cuenta simulada (World), el diagnóstico y la conversación.
 *
 * Es un store chico fuera de React para que lo usen tanto los hooks de las pantallas (useBeli)
 * como las funciones de datos que ya existían (src/data/account.ts y plan.ts).
 * Se guarda en el teléfono para que la demo sobreviva a recargas; "Reiniciar demo" lo borra.
 */
import { useSyncExternalStore } from 'react';

import { beliApi, BeliApiError, type Answer, type ChatTurn } from '@/data/beli-api';
import type { AgentResult, BeliEvent, BeliReply, Decision, Diagnosis, Movement, Question, TraceStep, World } from '@/data/beli-types';
import { storage } from '@/lib/storage';
import { SESSION_KEY } from '@/state/session';

export const BELI_STATE_KEY = 'beli.state.v1';
const KEY = BELI_STATE_KEY;

/** `at`: cuándo se escribió (ISO). Los mensajes guardados antes de que existiera no lo tienen. */
export type ChatMessage =
  | { id: string; role: 'user'; text: string; at?: string }
  | { id: string; role: 'beli'; reply: BeliReply; trace: TraceStep[]; engine: 'claude' | 'guion'; /** Ya apareció en pantalla. */ seen?: boolean; at?: string };

export type BeliState = {
  ready: boolean;
  world: World | null;
  diagnosis: Diagnosis | null;
  messages: ChatMessage[];
  /** Respuestas a las preguntas del diagnóstico. Se guardan: si salís de la charla, seguís donde quedaste. */
  answers: Answer[];
  /** Mensajes de Beli que la persona todavía no vio. Baja a medida que aparecen en la charla. */
  unread: number;
  /** Notificaciones del sistema sin leer (avisos de la cuenta). */
  unreadNotices: number;
  /** Último mensaje de Beli, para el globo de la home. */
  latest: (ChatMessage & { role: 'beli' }) | null;
  /** Beli está pensando. */
  busy: boolean;
  /** Qué motor respondió la última vez. */
  engine: 'claude' | 'guion' | null;
  error: string | null;
};

let state: BeliState = { ready: false, world: null, diagnosis: null, messages: [], answers: [], unread: 0, unreadNotices: 0, latest: null, busy: false, engine: null, error: null };
const listeners = new Set<() => void>();
let msgSeq = 0;

const countUnread = (messages: ChatMessage[]) => messages.filter((m) => m.role === 'beli' && m.seen === false).length;

function set(patch: Partial<BeliState>) {
  state = { ...state, ...patch };
  if (patch.messages) state.unread = countUnread(state.messages);
  if (patch.world !== undefined) state.unreadNotices = state.world?.notices.filter((n) => !n.read).length ?? 0;
  listeners.forEach((l) => l());
  if (patch.world || patch.messages || patch.diagnosis || patch.answers) {
    const { world, diagnosis, messages, answers } = state;
    void storage.set(KEY, JSON.stringify({ world, diagnosis, messages: messages.slice(-60), answers }));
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
let diagnosing: Promise<ChatMessage & { role: 'beli' }> | null = null;

/** Nombre y belotag de la sesión guardada (los pone la persona al entrar). */
async function sessionOwner(): Promise<{ name: string; handle: string } | null> {
  try {
    const raw = await storage.get(SESSION_KEY);
    const s = raw ? (JSON.parse(raw) as { name?: string; handle?: string }) : null;
    return s?.name && s.handle ? { name: s.name, handle: s.handle } : null;
  } catch {
    return null;
  }
}

/** Trae la cuenta: primero la guardada en el teléfono; si no hay, la inicial del backend. */
export function ensureWorld(): Promise<World> {
  if (state.world) return Promise.resolve(state.world);
  if (!loading) {
    loading = (async () => {
      const raw = await storage.get(KEY);
      if (raw) {
        try {
          const saved = JSON.parse(raw) as Pick<BeliState, 'world' | 'diagnosis' | 'messages'> & { answers?: Answer[] };
          if (saved.world?.version === 1) {
            // Cuentas guardadas antes de la Beli Card: se la agregamos (igual que el backend).
            if (!saved.world.pockets.some((p) => p.kind === 'card')) {
              saved.world.pockets.unshift({ id: 'beli_card', kind: 'card', category: 'card', name: 'Beli Card', balanceUsd: 65, monthlyUsd: 0, filledThisMonthUsd: 0, status: 'active', frozen: false });
            }
            // Cuentas guardadas antes de las inversiones automáticas.
            saved.world.investRules ??= [];
            saved.world.holdings ??= {};
            saved.world.sharedGoals ??= [];
            saved.world.loans ??= [];
            saved.world.mandate.permissions.invest ??= 'ask';
            // Cuentas guardadas antes de dejar de asumir el uso de las suscripciones.
            for (const sub of saved.world.subscriptions) sub.since ??= '2026-01-01';
            // Rendimiento igual al que informa belo hoy (19 % pesos, 10 % dólar digital).
            saved.world.fx.apyEstimated = { ARS: 19, USD: 10 };
            // Cuentas guardadas cuando los cobros del exterior se marcaban como «factura E» (belo no ve facturas).
            for (const m of saved.world.movements as (Movement & { invoice?: 'E' })[]) {
              if (m.invoice === 'E') m.fromAbroad = true;
              delete m.invoice;
              // Y cuando la transferencia a Martín Gómez ya venía como «alquiler» sin que ella lo confirmara.
              if (m.category === 'alquiler' && !m.note) m.category = 'otros';
            }
            if (saved.diagnosis) for (const f of saved.diagnosis.findings) if (f.id === 'fd_factura') f.id = 'fd_exterior';
            const latest = [...saved.messages].reverse().find((m): m is ChatMessage & { role: 'beli' } => m.role === 'beli') ?? null;
            msgSeq = saved.messages.length;
            set({ ready: true, world: saved.world, diagnosis: saved.diagnosis, messages: saved.messages, answers: saved.answers ?? [], latest });
            return saved.world;
          }
        } catch {
          // Guardado inválido: se arranca de cero.
        }
      }
      const { world, engine } = await beliApi.world();
      // La cuenta nueva es de quien entró: su nombre y su belotag (el mail queda solo en el teléfono).
      const owner = await sessionOwner();
      if (owner) world.profile = { ...world.profile, name: owner.name, handle: owner.handle };
      set({ ready: true, world, engine });
      return world;
    })().finally(() => {
      loading = null;
    });
  }
  return loading;
}

function pushBeli(result: AgentResult<unknown>, opts: { silent?: boolean } = {}) {
  const msg: ChatMessage & { role: 'beli' } = { id: `m${++msgSeq}`, role: 'beli', reply: result.reply, trace: result.trace, engine: result.engine, seen: !!opts.silent, at: new Date().toISOString() };
  set({ world: result.world, messages: [...state.messages, msg], latest: msg, engine: result.engine });
  return msg;
}

function pushUser(text: string) {
  set({ messages: [...state.messages, { id: `m${++msgSeq}`, role: 'user', text, at: new Date().toISOString() }] });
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
  diagnose: () => {
    // Si ya hay un diagnóstico en curso, se reusa: dos a la vez se pisaban y duplicaban mensajes.
    diagnosing ??= run(async (w) => {
      const r = await beliApi.diagnosis(w);
      set({ diagnosis: r.data ?? null, answers: [] });
      return pushBeli(r);
    }).finally(() => {
      diagnosing = null;
    });
    return diagnosing;
  },

  /** Paso 5: con las respuestas, Beli propone el plan. */
  proposePlan: (answers: Answer[]) =>
    run(async (w) => {
      const r = await beliApi.plan(w, answers);
      if (state.diagnosis && r.data) set({ diagnosis: { ...state.diagnosis, knownPct: r.data.knownPct, questions: [] }, answers: [] });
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

  /** Pagar un servicio (luz, gas, internet, expensas) desde Pagar servicios. */
  payBill: (billId: string) => run(async (w) => pushBeli(await beliApi.decide(w, { type: 'pay_bill', billId }), { silent: true })),

  /** Congelar o descongelar la Beli Card. */
  investPause: (ruleId: string, paused: boolean) => run(async (w) => pushBeli(await beliApi.decide(w, { type: 'invest_pause', ruleId, paused }), { silent: true })),
  cardFreeze: (frozen: boolean) => run(async (w) => pushBeli(await beliApi.decide(w, { type: 'card_freeze', frozen }), { silent: true })),
  /** Cargarle plata a la Beli Card desde la cuenta en dólares. */
  cardTopUp: (amountUsd: number) => run(async (w) => pushBeli(await beliApi.decide(w, { type: 'card_top_up', amountUsd }), { silent: true })),

  /** Plata que llega por Belo Air cuando la otra persona paga la solicitud. */
  /** Belo Air · pedile algo a Beli (dividir, vaquita, préstamo). Devuelve lo que entendió; no mueve plata. */
  airPlan: (instruction: string, opts: { image?: { data: string; mediaType: string }; sampleTicket?: boolean } = {}) => run(async (w) => (await beliApi.air(w, instruction, opts)).plan),
  airIntent: (instruction: string, opts: { image?: { data: string; mediaType: string }; sampleTicket?: boolean } = {}) => run(async (w) => beliApi.airIntent(w, instruction, opts)),
  airReceive: (currency: 'ARS' | 'USD', amount: number, from: string) => run(async (w) => pushBeli(await beliApi.decide(w, { type: 'air_receive', currency, amount, from }), { silent: true })),

  /** Envío que hace la persona desde Enviar (ya confirmado con Face ID). */
  send: (s: { currency: 'ARS' | 'USD'; amount: number; to: string; via: string; destination: string }) =>
    run(async (w) => pushBeli(await beliApi.decide(w, { type: 'send', ...s }), { silent: true })),

  /** Cambio de moneda que hace la persona desde Cambiar. No suma un aviso: lo hizo ella. */
  convert: (from: 'ARS' | 'USD', to: 'ARS' | 'USD', amount: number) => run(async (w) => pushBeli(await beliApi.decide(w, { type: 'convert', from, to, amount }), { silent: true })),

  /** Decisiones de la persona: aprobar, rechazar, deshacer, activar plan, metas, reglas. */
  decide: (decision: Decision) => run(async (w) => pushBeli(await beliApi.decide(w, decision))),

  /** Guarda la respuesta a una pregunta del diagnóstico. */
  addAnswer: (a: Answer) => set({ answers: [...state.answers, a] }),

  /** Agrega un mensaje de la persona sin llamar al backend (por ejemplo, la respuesta a una pregunta). */
  say: (text: string) => pushUser(text),

  /** Marca como vistos los mensajes que aparecieron en la charla: el número del globito va bajando. */
  markSeen(ids: string[]) {
    if (!ids.length) return;
    const set_ = new Set(ids);
    set({ messages: state.messages.map((m) => (m.role === 'beli' && set_.has(m.id) && m.seen === false ? { ...m, seen: true } : m)) });
  },

  /** Marca notificaciones del sistema como leídas (todas si no se pasan ids). Se guarda en la cuenta. */
  markNoticesRead(ids?: string[]) {
    const w = state.world;
    if (!w) return;
    const target = ids ? new Set(ids) : null;
    if (!w.notices.some((n) => !n.read && (!target || target.has(n.id)))) return;
    set({ world: { ...w, notices: w.notices.map((n) => (!n.read && (!target || target.has(n.id)) ? { ...n, read: true } : n)) } });
  },

  /** Mensajes de Beli sin ver, en orden. */
  unseenIds: () => state.messages.filter((m) => m.role === 'beli' && m.seen === false).map((m) => m.id),

  /** Preguntas del diagnóstico que faltan responder. */
  pendingQuestions: (): Question[] => state.diagnosis?.questions ?? [],

  /** Si entra otra persona, su demo arranca de cero (la cuenta guardada era de otro nombre). */
  async resetIfOwnerChanged(name: string) {
    let current = state.world?.profile.name;
    if (!current) {
      try {
        const raw = await storage.get(KEY);
        current = raw ? (JSON.parse(raw) as { world?: World }).world?.profile.name : undefined;
      } catch {
        current = undefined;
      }
    }
    if (current && current !== name) {
      // Se borra sin traer una cuenta nueva: la sesión de la persona todavía no está guardada (falta el Face ID).
      // La cuenta se crea después, con su nombre, la primera vez que se necesita (ensureWorld).
      await storage.remove(KEY);
      msgSeq = 0;
      set({ world: null, diagnosis: null, messages: [], answers: [], unread: 0, unreadNotices: 0, latest: null, error: null });
    }
  },

  async reset() {
    await storage.remove(KEY);
    msgSeq = 0;
    set({ world: null, diagnosis: null, messages: [], answers: [], unread: 0, unreadNotices: 0, latest: null, error: null });
    await ensureWorld();
  },
};
