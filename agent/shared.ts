/**
 * Metas compartidas entre países: agentes que negocian entre sí.
 *
 * Anto (Argentina), Lu (Brasil) y Cami (Colombia) arman el viaje a Floripa. Cada una tiene su Beli.
 * Las Belis negocian con reglas: cada una sabe solo lo que su dueña eligió compartir (cuánto puede poner
 * por mes y lo que ya separó), nunca sus saldos. Arman un pozo en dólar digital, reparten quién paga qué
 * en su moneda y, si a alguna no le alcanza, otra le adelanta la diferencia con devolución en cuotas.
 * Nada se mueve sin las tres firmas; después, la Beli de Anto aporta sola el 1° de cada mes.
 *
 * Lu y Cami (y sus Belis) están simuladas en la demo. Herramientas propuestas al MCP de belo:
 * agents.negotiate (protocolo entre agentes) y pockets.shared (pozo compartido).
 */
import { asOwner } from './owner';
import { addMovement, EngineError, newId, planHealth, round2, usd } from './engine';
import { FX_SHARED, SHARED_FRIENDS } from './seed';
import type { AgentMessage, Card, Operation, SharedCost, SharedGoal, SharedMember, World } from './types';

const TRIP = { name: 'Floripa en enero', date: '2027-01-10' };
/** Costo estimado de una transferencia internacional tradicional (remesa): alrededor de 6% (estimado). */
const TRADITIONAL_FEE = 0.06;
/** Costo estimado de convertir dólar digital a la moneda local en belo (spread). */
const BELO_FX_FEE = 0.012;

const lower1 = (t: string) => `${t[0].toLowerCase()}${t.slice(1)}`;
const BELI_OF = (name: string) => `Beli de ${name}`;
const monthsUntil = (from: string, to: string) => Math.max(1, (Number(to.slice(0, 4)) - Number(from.slice(0, 4))) * 12 + Number(to.slice(5, 7)) - Number(from.slice(5, 7)));
const nextMonths = (from: string, n: number, skip = 0) => {
  const out: string[] = [];
  let y = Number(from.slice(0, 4));
  let m = Number(from.slice(5, 7)) + skip;
  for (let i = 0; i < n; i++) {
    m += 1;
    if (m > 12) ((m = 1), y++);
    out.push(`${y}-${String(m).padStart(2, '0')}`);
  }
  return out;
};
const MONTH_ES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const monthEs = (ym: string) => MONTH_ES[Number(ym.slice(5, 7)) - 1];

const tripPocket = (w: World) => w.pockets.find((p) => p.category === 'trip' && p.status !== 'done');
const cushionPocket = (w: World) => w.pockets.find((p) => p.kind === 'cushion');

/** Lo que la Beli de Anto sabe de Anto (todo, es su dueña) y comparte con el grupo: cuánto puede poner por mes y lo que ya separó. */
function antoMember(w: World): SharedMember {
  const trip = tripPocket(w);
  const margin = w.plan.status === 'active' ? Math.max(0, planHealth(w.plan, w.plan.selectedIds).cushionUsd) : 0;
  return {
    id: 'anto',
    name: 'Anto',
    belotag: '$antogisegon',
    country: 'Argentina',
    flag: '🇦🇷',
    currency: 'ARS',
    monthlyCapUsd: round2((trip?.monthlyUsd ?? 0) + margin),
    savedUsd: round2(trip?.balanceUsd ?? 0),
    approved: false,
  };
}

function tripCosts(): SharedCost[] {
  const brl = (n: number) => round2(n / FX_SHARED.BRL);
  return [
    { id: 'alojamiento', label: 'Alojamiento en Floripa', payerId: 'lu', method: 'Pix', amount: { currency: 'BRL', amount: 4200 }, usd: brl(4200) },
    { id: 'auto', label: 'Auto para la isla', payerId: 'cami', method: 'tarjeta belo en reales', amount: { currency: 'BRL', amount: 1650 }, usd: brl(1650) },
    { id: 'excursiones', label: 'Excursiones y súper', payerId: 'anto', method: 'dólar digital', amount: { currency: 'USD', amount: 300 }, usd: 300 },
  ];
}

const moneyOf = (c: SharedCost) => (c.amount.currency === 'USD' ? usd(c.amount.amount) : c.amount.currency === 'BRL' ? `R$ ${c.amount.amount.toLocaleString('es-AR')}` : `COP ${c.amount.amount.toLocaleString('es-AR')}`);

