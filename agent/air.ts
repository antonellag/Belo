/**
 * Pedidos a Beli por Belo Air, con la gente que está cerca (en la demo, Lu y Cami):
 *  - split: dividir un ticket (foto o el de ejemplo) o un monto suelto («fueron $ 60.000 de nafta»).
 *  - pool: una vaquita («cobrales $ 15.000 a cada una para el asado»).
 *  - loan: un préstamo con cuotas («le presto USD 50 a Cami y me los devuelve en 2 cuotas»).
 *
 * Igual que en los tickets: la IA solo ENTIENDE el pedido (qué tipo, montos, a quién). Las cuentas, los
 * controles (si te alcanza, montos razonables) y las cuotas los hace el motor. Nadie paga sin aprobar.
 */
import { asOwner, forOwner } from './owner';
import type Anthropic from '@anthropic-ai/sdk';

import { addMovement, EngineError, newId, round2, userSend } from './engine';
import { AgentUnavailable, extract } from './runner';
import { FX_SHARED } from './seed';
import { computeSplit, MEMBERS, negotiation, norm, SAMPLE_TICKET, splitTicket, type Who } from './ticket';
import type { AgentMessage, AirPlan, Card, Currency, Loan, PoolPart, Ticket, World } from './types';

const FRIENDS = MEMBERS.filter((m) => m.id !== 'anto');
const MONTH_ES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const monthEs = (ym: string) => MONTH_ES[Number(ym.slice(5, 7)) - 1];
const nextMonth = (ym: string) => {
  const [y, m] = ym.split('-').map(Number);
  return m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, '0')}`;
};
const fmt = (c: Currency, n: number) => (c === 'USD' ? `USD ${n.toLocaleString('es-AR', { maximumFractionDigits: 2 })}` : `$ ${Math.round(n).toLocaleString('es-AR')}`);
/** Topes de cordura para un pedido entre amigas (no son reglas de belo: evitan errores de lectura). */
const MAX: Record<Currency, number> = { ARS: 2_000_000, USD: 2_000 };

type Intent = { kind: 'split' | 'pool' | 'loan' | 'unclear'; purpose: string; currency: Currency; amount: number; installments: number; who: Who[]; question?: string };

const INTENT_TOOL: Anthropic.Beta.Messages.BetaTool = {
  name: 'entender_pedido',
  description: 'Devuelve qué pidió Anto por Belo Air.',
  input_schema: {
    type: 'object',
    properties: {
      kind: { type: 'string', enum: ['split', 'pool', 'loan', 'unclear'], description: 'split: dividir un gasto o un ticket. pool: vaquita, cada una pone un monto. loan: Anto le presta plata a alguien. unclear: no se entiende o es otra cosa.' },
      purpose: { type: 'string', description: 'Para qué es, en pocas palabras (ej.: "nafta", "asado del sábado"). Vacío si no lo dice.' },
      currency: { type: 'string', enum: ['ARS', 'USD'] },
      amount: { type: 'number', description: 'split: el total a dividir (0 si habla de un ticket sin monto). pool: lo que pone CADA una. loan: lo que presta. En números, sin separadores.' },
      installments: { type: 'number', description: 'Solo loan: en cuántas cuotas lo devuelve (1 si no lo dice).' },
      who: { type: 'array', items: { type: 'string', enum: ['anto', 'lu', 'cami'] }, description: 'Quiénes participan. split/pool: incluí a anto si participa. loan: solo quien recibe el préstamo. Vacío si no lo dice.' },
      question: { type: 'string', description: 'Solo unclear: una pregunta corta para entender el pedido.' },
    },
    required: ['kind', 'purpose', 'currency', 'amount', 'installments', 'who'],
  },
};

const INTENT_SYSTEM = `Sos Beli, el asistente de belo. Anto ("yo") te hace un pedido por Belo Air con Lu y Cami cerca.
Entendé el pedido. No inventes montos: si no dice un monto, poné 0. "mil" o "lucas" son miles de pesos (ej.: "15 lucas" = 15000).
Si pide algo que no sea dividir, hacer una vaquita o prestar plata, es unclear.`;

/** Sin IA: palabras clave y el primer monto que aparezca. */
export function intentByKeywords(text: string): Intent {
  const t = norm(text);
  const kind: Intent['kind'] = /prest/.test(t) ? 'loan' : /(vaquita|cobrales|cobrale|juntemos|pongan|ponga cada|cada un[oa] pone|pozo)/.test(t) ? 'pool' : /(divid|ticket|cuenta|entre (las|los|nosotr[oa]s|todos|todas|lu|cami)|a medias)/.test(t) ? 'split' : 'unclear';
  const currency: Currency = /(usd|u\$s|dolar)/.test(t) ? 'USD' : 'ARS';
  const m = t.match(/(\d[\d.]*(?:,\d+)?)\s*(mil|lucas|k)?/);
  let amount = m ? Number(m[1].replace(/\./g, '').replace(',', '.')) : 0;
  if (m?.[2]) amount *= 1000;
  const inst = t.match(/(\d+)\s*cuotas?/);
  const who: Who[] = [];
  if (/\blu\b/.test(t)) who.push('lu');
  if (/\bcami\b/.test(t)) who.push('cami');
  if (kind !== 'loan' && /\b(yo|nosotras|las tres|entre todas)\b/.test(t)) who.unshift('anto');
  const purpose = text.toLowerCase().match(/(?:para|de) (?:el |la |los |las )?([a-záéíóúñü ]{3,30}?)(?:[,.]|$| entre| y | a )/)?.[1]?.trim() ?? '';
  return { kind, purpose, currency, amount: inst && m && m.index === inst.index ? 0 : amount, installments: inst ? Number(inst[1]) : 1, who, question: kind === 'unclear' ? '¿Querés dividir un gasto, hacer una vaquita o prestarle plata a alguien?' : undefined };
}

const localOf = (w: World, id: string, currency: Currency, amount: number): PoolPart['local'] => {
  const m = MEMBERS.find((x) => x.id === id)!;
  const usd = currency === 'USD' ? amount : amount / w.fx.usdArsSell;
  if (m.currency === 'BRL') return { currency: 'BRL', amount: round2(usd * FX_SHARED.BRL) };
  if (m.currency === 'COP') return { currency: 'COP', amount: Math.round(usd * FX_SHARED.COP) };
  return { currency, amount };
};

function planPool(w: World, it: Intent, engine: 'claude' | 'guion'): AirPlan {
  const who: Who[] = it.who.length ? [...new Set<Who>(['anto', ...it.who])] : ['anto', 'lu', 'cami'];
  const purpose = it.purpose || 'la vaquita';
  const parts: PoolPart[] = who.map((id) => {
    const m = MEMBERS.find((x) => x.id === id)!;
    return { memberId: id, name: m.name, flag: m.flag, amount: it.amount, local: localOf(w, id, it.currency, it.amount) };
  });
  const notes = ['Tu parte no se mueve: ya es tuya. Te llega la de las demás.', 'Lu, Cami, sus aprobaciones y la cercanía por Belo Air están simuladas en la demo.'];
  const log: AgentMessage[] = [{ from: 'Beli de Anto', text: `Armo la vaquita para ${purpose}: ${fmt(it.currency, it.amount)} cada una, ${fmt(it.currency, it.amount * who.length)} en total. Junta Anto.` }];
  for (const p of parts.filter((x) => x.memberId !== 'anto')) log.push({ from: `Beli de ${p.name}`, text: `Recibido. Se lo muestro a ${p.name} para que lo apruebe con Face ID; lo paga desde ${p.local.currency === 'BRL' ? 'sus reales' : p.local.currency === 'COP' ? 'sus pesos colombianos' : 'su cuenta'}.` });
  return { kind: 'pool', purpose, currency: it.currency, perPerson: it.amount, parts, notes, log, engine };
}

function planLoan(w: World, it: Intent, engine: 'claude' | 'guion'): AirPlan {
  const toId = it.who.find((x) => x !== 'anto');
  if (!toId) return { kind: 'unclear', question: '¿A quién le querés prestar: a Lu o a Cami?', engine };
  const m = FRIENDS.find((x) => x.id === toId)!;
  const n = Math.min(12, Math.max(1, Math.round(it.installments || 1)));
  const each = it.currency === 'USD' ? round2(it.amount / n) : Math.round(it.amount / n);
  const installments: { month: string; amount: number }[] = [];
  let month = w.today.slice(0, 7);
  for (let i = 0; i < n; i++) {
    month = nextMonth(month);
    // La última cuota cierra el redondeo.
    installments.push({ month, amount: i === n - 1 ? round2(it.amount - each * (n - 1)) : each });
  }
  const canAfford = w.balances[it.currency] + 0.001 >= it.amount;
  const purpose = it.purpose || 'préstamo';
  const notes = [
    canAfford ? `Sale de tu cuenta en ${it.currency === 'USD' ? 'dólares' : 'pesos'} cuando lo apruebes con Face ID.` : `Hoy no te alcanza: tenés ${fmt(it.currency, w.balances[it.currency])} en ${it.currency === 'USD' ? 'dólares' : 'pesos'}.`,
    `La Beli de ${m.name} te devuelve cada cuota sola, el 1° de cada mes. Sin interés.`,
    `${m.name}, su aprobación y sus pagos están simulados en la demo.`,
  ];
  const log: AgentMessage[] = [
    { from: 'Beli de Anto', text: `Anto le presta ${fmt(it.currency, it.amount)} a ${m.name}${it.purpose ? ` para ${it.purpose}` : ''}, en ${n === 1 ? '1 pago' : `${n} cuotas`} sin interés: ${installments.map((i) => `${fmt(it.currency, i.amount)} el 1° de ${monthEs(i.month)}`).join(', ')}.` },
    { from: `Beli de ${m.name}`, text: `Acepto. Lo dejo en las reglas de ${m.name}: cada cuota sale sola el 1° de cada mes. Lo tiene que aprobar ${m.name} con Face ID.` },
  ];
  return { kind: 'loan', purpose, to: { memberId: m.id, name: m.name, flag: m.flag, belotag: m.belotag }, currency: it.currency, amount: it.amount, installments, canAfford, notes, log, engine };
}

function planSplitAmount(w: World, it: Intent, engine: 'claude' | 'guion'): AirPlan {
  const who: Who[] = it.who.length ? [...new Set<Who>(['anto', ...it.who])] : ['anto', 'lu', 'cami'];
  const notes: string[] = [];
  let totalArs = it.amount;
  if (it.currency === 'USD') {
    totalArs = Math.round(it.amount * w.fx.usdArsSell);
    notes.push(`Lo pasé a pesos con la cotización de hoy (${fmt('USD', it.amount)} ≈ ${fmt('ARS', totalArs)}).`);
  }
  const name = it.purpose ? it.purpose[0].toUpperCase() + it.purpose.slice(1) : 'Gasto compartido';
  const ticket: Ticket = { store: name, items: [{ id: 'i1', name, qty: 1, amountArs: totalArs }], tipArs: 0, totalArs, source: 'monto' };
  const split = computeSplit(w, ticket, { i1: who });
  const parts = split.parts.filter((p) => p.memberId === 'anto' || p.amountArs > 0);
  notes.push(...split.notes, 'Lu, Cami, sus aprobaciones y la cercanía por Belo Air están simuladas en la demo.');
  return { kind: 'split', split: { ticket, instruction: '', parts, notes, log: negotiation(parts, ticket), engine } };
}

/** Entiende el pedido y arma la propuesta. No mueve plata. */
export async function planAir(world: World, input: { instruction: string; image?: { data: string; mediaType: string }; sampleTicket?: boolean }): Promise<AirPlan> {
  const instruction = input.instruction.trim().slice(0, 400);
  // Con foto o con el ticket de ejemplo, es dividir un ticket.
  if (input.image || input.sampleTicket) return { kind: 'split', split: await splitTicket(world, { instruction, image: input.image }) };
  if (!instruction) return { kind: 'unclear', question: 'Contame qué querés hacer: dividir un gasto, una vaquita o un préstamo.', engine: 'guion' };

  let it: Intent;
  let engine: 'claude' | 'guion' = 'guion';
  try {
    const r = await extract<Intent>({ system: forOwner(world, INTENT_SYSTEM), content: [{ type: 'text', text: forOwner(world, `Pedido de Anto: «${instruction}»`) }], tool: INTENT_TOOL });
    it = { ...r, currency: r.currency === 'USD' ? 'USD' : 'ARS', who: (r.who ?? []).filter((x): x is Who => ['anto', 'lu', 'cami'].includes(x)), amount: Number(r.amount) || 0, purpose: String(r.purpose ?? '').slice(0, 40) };
    engine = 'claude';
  } catch (e) {
    if (!(e instanceof AgentUnavailable)) throw e;
    it = intentByKeywords(instruction);
  }

  if (it.kind === 'unclear') return { kind: 'unclear', question: it.question || '¿Querés dividir un gasto, hacer una vaquita o prestarle plata a alguien?', engine };
  // Dividir sin monto: es un ticket, hace falta la foto o el de ejemplo.
  if (it.kind === 'split' && !(it.amount > 0)) return { kind: 'unclear', question: '¿Cuánto fue? Decime el total, o sacale una foto al ticket.', engine };
  if (!(it.amount > 0)) return { kind: 'unclear', question: it.kind === 'loan' ? '¿Cuánto le querés prestar?' : '¿Cuánto pone cada una?', engine };
  if (it.amount > MAX[it.currency]) return { kind: 'unclear', question: `Entendí ${fmt(it.currency, it.amount)}: es mucho para un pedido entre amigas. ¿Me lo confirmás o me decís el monto de nuevo?`, engine };
  // Los mensajes entre Belis y los nombres usan a quien usa la demo.
  if (it.kind === 'pool') return asOwner(world, planPool(world, it, engine));
  if (it.kind === 'loan') return asOwner(world, planLoan(world, it, engine));
  return asOwner(world, planSplitAmount(world, it, engine));
}

/** Anto aprobó el préstamo con Face ID: sale la plata y queda agendada la devolución en la Beli de la otra. */
export function lendByAir(w: World, d: { memberId: string; currency: Currency; amount: number; installments: number; purpose: string }): { loan: Loan; cards: Card[] } {
  const m = FRIENDS.find((x) => x.id === d.memberId);
  if (!m) throw new EngineError('unknown_member', 'No encontré a esa persona cerca.');
  const amount = d.currency === 'USD' ? round2(d.amount) : Math.round(d.amount);
  if (!(amount > 0) || amount > MAX[d.currency]) throw new EngineError('invalid_amount', 'Monto inválido.');
  if (w.balances[d.currency] + 0.001 < amount) throw new EngineError('insufficient_funds', 'No te alcanza para prestar ese monto.');
  const plan = planLoan(w, { kind: 'loan', purpose: d.purpose, currency: d.currency, amount, installments: d.installments, who: [m.id] }, 'guion');
  if (plan.kind !== 'loan') throw new EngineError('invalid_loan', 'No pude armar el préstamo.');
  const { cards } = userSend(w, { currency: d.currency, amount, to: `${m.name} ${m.flag}`, via: 'Belo Air', destination: `Préstamo en ${plan.installments.length} ${plan.installments.length === 1 ? 'cuota' : 'cuotas'}` });
  const loan: Loan = { id: newId(w, 'loan'), memberId: m.id, name: m.name, flag: m.flag, currency: d.currency, amount, purpose: plan.purpose, installments: plan.installments.map((i) => ({ ...i, paid: false })) };
  w.loans.push(loan);
  return { loan, cards };
}

/** El 1° de cada mes, las Belis de quienes te deben pagan la cuota que toca (simulado). */
export function collectLoanInstallments(w: World): string[] {
  const out: string[] = [];
  for (const loan of w.loans) {
    const next = loan.installments.find((i) => !i.paid);
    if (!next) continue;
    next.paid = true;
    w.balances[loan.currency] = round2(w.balances[loan.currency] + next.amount);
    const n = loan.installments.indexOf(next) + 1;
    addMovement(w, { title: `${loan.name} ${loan.flag}`, category: 'otros', amount: { currency: loan.currency, amount: next.amount }, note: `Cuota ${n} de ${loan.installments.length} del préstamo, la mandó su Beli` });
    out.push(`La Beli de ${loan.name} te devolvió la cuota ${n} de ${loan.installments.length} del préstamo (${fmt(loan.currency, next.amount)}).`);
  }
  return out;
}

// ── Belo Air de verdad: entender el pedido sin suponer quiénes están ─────────

/** Lo que Beli entendió de un pedido. Las personas las elige quien pide (cerca por Air o por belotag). */
export type AirIntent =
  | { kind: 'unclear'; question: string; engine: 'claude' | 'guion' }
  | { kind: 'split' | 'pool' | 'loan'; purpose: string; currency: Currency; amount: number; installments: number; ticket?: { store: string; totalArs: number; items: { name: string; amountArs: number }[] }; engine: 'claude' | 'guion' };

const OPEN_INTENT_TOOL: Anthropic.Beta.Messages.BetaTool = {
  name: 'entender_pedido',
  description: 'Devuelve qué pidió la persona por Belo Air.',
  input_schema: {
    type: 'object',
    properties: {
      kind: { type: 'string', enum: ['split', 'pool', 'loan', 'unclear'], description: 'split: dividir un gasto entre los que están. pool: vaquita, cada uno pone un monto. loan: la persona le presta plata a alguien. unclear: no se entiende o es otra cosa.' },
      purpose: { type: 'string', description: 'Para qué es, en pocas palabras (ej.: "la cena", "el asado del sábado"). Vacío si no lo dice.' },
      currency: { type: 'string', enum: ['ARS', 'USD'] },
      amount: { type: 'number', description: 'split: el total a dividir. pool: lo que pone CADA uno. loan: lo que presta. 0 si no lo dice. En números, sin separadores.' },
      installments: { type: 'number', description: 'Solo loan: en cuántas cuotas se lo devuelven (1 si no lo dice).' },
      question: { type: 'string', description: 'Solo unclear: una pregunta corta para entender el pedido.' },
    },
    required: ['kind', 'purpose', 'currency', 'amount', 'installments'],
  },
};

const OPEN_INTENT_SYSTEM = `Sos Beli, el asistente de belo. La persona te hace un pedido para hacer con gente que tiene cerca (o que va a buscar por su belotag): dividir un gasto, armar una vaquita o prestar plata.
Entendé el pedido. No inventes montos: si no dice un monto, poné 0. "mil" o "lucas" son miles de pesos (ej.: "15 lucas" = 15000). Los nombres de las personas no importan: las elige después en la app.
Si pide algo que no sea dividir, hacer una vaquita o prestar plata, es unclear.`;

export async function understandAir(world: World, input: { instruction: string; image?: { data: string; mediaType: string }; sampleTicket?: boolean }): Promise<AirIntent> {
  const instruction = input.instruction.trim().slice(0, 400);
  if (input.image || input.sampleTicket) {
    const s = await splitTicket(world, { instruction, image: input.image });
    if (!(s.ticket.totalArs > 0)) return { kind: 'unclear', question: 'No pude leer el total del ticket. ¿Me decís cuánto fue?', engine: s.engine };
    const purpose = s.ticket.store && s.ticket.store !== 'Ticket' ? s.ticket.store : 'el ticket';
    return { kind: 'split', purpose, currency: 'ARS', amount: s.ticket.totalArs, installments: 1, ticket: { store: s.ticket.store, totalArs: s.ticket.totalArs, items: s.ticket.items.map((i) => ({ name: i.name, amountArs: i.amountArs })) }, engine: s.engine };
  }
  if (!instruction) return { kind: 'unclear', question: 'Contame qué querés hacer: dividir un gasto, una vaquita o prestar plata.', engine: 'guion' };
  let it: Omit<Intent, 'who'>;
  let engine: 'claude' | 'guion' = 'guion';
  try {
    const r = await extract<Omit<Intent, 'who'>>({ system: OPEN_INTENT_SYSTEM, content: [{ type: 'text', text: `Pedido: «${instruction}»` }], tool: OPEN_INTENT_TOOL });
    it = { ...r, currency: r.currency === 'USD' ? 'USD' : 'ARS', amount: Number(r.amount) || 0, purpose: String(r.purpose ?? '').slice(0, 40) };
    engine = 'claude';
  } catch (e) {
    if (!(e instanceof AgentUnavailable)) throw e;
    it = intentByKeywords(instruction);
  }
  if (it.kind === 'unclear') return { kind: 'unclear', question: it.question || '¿Querés dividir un gasto, hacer una vaquita o prestarle plata a alguien?', engine };
  if (!(it.amount > 0)) return { kind: 'unclear', question: it.kind === 'split' ? '¿Cuánto fue? Decime el total, o sacale una foto al ticket.' : it.kind === 'loan' ? '¿Cuánto querés prestar?' : '¿Cuánto pone cada uno?', engine };
  if (it.amount > MAX[it.currency]) return { kind: 'unclear', question: `Entendí ${fmt(it.currency, it.amount)}: es mucho para un pedido así. ¿Me decís el monto de nuevo?`, engine };
  return { kind: it.kind, purpose: it.purpose, currency: it.currency, amount: it.amount, installments: it.kind === 'loan' ? Math.min(12, Math.max(1, Math.round(it.installments || 1))) : 1, engine };
}
