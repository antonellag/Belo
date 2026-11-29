/**
 * Motor determinístico de Beli. Acá viven las cuentas de plata y las reglas del mandato.
 *
 * Regla de oro: la IA propone y explica, pero NUNCA decide si una operación se ejecuta.
 * Eso lo decide `checkMandate`, con los límites que firmó la persona. Si la IA se equivoca,
 * el motor la frena igual.
 *
 * Todas las funciones que reciben un World lo modifican en el lugar (el llamador trabaja sobre una copia).
 */
import { INVEST_ASSETS, MONOTRIBUTO_TABLE } from './seed';
import type {
  ActionType,
  Card,
  Currency,
  Diagnosis,
  Finding,
  Money,
  MonotributoStatus,
  Movement,
  Notice,
  Operation,
  OperationPayload,
  Plan,
  PlanHealth,
  PlanItem,
  Pocket,
  Product,
  SaleEvent,
  InvestAsset,
  InvestRule,
  WeekSummary,
  World,
} from './types';

// ── Plata ─────────────────────────────────────────────────────────────────────

/** Redondea a centavos. Toda la plata pasa por acá antes de guardarse. */
export const round2 = (n: number) => Math.round(n * 100) / 100;

export function toUsd(m: Money, w: World) {
  return m.currency === 'USD' ? m.amount : round2(m.amount / w.fx.usdArsSell);
}

const fmt = (n: number, d = 0) => Math.abs(n).toLocaleString('es-AR', { minimumFractionDigits: d, maximumFractionDigits: d });
export const usd = (n: number) => `USD ${fmt(n, Number.isInteger(round2(n)) ? 0 : 2)}`;
export const ars = (n: number) => `$ ${fmt(n)}`;
export const money = (m: Money) => (m.currency === 'USD' ? usd(m.amount) : ars(m.amount));

export function newId(w: World, prefix: string) {
  w.seq += 1;
  return `${prefix}_${w.seq}`;
}

const nowIso = () => new Date().toISOString();

export function addMovement(w: World, mv: Omit<Movement, 'id' | 'date'>) {
  w.movements.unshift({ id: newId(w, 'mv'), date: w.today, ...mv });
}

export function addNotice(w: World, n: Omit<Notice, 'id' | 'date' | 'read'>) {
  w.notices.unshift({ id: newId(w, 'nt'), date: w.today, read: false, ...n });
}

export const pocketById = (w: World, id: string) => w.pockets.find((p) => p.id === id);

/** La Beli Card: la plata que administra el agente. Paga suscripciones y metas, y rinde mientras espera. */
export const BELI_CARD_ID = 'beli_card';
export const beliCard = (w: World) => pocketById(w, BELI_CARD_ID);

/** Lo que suman por mes las suscripciones activas, en dólares: es lo que la Beli Card necesita. */
export function subscriptionsMonthlyUsd(w: World) {
  return round2(w.subscriptions.filter((s) => s.active).reduce((sum, s) => sum + toUsd(s.amount, w), 0));
}

function cardUsable(w: World) {
  if (beliCard(w)?.frozen) throw new EngineError('card_frozen', 'La Beli Card está congelada. Descongelala para que Beli pueda usarla.');
}
const cushion = (w: World) => w.pockets.find((p) => p.kind === 'cushion');

/** Plata libre total (pesos + dólares), expresada en dólares. */
const freeUsd = (w: World) => round2(w.balances.USD + w.balances.ARS / w.fx.usdArsSell);

/**
 * Paga con la plata libre como una tarjeta real: primero con la moneda del precio y, si no alcanza,
 * completa con la otra al tipo de cambio del momento.
 */
function payFromFree(w: World, price: Money) {
  const same = price.currency;
  const other: Currency = same === 'ARS' ? 'USD' : 'ARS';
  const fromSame = Math.min(price.amount, w.balances[same]);
  w.balances[same] = round2(w.balances[same] - fromSame);
  const rest = round2(price.amount - fromSame);
  if (rest > 0) {
    const inOther = same === 'ARS' ? round2(rest / w.fx.usdArsSell) : round2(rest * w.fx.usdArsBuy);
    w.balances[other] = round2(w.balances[other] - inOther);
  }
}

// ── Lectura de la cuenta (account.activity) ──────────────────────────────────

const MONTH_NAMES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
const MONTH_LONG = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const monthLabel = (ym: string) => MONTH_NAMES[Number(ym.slice(5, 7)) - 1];
const monthLong = (ym: string) => MONTH_LONG[Number(ym.slice(5, 7)) - 1];

/** Resumen de los movimientos por mes y categoría, ya en dólares. Lo usa el agente y el diagnóstico. */
export function activitySummary(w: World, fromMonth = '2026-05', toMonth = '2026-10') {
  const inRange = w.movements.filter((m) => m.date.slice(0, 7) >= fromMonth && m.date.slice(0, 7) <= toMonth && !m.operationId);
  const months: string[] = [];
  for (let y = Number(fromMonth.slice(0, 4)), mo = Number(fromMonth.slice(5, 7)); `${y}-${String(mo).padStart(2, '0')}` <= toMonth; mo === 12 ? ((mo = 1), y++) : mo++) {
    months.push(`${y}-${String(mo).padStart(2, '0')}`);
  }
  const incomeUsd = months.map((ym) => ({
    month: monthLabel(ym),
    usd: round2(inRange.filter((m) => m.date.startsWith(ym) && m.category === 'clientes').reduce((s, m) => s + toUsd(m.amount, w), 0)),
  }));
  const spendCats = inRange.filter((m) => m.amount.amount < 0 && !['cambio', 'ahorro'].includes(m.category));
  const byCategory: Record<string, number> = {};
  for (const m of spendCats) byCategory[m.category] = round2((byCategory[m.category] ?? 0) + Math.abs(toUsd(m.amount, w)) / months.length);
  const spendUsd = round2(Object.values(byCategory).reduce((s, v) => s + v, 0));
  const incomes = incomeUsd.map((i) => i.usd).filter((v) => v > 0);
  const avgIncomeUsd = round2(incomes.reduce((s, v) => s + v, 0) / Math.max(1, incomeUsd.length));
  const best = Math.max(...incomes);
  const worst = Math.min(...incomes);
  const conversions = inRange.filter((m) => m.category === 'cambio');
  const abroad = inRange.filter((m) => m.fromAbroad);
  const rent = inRange.filter((m) => m.title === 'Martín Gómez');
  return {
    period: `${monthLong(fromMonth)} a ${monthLong(toMonth)}`,
    incomeUsd,
    avgIncomeUsd,
    bestToWorstRatio: round2(best / Math.max(1, worst)),
    spendUsd,
    spendByCategoryUsd: byCategory,
    /** Quiénes mandaron cobros del exterior (belo ve el remitente, no si es un cliente ni la factura). */
    payersFromAbroad: [...new Set(abroad.map((m) => m.title))],
    abroadCount: abroad.length,
    manualConversions: { count: conversions.length, totalUsd: round2(conversions.reduce((s, m) => s + Math.abs(m.amount.amount), 0)) },
    recurringTransfers: rent.length ? [{ to: 'Martín Gómez', monthlyArs: Math.abs(rent[0].amount.amount), times: rent.length, explained: !!w.profile.facts.find((f) => /alquiler/i.test(f.text)) }] : [],
    idleArs: w.balances.ARS,
    /** Lo que habrían rendido los pesos quietos en 6 meses (tasa estimada, no garantizada). */
    missedYieldArs: Math.round((w.balances.ARS * (w.fx.apyEstimated.ARS / 100) * 6) / 12),
    // Belo ve los cobros, no el uso: lo que se sabe es cuánto y desde cuándo. Si la usa, lo dice la persona.
    subscriptions: w.subscriptions.filter((s) => s.active).map((s) => ({ id: s.id, name: s.name, monthly: s.amount, since: s.since, monthsPaid: monthsPaid(s.since, w.today), stillUsed: s.stillUsed ?? null })),
  };
}

export function recentMovements(w: World, limit = 20, category?: string) {
  return w.movements.filter((m) => !category || m.category === category).slice(0, limit);
}

/** "Qué tan bien te conozco": sube a medida que la persona cuenta cosas y arma su plan. */
export function knownPct(w: World) {
  let pct = 46;
  if (w.profile.monotributo !== null) pct += 14;
  if (w.profile.facts.some((f) => /alquiler/i.test(f.text))) pct += 10;
  if (w.profile.monthlyNeedArs) pct += 8;
  if (w.profile.facts.length >= 3) pct += 4;
  if (w.plan.status === 'active') pct += 18;
  return Math.min(100, pct);
}

/** Diagnóstico armado solo con reglas: lo usa el modo guion y como red de seguridad. */
export function scriptedFindings(w: World): Finding[] {
  const a = activitySummary(w);
  const findings: Finding[] = [
    {
      id: 'fd_income',
      figure: `${fmt(a.bestToWorstRatio, 1)}×`,
      title: 'Lo que cobrás sube y baja mucho',
      text: `En belo, tu mejor mes cobraste ${fmt(a.bestToWorstRatio, 1)} veces más que el peor. Y ${a.manualConversions.count} veces vendiste dólares a mano, por ${usd(a.manualConversions.totalUsd)} en total.`,
      proposal: `Te armo un sueldo fijo en pesos el 1° de cada mes, con un colchón para los meses flojos.`,
      severity: 'attention',
    },
    {
      id: 'fd_pesos',
      figure: ars(a.missedYieldArs),
      title: 'Tus pesos están quietos',
      text: `Es lo que dejarían de rendir tus ${ars(a.idleArs)} en 6 meses si siguen quietos (estimado). En la cuenta remunerada rinden alrededor de ${w.fx.apyEstimated.ARS}% anual.`,
      proposal: 'Los pongo a rendir solos, sin que hagas nada.',
      severity: 'opportunity',
    },
  ];
  if (a.subscriptions.length) {
    const total = round2(a.subscriptions.reduce((s, x) => s + toUsd(x.monthly, w), 0));
    findings.push({
      id: 'fd_subs',
      figure: usd(total),
      title: `Pagás ${a.subscriptions.length} suscripciones`,
      text: `Por mes, entre ${a.subscriptions.map((s) => s.name).join(', ')}. Veo los cobros, pero no sé cuáles usás.`,
      proposal: 'Decime cuáles ya no usás y las doy de baja.',
      severity: 'opportunity',
    });
  }
  if (a.abroadCount) {
    findings.push({
      id: 'fd_exterior',
      figure: String(a.abroadCount),
      title: 'Cobros del exterior',
      text: `Recibiste ${a.abroadCount} cobros del exterior. Si sos monotributista, te aviso antes de acercarte al tope de tu categoría y separo lo de la cuota.`,
      severity: 'info',
    });
  }
  return findings;
}