/**
 * Las Belis negocian. Todo sale de reglas (lo que cada dueña compartió), no de la IA: así se puede auditar.
 * Devuelve la meta propuesta con la conversación entre agentes, lista para que cada una la firme.
 */
export function proposeSharedTrip(w: World): SharedGoal {
  const existing = w.sharedGoals.find((g) => g.status === 'proposed' || g.status === 'active');
  if (existing) return existing;
  const members: SharedMember[] = [antoMember(w), ...SHARED_FRIENDS.map((f) => ({ ...f, approved: false }))];
  const costs = tripCosts();
  const total = round2(costs.reduce((s, c) => s + c.usd, 0));
  const share = round2(total / members.length);
  const months = monthsUntil(w.today, TRIP.date);
  const log: AgentMessage[] = [];
  const name = (id: string) => members.find((m) => m.id === id)!.name;

  log.push({ from: BELI_OF('Anto'), text: `Hola, soy la Beli de Anto. Armemos Floripa para el ${Number(TRIP.date.slice(8, 10))} de ${monthEs(TRIP.date)}: ${costs.map((c) => `${lower1(c.label)} ${moneyOf(c)}`).join(', ')}. Son ${usd(total)}: ${usd(share)} cada una. Propongo un pozo en dólar digital, sin comisiones entre cuentas de belo.` });
  log.push({ from: BELI_OF('Anto'), text: `Cada una paga lo suyo en su moneda desde el pozo: ${costs.map((c) => `${name(c.payerId)} ${lower1(c.label)} con ${c.method}`).join('; ')}.` });

  // Cada Beli dice cuánto puede su dueña antes del viaje, según sus reglas.
  const capacity: Record<string, number> = {};
  for (const m of members) {
    capacity[m.id] = round2(m.savedUsd + m.monthlyCapUsd * months);
    if (m.id === 'anto') {
      // La Beli de Anto conoce todo de Anto: pone lo que hace falta y dice si entra en el margen de su plan.
      const need = round2(Math.max(0, (share - m.savedUsd) / months));
      const fits = need <= m.monthlyCapUsd + 0.01;
      log.push({
        from: BELI_OF('Anto'),
        text: fits
          ? `Anto pone ${usd(need)} por mes: entra en lo que separa para viajes y en el margen de su plan, sin tocar sus otras metas.`
          : w.plan.status === 'active'
            ? `Anto tiene que poner ${usd(need)} por mes. Es más que el margen de su plan (${usd(m.monthlyCapUsd)}): se lo marco para que lo decida al firmar.`
            : `Anto tiene que poner ${usd(need)} por mes. Todavía no armó su plan conmigo, así que se lo marco para que lo decida al firmar.`,
      });
      m.monthlyCapUsd = Math.max(m.monthlyCapUsd, need);
      capacity[m.id] = round2(m.savedUsd + m.monthlyCapUsd * months);
      continue;
    }
    const ok = capacity[m.id] + 0.01 >= share;
    log.push({
      from: BELI_OF(m.name),
      text: ok
        ? `Soy la Beli de ${m.name}. ${m.name} tiene ${usd(m.savedUsd)} separados y sus reglas me dejan poner hasta ${usd(m.monthlyCapUsd)} por mes: llega a su parte. Acepto.`
        : `Soy la Beli de ${m.name}. Sus reglas me dejan poner hasta ${usd(m.monthlyCapUsd)} por mes: antes del viaje llega a ${usd(capacity[m.id])}. Le faltan ${usd(round2(share - capacity[m.id]))}.`,
    });
  }

  // Si a alguna no le alcanza, la Beli con margen ofrece adelantarle la diferencia (con OK de su dueña).
  let advance: SharedGoal['advance'];
  const shorts = members.filter((m) => m.id !== 'anto' && capacity[m.id] + 0.01 < share);
  const postTrip: NonNullable<SharedGoal['postTrip']> = [];
  for (const short of shorts) {
    if (advance) {
      const gap = round2(share - capacity[short.id]);
      postTrip.push({ memberId: short.id, amountUsd: gap });
      log.push({ from: BELI_OF(short.name), text: `${short.name} pone los ${usd(gap)} que le faltan en 2 cuotas después del viaje. Lo dejo en sus reglas.` });
      continue;
    }
    const gap = round2(share - capacity[short.id]);
    const cushion = cushionPocket(w);
    const repayMonths = nextMonths(TRIP.date, 2);
    if (cushion && cushion.balanceUsd >= gap) {
      advance = { fromId: 'anto', toId: short.id, amountUsd: gap, repayMonths };
      log.push({ from: BELI_OF('Anto'), text: `Anto puede adelantarle los ${usd(gap)} a ${short.name} desde su colchón. ${short.name} se los devuelve en 2 cuotas de ${usd(round2(gap / 2))}, en ${monthEs(repayMonths[0])} y ${monthEs(repayMonths[1])}, sin interés. Lo tiene que aprobar Anto.` });
      log.push({ from: BELI_OF(short.name), text: `Acepto. Lo dejo en las reglas de ${short.name}: le devuelvo a Anto ${usd(round2(gap / 2))} el 1° de ${monthEs(repayMonths[0])} y el 1° de ${monthEs(repayMonths[1])}. Lo tiene que aprobar ${short.name}.` });
    } else {
      const lender = members.find((m) => m.id !== short.id && m.id !== 'anto' && capacity[m.id] - share >= gap);
      if (lender) {
        advance = { fromId: lender.id, toId: short.id, amountUsd: gap, repayMonths };
        log.push({ from: BELI_OF(lender.name), text: `${lender.name} puede adelantarle los ${usd(gap)} a ${short.name}, con devolución en 2 cuotas. Lo tiene que aprobar ${lender.name}.` });
      } else {
        postTrip.push({ memberId: short.id, amountUsd: gap });
        log.push({ from: BELI_OF('Anto'), text: `Nadie tiene margen para adelantarle a ${short.name}: propongo que ponga los ${usd(gap)} que faltan en 2 cuotas después del viaje.` });
      }
    }
  }
  const monthly: Record<string, number> = {};
  // El adelanto sale de una sola vez (no por mes): a quien lo recibe le baja la parte a poner.
  for (const m of members) {
    const own = share - (advance?.toId === m.id ? advance.amountUsd : 0) - postTrip.filter((p) => p.memberId === m.id).reduce((a, p) => a + p.amountUsd, 0);
    monthly[m.id] = round2(Math.max(0, Math.min(m.monthlyCapUsd, (own - m.savedUsd) / months)));
  }
  log.push({ from: BELI_OF('Anto'), text: `Acuerdo: ${members.map((m) => `${m.name} pone ${usd(monthly[m.id])} por mes`).join(', ')}, hasta el viaje.${advance ? ` ${name(advance.fromId)} le adelanta ${usd(advance.amountUsd)} a ${name(advance.toId)}.` : ''}${postTrip.map((p) => ` ${name(p.memberId)} pone ${usd(p.amountUsd)} después del viaje.`).join('')} Nada se mueve hasta que firmen las tres.` });

  const goal: SharedGoal = {
    id: newId(w, 'shared'),
    name: TRIP.name,
    date: TRIP.date,
    postTrip: postTrip.length ? postTrip : undefined,
    members,
    costs,
    shareUsd: share,
    monthlyUsd: monthly,
    advance,
    log,
    potUsd: 0,
    contributedMonths: [],
    status: 'proposed',
  };
  // Los textos usan el nombre de quien usa la demo (la dueña interna sigue siendo «anto»).
  const mine = asOwner(w, goal);
  w.sharedGoals.push(mine);
  return mine;
}

