/**
 * Cuenta, movimientos y avisos de Beli. HOY: simulado. MAÑANA: backend en /api con las herramientas del MCP de belo.
 *
 * Contrato previsto:
 *  GET /api/account/summary   → AccountSummary   (account.balances + account.yields)
 *  GET /api/account/movements → Movement[]       (account.activity)
 *  GET /api/beli/notices      → BeliNotice[]     (agente Beli)
 *  GET /api/beli/diagnosis    → BeliDiagnosis    (agente Beli sobre account.activity)
 */
import type { AccountSummary, BeliDiagnosis, BeliNotice, Movement } from './types';

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function getAccountSummary(): Promise<AccountSummary> {
  await wait(400);
  return { available: { ARS: 100000, USDT: 78.43, USD: 78.4 }, yieldTodayUsd: 0.33 };
}

export async function getMovements(): Promise<Movement[]> {
  await wait(500);
  return [
    { id: 'mv_1', kind: 'withdrawal', title: 'Retiro ARS', detail: 'Hoy · 10:42', amount: { currency: 'ARS', amount: -1500 } },
    { id: 'mv_2', kind: 'income', title: 'Acme Inc.', detail: 'Ayer · cobro del exterior', amount: { currency: 'USD', amount: 1200 } },
    { id: 'mv_3', kind: 'subscription', title: 'Spotify', detail: '23 nov · suscripción en dólares', amount: { currency: 'USD', amount: -5.99 } },
    { id: 'mv_4', kind: 'transfer', title: 'Martín Gómez', detail: '20 nov · alquiler', amount: { currency: 'ARS', amount: -260000 } },
  ];
}

export async function getBeliNotices(): Promise<BeliNotice[]> {
  await wait(300);
  return [
    { id: 'nt_1', tone: 'attention', title: 'Tus pesos están quietos', body: 'Tenés $ 100.000 sin rendir. Si los dejás en la cuenta remunerada, ganan alrededor de $ 1.700 por mes.' },
    { id: 'nt_2', tone: 'info', title: 'Dos suscripciones sin uso', body: 'No abriste dos de tus suscripciones en dólares en 3 meses. Son USD 14 por mes.' },
  ];
}

export async function getBeliDiagnosis(): Promise<BeliDiagnosis> {
  await wait(450);
  return {
    knownPct: 58,
    tasks: [
      { id: 'tk_mono', label: '¿Sos monotributista?', gain: 14, done: false },
      { id: 'tk_base', label: 'Armá tu base y tus metas', gain: 18, done: false },
      { id: 'tk_transfers', label: 'Contame 2 transferencias', gain: 0, done: true },
    ],
    period: 'mayo a octubre',
    incomeUsd: [
      { month: 'May', usd: 1150 },
      { month: 'Jun', usd: 1900 },
      { month: 'Jul', usd: 700 },
      { month: 'Ago', usd: 1450 },
      { month: 'Sep', usd: 2200 },
      { month: 'Oct', usd: 1650 },
    ],
    spendUsd: 541,
    findings: [
      { id: 'fd_income', figure: '3,1×', text: 'Tu mejor mes cobraste 3 veces más que el peor.', proposal: 'Te armo un sueldo fijo para que eso no te afecte.' },
      { id: 'fd_pesos', figure: '$ 41 mil', text: 'Es lo que perdieron tus pesos quietos contra la inflación. Ahora rinden solos al 21%.' },
      { id: 'fd_subs', figure: 'USD 14', text: 'Por mes, en dos suscripciones que no abriste en 3 meses. ¿Las damos de baja?' },
    ],
  };
}