/** Texto de la pregunta de la Beli Card: primero qué es y para qué le sirve, después si la quiere. */
export function cardQuestion(w: World) {
  const cardArs = Math.round((subscriptionsMonthlyUsd(w) * w.fx.usdArsSell) / 1000) * 1000;
  return {
    id: 'q_card',
    text: `Te cuento algo antes de armar el plan. La Beli Card es un apartado que manejo yo: con esa plata pago tus suscripciones y gastos fijos (hoy unos ${ars(cardArs)} por mes), así no se te pasa ningún vencimiento. Mientras no la uso, rinde. ¿La sumamos a tu plan?`,
    options: ['Sí, sumala', 'Prefiero pagarlas yo'],
    allowFreeText: false,
  };
}

/** Preguntas de lo que belo no ve. No suponen nada: preguntan por lo que se ve en la cuenta o dejan contarlo con sus palabras. */
export function scriptedQuestions(w: World) {
  const qs = [];
  const a = activitySummary(w);
  if (w.profile.monotributo === null && a.abroadCount) {
    qs.push({ id: 'q_mono', text: 'Veo cobros del exterior. ¿Sos monotributista?', options: ['Sí, categoría C', 'Sí, categoría D', 'Sí, categoría E', 'No'], allowFreeText: false });
  }
  if (!w.profile.facts.some((f) => /alquiler|mart[ií]n g[oó]mez/i.test(f.text))) {
    qs.push({ id: 'q_rent', text: 'Todos los 5 le transferís $ 260.000 a Martín Gómez. ¿Qué es esa transferencia?', options: ['Es el alquiler', 'Es otra cosa'], allowFreeText: true });
  }
  if (!w.profile.monthlyNeedArs) qs.push(needQuestion(w));
  qs.push(GOALS_QUESTION);
  qs.push(cardQuestion(w));
  return qs;
}

const SPEND_LABEL: Partial<Record<string, string>> = {
  alquiler: 'alquiler',
  supermercado: 'súper',
  delivery: 'delivery',
  transporte: 'transporte',
  servicios: 'servicios',
  suscripciones: 'suscripciones',
  monotributo: 'monotributo',
  salidas: 'salidas',
  salud: 'salud',
  compras: 'compras',
  otros: 'transferencias',
};
const roundArs = (n: number, step: number) => Math.round(n / step) * step;

/** Plata que se va a vivir en pesos: primero en pesos, con los dólares al lado. «$ 870.000 (USD 600)». */
export const inPesos = (w: World, amountUsd: number) => `${ars(roundArs(amountUsd * w.fx.usdArsSell, 1000))} (${usd(amountUsd)})`;

/**
 * Cuánto necesita para vivir: casi nadie lo sabe de memoria, así que Beli lo calcula con lo que gastó desde belo
 * (promedio de los últimos 6 meses, sin cambios de moneda ni ahorro), en pesos y con el detalle. La persona lo
 * confirma o lo corrige: belo no ve lo que paga por fuera.
 */
export function needQuestion(w: World) {
  const a = activitySummary(w);
  const fx = w.fx.usdArsSell;
  const total = roundArs(a.spendUsd * fx, 5000);
  const top = Object.entries(a.spendByCategoryUsd)
    .filter(([c]) => SPEND_LABEL[c])
    .sort((x, y) => y[1] - x[1])
    .slice(0, 4)
    .map(([c, v]) => `${SPEND_LABEL[c]} ${ars(roundArs(v * fx, 5000))}`);
  const more = roundArs(total * 1.1, 50000);
  const less = roundArs(total * 0.9, 50000);
  return {
    id: 'q_need',
    text: `En los últimos 6 meses gastaste en promedio ${ars(total)} por mes desde belo${top.length ? ` (${top.join(', ')})` : ''}. ¿Usamos eso para calcular tu sueldo? Si pagás cosas por fuera de belo, corregilo.`,
    options: [`Sí, usá ${ars(total)}`, `Un poco más (${ars(more)})`, `Un poco menos (${ars(less)})`],
    allowFreeText: true,
  };
}

/** Abierta: no le proponemos metas que no nos contó. */
export const GOALS_QUESTION = {
  id: 'q_goals',
  text: '¿Tenés algún objetivo? Algo que quieras comprar, un viaje o un proyecto. Contámelo con tus palabras.',
  options: ['Por ahora no tengo', 'Ahorrar, sin algo puntual'],
  allowFreeText: true,
};

export function buildDiagnosis(w: World, findings?: Finding[], questions?: Diagnosis['questions']): Diagnosis {
  const a = activitySummary(w);
  return {
    knownPct: knownPct(w),
    period: a.period,
    incomeUsd: a.incomeUsd,
    spendUsd: a.spendUsd,
    findings: findings?.length ? findings : scriptedFindings(w),
    questions: questions?.length ? withCardQuestion(w, questions) : scriptedQuestions(w),
  };
}

/** Las preguntas de la IA siempre terminan con la de la Beli Card (explicada) y la de metas queda abierta. */
function withCardQuestion(w: World, questions: Diagnosis['questions']): Diagnosis['questions'] {
  const qs = questions
    .filter((q) => q.id !== 'q_card' && q.id !== 'q_goals' && !/beli card/i.test(q.text))
    // Cuánto necesita: siempre con su promedio real en pesos (la IA a veces lo preguntaba en dólares o sin dato).
    .map((q): Diagnosis['questions'][number] => (q.id === 'q_need' ? needQuestion(w) : q))
    // Si se eligen varias suscripciones, tiene que poder decir que las usa todas (si no, no hay cómo responder).
    .map((q) => (q.multiple && /suscrip/i.test(q.text) && !q.options.some((o) => /todas|ninguna/i.test(o)) ? { ...q, options: [...q.options.slice(0, 6), 'Las uso todas'] } : q));
  if (!w.profile.monthlyNeedArs && !qs.some((q) => q.id === 'q_need')) qs.unshift(needQuestion(w));
  return [...qs.slice(0, 4), { ...GOALS_QUESTION }, cardQuestion(w)];
}

// ── Memoria (memory.save) ────────────────────────────────────────────────────

/** Guarda lo que la persona cuenta. Entiende algunas respuestas para completar el perfil. */
export function saveFact(w: World, text: string, source: 'conversacion' | 'pregunta' | 'movimientos' = 'conversacion') {
  const clean = text.trim().slice(0, 300);
  if (!clean) return null;
  const mono = clean.match(/categor[ií]a\s*([A-K])\b/i);
  if (mono && /monotribut|categor/i.test(clean)) {
    const cat = mono[1].toUpperCase();
    const base = MONOTRIBUTO_TABLE[cat] ?? MONOTRIBUTO_TABLE.D;
    const billed = Math.round(activitySummary(w, '2026-05', '2026-10').incomeUsd.reduce((s, i) => s + i.usd, 0) * 2 * w.fx.usdArsSell * 0.97);
    w.profile.monotributo = { ...base, category: cat, billedLast12Ars: billed };
  } else if (/no soy monotribut|^no$/i.test(clean) && /monotribut/i.test(clean)) {
    w.profile.monotributo = false;
  }
  const need = clean.replace(/\./g, '').match(/\$?\s*(\d{6,8})/);
  if (need && /necesit|vivir|por mes/i.test(clean)) w.profile.monthlyNeedArs = Number(need[1]);
  const fact = { id: newId(w, 'fact'), text: clean, source, date: w.today };
  w.profile.facts.push(fact);
  if (/martín gómez|martin gomez/i.test(clean) && /alquiler/i.test(clean)) {
    for (const m of w.movements) if (m.title === 'Martín Gómez') {
      m.note = 'Alquiler';
      m.category = 'alquiler';
    }
  }
  return fact;
}

// ── Plan (base, metas y sueldo propio) ───────────────────────────────────────

/** Salud del plan. Mismas reglas que la app (mobile/src/lib/plan.ts). */
export function planHealth(plan: Pick<Plan, 'avgIncomeUsd' | 'salaryUsd' | 'items'>, selected: string[]): PlanHealth {
  const monthly = plan.items.filter((i) => selected.includes(i.id)).reduce((s, i) => s + i.monthlyUsd, 0);
  const cushionUsd = round2(plan.avgIncomeUsd - plan.salaryUsd - monthly);
  const meterPct = Math.max(6, Math.min(100, Math.round((cushionUsd + 200) / 6)));
  if (cushionUsd >= 220) return { level: 'ok', label: 'Sano', message: `Te quedan ${usd(cushionUsd)} por mes para tu colchón. Vas muy bien.`, cushionUsd, meterPct };
  if (cushionUsd >= 80) return { level: 'warn', label: 'Exigente', message: `Te quedan ${usd(cushionUsd)} para el colchón. Un mes flojo te deja sin margen. ¿Estiramos alguna fecha?`, cushionUsd, meterPct };
  return { level: 'risk', label: 'No alcanza', message: `Te faltan ${usd(Math.abs(cushionUsd))} por mes. Estirá una fecha o pausá una meta.`, cushionUsd, meterPct };
}