/** Registra un movimiento de plata de Anto hacia el pozo, como operación ya firmada (es el acuerdo que aprobó). */
function antoToPot(w: World, goal: SharedGoal, amountUsd: number, title: string, reason: string): Operation | null {
  const amt = round2(amountUsd);
  if (!(amt > 0)) return null;
  const trip = tripPocket(w);
  const cushion = cushionPocket(w);
  // El adelanto sale del colchón (así lo dijo la Beli en la charla); los aportes, de lo separado para el viaje.
  const fromCushion = /adelant/i.test(title) && !!cushion && cushion.balanceUsd >= amt;
  const fromTrip = !fromCushion && !!trip && trip.balanceUsd >= amt;
  let fromArs = 0;
  if (fromTrip) trip!.balanceUsd = round2(trip!.balanceUsd - amt);
  else if (fromCushion) cushion!.balanceUsd = round2(cushion!.balanceUsd - amt);
  else if (w.balances.USD + 0.001 >= amt) w.balances.USD = round2(w.balances.USD - amt);
  else if (w.balances.ARS >= round2(amt * w.fx.usdArsSell)) fromArs = round2(amt * w.fx.usdArsSell);
  else throw new EngineError('insufficient_funds', `No alcanza para aportar ${usd(amt)} al pozo.`);
  if (fromArs) w.balances.ARS = round2(w.balances.ARS - fromArs);
  goal.potUsd = round2(goal.potUsd + amt);
  const op: Operation = {
    id: newId(w, 'op'),
    type: 'transfer_to_person',
    status: 'executed',
    title,
    amount: { currency: 'USD', amount: amt },
    amountUsd: amt,
    from: fromTrip ? trip!.name : fromCushion ? 'Tu colchón' : fromArs ? 'Tus pesos (pasados a dólar digital)' : 'Tu cuenta en dólares',
    to: `Pozo «${goal.name}»`,
    reason,
    rule: 'Es el acuerdo que firmaste con Lu y Cami.',
    createdAt: new Date().toISOString(),
    payload: { kind: 'transfer_to_person', to: `Pozo «${goal.name}»`, amount: { currency: 'USD', amount: amt }, via: 'pozo compartido', destination: 'Lu y Cami' },
  };
  w.operations.unshift(op);
  addMovement(w, { title: `Pozo «${goal.name}»`, category: 'ahorro', amount: fromArs ? { currency: 'ARS', amount: -fromArs } : { currency: 'USD', amount: -amt }, operationId: op.id, note: reason });
  return op;
}

