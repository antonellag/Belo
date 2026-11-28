/**
 * Cuenta, movimientos y avisos. Leen la cuenta simulada que maneja el backend de Beli (src/state/beli.ts):
 * cuando Beli separa plata, paga o cambia de moneda, la home lo refleja.
 *
 * Herramientas del MCP de belo detrás de cada dato:
 *  getAccountSummary → account.balances + account.yields
 *  getMovements      → account.activity
 *  getBeliDiagnosis  → agente Beli sobre account.activity (POST /api/beli/diagnosis)
 */
import { beli, beliStore, ensureWorld } from '@/state/beli';

import type { Movement as WorldMovement, World } from './beli-types';
import type { AccountSummary, BeliDiagnosis, BeliNotice, Movement, MovementKind } from './types';

const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

function kindOf(m: WorldMovement): MovementKind {
  if (m.category === 'cambio') return 'exchange';
  if (m.amount.amount > 0) return 'income';
  if (m.category === 'suscripciones') return 'subscription';
  if (m.category === 'compras' || m.category === 'servicios') return 'purchase';
  if (m.category === 'ahorro' || m.category === 'inversion') return 'saving';
  if (m.category === 'alquiler' || m.category === 'otros') return 'transfer';
  return 'withdrawal';
}

function detailOf(m: WorldMovement, today: string) {
  const day = m.date === today ? 'Hoy' : `${Number(m.date.slice(8, 10))} ${MONTHS[Number(m.date.slice(5, 7)) - 1]}`;
  const what = m.note ?? (m.operationId ? 'hecho por Beli' : m.fromAbroad ? 'cobro del exterior' : m.category === 'otros' ? 'transferencia' : m.category);
  return `${day} · ${what}`;
}

export async function getAccountSummary(): Promise<AccountSummary> {
  const w = await ensureWorld();
  return summaryOf(w);
}

export function summaryOf(w: World): AccountSummary {
  const sell = w.fx.usdArsSell;
  const usd = w.balances.USD;
  const ars = w.balances.ARS;
  const pockets = w.pockets.filter((p) => p.status !== 'done').reduce((s, p) => s + p.balanceUsd, 0);
  const yieldTodayUsd = ((usd + pockets) * w.fx.apyEstimated.USD) / 100 / 365 + (ars / sell) * (w.fx.apyEstimated.ARS / 100 / 365);
  return {
    available: { ARS: ars + usd * sell, USDT: usd + ars / sell, USD: usd + ars / sell },
    yieldTodayUsd: Math.round(yieldTodayUsd * 100) / 100,
  };
}

/** Un movimiento de la cuenta simulada, listo para mostrar. */
export function movementOf(m: WorldMovement, today: string): Movement {
  return {
    id: m.id,
    kind: kindOf(m),
    title: m.title,
    detail: detailOf(m, today),
    amount: { currency: m.amount.currency === 'USD' ? 'USD' : 'ARS', amount: m.amount.amount },
  };
}

export async function getMovements(): Promise<Movement[]> {
  const w = await ensureWorld();
  // Lo que Beli separa en tus apartados no es un movimiento de plata hacia afuera: se ve en la charla de Beli.
  return w.movements.filter((m) => m.category !== 'ahorro').slice(0, 12).map((m) => movementOf(m, w.today));
}

export async function getBeliNotices(): Promise<BeliNotice[]> {
  const w = await ensureWorld();
  return w.notices.slice(0, 8).map((n) => ({ id: n.id, title: n.title, body: n.body, tone: n.tone === 'attention' ? 'attention' : 'info' }));
}

/** Diagnóstico de Beli. Si todavía no lo hizo, se lo pide al backend. */
export async function getBeliDiagnosis(): Promise<BeliDiagnosis> {
  await ensureWorld();
  const d = beliStore.get().diagnosis ?? (await beli.diagnose().then(() => beliStore.get().diagnosis));
  if (!d) throw new Error('no_diagnosis');
  const gains: Record<string, number> = { q_mono: 14, q_rent: 10, q_need: 8, q_goals: 4 };
  return {
    knownPct: d.knownPct,
    period: d.period,
    incomeUsd: d.incomeUsd,
    spendUsd: Math.round(d.spendUsd),
    tasks: d.questions.map((q) => ({ id: q.id, label: q.text, gain: gains[q.id] ?? 4, done: false })),
    findings: d.findings.map((f) => ({ id: f.id, figure: f.figure, text: f.text, proposal: f.proposal })),
  };
}