/** Plan propuesto con reglas (modo guion y punto de partida para el agente). */
export function scriptedPlanItems(w: World): { salaryUsd: number; items: PlanItem[]; selectedIds: string[]; rationale: string } {
  const a = activitySummary(w);
  const needArs = w.profile.monthlyNeedArs ?? 930000;
  // Las suscripciones las paga la Beli Card: ya no salen del sueldo.
  const cardUsd = Math.ceil(subscriptionsMonthlyUsd(w) / 10) * 10;
  const salaryUsd = Math.round(needArs / w.fx.usdArsSell) - cardUsd;
  const mono = w.profile.monotributo;
  const taxesUsd = mono ? Math.ceil((mono.monthlyFeeArs / w.fx.usdArsSell) / 10) * 10 : 60;
  const facts = w.profile.facts.map((f) => f.text);
  const wantsCard = !facts.some((f) => /no quiere la beli card/i.test(f));
  // Las metas no se inventan: la persona las carga con «Nueva meta» (monto y si junta de a poco o para una fecha).
  const goalText = facts.find((f) => /^Quiere: /.test(f))?.replace(/^Quiere: /, '').trim() ?? '';
  const ownGoal = goalText && !/por ahora no|no tengo|sin algo puntual|^no$/i.test(goalText) ? goalText : '';
  const items: PlanItem[] = [
    ...(wantsCard ? [{ id: 'beli_card', kind: 'base' as const, category: 'card' as const, name: 'Beli Card', detail: 'Tus suscripciones y pagos fijos: los paga Beli', monthlyUsd: cardUsd, recommended: true }] : []),
    { id: 'emergencia', kind: 'base', category: 'emergency', name: 'Fondo de emergencia', detail: `3 meses de gastos · ${usd(Math.round(a.spendUsd * 3))}`, monthlyUsd: 150, targetUsd: Math.round(a.spendUsd * 3), recommended: true },
    { id: 'impuestos', kind: 'base', category: 'taxes', name: 'Impuestos', detail: mono ? `Cuota del monotributo (cat. ${mono.category}) y margen` : 'Cuota del monotributo y margen', monthlyUsd: taxesUsd, recommended: true },
    { id: 'jubilacion', kind: 'base', category: 'retirement', name: 'Jubilación', detail: 'Un 10% de lo que cobrás, para siempre', monthlyUsd: 150, recommended: true },
  ];
  const salary = wantsCard ? salaryUsd : salaryUsd + cardUsd;
  const plan = { avgIncomeUsd: a.avgIncomeUsd, salaryUsd: salary, items };
  let selectedIds = items.map((i) => i.id);
  // Si no alcanza, no lo forzamos: lo esencial arranca ya y lo demás, el mes que viene (queda en el plan para activarlo).
  const next = monthNameEs(addMonths(w.today, 1));
  const deferred: string[] = [];
  for (const id of ['jubilacion', 'emergencia']) {
    if (planHealth(plan, selectedIds).cushionUsd >= 80) break;
    const item = items.find((i) => i.id === id);
    if (!item) continue;
    selectedIds = selectedIds.filter((x) => x !== id);
    item.detail = `Arranca en ${next}: este mes no alcanza · ${item.detail}`;
    deferred.push(itemLabel(item));
  }
  const parts = [`Cobrás en promedio ${usd(a.avgIncomeUsd)} por mes. Te pago ${inPesos(w, salary)} de sueldo por mes`];
  if (wantsCard) parts.push(`recargo ${usd(cardUsd)} en la Beli Card para tus suscripciones`);
  return {
    salaryUsd: salary,
    items,
    selectedIds,
    rationale: `${parts.join(', ')} y separo lo básico.${ownGoal ? ` Me contaste que querés ${ownGoal.slice(0, 60)}: cargalo en «Nueva meta» con el monto y si juntás de a poco o para una fecha.` : ''}${deferred.length ? ` Con lo que entra hoy no llega para todo: ${listEs(deferred)} ${deferred.length === 1 ? 'arranca' : 'arrancan'} en ${next}.` : ' Lo que sobra va a tu colchón.'}`,
  };
}

/** Normaliza un plan que propone el agente: ids únicos, montos positivos, máximo 10 ítems. */
export function setProposedPlan(w: World, p: { salaryUsd: number; items: PlanItem[]; selectedIds: string[]; rationale?: string }) {
  const a = activitySummary(w);
  const seen = new Set<string>();
  const items = p.items
    .filter((i) => i.name && i.monthlyUsd > 0 && !seen.has(i.id) && seen.add(i.id))
    .slice(0, 10)
    .map((i) => ({ ...i, monthlyUsd: Math.round(i.monthlyUsd), targetUsd: i.targetUsd ? Math.round(i.targetUsd) : undefined }));
  w.plan = {
    status: 'proposed',
    avgIncomeUsd: Math.round(a.avgIncomeUsd),
    salaryUsd: Math.max(0, Math.round(p.salaryUsd)),
    salaryFilledThisMonthUsd: 0,
    items,
    selectedIds: p.selectedIds.filter((id) => items.some((i) => i.id === id)),
    rationale: p.rationale,
  };
  w.stage = 'planning';
  return w.plan;
}

/** Activa el plan: crea los apartados, firma las reglas y Beli empieza a trabajar. */
export function activatePlan(w: World, selectedIds: string[]) {
  if (w.plan.status === 'none') throw new EngineError('no_plan', 'Todavía no hay un plan para activar.');
  const selected = w.plan.items.filter((i) => selectedIds.includes(i.id));
  if (!selected.length) throw new EngineError('empty_plan', 'Elegí al menos una parte del plan.');
  const health = planHealth(w.plan, selectedIds);
  if (health.level === 'risk') throw new EngineError('plan_not_viable', health.message);
  for (const item of selected) {
    const existing = pocketById(w, item.id);
    if (existing) {
      Object.assign(existing, { monthlyUsd: item.monthlyUsd, targetUsd: item.targetUsd ?? existing.targetUsd, dueDate: item.dueDate ?? existing.dueDate, status: 'active' });
    } else {
      w.pockets.push({ id: item.id, kind: item.kind, category: item.category, name: item.name, balanceUsd: 0, targetUsd: item.targetUsd, dueDate: item.dueDate, monthlyUsd: item.monthlyUsd, filledThisMonthUsd: 0, status: 'active', productQuery: item.productQuery });
    }
  }
  // Lo que quedó fuera del plan deja de recibir plata (la que ya tiene sigue ahí): así la Alcancía coincide con el plan.
  for (const p of w.pockets) {
    if ((p.kind === 'goal' || p.kind === 'base') && p.status === 'active' && !selectedIds.includes(p.id)) Object.assign(p, { status: 'paused', monthlyUsd: 0 });
  }
  if (!cushion(w)) w.pockets.push({ id: 'colchon', kind: 'cushion', category: 'other', name: 'Colchón', balanceUsd: 0, monthlyUsd: 0, filledThisMonthUsd: 0, status: 'active' });
  w.plan.status = 'active';
  w.plan.selectedIds = selectedIds;
  w.plan.activeFrom = w.today;
  w.mandate.signed = true;
  w.mandate.signedAt = w.today;
  w.stage = 'plan_active';
  const monthly = selected.reduce((s, i) => s + i.monthlyUsd, 0);
  addNotice(w, { tone: 'success', title: 'Tu plan está activo', body: `Cada vez que cobres, separo ${usd(monthly)} para tu base y tus metas y te pago ${inPesos(w, w.plan.salaryUsd)} de sueldo.` });
  return { monthlyUsd: monthly, health };
}

/** Meta nueva (por ejemplo, después de cumplir una). */
export function addGoal(w: World, g: { name: string; targetUsd: number; dueDate?: string; monthlyUsd?: number; productQuery?: string }) {
  const name = g.name.trim().slice(0, 60);
  if (!name || !(g.targetUsd > 0)) throw new EngineError('invalid_goal', 'La meta necesita un nombre y un monto.');
  const twin = activeGoals(w).find((p) => plain(p.name) === plain(name));
  if (twin) throw new EngineError('duplicate_goal', `Ya existe la meta «${twin.name}» (id ${twin.id}). Si la quiere cambiar, usá goal_update; no crees otra.`);
  const months = g.dueDate ? Math.max(1, monthsBetween(w.today, g.dueDate)) : 6;
  // De a poco: lo que la persona eligió separar por mes, sin fecha. Para una fecha: se reparte en los meses que faltan.
  const perMonth = Number(g.monthlyUsd);
  const monthly = !g.dueDate && perMonth > 0 ? Math.round(Math.min(perMonth, g.targetUsd)) : Math.ceil(g.targetUsd / months / 10) * 10;
  const pocket: Pocket = {
    id: newId(w, 'meta'),
    kind: 'goal',
    category: 'other',
    name,
    balanceUsd: 0,
    targetUsd: Math.round(g.targetUsd),
    dueDate: g.dueDate,
    monthlyUsd: monthly,
    filledThisMonthUsd: 0,
    status: 'active',
    productQuery: g.productQuery,
  };
  w.pockets.push(pocket);
  // La meta nueva entra al plan, así se ve igual en Tu plan y en la Alcancía.
  w.plan.items.push({ id: pocket.id, kind: 'goal', category: 'other', name, detail: `${usd(pocket.targetUsd!)}${g.dueDate ? ` · para ${g.dueDate.slice(5, 7)}/${g.dueDate.slice(0, 4)}` : ' · de a poco'}`, monthlyUsd: pocket.monthlyUsd, targetUsd: pocket.targetUsd, dueDate: g.dueDate, productQuery: g.productQuery });
  if (!w.plan.selectedIds.includes(pocket.id)) w.plan.selectedIds.push(pocket.id);
  return pocket;
}

export const activeGoals = (w: World) => w.pockets.filter((p) => p.kind === 'goal' && p.status !== 'done');

/** La meta por id o, si no, por nombre parecido. */
export function findGoal(w: World, ref: string): Pocket {
  const r = plain(ref.trim());
  const goals = activeGoals(w);
  const p = goals.find((x) => x.id === ref.trim()) ?? goals.find((x) => plain(x.name) === r) ?? goals.find((x) => plain(x.name).includes(r) || r.includes(plain(x.name)));
  if (!p) throw new EngineError('unknown_goal', `No encontré esa meta. Las metas activas son: ${goals.map((x) => `${x.name} (id ${x.id})`).join(', ') || 'ninguna'}.`);
  return p;
}

/** Cambia una meta: nombre, monto, fecha o cuánto por mes. Se ve igual en el plan y en la Alcancía. */
export function updateGoal(w: World, ref: string, ch: { name?: string; targetUsd?: number; dueDate?: string | null; monthlyUsd?: number; productQuery?: string }) {
  const p = findGoal(w, ref);
  const name = ch.name?.trim().slice(0, 60);
  if (name && plain(name) !== plain(p.name) && activeGoals(w).some((x) => x.id !== p.id && plain(x.name) === plain(name))) throw new EngineError('duplicate_goal', `Ya hay otra meta que se llama «${name}».`);
  if (name) p.name = name;
  if (ch.targetUsd !== undefined) {
    if (!(ch.targetUsd > 0)) throw new EngineError('invalid_goal', 'El monto tiene que ser mayor a cero.');
    p.targetUsd = Math.round(ch.targetUsd);
  }
  if (ch.productQuery) p.productQuery = ch.productQuery;
  if (ch.dueDate) {
    p.dueDate = ch.dueDate;
    p.monthlyUsd = Math.ceil(Math.max(0, p.targetUsd! - p.balanceUsd) / Math.max(1, monthsBetween(w.today, ch.dueDate)) / 10) * 10;
  } else if (ch.monthlyUsd && ch.monthlyUsd > 0) {
    p.dueDate = undefined;
    p.monthlyUsd = Math.round(Math.min(ch.monthlyUsd, p.targetUsd!));
  } else if (ch.targetUsd !== undefined && p.dueDate) {
    p.monthlyUsd = Math.ceil(Math.max(0, p.targetUsd! - p.balanceUsd) / Math.max(1, monthsBetween(w.today, p.dueDate)) / 10) * 10;
  }
  const item = w.plan.items.find((i) => i.id === p.id);
  if (item) Object.assign(item, { name: p.name, detail: `${usd(p.targetUsd!)}${p.dueDate ? ` · para ${p.dueDate.slice(5, 7)}/${p.dueDate.slice(0, 4)}` : ' · de a poco'}`, monthlyUsd: p.monthlyUsd, targetUsd: p.targetUsd, dueDate: p.dueDate, productQuery: p.productQuery });
  return p;
}