/**
 * Anto firma el acuerdo (con Face ID en la app). Lu y Cami firman en sus apps (simulado).
 * Si Anto adelanta plata, sale ahora desde su colchón; el primer aporte, ahora también.
 */
export function approveSharedTrip(w: World, goalId: string): { goal: SharedGoal; cards: Card[] } {
  const goal = w.sharedGoals.find((g) => g.id === goalId);
  if (!goal) throw new EngineError('unknown_goal', 'No encontré esa meta compartida.');
  if (goal.status !== 'proposed') throw new EngineError('not_pending', 'Esa meta ya no espera tu firma.');
  for (const m of goal.members) m.approved = true;
  goal.status = 'active';
  const cards: Card[] = [];
  goal.signedMonth = w.today.slice(0, 7);
  if (goal.advance?.fromId === 'anto') {
    const to = goal.members.find((m) => m.id === goal.advance!.toId)!;
    const adv = antoToPot(w, goal, goal.advance.amountUsd, `Adelanté ${usd(goal.advance.amountUsd)} al pozo por ${to.name}`, `${to.name} te lo devuelve en ${monthEs(goal.advance.repayMonths[0])} y ${monthEs(goal.advance.repayMonths[1])}.`);
    if (adv) cards.push({ type: 'operation', operation: adv });
  }
  // Lo que cada una ya tenía separado para el viaje entra al pozo al firmar (lo de Lu y Cami lo mueven sus Belis, simulado).
  for (const m of goal.members.filter((x) => x.id !== 'anto')) goal.potUsd = round2(goal.potUsd + m.savedUsd);
  const mine = goal.members.find((m) => m.id === 'anto')!;
  if (mine.savedUsd > 0) {
    const saved = antoToPot(w, goal, mine.savedUsd, `Pasé ${usd(mine.savedUsd)} de tu apartado de viaje al pozo`, 'Es lo que ya tenías separado para viajar.');
    if (saved) cards.push({ type: 'operation', operation: saved });
  }
  return { goal, cards };
}

/** Lo que se movió al firmar, en una frase para la respuesta de Beli. */
export function sharedSignText(goal: SharedGoal): string {
  const parts: string[] = [];
  const mine = goal.members.find((m) => m.id === 'anto');
  if (mine && mine.savedUsd > 0) parts.push(`pasé al pozo los ${usd(mine.savedUsd)} que tenías separados para viajar`);
  if (goal.advance?.fromId === 'anto') parts.push(`le adelanté ${usd(goal.advance.amountUsd)} a ${goal.members.find((m) => m.id === goal.advance!.toId)!.name} desde tu colchón`);
  if (!parts.length) return '';
  const text = parts.join(' y ');
  return `${text[0].toUpperCase()}${text.slice(1)}. `;
}

