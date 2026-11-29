/**
 * Buzón de Belo Air: cada pocos segundos pregunta qué te pidieron y en qué quedó lo que pediste.
 * Además mueve la plata en TU cuenta cuando te toca:
 *  - Si pagás y la otra persona aceptó (préstamo o pago): sale de tu cuenta y avisa «paid».
 *  - Si cobrás y la otra persona ya pagó: entra a tu cuenta y avisa «done».
 * Lo que ya se movió queda anotado en el celular para no moverlo dos veces.
 */
import { useSyncExternalStore } from 'react';

import { air, type AirPerson, type AirRequest } from '@/lib/airRelay';
import { storage } from '@/lib/storage';
import { beli } from '@/state/beli';

type InboxState = { me: AirPerson | null; incoming: AirRequest[]; outgoing: AirRequest[]; online: boolean; notice: string | null };
let state: InboxState = { me: null, incoming: [], outgoing: [], online: true, notice: null };
const listeners = new Set<() => void>();
const set = (patch: Partial<InboxState>) => {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
};

const APPLIED_KEY = 'beli.air.applied.v1';
let applied: Set<string> | null = null;
async function loadApplied() {
  if (applied) return applied;
  try {
    applied = new Set(JSON.parse((await storage.get(APPLIED_KEY)) ?? '[]') as string[]);
  } catch {
    applied = new Set();
  }
  return applied;
}
async function markApplied(key: string) {
  const a = await loadApplied();
  a.add(key);
  await storage.set(APPLIED_KEY, JSON.stringify([...a].slice(-200)));
}

const money = (r: Pick<AirRequest, 'currency' | 'amount'>) => (r.currency === 'USD' ? `USD ${r.amount.toLocaleString('es-AR', { maximumFractionDigits: 2 })}` : `$ ${Math.round(r.amount).toLocaleString('es-AR')}`);
export const airMoney = money;

const seen = new Map<string, string>();
let timer: ReturnType<typeof setInterval> | null = null;
let running = false;

/** Mueve la plata que te toca. Devuelve un aviso para mostrar, si hubo algo. */
async function settle(me: AirPerson, r: AirRequest): Promise<string | null> {
  const a = await loadApplied();
  const other = r.from.tag === me.tag ? r.to : r.from;
  if (r.payer === me.tag && r.status === 'approved' && !a.has(`${r.id}:paid`)) {
    await beli.send({ currency: r.currency, amount: r.amount, to: other.name, via: 'Belo Air', destination: `$${other.tag}${r.purpose ? ` · ${r.purpose}` : ''}` });
    await markApplied(`${r.id}:paid`);
    await air.update(me, r.id, 'paid');
    return `Le mandé ${money(r)} a ${other.name}${r.kind === 'loan' ? ': aceptó tu préstamo' : ''}.`;
  }
  if (r.payee === me.tag && r.status === 'paid' && !a.has(`${r.id}:done`)) {
    await beli.airReceive(r.currency, r.amount, `${other.name} · Belo Air`);
    await markApplied(`${r.id}:done`);
    await air.update(me, r.id, 'done');
    return `Te llegaron ${money(r)} de ${other.name} por Belo Air.`;
  }
  return null;
}

async function tick() {
  const me = state.me;
  if (!me || running) return;
  running = true;
  try {
    const { incoming, outgoing } = await air.sync(me);
    set({ incoming, outgoing, online: true });
    for (const r of [...outgoing, ...incoming]) {
      const before = seen.get(r.id);
      seen.set(r.id, r.status);
      try {
        const msg = await settle(me, r);
        if (msg) set({ notice: msg });
        else if (before && before !== r.status && r.from.tag === me.tag && r.status === 'rejected') set({ notice: `${r.to.name} rechazó tu pedido de ${money(r)}.` });
      } catch {
        set({ notice: `No pude completar el movimiento de ${money(r)}. Lo reintento en un momento.` });
      }
    }
  } catch {
    set({ online: false });
  } finally {
    running = false;
  }
}

export const airInbox = {
  /** Arranca el buzón para esta cuenta (se llama desde el layout de la app). */
  start(me: AirPerson) {
    const changed = state.me?.tag !== me.tag;
    if (changed) set({ me, incoming: [], outgoing: [] });
    if (timer && !changed) return;
    if (timer) clearInterval(timer);
    air.register(me).catch(() => undefined);
    void tick();
    timer = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      void tick();
    }, 3000);
  },
  stop() {
    if (timer) clearInterval(timer);
    timer = null;
    set({ me: null, incoming: [], outgoing: [] });
  },
  refresh: () => tick(),
  clearNotice: () => set({ notice: null }),
  /** Aprobar un pedido que te llegó. Si pagás vos, primero sale la plata de tu cuenta. */
  async approve(r: AirRequest) {
    const me = state.me;
    if (!me) return;
    if (r.payer === me.tag) {
      await beli.send({ currency: r.currency, amount: r.amount, to: r.from.name, via: 'Belo Air', destination: `$${r.from.tag}${r.purpose ? ` · ${r.purpose}` : ''}` });
      await markApplied(`${r.id}:paid`);
    }
    await air.update(me, r.id, 'approve');
    await tick();
  },
  async reject(r: AirRequest) {
    const me = state.me;
    if (!me) return;
    await air.update(me, r.id, 'reject');
    await tick();
  },
  get: () => state,
};

export function useAirInbox() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
    () => state,
  );
}