/** Saca una meta del plan. Lo que tenía juntado vuelve a la cuenta en dólares. */
export function removeGoal(w: World, ref: string) {
  const p = findGoal(w, ref);
  const back = round2(p.balanceUsd);
  if (back > 0) {
    w.balances.USD = round2(w.balances.USD + back);
    addMovement(w, { title: `Volvió de la meta ${p.name}`, category: 'otros', amount: { currency: 'USD', amount: back }, note: 'Sacaste la meta del plan' });
  }
  w.pockets = w.pockets.filter((x) => x.id !== p.id);
  w.plan.items = w.plan.items.filter((i) => i.id !== p.id);
  w.plan.selectedIds = w.plan.selectedIds.filter((id) => id !== p.id);
  return { name: p.name, returnedUsd: back };
}

/** Cuántos meses lleva pagando una suscripción (se ve en los cobros). */
export function monthsPaid(since: string, today: string) {
  return Math.max(1, monthsBetween(since, today) + 1);
}

function monthsBetween(a: string, b: string) {
  return (Number(b.slice(0, 4)) - Number(a.slice(0, 4))) * 12 + Number(b.slice(5, 7)) - Number(a.slice(5, 7));
}

/**
 * Cómo repartir un cobro según el plan. Orden: impuestos → sueldo → base → metas (la más cercana primero) → colchón.
 * Devuelve montos exactos en centavos: la suma siempre da el cobro.
 */