export function rejectSharedTrip(w: World, goalId: string) {
  const goal = w.sharedGoals.find((g) => g.id === goalId);
  if (!goal) throw new EngineError('unknown_goal', 'No encontré esa meta compartida.');
  goal.status = 'rejected';
  return goal;
}

/** El 1° de cada mes, hasta el viaje: la Beli de Anto aporta su parte sola (las otras Belis, la suya). */
function nextMonth(ym: string): string {
  const [y, m] = ym.split('-').map(Number);
  return m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, '0')}`;
}

export function runSharedContributions(w: World): { operations: Operation[]; missed: string[] } {
  const operations: Operation[] = [];
  const missed: string[] = [];
  for (const goal of w.sharedGoals.filter((g) => g.status === 'active')) {
    // El mes que toca: el siguiente al último aporte (la demo no avanza el calendario), hasta el mes del viaje.
    const last = goal.contributedMonths.at(-1) ?? goal.signedMonth ?? w.today.slice(0, 7);
    const month = nextMonth(last);
    if (month > goal.date.slice(0, 7)) continue;
    const amt = goal.monthlyUsd.anto ?? 0;
    try {
      const op = antoToPot(w, goal, amt, `Aporté ${usd(amt)} al pozo de Floripa`, `Aporte de ${monthEs(month)}, como acordamos con Lu y Cami.`);
      if (op) operations.push(op);
    } catch {
      // No alcanza: no se mueve nada y se avisa. Se reintenta el mes siguiente.
      missed.push(`No me alcanzó para tu aporte de ${monthEs(month)} al pozo de Floripa (${usd(amt)}): cuando ingreses plata lo pongo, y les aviso a Lu y Cami.`);
      continue;
    }
    for (const m of goal.members.filter((x) => x.id !== 'anto')) goal.potUsd = round2(goal.potUsd + (goal.monthlyUsd[m.id] ?? 0));
    goal.contributedMonths.push(month);
  }
  return { operations, missed };
}

/**
 * Volvieron de Floripa: cada una pagó lo suyo en su moneda desde el pozo; las Belis compensan
 * y muestran cuánto costó contra transferencias internacionales tradicionales (estimado).
 */
export function settleSharedTrip(w: World): SharedGoal {
  const goal = [...w.sharedGoals].reverse().find((g) => g.status === 'active');
  if (!goal) throw new EngineError('no_shared_goal', 'No hay una meta compartida activa para cerrar.');
  // Para la demo, lo que faltaba aportar hasta el viaje se completa (las Belis lo pusieron mes a mes).
  const total = round2(goal.costs.reduce((s, c) => s + c.usd, 0));
  if (goal.potUsd < total) goal.potUsd = total;
  const name = (id: string) => goal.members.find((m) => m.id === id)!.name;
  const lines = [`El pozo juntó ${usd(goal.potUsd)} en dólar digital, entre Argentina, Brasil y Colombia.`];
  for (const c of goal.costs) lines.push(`${name(c.payerId)} pagó ${lower1(c.label)}: ${moneyOf(c)} con ${c.method}, al instante desde el pozo.`);
  const left = round2(goal.potUsd - total);
  if (left > 0.5) lines.push(`Sobran ${usd(left)}: vuelven a cada una por partes iguales.`);
  for (const p of goal.postTrip ?? []) lines.push(`${name(p.memberId)} pone los ${usd(p.amountUsd)} que le faltaban en 2 cuotas: su Beli los manda sola, como acordaron.`);
  if (goal.advance) lines.push(`${name(goal.advance.toId)} le devuelve a ${name(goal.advance.fromId)} ${usd(round2(goal.advance.amountUsd / 2))} el 1° de ${monthEs(goal.advance.repayMonths[0])} y de ${monthEs(goal.advance.repayMonths[1])}: lo hace su Beli sola, como acordaron.`);
  // Lo que se movió entre países: lo que cada una puso para pagar en otra moneda.
  const crossBorder = round2(goal.costs.filter((c) => c.amount.currency !== 'USD').reduce((s, c) => s + c.usd, 0));
  goal.settlement = { lines, feeBeloUsd: round2(crossBorder * BELO_FX_FEE), feeTraditionalUsd: round2(total * TRADITIONAL_FEE) };
  goal.status = 'settled';
  goal.potUsd = 0;
  return goal;
}