export function allocateIncome(w: World, amountUsd: number) {
  if (w.plan.status !== 'active') return { planActive: false as const, steps: [], leftoverUsd: amountUsd };
  let left = Math.round(amountUsd * 100);
  const steps: { action: 'move_to_pocket' | 'convert'; pocketId?: string; label: string; amountUsd: number; why: string }[] = [];
  const take = (wantUsd: number) => {
    const c = Math.max(0, Math.min(left, Math.round(wantUsd * 100)));
    left -= c;
    return c / 100;
  };
  const active = w.pockets.filter((p) => p.status === 'active');
  const taxes = active.find((p) => p.category === 'taxes');
  if (taxes) {
    const v = take(taxes.monthlyUsd - taxes.filledThisMonthUsd);
    if (v > 0) steps.push({ action: 'move_to_pocket', pocketId: taxes.id, label: taxes.name, amountUsd: v, why: 'Primero lo de impuestos: es lo único que no puede faltar.' });
  }
  const salary = take(w.plan.salaryUsd - w.plan.salaryFilledThisMonthUsd);
  if (salary > 0) steps.push({ action: 'convert', label: 'Sueldo propio (a pesos)', amountUsd: salary, why: `Tu sueldo de ${usd(w.plan.salaryUsd)} por mes, en pesos.` });
  const card = active.find((p) => p.kind === 'card' && !p.frozen && p.monthlyUsd > 0);
  if (card) {
    const v = take(card.monthlyUsd - card.filledThisMonthUsd);
    if (v > 0) steps.push({ action: 'move_to_pocket', pocketId: card.id, label: card.name, amountUsd: v, why: 'Recarga de la Beli Card para tus suscripciones y pagos fijos.' });
  }
  const base = active.filter((p) => p.kind === 'base' && p.category !== 'taxes');
  const goals = active.filter((p) => p.kind === 'goal').sort((a, b) => (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999'));
  for (const p of [...base, ...goals]) {
    let want = p.monthlyUsd - p.filledThisMonthUsd;
    if (p.targetUsd) want = Math.min(want, p.targetUsd - p.balanceUsd);
    const v = take(want);
    if (v > 0) steps.push({ action: 'move_to_pocket', pocketId: p.id, label: p.name, amountUsd: v, why: p.kind === 'base' ? 'Parte de tu base.' : `Tu meta${p.dueDate ? ` para el ${p.dueDate.slice(8, 10)}/${p.dueDate.slice(5, 7)}` : ''}.` });
  }
  const c = cushion(w);
  const rest = left / 100;
  if (rest > 0 && c) steps.push({ action: 'move_to_pocket', pocketId: c.id, label: c.name, amountUsd: rest, why: 'Lo que sobra va al colchón para los meses flojos.' });
  return { planActive: true as const, steps, leftoverUsd: c ? 0 : rest };
}

// ── Mandato: la regla que decide si Beli puede hacerlo sola ──────────────────

const ACTION_NAMES: Record<ActionType, string> = {
  move_to_pocket: 'mover plata entre tus apartados',
  convert: 'cambiar de moneda',
  pay_bill: 'pagar servicios',
  pay_subscription: 'pagar suscripciones',
  card_purchase: 'comprar con la tarjeta de Beli',
  transfer_to_person: 'mandarle plata a otra persona',
  cancel_subscription: 'dar de baja una suscripción',
  invest: 'invertir',
};

export function checkMandate(w: World, type: ActionType, amountUsd: number, opts: { fromGoalPocket?: boolean; fromRule?: boolean } = {}): { decision: 'execute' | 'pending' | 'blocked'; rule: string } {
  const m = w.mandate;
  const perm = m.permissions[type] ?? 'ask';
  if (perm === 'off') return { decision: 'blocked', rule: `Apagaste el permiso para ${ACTION_NAMES[type]}.` };
  // Invertir: siempre te lo pregunto, salvo las compras de una inversión automática que ya aprobaste.
  if (type === 'invest' && !opts.fromRule) return { decision: 'pending', rule: 'Invertir siempre te lo pregunto. Si lo aprobás como inversión automática, después la hago sola cada mes dentro de tus límites.' };
  if (type === 'invest' && opts.fromRule && m.signed) {
    if (amountUsd > m.perOperationLimitUsd) return { decision: 'pending', rule: `Supera tu límite de ${usd(m.perOperationLimitUsd)} por operación.` };
    if (m.usedThisMonthUsd + amountUsd > m.monthlyLimitUsd) return { decision: 'pending', rule: `Me pasaría de los ${usd(m.monthlyLimitUsd)} que puedo mover sola este mes.` };
    return { decision: 'execute', rule: 'Es la inversión automática que aprobaste, dentro de tus límites.' };
  }
  if (!m.signed) return { decision: 'pending', rule: 'Todavía no firmaste mis reglas: te pregunto todo antes de hacerlo.' };
  if (perm === 'ask') return { decision: 'pending', rule: `Siempre te pregunto antes de ${ACTION_NAMES[type]}.` };
  // Mover entre apartados no saca plata de la cuenta: solo la ordena.
  if (type === 'move_to_pocket') return { decision: 'execute', rule: 'Ordenar tu plata entre tus apartados está permitido: no sale de tu cuenta.' };
  if (amountUsd > m.perOperationLimitUsd) return { decision: 'pending', rule: `Supera tu límite de ${usd(m.perOperationLimitUsd)} por operación.` };
  if (m.usedThisMonthUsd + amountUsd > m.monthlyLimitUsd) return { decision: 'pending', rule: `Me pasaría de los ${usd(m.monthlyLimitUsd)} que puedo mover sola este mes.` };
  if ((type === 'pay_subscription' || (type === 'card_purchase' && !opts.fromGoalPocket)) && m.cardSpentThisMonthUsd + amountUsd > m.cardBudgetUsd) {
    return { decision: 'pending', rule: `Me pasaría del presupuesto de ${usd(m.cardBudgetUsd)} de mi tarjeta este mes.` };
  }
  if (type === 'pay_subscription' || (type === 'card_purchase' && !opts.fromGoalPocket)) {
    return { decision: 'execute', rule: `Dentro del presupuesto de la Beli Card: ${usd(m.cardBudgetUsd)} por mes.` };
  }
  return { decision: 'execute', rule: `Dentro de tu límite de ${usd(m.perOperationLimitUsd)} por operación.` };
}

export class EngineError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}

// ── Operaciones ──────────────────────────────────────────────────────────────

type Draft = { payload: OperationPayload; reason: string };

/** Arma la operación con sus montos, la pasa por el mandato y la ejecuta o la deja esperando aprobación. */
export function proposeOperation(w: World, draft: Draft): { operation: Operation; cards: Card[] } {
  const base = describe(w, draft.payload);
  const fromGoalPocket = draft.payload.kind === 'card_purchase' && !!draft.payload.pocketId;
  const fromRule = draft.payload.kind === 'invest_buy' && !!draft.payload.ruleId;
  const check = checkMandate(w, base.type, base.amountUsd, { fromGoalPocket, fromRule });
  const op: Operation = {
    id: newId(w, 'op'),
    status: check.decision === 'execute' ? 'executed' : check.decision,
    reason: draft.reason.trim().slice(0, 280) || base.title,
    rule: check.rule,
    createdAt: nowIso(),
    payload: draft.payload,
    ...base,
    // Mientras no se hace, el título es una propuesta: "Pasar USD 641 a pesos".
    title: check.decision === 'execute' ? base.title : base.proposal,
  };
  w.operations.unshift(op);
  if (check.decision === 'execute') return { operation: op, cards: execute(w, op) };
  if (check.decision === 'pending') {
    addNotice(w, { tone: 'attention', title: 'Necesito tu aprobación', body: `${op.title}. ${check.rule}` });
    return { operation: op, cards: [{ type: 'approval', operation: op }] };
  }
  return { operation: op, cards: [] };
}

/** Valida y describe una operación antes de hacerla. Tira EngineError si no se puede. */
function describe(w: World, p: OperationPayload): Pick<Operation, 'type' | 'title' | 'amount' | 'amountUsd' | 'received' | 'from' | 'to'> & { proposal: string } {
  switch (p.kind) {
    case 'move_to_pocket': {
      const pocket = pocketById(w, p.pocketId);
      if (!pocket) throw new EngineError('unknown_pocket', `No existe el apartado ${p.pocketId}.`);
      const amt = round2(p.amountUsd);
      if (!(amt > 0)) throw new EngineError('invalid_amount', 'El monto tiene que ser mayor a cero.');
      const source = p.fromPocketId ? pocketById(w, p.fromPocketId) : undefined;
      const available = source ? source.balanceUsd : w.balances.USD;
      if (amt > available + 0.001) throw new EngineError('insufficient_funds', `No alcanza: hay ${usd(available)} disponibles.`);
      return { type: 'move_to_pocket', title: `Separé ${usd(amt)} para ${pocket.name}`, proposal: `Separar ${usd(amt)} para ${pocket.name}`, amount: { currency: 'USD', amount: amt }, amountUsd: amt, from: source?.name ?? 'Tu cuenta en dólares', to: pocket.name };
    }
    case 'convert': {
      const amt = round2(p.amount);
      if (!(amt > 0) || p.from === p.to) throw new EngineError('invalid_amount', 'Conversión inválida.');
      const available = p.fromPocketId ? (pocketById(w, p.fromPocketId)?.balanceUsd ?? 0) : w.balances[p.from];
      if (amt > available + 0.001) throw new EngineError('insufficient_funds', `No alcanza: hay ${money({ currency: p.from, amount: available })} disponibles.`);
      const received = p.from === 'USD' ? round2(amt * w.fx.usdArsSell) : round2(amt / w.fx.usdArsBuy);
      const amountUsd = p.from === 'USD' ? amt : received;
      return {
        type: 'convert',
        title: `Pasé ${money({ currency: p.from, amount: amt })} a ${p.to === 'ARS' ? 'pesos' : 'dólares'}`,
        proposal: `Pasar ${money({ currency: p.from, amount: amt })} a ${p.to === 'ARS' ? 'pesos' : 'dólares'}`,
        amount: { currency: p.from, amount: amt },
        amountUsd,
        received: { currency: p.to, amount: received },
        from: p.from === 'USD' ? 'Tu cuenta en dólares' : 'Tu cuenta en pesos',
        to: p.to === 'ARS' ? 'Tu cuenta en pesos' : 'Tu cuenta en dólares',
      };
    }
    case 'pay_bill': {
      const bill = w.bills.find((b) => b.id === p.billId);
      if (!bill) throw new EngineError('unknown_bill', 'No encontré ese servicio.');
      if (bill.paidThisMonth) throw new EngineError('already_paid', `${bill.name} ya está pago este mes.`);
      if (bill.amount.amount > w.balances.ARS) throw new EngineError('insufficient_funds', `No hay pesos suficientes para pagar ${bill.name}.`);
      return { type: 'pay_bill', title: `Pagué ${bill.name} (${bill.provider})`, proposal: `Pagar ${bill.name} (${bill.provider})`, amount: bill.amount, amountUsd: toUsd(bill.amount, w), from: 'Tu cuenta en pesos', to: bill.provider };
    }
    case 'invest_setup':
    case 'invest_buy': {
      const asset = investAsset(p.assetId);
      const amount = round2(p.amountUsd);
      if (!(amount > 0)) throw new EngineError('invalid_amount', 'El monto tiene que ser mayor a cero.');
      const fromCard = p.kind === 'invest_buy' && !!p.ruleId && w.investRules.find((r) => r.id === p.ruleId)?.fundFrom === 'beli_card';
      if (fromCard && amount > (beliCard(w)?.balanceUsd ?? 0) + 0.001) throw new EngineError('insufficient_funds', `La Beli Card no tiene ${usd(amount)} para la inversión del mes.`);
      if (!fromCard && amount > w.balances.USD + 0.001) throw new EngineError('insufficient_funds', `No alcanzan tus dólares libres (${usd(w.balances.USD)}) para invertir ${usd(amount)}.`);
      const setup = p.kind === 'invest_setup';
      return {
        type: 'invest',
        title: setup ? `Invertir ${usd(amount)} por mes en ${asset.name}` : `Compré ${usd(amount)} de ${asset.name}`,
        proposal: setup ? `Invertir ${usd(amount)} por mes en ${asset.name}` : `Comprar ${usd(amount)} de ${asset.name}`,
        amount: { currency: 'USD', amount },
        amountUsd: amount,
        from: fromCard ? 'Beli Card' : 'Tu cuenta en dólares',
        to: asset.name,
      };
    }
    case 'pay_monotributo': {
      const mono = w.profile.monotributo;
      if (!mono) throw new EngineError('no_monotributo', 'Todavía no sé si sos monotributista ni en qué categoría.');
      if (mono.paidThisMonth) throw new EngineError('already_paid', 'La cuota del monotributo de este mes ya está paga.');
      const fee = mono.monthlyFeeArs;
      const fromPocketUsd = Math.min(taxesPocket(w)?.balanceUsd ?? 0, fee / w.fx.usdArsSell);
      if (fromPocketUsd * w.fx.usdArsSell + w.balances.ARS + 1 < fee) throw new EngineError('insufficient_funds', 'No alcanza entre tu apartado Impuestos y tus pesos para pagar la cuota.');
      return {
        type: 'pay_bill',
        title: `Pagué el monotributo (categoría ${mono.category})`,
        proposal: `Pagar el monotributo (categoría ${mono.category})`,
        amount: { currency: 'ARS', amount: fee },
        amountUsd: round2(fee / w.fx.usdArsSell),
        from: fromPocketUsd > 0 ? 'Tu apartado Impuestos' : 'Tu cuenta en pesos',
        to: 'ARCA',
      };
    }
    case 'pay_subscription':
    case 'cancel_subscription': {
      const sub = w.subscriptions.find((s) => s.id === p.subscriptionId);
      if (!sub) throw new EngineError('unknown_subscription', 'No encontré esa suscripción.');
      if (p.kind === 'cancel_subscription') {
        if (!sub.active) throw new EngineError('already_cancelled', `${sub.name} ya está dada de baja.`);
        return { type: 'cancel_subscription', title: `Di de baja ${sub.name}`, proposal: `Dar de baja ${sub.name}`, amount: sub.amount, amountUsd: toUsd(sub.amount, w), from: 'Beli Card', to: sub.name };
      }
      cardUsable(w);
      const subUsd = toUsd(sub.amount, w);
      const cardBalance = beliCard(w)?.balanceUsd ?? 0;
      if (subUsd > cardBalance + 0.001) throw new EngineError('insufficient_funds', `A la Beli Card le faltan ${usd(round2(subUsd - cardBalance))} para pagar ${sub.name}.`);
      return { type: 'pay_subscription', title: `Pagué ${sub.name}`, proposal: `Pagar ${sub.name}`, amount: sub.amount, amountUsd: subUsd, from: 'Beli Card', to: sub.name };
    }
    case 'card_purchase': {
      const offer = w.catalog.flatMap((pr) => pr.offers).find((o) => o.id === p.offerId);
      if (!offer) throw new EngineError('unknown_offer', 'No encontré esa oferta.');
      const product = w.catalog.find((pr) => pr.id === offer.productId)!;
      const pocket = p.pocketId ? pocketById(w, p.pocketId) : undefined;
      if (p.pocketId && !pocket) throw new EngineError('unknown_pocket', 'No existe ese apartado.');
      cardUsable(w);
      // Con una meta: la Beli Card paga con la plata de esa meta. Sin meta: con su saldo, o con tu cuenta si no le alcanza.
      const cardPays = !pocket && (beliCard(w)?.balanceUsd ?? 0) >= offer.priceUsd;
      const available = pocket ? pocket.balanceUsd + (cushion(w)?.balanceUsd ?? 0) : cardPays ? offer.priceUsd : freeUsd(w);
      if (offer.priceUsd > available + 0.001) throw new EngineError('insufficient_funds', `No alcanza: hay ${usd(available)}.`);
      const from = pocket ? `Beli Card · plata de tu meta ${pocket.name}` : cardPays ? 'Beli Card' : 'Tu cuenta';
      return { type: 'card_purchase', title: `Compré ${product.name} en ${offer.store}`, proposal: `Comprar ${product.name} en ${offer.store}`, amount: offer.price, amountUsd: offer.priceUsd, from, to: offer.store };
    }
    case 'transfer_to_person': {
      const amountUsd = toUsd(p.amount, w);
      if (p.amount.amount > w.balances[p.amount.currency]) throw new EngineError('insufficient_funds', 'No alcanza el saldo.');
      return { type: 'transfer_to_person', title: `Le mandé ${money(p.amount)} a ${p.to}`, proposal: `Mandarle ${money(p.amount)} a ${p.to}`, amount: p.amount, amountUsd, from: 'Tu cuenta', to: p.to };
    }
  }
}

/** Ejecuta una operación ya permitida. Devuelve las tarjetas que la app tiene que mostrar. */
function execute(w: World, op: Operation): Card[] {
  const p = op.payload;
  const cards: Card[] = [];
  const undoable = ['move_to_pocket', 'convert', 'cancel_subscription'].includes(op.type);
  op.status = 'executed';
  if (undoable) op.undoUntil = new Date(Date.now() + w.mandate.undoHours * 3600 * 1000).toISOString();
  if (op.type !== 'move_to_pocket') w.mandate.usedThisMonthUsd = round2(w.mandate.usedThisMonthUsd + op.amountUsd);

  switch (p.kind) {
    case 'move_to_pocket': {
      const pocket = pocketById(w, p.pocketId)!;
      const source = p.fromPocketId ? pocketById(w, p.fromPocketId) : undefined;
      if (source) source.balanceUsd = round2(source.balanceUsd - p.amountUsd);
      else w.balances.USD = round2(w.balances.USD - p.amountUsd);
      pocket.balanceUsd = round2(pocket.balanceUsd + p.amountUsd);
      pocket.filledThisMonthUsd = round2(pocket.filledThisMonthUsd + p.amountUsd);
      addMovement(w, { title: `Apartado ${pocket.name}`, category: 'ahorro', amount: { currency: 'USD', amount: -p.amountUsd }, operationId: op.id });
      if (pocket.kind === 'goal' && pocket.targetUsd && pocket.balanceUsd >= pocket.targetUsd && pocket.status === 'active') {
        pocket.status = 'reached';
        addNotice(w, { tone: 'success', title: `¡Juntaste lo de ${pocket.name}!`, body: `Llegaste a ${usd(pocket.targetUsd)}. Busco el mejor precio y te aviso.` });
        cards.push({ type: 'goal_reached', pocket: { ...pocket } });
      }
      break;
    }
    case 'convert': {
      const src = p.fromPocketId ? pocketById(w, p.fromPocketId) : undefined;
      if (src) src.balanceUsd = round2(src.balanceUsd - p.amount);
      else w.balances[p.from] = round2(w.balances[p.from] - p.amount);
      w.balances[p.to] = round2(w.balances[p.to] + op.received!.amount);
      if (p.from === 'USD' && p.to === 'ARS' && /sueldo/i.test(op.reason)) w.plan.salaryFilledThisMonthUsd = round2(w.plan.salaryFilledThisMonthUsd + p.amount);
      addMovement(w, { title: `Cambio a ${p.to === 'ARS' ? 'pesos' : 'dólares'}`, category: 'cambio', amount: { currency: p.from, amount: -p.amount }, operationId: op.id });
      addMovement(w, { title: /sueldo/i.test(op.reason) ? 'Tu sueldo de Beli' : `Cambio desde ${p.from === 'USD' ? 'dólares' : 'pesos'}`, category: 'cambio', amount: op.received!, operationId: op.id });
      break;
    }
    case 'pay_bill': {
      const bill = w.bills.find((b) => b.id === p.billId)!;
      w.balances.ARS = round2(w.balances.ARS - bill.amount.amount);
      bill.paidThisMonth = true;
      addMovement(w, { title: `${bill.provider} · ${bill.name}`, category: 'servicios', amount: { ...bill.amount, amount: -bill.amount.amount }, operationId: op.id });
      break;
    }
    case 'invest_setup': {
      // Aprobada la regla: queda activa y hace la primera compra.
      const asset = investAsset(p.assetId);
      const rule: InvestRule = { id: newId(w, 'ir'), assetId: asset.id, assetName: asset.name, amountUsd: round2(p.amountUsd), status: 'active', createdAt: w.today, boughtCount: 0, investedUsd: 0 };
      w.investRules.push(rule);
      buyAsset(w, rule, op.id);
      break;
    }
    case 'invest_buy': {
      const rule = p.ruleId ? w.investRules.find((r) => r.id === p.ruleId) : undefined;
      buyAsset(w, rule ?? { assetId: p.assetId, amountUsd: p.amountUsd }, op.id);
      break;
    }
    case 'pay_monotributo': {
      // Sale primero del apartado Impuestos (que Beli fue llenando con cada cobro) y lo que falte, de tus pesos.
      const mono = w.profile.monotributo as Exclude<World['profile']['monotributo'], false | null>;
      const sell = w.fx.usdArsSell;
      const pocket = taxesPocket(w);
      const fromPocketUsd = round2(Math.min(pocket?.balanceUsd ?? 0, mono.monthlyFeeArs / sell));
      if (pocket) pocket.balanceUsd = round2(pocket.balanceUsd - fromPocketUsd);
      w.balances.ARS = round2(w.balances.ARS - Math.max(0, mono.monthlyFeeArs - fromPocketUsd * sell));
      mono.paidThisMonth = true;
      addMovement(w, { title: `ARCA · Monotributo categoría ${mono.category}`, category: 'monotributo', amount: { currency: 'ARS', amount: -mono.monthlyFeeArs }, operationId: op.id, note: fromPocketUsd > 0 ? 'pagado con tu apartado Impuestos' : undefined });
      break;
    }
    case 'pay_subscription': {
      const sub = w.subscriptions.find((s) => s.id === p.subscriptionId)!;
      const card = beliCard(w)!;
      card.balanceUsd = round2(card.balanceUsd - op.amountUsd);
      w.mandate.cardSpentThisMonthUsd = round2(w.mandate.cardSpentThisMonthUsd + op.amountUsd);
      addMovement(w, { title: sub.name, category: 'suscripciones', amount: { ...sub.amount, amount: -sub.amount.amount }, operationId: op.id });
      break;
    }
    case 'cancel_subscription': {
      const sub = w.subscriptions.find((s) => s.id === p.subscriptionId)!;
      sub.active = false;
      break;
    }
    case 'card_purchase': {
      const offer = w.catalog.flatMap((pr) => pr.offers).find((o) => o.id === p.offerId)!;
      const product = w.catalog.find((pr) => pr.id === offer.productId)!;
      const pocket = p.pocketId ? pocketById(w, p.pocketId) : undefined;
      if (pocket) {
        let cost = offer.priceUsd;
        const fromPocket = Math.min(cost, pocket.balanceUsd);
        pocket.balanceUsd = round2(pocket.balanceUsd - fromPocket);
        cost = round2(cost - fromPocket);
        const c = cushion(w);
        if (cost > 0 && c) c.balanceUsd = round2(c.balanceUsd - cost);
        // Lo que sobró de la meta vuelve al colchón.
        if (pocket.balanceUsd > 0 && c) {
          c.balanceUsd = round2(c.balanceUsd + pocket.balanceUsd);
          pocket.balanceUsd = 0;
        }
        pocket.status = 'done';
        cards.push({ type: 'goal_done', pocket: { ...pocket } });
        addNotice(w, { tone: 'success', title: `¡Cumpliste tu meta ${pocket.name}!`, body: `Compré ${product.name} en ${offer.store} a ${money(offer.price)}. ¿Qué querés lograr ahora?` });
      } else {
        const card = beliCard(w);
        if (op.from === 'Beli Card' && card) card.balanceUsd = round2(card.balanceUsd - offer.priceUsd);
        else payFromFree(w, offer.price);
        w.mandate.cardSpentThisMonthUsd = round2(w.mandate.cardSpentThisMonthUsd + offer.priceUsd);
      }
      w.watchlist = w.watchlist.filter((x) => x.productId !== product.id);
      addMovement(w, { title: `${offer.store} · ${product.name}`, category: 'compras', amount: { ...offer.price, amount: -offer.price.amount }, operationId: op.id });
      break;
    }
    case 'transfer_to_person': {
      w.balances[p.amount.currency] = round2(w.balances[p.amount.currency] - p.amount.amount);
      addMovement(w, { title: p.to, category: 'otros', amount: { ...p.amount, amount: -p.amount.amount }, operationId: op.id, note: p.via ? (p.via.startsWith('QR') || p.via === 'ARCA' ? `Pago con ${p.via}` : `Envío por ${p.via}`) : undefined });
      break;
    }
  }
  cards.unshift({ type: 'operation', operation: { ...op } });
  return cards;
}

/** La persona paga un servicio desde «Pagar servicios». No pasa por el mandato de Beli: lo decide ella. */
export function userPayBill(w: World, billId: string) {
  const payload: OperationPayload = { kind: 'pay_bill', billId };
  const { proposal: _proposal, ...base } = describe(w, payload);
  const op: Operation = { id: newId(w, 'op'), status: 'executed', reason: 'Lo pagaste vos desde Pagar servicios.', rule: 'Lo confirmaste con Face ID.', createdAt: nowIso(), payload, ...base, title: base.title.replace('Pagué', 'Pagaste') };
  w.operations.unshift(op);
  const cards = execute(w, op);
  w.mandate.usedThisMonthUsd = round2(Math.max(0, w.mandate.usedThisMonthUsd - op.amountUsd));
  return { operation: op, cards };
}

/** La persona congela o descongela la Beli Card. Congelada, Beli no puede pagar nada con ella. */
export function setCardFrozen(w: World, frozen: boolean) {
  const card = beliCard(w);
  if (!card) throw new EngineError('no_card', 'No encontré la Beli Card.');
  card.frozen = frozen;
  return card;
}

/** La persona le carga plata a la Beli Card desde su cuenta en dólares. */
export function topUpCard(w: World, amountUsd: number) {
  const card = beliCard(w);
  const amt = round2(amountUsd);
  if (!card) throw new EngineError('no_card', 'No encontré la Beli Card.');
  if (!(amt > 0)) throw new EngineError('invalid_amount', 'El monto tiene que ser mayor a cero.');
  if (amt > w.balances.USD + 0.001) throw new EngineError('insufficient_funds', `No alcanza: tenés ${usd(w.balances.USD)} libres.`);
  w.balances.USD = round2(w.balances.USD - amt);
  card.balanceUsd = round2(card.balanceUsd + amt);
  addMovement(w, { title: 'Carga a la Beli Card', category: 'ahorro', amount: { currency: 'USD', amount: -amt } });
  return card;
}

/** Plata que llega por Belo Air (otra persona de belo pagó una solicitud acercando el celular). */
export function airReceive(w: World, currency: Currency, amount: number, from: string) {
  const amt = round2(amount);
  if (!(amt > 0) || amt > (currency === 'ARS' ? 50_000_000 : 50_000)) throw new EngineError('invalid_amount', 'Monto inválido.');
  w.balances[currency] = round2(w.balances[currency] + amt);
  addMovement(w, { title: from.slice(0, 40) || 'Usuario de belo', category: 'otros', amount: { currency, amount: amt }, note: 'Recibido por Belo Air' });
  return { currency, amount: amt };
}

/**
 * Envío que hace la persona desde Enviar (ya confirmado con Face ID). No pasa por el mandato de Beli:
 * lo decide ella. Queda registrado y se ve en los movimientos.
 */
export function userSend(w: World, s: { currency: Currency; amount: number; to: string; via: string; destination: string }) {
  const to = s.to.trim().slice(0, 60);
  if (!to || !(s.amount > 0)) throw new EngineError('invalid_send', 'Falta el destinatario o el monto.');
  const payload: OperationPayload = { kind: 'transfer_to_person', to, amount: { currency: s.currency, amount: round2(s.amount) }, via: s.via.slice(0, 40), destination: s.destination.slice(0, 120) };
  const { proposal: _proposal, ...base } = describe(w, payload);
  const op: Operation = { id: newId(w, 'op'), status: 'executed', reason: `Lo enviaste vos por ${payload.via}.`, rule: 'Lo confirmaste con Face ID.', createdAt: nowIso(), payload, ...base, title: `Enviaste ${money(payload.amount)} a ${to}` };
  w.operations.unshift(op);
  const cards = execute(w, op);
  w.mandate.usedThisMonthUsd = round2(Math.max(0, w.mandate.usedThisMonthUsd - op.amountUsd));
  return { operation: op, cards };
}

/**
 * Conversión que hace la persona desde la pantalla Cambiar. No pasa por el mandato de Beli:
 * la decide ella. Queda registrada como cualquier operación y se ve en los movimientos.
 */
export function userConvert(w: World, from: Currency, to: Currency, amount: number) {
  const payload: OperationPayload = { kind: 'convert', from, to, amount: round2(amount) };
  const { proposal: _proposal, ...base } = describe(w, payload);
  const op: Operation = { id: newId(w, 'op'), status: 'executed', reason: 'La hiciste vos desde Cambiar.', rule: 'La hiciste vos.', createdAt: nowIso(), payload, ...base };
  w.operations.unshift(op);
  // No cuenta para el límite mensual de Beli: no la hizo Beli.
  const cards = execute(w, op);
  w.mandate.usedThisMonthUsd = round2(Math.max(0, w.mandate.usedThisMonthUsd - op.amountUsd));
  return { operation: op, cards };
}

export function approve(w: World, operationId: string) {
  const op = w.operations.find((o) => o.id === operationId);
  if (!op) throw new EngineError('unknown_operation', 'No encontré esa operación.');
  if (op.status !== 'pending') throw new EngineError('not_pending', 'Esa operación ya no espera aprobación.');
  // Se vuelve a validar con el saldo de ahora: pudo cambiar desde que se propuso.
  const { proposal: _proposal, ...fresh } = describe(w, op.payload);
  Object.assign(op, fresh);
  op.rule = 'La aprobaste vos.';
  return { operation: op, cards: execute(w, op) };
}

export function reject(w: World, operationId: string) {
  const op = w.operations.find((o) => o.id === operationId);
  if (!op || op.status !== 'pending') throw new EngineError('not_pending', 'Esa operación ya no espera aprobación.');
  op.status = 'rejected';
  return op;
}

export function undo(w: World, operationId: string) {
  const op = w.operations.find((o) => o.id === operationId);
  if (!op) throw new EngineError('unknown_operation', 'No encontré esa operación.');
  if (op.status !== 'executed' || !op.undoUntil) throw new EngineError('not_undoable', 'Esa operación no se puede deshacer.');
  if (new Date(op.undoUntil).getTime() < Date.now()) throw new EngineError('undo_expired', 'Pasó el plazo para deshacerla.');
  const p = op.payload;
  if (p.kind === 'move_to_pocket') {
    const pocket = pocketById(w, p.pocketId)!;
    if (pocket.balanceUsd + 0.001 < p.amountUsd) throw new EngineError('not_undoable', 'Esa plata ya se usó.');
    pocket.balanceUsd = round2(pocket.balanceUsd - p.amountUsd);
    pocket.filledThisMonthUsd = round2(Math.max(0, pocket.filledThisMonthUsd - p.amountUsd));
    if (pocket.status === 'reached' && pocket.targetUsd && pocket.balanceUsd < pocket.targetUsd) pocket.status = 'active';
    const source = p.fromPocketId ? pocketById(w, p.fromPocketId) : undefined;
    if (source) source.balanceUsd = round2(source.balanceUsd + p.amountUsd);
    else w.balances.USD = round2(w.balances.USD + p.amountUsd);
  } else if (p.kind === 'convert') {
    if (w.balances[p.to] + 0.001 < op.received!.amount) throw new EngineError('not_undoable', 'Esa plata ya se usó.');
    w.balances[p.to] = round2(w.balances[p.to] - op.received!.amount);
    w.balances[p.from] = round2(w.balances[p.from] + p.amount);
    if (/sueldo/i.test(op.reason)) w.plan.salaryFilledThisMonthUsd = round2(Math.max(0, w.plan.salaryFilledThisMonthUsd - p.amount));
    w.mandate.usedThisMonthUsd = round2(Math.max(0, w.mandate.usedThisMonthUsd - op.amountUsd));
  } else if (p.kind === 'cancel_subscription') {
    const sub = w.subscriptions.find((s) => s.id === p.subscriptionId)!;
    sub.active = true;
  }
  op.status = 'undone';
  w.movements = w.movements.filter((m) => m.operationId !== op.id);
  return op;
}

// ── Inversiones automáticas (invest.recurring, propuesta) ────────────────────

export function investAsset(id: string): InvestAsset {
  const a = INVEST_ASSETS.find((x) => x.id === id.toLowerCase());
  if (!a) throw new EngineError('unknown_asset', `No conozco el activo "${id}". Opciones: ${INVEST_ASSETS.map((x) => x.id).join(', ')}.`);
  return a;
}

/** Compra el activo con dólares libres y lo suma a lo que tiene la persona. */
function buyAsset(w: World, rule: Pick<InvestRule, 'assetId' | 'amountUsd'> & Partial<InvestRule>, operationId: string) {
  const asset = investAsset(rule.assetId);
  const amount = round2(rule.amountUsd);
  const card = rule.fundFrom === 'beli_card' ? beliCard(w) : undefined;
  if (card) card.balanceUsd = round2(card.balanceUsd - amount);
  else w.balances.USD = round2(w.balances.USD - amount);
  w.holdings[asset.id] = (w.holdings[asset.id] ?? 0) + amount / asset.priceUsd;
  if (rule.id) {
    rule.boughtCount = (rule.boughtCount ?? 0) + 1;
    rule.investedUsd = round2((rule.investedUsd ?? 0) + amount);
    rule.lastBoughtMonth = w.today.slice(0, 7);
  }
  addMovement(w, { title: `${asset.name} · ${rule.id ? 'inversión automática' : 'compra'}`, category: 'inversion', amount: { currency: 'USD', amount: -amount }, operationId, note: card ? 'pagado con la Beli Card' : undefined });
}

/**
 * De dónde salen las inversiones automáticas. Con la Beli Card, Beli le suma el monto a la carga mensual de la tarjeta
 * (en el plan) y la carga ahora para el próximo mes: así invierte sola con la plata que ya administra, sin tocar tu cuenta.
 */
export function setInvestFunding(w: World, ruleId: string, from: 'usd' | 'beli_card') {
  const rule = w.investRules.find((r) => r.id === ruleId);
  if (!rule) throw new EngineError('unknown_rule', 'No encontré esa inversión automática.');
  if (rule.fundFrom === from) return rule;
  const delta = from === 'beli_card' ? rule.amountUsd : rule.fundFrom === 'beli_card' ? -rule.amountUsd : 0;
  rule.fundFrom = from;
  if (delta) {
    const item = w.plan.items.find((i) => i.id === 'beli_card');
    if (item) item.monthlyUsd = round2(Math.max(0, item.monthlyUsd + delta));
    const card = beliCard(w);
    if (card) card.monthlyUsd = round2(Math.max(0, card.monthlyUsd + delta));
  }
  // Se carga ahora lo del próximo mes, si hay dólares libres.
  if (from === 'beli_card' && w.balances.USD + 0.001 >= rule.amountUsd) topUpCard(w, rule.amountUsd);
  return rule;
}

/** Ejecuta las inversiones automáticas que todavía no se compraron este mes. */
export function runInvestRules(w: World): { operations: Operation[]; cards: Card[] } {
  const month = w.today.slice(0, 7);
  const operations: Operation[] = [];
  const cards: Card[] = [];
  for (const rule of w.investRules.filter((r) => r.status === 'active' && r.lastBoughtMonth !== month)) {
    try {
      const r = proposeOperation(w, { payload: { kind: 'invest_buy', assetId: rule.assetId, amountUsd: rule.amountUsd, ruleId: rule.id }, reason: `Tu inversión automática: ${usd(rule.amountUsd)} por mes en ${rule.assetName}.` });
      operations.push(r.operation);
      cards.push(...r.cards);
    } catch {
      // Si no alcanza la plata, ese mes no se compra; se vuelve a intentar con el próximo cobro.
    }
  }
  return { operations, cards };
}

/** Lo que Beli compró en cada activo, valuado a precio de hoy. */
export function investPortfolio(w: World) {
  return INVEST_ASSETS.filter((a) => (w.holdings?.[a.id] ?? 0) > 0).map((a) => ({ assetId: a.id, name: a.name, units: w.holdings[a.id], valueUsd: round2(w.holdings[a.id] * a.priceUsd) }));
}

// ── Resumen de la semana (agent.weekly, propuesta) ──────────────────────────

const addDays = (iso: string, n: number) => new Date(Date.parse(`${iso}T12:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
const CATEGORY_ES: Record<string, string> = { supermercado: 'supermercado', delivery: 'delivery', transporte: 'transporte', salidas: 'salidas', salud: 'salud', compras: 'compras', servicios: 'servicios', suscripciones: 'suscripciones', alquiler: 'alquiler', monotributo: 'monotributo', otros: 'otros' };

/**
 * La semana en limpio: lo que entró, lo que gastó contra su semana habitual, lo que Beli hizo sola,
 * lo que espera su OK, lo que viene en los próximos 7 días, cómo van las metas e ideas para aprobar.
 */
export function weekSummary(w: World): WeekSummary {
  const from = addDays(w.today, -6);
  const week = w.movements.filter((m) => m.date >= from && m.date <= w.today);
  const inUsd = round2(week.filter((m) => m.category === 'clientes').reduce((s, m) => s + toUsd(m.amount, w), 0));
  // Lo que se pagó con una meta ahorrada no es gasto del día a día: va aparte.
  const goalOps = w.operations.filter((o) => o.status === 'executed' && o.payload.kind === 'card_purchase' && !!o.payload.pocketId);
  const goalOpIds = new Set(goalOps.map((o) => o.id));
  const goalPurchases = week.filter((m) => m.operationId && goalOpIds.has(m.operationId)).map((m) => ({ title: m.title, amountUsd: round2(-toUsd(m.amount, w)) }));
  const spentMoves = week.filter((m) => m.amount.amount < 0 && !['ahorro', 'cambio', 'inversion'].includes(m.category) && !(m.operationId && goalOpIds.has(m.operationId)));
  const spentUsd = round2(spentMoves.reduce((s, m) => s - toUsd(m.amount, w), 0));
  const usual = activitySummary(w, '2026-05', '2026-10');
  const WEEKS_PER_MONTH = 4.33;
  const byCat: Record<string, number> = {};
  for (const m of spentMoves) byCat[m.category] = (byCat[m.category] ?? 0) - toUsd(m.amount, w);
  const topCategories = Object.entries(byCat)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([c, v]) => ({ category: CATEGORY_ES[c] ?? c, spentUsd: round2(v), usualUsd: round2((usual.spendByCategoryUsd[c] ?? 0) / WEEKS_PER_MONTH) }));
  const weekAgo = Date.now() - 7 * 86_400_000;
  const beliDid = w.operations
    .filter((o) => o.status === 'executed' && Date.parse(o.createdAt) >= weekAgo && !o.rule.startsWith('La hiciste') && !o.rule.startsWith('Lo confirmaste') && !o.rule.startsWith('La aprobaste'))
    .map((o) => ({ title: o.title, amountUsd: o.amountUsd }));
  const day = Number(w.today.slice(8, 10));
  const upcoming: string[] = [];
  for (const b of w.bills.filter((x) => !x.paidThisMonth && x.dueDay >= day && x.dueDay <= day + 7)) upcoming.push(`${b.name}: vence el ${b.dueDay} (${ars(b.amount.amount)})`);
  const mono = monotributoStatus(w);
  if (mono && !mono.paidThisMonth && mono.nextDue <= addDays(w.today, 7)) upcoming.push(`Monotributo: vence el ${Number(mono.nextDue.slice(8, 10))} (${ars(mono.monthlyFeeArs)})`);
  if (mono && mono.level !== 'ok') upcoming.push(`Monotributo: vas por el ${mono.usedPct}% del tope de la ${mono.category} (estimado)`);
  const nextMonth = addDays(w.today, 7).slice(0, 7) !== w.today.slice(0, 7);
  for (const r of w.investRules.filter((x) => x.status === 'active' && nextMonth)) upcoming.push(`El 1° compro ${usd(r.amountUsd)} de ${r.assetName}`);
  const goals = w.pockets.filter((p) => p.kind === 'goal' && p.status !== 'done' && p.targetUsd).map((p) => ({ name: p.name, pct: Math.min(100, Math.round((p.balanceUsd / p.targetUsd!) * 100)) }));
  const ideas: WeekSummary['ideas'] = [];
  // Solo se propone dar de baja lo que la persona dijo que no usa: el uso no se ve desde belo.
  const cancelPending = (id: string) => w.operations.some((o) => o.status === 'pending' && o.payload.kind === 'cancel_subscription' && o.payload.subscriptionId === id);
  for (const sub of w.subscriptions.filter((x) => x.active && x.stillUsed === false && !cancelPending(x.id))) ideas.push({ id: `cancel:${sub.id}`, text: `Dar de baja ${sub.name}: me dijiste que ya no la usás (${money(sub.amount)} por mes)`, amountUsd: round2(toUsd(sub.amount, w)) });
  const unconfirmed = w.subscriptions.filter((x) => x.active && x.stillUsed === undefined);
  if (unconfirmed.length) ideas.push({ id: 'review:subs', text: `Revisar tus suscripciones: pagás ${unconfirmed.length} y no me dijiste si las usás todas` });
  const cushion = w.pockets.find((p) => p.kind === 'cushion' && p.status !== 'done');
  const goal = w.pockets.filter((p) => p.kind === 'goal' && p.status === 'active' && p.targetUsd).sort((a, b) => b.balanceUsd / b.targetUsd! - a.balanceUsd / a.targetUsd!)[0];
  if (cushion && goal && cushion.balanceUsd > 250) {
    const extra = round2(Math.min(cushion.balanceUsd - 150, goal.targetUsd! - goal.balanceUsd));
    if (extra >= 20) ideas.push({ id: `boost:${goal.id}`, text: `Pasar ${usd(extra)} del colchón a ${goal.name}: te sobra colchón y llegás antes`, amountUsd: extra });
  }
  return {
    from,
    to: w.today,
    inUsd,
    spentUsd,
    usualSpentUsd: round2(usual.spendUsd / WEEKS_PER_MONTH),
    topCategories,
    goalPurchases,
    beliDid,
    pendingCount: w.operations.filter((o) => o.status === 'pending').length,
    upcoming,
    goals,
    ideas,
  };
}

// ── Monotributo (tax.monotributo, propuesta) ────────────────────────────────

const MONTHS_ES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
/** Día del mes en que vence la cuota del monotributo. */
export const MONOTRIBUTO_DUE_DAY = 20;

export const taxesPocket = (w: World) => w.pockets.find((p) => p.category === 'taxes' && p.status !== 'done');

/**
 * Cómo viene el monotributo: lo facturado en 12 meses contra el tope de la categoría, a qué ritmo,
 * si conviene recategorizarse en la próxima ventana (enero o julio) y si el apartado Impuestos cubre la cuota.
 * Devuelve null si todavía no sabemos si es monotributista (o si no lo es).
 */
export function monotributoStatus(w: World): MonotributoStatus | null {
  const mono = w.profile.monotributo;
  if (!mono) return null;
  const sell = w.fx.usdArsSell;
  // Lo estimado al responder la categoría, más lo que cobró después (los cobros nuevos suman al año).
  const newIncomeArs = w.movements.filter((m) => m.category === 'clientes' && m.date > '2026-10-31').reduce((s, m) => s + toUsd(m.amount, w) * sell, 0);
  const billedArs = Math.round(mono.billedLast12Ars + newIncomeArs);
  const incomes = activitySummary(w, '2026-05', '2026-10').incomeUsd;
  const avgMonthlyArs = Math.round((incomes.reduce((s, i) => s + i.usd, 0) / Math.max(1, incomes.length)) * sell);
  const projectedArs = avgMonthlyArs * 12;
  const capArs = mono.annualCapArs;
  const remainingArs = Math.max(0, capArs - billedArs);
  const usedPct = Math.round((billedArs / capArs) * 100);
  const [y, m, d] = w.today.split('-').map(Number);
  // Ventanas de recategorización: enero y julio. Lo que va a facturar hasta entonces también cuenta.
  const recat = m < 7 ? `julio ${y}` : `enero ${y + 1}`;
  const monthsToRecat = m < 7 ? 7 - m : 13 - m;
  const atRecatArs = billedArs + avgMonthlyArs * monthsToRecat;
  const byCap = Object.values(MONOTRIBUTO_TABLE).sort((a, b) => a.annualCapArs - b.annualCapArs);
  const needed = byCap.find((c) => c.annualCapArs >= Math.max(projectedArs, atRecatArs));
  const suggested = needed && needed.category !== mono.category && needed.annualCapArs > capArs ? needed : null;
  const level: MonotributoStatus['level'] = billedArs > capArs ? 'over' : usedPct >= 75 || projectedArs > capArs || atRecatArs > capArs ? 'watch' : 'ok';
  const dueMonth = d <= MONOTRIBUTO_DUE_DAY && !mono.paidThisMonth ? m : m + 1;
  const dueY = dueMonth > 12 ? y + 1 : y;
  const nextDue = `${dueY}-${String(((dueMonth - 1) % 12) + 1).padStart(2, '0')}-${MONOTRIBUTO_DUE_DAY}`;
  const pocket = taxesPocket(w);
  const feeUsd = round2(mono.monthlyFeeArs / sell);
  return {
    category: mono.category,
    monthlyFeeArs: mono.monthlyFeeArs,
    capArs,
    billedArs,
    usedPct,
    remainingArs,
    avgMonthlyArs,
    projectedArs,
    monthsToCap: avgMonthlyArs > 0 && billedArs < capArs ? Math.round((remainingArs / avgMonthlyArs) * 10) / 10 : null,
    level,
    suggestedCategory: suggested?.category ?? null,
    suggestedFeeArs: suggested?.monthlyFeeArs ?? null,
    recategorization: recat,
    nextDue,
    paidThisMonth: !!mono.paidThisMonth,
    estimated: true,
    taxesPocketUsd: pocket?.balanceUsd ?? 0,
    feeUsd,
    covered: (pocket?.balanceUsd ?? 0) + w.balances.ARS / sell >= feeUsd,
  };
}

export const monthNameEs = (iso: string) => MONTHS_ES[Number(iso.slice(5, 7)) - 1];

// ── Compras (commerce.search, propuesta) ─────────────────────────────────────

const plain = (t: string) => t.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');

/** Busca por palabra entera («mac» encuentra la MacBook, pero «macetas» no). */
export function searchCatalog(w: World, query: string): { product: Product; best: Product['offers'][number]; saleEvent?: SaleEvent } | null {
  const q = plain(query);
  const words = new Set(q.split(/[^a-z0-9]+/).filter(Boolean));
  const hit = (k: string) => {
    const kk = plain(k);
    return kk.includes(' ') ? q.includes(kk) : words.has(kk) || words.has(`${kk}s`);
  };
  const product = w.catalog.find((p) => p.keywords.some(hit)) ?? w.catalog.find((p) => q.includes(plain(p.name)));
  if (!product) return null;
  const best = [...product.offers].sort((a, b) => a.priceUsd - b.priceUsd)[0];
  const cat = product.keywords[0];
  const saleEvent = w.saleEvents.find((e) => e.end >= w.today && (e.categories.includes(cat) || e.categories.includes('electro')) && monthsBetween(w.today, e.start) <= 1);
  return { product, best, saleEvent };
}

export function offersCard(found: NonNullable<ReturnType<typeof searchCatalog>>): Card {
  const { product, best, saleEvent } = found;
  return {
    type: 'offers',
    product: { id: product.id, name: product.name, low90Usd: product.low90Usd, historyUsd: product.historyUsd },
    offers: [...product.offers].sort((a, b) => a.priceUsd - b.priceUsd),
    bestOfferId: best.id,
    saleEvent,
  };
}

export function watchProduct(w: World, productId: string, targetUsd: number, pocketId?: string) {
  const product = w.catalog.find((p) => p.id === productId);
  if (!product) throw new EngineError('unknown_product', 'No encontré ese producto.');
  w.watchlist = w.watchlist.filter((x) => x.productId !== productId);
  const item = { id: newId(w, 'watch'), productId, name: product.name, targetUsd: round2(targetUsd), pocketId, createdAt: w.today };
  w.watchlist.push(item);
  return item;
}

// ── Eventos de la demo (lo que "pasa" en la cuenta) ──────────────────────────

export function applyIncome(w: World, amountUsd: number, payer: string) {
  const amt = round2(amountUsd);
  if (!(amt > 0) || amt > 50000) throw new EngineError('invalid_amount', 'Monto de cobro inválido.');
  w.balances.USD = round2(w.balances.USD + amt);
  addMovement(w, { title: payer.slice(0, 40).trim() || 'Cliente', category: 'clientes', amount: { currency: 'USD', amount: amt }, fromAbroad: true });
  const mono = w.profile.monotributo;
  if (mono) mono.billedLast12Ars = Math.round(mono.billedLast12Ars + amt * w.fx.usdArsSell);
}

export function applyPriceDrop(w: World, productId: string, newPriceUsd: number) {
  const product = w.catalog.find((p) => p.id === productId);
  if (!product) throw new EngineError('unknown_product', 'No encontré ese producto.');
  const best = [...product.offers].sort((a, b) => a.priceUsd - b.priceUsd)[0];
  const ratio = newPriceUsd / best.priceUsd;
  best.priceUsd = round2(newPriceUsd);
  best.price = { currency: best.price.currency, amount: best.price.currency === 'USD' ? round2(newPriceUsd) : Math.round((best.price.amount * ratio) / 100) * 100 };
  best.note = 'Bajó de precio hoy';
  product.historyUsd = [...product.historyUsd.slice(1), best.priceUsd];
  product.low90Usd = Math.min(product.low90Usd, best.priceUsd);
  return { product, best };
}

export function applyBillIncrease(w: World, billId: string, newAmountArs: number) {
  const bill = w.bills.find((b) => b.id === billId);
  if (!bill) throw new EngineError('unknown_bill', 'No encontré ese servicio.');
  bill.previousAmount = bill.amount.amount;
  bill.amount = { currency: 'ARS', amount: Math.round(newAmountArs) };
  const deltaArs = bill.amount.amount - bill.previousAmount;
  const incomeArs = (w.plan.avgIncomeUsd || activitySummary(w).avgIncomeUsd) * w.fx.usdArsSell;
  const card: Card = { type: 'bill_impact', bill: { ...bill }, deltaArs, deltaPctOfIncome: round2((deltaArs / incomeArs) * 100) };
  addNotice(w, { tone: 'attention', title: `Subió ${bill.name}`, body: `${bill.provider} pasó de ${ars(bill.previousAmount)} a ${ars(bill.amount.amount)} por mes.` });
  return { bill, card, deltaArs };
}

/** Totales para mostrar en la home. */
export function totals(w: World) {
  const pocketsUsd = round2(w.pockets.filter((p) => p.status !== 'done').reduce((s, p) => s + p.balanceUsd, 0));
  return { freeUsd: w.balances.USD, freeArs: w.balances.ARS, pocketsUsd, totalUsd: round2(w.balances.USD + pocketsUsd + w.balances.ARS / w.fx.usdArsSell) };
}

/** Mismo día, n meses después (solo se usa para nombrar el mes). */
export function addMonths(iso: string, n: number) {
  const y = Number(iso.slice(0, 4));
  const m = Number(iso.slice(5, 7)) - 1 + n;
  return `${y + Math.floor(m / 12)}-${String((m % 12) + 1).padStart(2, '0')}-01`;
}

/** «a», «a y b», «a, b y c». */
export const listEs = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} y ${xs[xs.length - 1]}`);

/** Cómo se nombra un ítem del plan dentro de una frase. */
export const itemLabel = (i: Pick<PlanItem, 'id' | 'name'>) =>
  i.id === 'jubilacion' ? 'el ahorro para la jubilación' : i.id === 'emergencia' ? 'el fondo de emergencia' : `«${i.name}»`;
