/**
 * Herramientas del agente Beli.
 *
 * Cada herramienta tiene su equivalente en el MCP de belo (`mcp`). Las que todavía no existen en el MCP
 * están marcadas como 'propuesta': son las que le proponemos sumar a belo. Cuando se publique el MCP,
 * solo cambia la implementación (agent/belo.ts), no los nombres ni el agente.
 *
 * Los nombres usan guión bajo porque la API de Claude no acepta puntos (account.activity → account_activity).
 */
import type Anthropic from '@anthropic-ai/sdk';

import {
  activitySummary,
  addGoal,
  allocateIncome,
  checkMandate,
  EngineError,
  monotributoStatus,
  monthsPaid,
  weekSummary,
  investPortfolio,
  offersCard,
  planHealth,
  proposeOperation,
  recentMovements,
  round2,
  saveFact,
  searchCatalog,
  setProposedPlan,
  totals,
  usd,
  watchProduct,
  updateGoal,
  removeGoal,
} from './engine';
import { INVEST_ASSETS } from './seed';
import type { Card, Currency, Finding, Mood, PlanCategory, PlanItem, Question, TraceStep, World } from './types';

export type ToolName =
  | 'account_balances'
  | 'account_yields'
  | 'account_activity'
  | 'subscriptions_list'
  | 'bills_list'
  | 'plan_get'
  | 'plan_allocate_income'
  | 'pocket_transfer'
  | 'exchange_fx'
  | 'bills_pay'
  | 'subscription_cancel'
  | 'commerce_search'
  | 'commerce_watch'
  | 'goal_create'
  | 'goal_update'
  | 'goal_delete'
  | 'card_purchase'
  | 'week_summary'
  | 'invest_assets'
  | 'invest_setup'
  | 'monotributo_status'
  | 'monotributo_pay'
  | 'memory_save'
  | 'beli_diagnosis'
  | 'beli_propose_plan'
  | 'beli_reply';

/** Lo que se va juntando mientras el agente trabaja. */
export type RunContext = {
  world: World;
  cards: Card[];
  trace: TraceStep[];
  reply?: { text: string; mood: Mood; question?: Question; quickReplies: string[] };
  diagnosis?: { findings: Finding[]; questions: Question[] };
  planProposed?: boolean;
};

type ToolDef = {
  mcp: string;
  mcpStatus: TraceStep['mcpStatus'];
  /** Texto para el rastro que ve la persona. */
  label: (input: Record<string, unknown>, result: unknown) => string;
  definition: Anthropic.Tool;
  run: (ctx: RunContext, input: Record<string, unknown>) => unknown;
};

// ── Validación simple de entradas (la IA puede mandar cualquier cosa) ─────────

const str = (v: unknown, max = 300) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v)) ? Number(v) : NaN);
const need = (cond: boolean, msg: string) => {
  if (!cond) throw new EngineError('invalid_input', msg);
};
/** Para el rastro: si la operación quedó esperando, se dice así. */
const pendingOf = (result: unknown) => (result as { estado?: string } | null)?.estado === 'pending';
const MOODS: Mood[] = ['tranqui', 'escucha', 'piensa', 'contento', 'preocupado', 'festeja'];
const CATEGORIES: PlanCategory[] = ['emergency', 'retirement', 'taxes', 'laptop', 'trip', 'course', 'car', 'home', 'other'];

function parseQuestion(v: unknown, i = 0): Question | undefined {
  if (!v || typeof v !== 'object') return undefined;
  const q = v as Record<string, unknown>;
  const text = str(q.text, 200);
  if (!text) return undefined;
  const options = Array.isArray(q.options) ? q.options.map((o) => str(o, 60)).filter(Boolean).slice(0, 5) : [];
  // «¿Cuáles…?» siempre admite varias respuestas, aunque la IA no lo marque.
  const multiple = q.multiple === true || /^¿?\s*cu[aá]les\b/i.test(text);
  return { id: str(q.id, 40) || `q_${i}`, text, options, allowFreeText: q.allow_free_text !== false, ...(multiple ? { multiple: true } : {}) };
}

const obj = (properties: Record<string, unknown>, required: string[]): Anthropic.Tool.InputSchema => ({ type: 'object', properties, required, additionalProperties: false });
const REASON = { type: 'string', description: 'Por qué lo hacés, en una frase simple y en segunda persona (la ve la persona). Ej.: "Es la cuota del monotributo de diciembre."' };

// ── Registro ─────────────────────────────────────────────────────────────────

export const TOOLS: Record<ToolName, ToolDef> = {
  account_balances: {
    mcp: 'account.balances',
    mcpStatus: 'belo',
    label: () => 'Miré tus saldos',
    definition: {
      name: 'account_balances',
      description: 'Saldos de la cuenta: dinero libre en pesos y dólares digitales, y la plata separada en cada apartado (base, metas, colchón).',
      input_schema: obj({}, []),
    },
    run: ({ world: w }) => ({
      libre: w.balances,
      apartados: w.pockets.map((p) => ({ id: p.id, nombre: p.name, tipo: p.kind, saldoUsd: p.balanceUsd, metaUsd: p.targetUsd, fecha: p.dueDate, porMesUsd: p.monthlyUsd, separadoEsteMesUsd: p.filledThisMonthUsd, estado: p.status })),
      totales: totals(w),
      cotizacion: { venderUsdRecibisArs: w.fx.usdArsSell, comprarUsdPagasArs: w.fx.usdArsBuy },
    }),
  },
  account_yields: {
    mcp: 'account.yields',
    mcpStatus: 'belo',
    label: () => 'Revisé cuánto rinde tu plata',
    definition: {
      name: 'account_yields',
      description: 'Rendimiento anual ESTIMADO (nunca garantizado) de cada moneda y cuánto rinde hoy la plata quieta.',
      input_schema: obj({}, []),
    },
    run: ({ world: w }) => ({
      rendimientoAnualEstimadoPct: w.fx.apyEstimated,
      aviso: 'Las tasas son estimadas y pueden cambiar. Nunca digas "garantizado".',
      pesosQuietos: w.balances.ARS,
      rindenPorMesEstimadoArs: Math.round((w.balances.ARS * w.fx.apyEstimated.ARS) / 100 / 12),
    }),
  },
  account_activity: {
    mcp: 'account.activity',
    mcpStatus: 'belo',
    label: (i) => (i.mode === 'recent' ? 'Leí tus últimos movimientos' : 'Analicé tus movimientos de mayo a octubre'),
    definition: {
      name: 'account_activity',
      description:
        'Actividad de la cuenta. mode "summary" devuelve el análisis de mayo a octubre ya calculado (ingresos por mes, gasto por categoría, cobros del exterior, transferencias que se repiten, conversiones manuales, suscripciones con lo que la persona dijo de su uso). mode "recent" devuelve los últimos movimientos, opcionalmente de una categoría.',
      input_schema: obj(
        {
          mode: { type: 'string', enum: ['summary', 'recent'] },
          category: { type: 'string', description: 'Solo para "recent": clientes, alquiler, supermercado, delivery, transporte, servicios, suscripciones, salidas, salud, compras, ahorro, cambio.' },
          limit: { type: 'integer', description: 'Solo para "recent". Máximo 30.' },
        },
        ['mode'],
      ),
    },
    run: ({ world: w }, i) => {
      if (i.mode === 'recent') {
        const limit = Math.min(30, Math.max(1, num(i.limit) || 15));
        return recentMovements(w, limit, str(i.category, 30) || undefined).map((m) => ({ fecha: m.date, titulo: m.title, categoria: m.category, monto: m.amount, cobroDelExterior: !!m.fromAbroad, nota: m.note }));
      }
      return activitySummary(w);
    },
  },
  subscriptions_list: {
    mcp: 'card.manage',
    mcpStatus: 'belo',
    label: () => 'Revisé tus suscripciones',
    definition: {
      name: 'subscriptions_list',
      description: 'Suscripciones que paga la Beli Card (la plata que administra Beli), con monto, día de cobro, desde cuándo se paga y si la persona dijo que la usa (belo ve el cobro, no el uso).',
      input_schema: obj({}, []),
    },
    run: ({ world: w }) => w.subscriptions.map((s) => ({ id: s.id, nombre: s.name, monto: s.amount, dia: s.day, pagaDesde: s.since, mesesPagando: monthsPaid(s.since, w.today), laUsa: s.stillUsed ?? 'no lo sé: belo ve el cobro, no el uso. Preguntaselo.', activa: s.active })),
  },
  bills_list: {
    mcp: 'bills.list',
    mcpStatus: 'propuesta',
    label: () => 'Revisé tus servicios',
    definition: {
      name: 'bills_list',
      description: 'Servicios (luz, gas, internet, celular, expensas) con monto, vencimiento, si se pagaron este mes y si Beli los paga sola.',
      input_schema: obj({}, []),
    },
    run: ({ world: w }) => w.bills.map((b) => ({ id: b.id, nombre: b.name, empresa: b.provider, monto: b.amount, vence: b.dueDay, pagoEsteMes: b.paidThisMonth, debitoConBeli: b.autopay, montoAnterior: b.previousAmount })),
  },
  plan_get: {
    mcp: 'agent.mandate',
    mcpStatus: 'propuesta',
    label: () => 'Leí tu plan y tus reglas',
    definition: {
      name: 'plan_get',
      description: 'El plan de la persona (sueldo propio, base, metas) y las reglas que firmó: qué puede hacer Beli sola, límites por operación, por mes y presupuesto de la tarjeta. También lo que Beli sabe de la persona.',
      input_schema: obj({}, []),
    },
    run: ({ world: w }) => ({
      plan: { estado: w.plan.status, sueldoUsdPorMes: w.plan.salaryUsd, sueldoYaPagadoEsteMesUsd: w.plan.salaryFilledThisMonthUsd, ingresoPromedioUsd: w.plan.avgIncomeUsd, items: w.plan.items, elegidos: w.plan.selectedIds },
      reglas: w.mandate,
      perfil: { ...w.profile, facts: w.profile.facts.map((f) => f.text) },
      hoy: w.today,
    }),
  },
  plan_allocate_income: {
    mcp: 'agent.mandate',
    mcpStatus: 'propuesta',
    label: (i) => `Calculé cómo repartir ${usd(num(i.amount_usd) || 0)} según tu plan`,
    definition: {
      name: 'plan_allocate_income',
      description:
        'Calcula EXACTAMENTE cómo repartir un cobro según el plan activo (impuestos → sueldo → base → metas → colchón). Usá siempre estos montos: no hagas cuentas vos. Devuelve los pasos con la acción a ejecutar en cada uno.',
      input_schema: obj({ amount_usd: { type: 'number' } }, ['amount_usd']),
    },
    run: ({ world: w }, i) => {
      const amount = num(i.amount_usd);
      need(amount > 0, 'amount_usd tiene que ser un número mayor a cero.');
      const r = allocateIncome(w, amount);
      if (!r.planActive) return { planActivo: false, mensaje: 'No hay un plan activo: no repartas nada, proponé armar el plan.' };
      return {
        planActivo: true,
        pasos: r.steps.map((s) => ({
          accion: s.action === 'convert' ? 'exchange_fx (from USD, to ARS, reason empieza con "Sueldo")' : `pocket_transfer (pocket_id "${s.pocketId}")`,
          destino: s.label,
          montoUsd: s.amountUsd,
          porQue: s.why,
          ...(s.action === 'convert' ? { reglaPrevista: checkMandate(w, 'convert', s.amountUsd).rule } : {}),
        })),
      };
    },
  },
  pocket_transfer: {
    mcp: 'account.pockets',
    mcpStatus: 'propuesta',
    label: (i, r) => `Separé ${usd(num(i.amount_usd) || 0)} para ${(r as { destino?: string } | null)?.destino ?? str(i.pocket_id)}`,
    definition: {
      name: 'pocket_transfer',
      description: 'Mueve dólares de la cuenta libre (o de otro apartado) a un apartado del plan. El motor de reglas decide si se ejecuta o queda esperando aprobación; respetá lo que devuelve.',
      input_schema: obj({ pocket_id: { type: 'string' }, amount_usd: { type: 'number' }, from_pocket_id: { type: 'string', description: 'Opcional: apartado de origen.' }, reason: REASON }, ['pocket_id', 'amount_usd', 'reason']),
    },
    run: (ctx, i) => {
      const amount = num(i.amount_usd);
      need(amount > 0, 'amount_usd tiene que ser mayor a cero.');
      const r = proposeOperation(ctx.world, { payload: { kind: 'move_to_pocket', pocketId: str(i.pocket_id, 40), amountUsd: round2(amount), fromPocketId: str(i.from_pocket_id, 40) || undefined }, reason: str(i.reason) });
      ctx.cards.push(...r.cards);
      return opResult(r.operation);
    },
  },
  exchange_fx: {
    mcp: 'exchange.fx',
    mcpStatus: 'belo',
    label: (i, r) => `${pendingOf(r) ? 'Te pedí aprobación para cambiar' : 'Cambié'} ${i.from === 'USD' ? usd(num(i.amount) || 0) : `$ ${num(i.amount) || 0}`} a ${i.to === 'ARS' ? 'pesos' : 'dólares'}`,
    definition: {
      name: 'exchange_fx',
      description: 'Cambia entre pesos y dólares digitales con la cotización del momento. El motor de reglas decide si se ejecuta o espera aprobación. Para pagar el sueldo propio, el reason tiene que empezar con "Sueldo".',
      input_schema: obj({ from: { type: 'string', enum: ['USD', 'ARS'] }, to: { type: 'string', enum: ['USD', 'ARS'] }, amount: { type: 'number', description: 'Monto en la moneda de origen.' }, reason: REASON }, ['from', 'to', 'amount', 'reason']),
    },
    run: (ctx, i) => {
      const amount = num(i.amount);
      need(amount > 0 && (i.from === 'USD' || i.from === 'ARS') && (i.to === 'USD' || i.to === 'ARS'), 'Conversión inválida.');
      const r = proposeOperation(ctx.world, { payload: { kind: 'convert', from: i.from as Currency, to: i.to as Currency, amount: round2(amount) }, reason: str(i.reason) });
      ctx.cards.push(...r.cards);
      return opResult(r.operation);
    },
  },
  bills_pay: {
    mcp: 'bills.pay',
    mcpStatus: 'propuesta',
    label: (i, r) => `${pendingOf(r) ? 'Te pedí aprobación para pagar' : 'Pagué'} el servicio ${str(i.bill_id).replace('bill_', '')}`,
    definition: {
      name: 'bills_pay',
      description: 'Paga un servicio con los pesos de la cuenta. El motor de reglas decide si se ejecuta o espera aprobación.',
      input_schema: obj({ bill_id: { type: 'string' }, reason: REASON }, ['bill_id', 'reason']),
    },
    run: (ctx, i) => {
      const r = proposeOperation(ctx.world, { payload: { kind: 'pay_bill', billId: str(i.bill_id, 40) }, reason: str(i.reason) });
      ctx.cards.push(...r.cards);
      return opResult(r.operation);
    },
  },
  subscription_cancel: {
    mcp: 'card.manage',
    mcpStatus: 'belo',
    label: (i) => `Pedí dar de baja ${str(i.subscription_id).replace('sub_', '')}`,
    definition: {
      name: 'subscription_cancel',
      description: 'Pide dar de baja una suscripción. Siempre queda esperando la aprobación de la persona (salvo que ella lo haya permitido).',
      input_schema: obj({ subscription_id: { type: 'string' }, reason: REASON }, ['subscription_id', 'reason']),
    },
    run: (ctx, i) => {
      const r = proposeOperation(ctx.world, { payload: { kind: 'cancel_subscription', subscriptionId: str(i.subscription_id, 40) }, reason: str(i.reason) });
      ctx.cards.push(...r.cards);
      return opResult(r.operation);
    },
  },
  commerce_search: {
    mcp: 'commerce.search',
    mcpStatus: 'propuesta',
    label: (i) => `Busqué precios de "${str(i.query, 40)}"`,
    definition: {
      name: 'commerce_search',
      description: 'Busca un producto en tiendas de acá y de afuera, con precio en dólares para comparar, historial de 8 semanas, mínimo de 90 días y si se viene una fecha de ofertas (Black Friday, Hot Sale). La app muestra el resultado como tarjeta.',
      input_schema: obj({ query: { type: 'string' } }, ['query']),
    },
    run: (ctx, i) => {
      const found = searchCatalog(ctx.world, str(i.query, 80));
      if (!found) return { encontrado: false, mensaje: 'No está en el catálogo de la demo. Decí que todavía no lo podés buscar y ofrecé guardarlo como meta.' };
      ctx.cards.push(offersCard(found));
      return {
        encontrado: true,
        producto: { id: found.product.id, nombre: found.product.name, minimo90DiasUsd: found.product.low90Usd, historialUsd: found.product.historyUsd },
        ofertas: found.product.offers.map((o) => ({ id: o.id, tienda: o.store, precio: o.price, precioUsd: o.priceUsd, envio: o.shipping, afuera: o.abroad, nota: o.note })),
        mejorOfertaId: found.best.id,
        proximaFechaDeOfertas: found.saleEvent ? { nombre: found.saleEvent.name, desde: found.saleEvent.start, hasta: found.saleEvent.end, descuentoEsperadoPct: found.saleEvent.expectedDiscountPct, aviso: 'Descuento estimado, no garantizado.' } : null,
        hoy: ctx.world.today,
      };
    },
  },
  commerce_watch: {
    mcp: 'commerce.search',
    mcpStatus: 'propuesta',
    label: (i) => `Quedé atenta al precio (objetivo ${usd(num(i.target_usd) || 0)})`,
    definition: {
      name: 'commerce_watch',
      description: 'Guarda un producto para avisar (o comprar, si hay una meta juntada) cuando baje al precio objetivo.',
      input_schema: obj({ product_id: { type: 'string' }, target_usd: { type: 'number' }, pocket_id: { type: 'string', description: 'Opcional: la meta que paga la compra.' } }, ['product_id', 'target_usd']),
    },
    run: (ctx, i) => {
      const target = num(i.target_usd);
      need(target > 0, 'target_usd tiene que ser mayor a cero.');
      return watchProduct(ctx.world, str(i.product_id, 40), target, str(i.pocket_id, 40) || undefined);
    },
  },
  goal_create: {
    mcp: 'agent.mandate',
    mcpStatus: 'propuesta',
    label: (i) => `Sumé la meta ${str(i.name, 60)}`,
    definition: {
      name: 'goal_create',
      description:
        'Crea una meta que la persona te PIDIÓ (con sus palabras o por audio) y la suma a su plan. Necesita el nombre, el monto en dólares y cómo juntarlo: due_date (para una fecha) o monthly_usd (de a poco, un monto por mes). Si falta alguno, NO la crees: preguntale lo que falta con opciones. Nunca crees una meta que la persona no pidió.',
      input_schema: obj(
        {
          name: { type: 'string' },
          target_usd: { type: 'number' },
          due_date: { type: 'string', description: 'AAAA-MM-DD, si la quiere para una fecha.' },
          monthly_usd: { type: 'number', description: 'Si la junta de a poco: cuánto por mes.' },
          product_query: { type: 'string', description: 'Opcional: qué producto buscar para avisarle del precio (ej.: "notebook").' },
        },
        ['name', 'target_usd'],
      ),
    },
    run: (ctx, i) => {
      const target = num(i.target_usd);
      const due = /^\d{4}-\d{2}-\d{2}$/.test(str(i.due_date, 10)) ? str(i.due_date, 10) : undefined;
      const monthly = num(i.monthly_usd);
      need(target > 0, 'target_usd tiene que ser mayor a cero.');
      need(!!due || monthly > 0, 'Falta cómo la junta: preguntale si de a poco (cuánto por mes) o para una fecha.');
      const p = addGoal(ctx.world, { name: str(i.name, 60), targetUsd: target, dueDate: due, monthlyUsd: due ? undefined : monthly, productQuery: str(i.product_query, 40) || undefined });
      return { meta: p.name, id: p.id, objetivo_usd: p.targetUsd, por_mes_usd: p.monthlyUsd, fecha: p.dueDate ?? 'de a poco' };
    },
  },
  goal_update: {
    mcp: 'agent.mandate',
    mcpStatus: 'propuesta',
    label: (i) => `Cambié la meta ${str(i.goal, 60)}`,
    definition: {
      name: 'goal_update',
      description:
        'Cambia una meta que ya existe: el nombre, el monto, la fecha (due_date) o cuánto por mes (monthly_usd). Usala cuando la persona corrige o cambia una meta (por ejemplo, «no era una notebook, era una Mac»), en vez de crear otra. goal es el id o el nombre de la meta.',
      input_schema: obj(
        {
          goal: { type: 'string', description: 'Id o nombre de la meta.' },
          name: { type: 'string' },
          target_usd: { type: 'number' },
          due_date: { type: 'string', description: 'AAAA-MM-DD, si pasa a ser para una fecha.' },
          monthly_usd: { type: 'number', description: 'Si pasa a juntarse de a poco: cuánto por mes.' },
          product_query: { type: 'string' },
        },
        ['goal'],
      ),
    },
    run: (ctx, i) => {
      const due = /^\d{4}-\d{2}-\d{2}$/.test(str(i.due_date, 10)) ? str(i.due_date, 10) : undefined;
      const p = updateGoal(ctx.world, str(i.goal, 60), { name: str(i.name, 60) || undefined, targetUsd: i.target_usd === undefined ? undefined : num(i.target_usd), dueDate: due, monthlyUsd: num(i.monthly_usd) || undefined, productQuery: str(i.product_query, 40) || undefined });
      return { meta: p.name, id: p.id, objetivo_usd: p.targetUsd, por_mes_usd: p.monthlyUsd, fecha: p.dueDate ?? 'de a poco', juntado_usd: p.balanceUsd };
    },
  },
  goal_delete: {
    mcp: 'agent.mandate',
    mcpStatus: 'propuesta',
    label: (i) => `Saqué la meta ${str(i.goal, 60)}`,
    definition: {
      name: 'goal_delete',
      description: 'Saca una meta del plan cuando la persona lo pide (o cuando la creaste de más por error). Lo juntado vuelve a su cuenta en dólares. goal es el id o el nombre.',
      input_schema: obj({ goal: { type: 'string', description: 'Id o nombre de la meta.' } }, ['goal']),
    },
    run: (ctx, i) => {
      const r = removeGoal(ctx.world, str(i.goal, 60));
      return { saque: r.name, volvio_a_tu_cuenta_usd: r.returnedUsd };
    },
  },
  card_purchase: {
    mcp: 'card.manage',
    mcpStatus: 'belo',
    label: (i, r) => (pendingOf(r) ? 'Te pedí aprobación para comprar' : 'Compré con la tarjeta de Beli'),
    definition: {
      name: 'card_purchase',
      description:
        'Compra una oferta con la tarjeta de Beli. Si pocket_id es una meta juntada, se paga con esa plata (lo que sobra vuelve al colchón). El motor de reglas decide si se ejecuta o espera aprobación: las compras grandes siempre esperan.',
      input_schema: obj({ offer_id: { type: 'string' }, pocket_id: { type: 'string', description: 'Opcional: la meta que paga la compra.' }, reason: REASON }, ['offer_id', 'reason']),
    },
    run: (ctx, i) => {
      const r = proposeOperation(ctx.world, { payload: { kind: 'card_purchase', offerId: str(i.offer_id, 40), pocketId: str(i.pocket_id, 40) || undefined }, reason: str(i.reason) });
      ctx.cards.push(...r.cards);
      return opResult(r.operation);
    },
  },
  week_summary: {
    mcp: 'agent.weekly',
    mcpStatus: 'propuesta',
    label: () => 'Repasé tu semana: lo que entró, lo que gastaste y lo que hice',
    definition: {
      name: 'week_summary',
      description:
        'Resumen de los últimos 7 días: lo que entró, lo que gastó contra su semana habitual (y en qué categorías), lo que Beli hizo sola, lo que espera su OK, lo que viene en los próximos 7 días (vencimientos, monotributo, inversiones), cómo van las metas e ideas concretas (suscripciones que la persona dijo que no usa, colchón que sobra). Muestra una tarjeta con el resumen.',
      input_schema: obj({}, []),
    },
    run: (ctx) => {
      const summary = weekSummary(ctx.world);
      if (!ctx.cards.some((c) => c.type === 'weekly')) ctx.cards.push({ type: 'weekly', summary });
      return summary;
    },
  },
  invest_assets: {
    mcp: 'invest.assets',
    mcpStatus: 'propuesta',
    label: () => 'Miré los activos y lo que ya tenés invertido',
    definition: {
      name: 'invest_assets',
      description: 'Activos en los que se puede invertir (id, nombre, tipo, precio y variación de hoy), lo que la persona ya tiene comprado por Beli y sus inversiones automáticas activas.',
      input_schema: obj({}, []),
    },
    run: (ctx) => ({
      assets: INVEST_ASSETS,
      tenencias_por_beli: investPortfolio(ctx.world),
      inversiones_automaticas: ctx.world.investRules,
      dolares_libres: ctx.world.balances.USD,
    }),
  },
  invest_setup: {
    mcp: 'invest.recurring',
    mcpStatus: 'propuesta',
    label: (i) => `Te pedí aprobación para invertir USD ${num(i.amount_usd)} por mes en ${INVEST_ASSETS.find((a) => a.id === str(i.asset_id).toLowerCase())?.name ?? str(i.asset_id)}`,
    definition: {
      name: 'invest_setup',
      description:
        'Propone una inversión automática: un monto fijo en dólares por mes en un activo (asset_id de invest_assets). Siempre queda esperando la aprobación de la persona; si la aprueba, hace la primera compra y después Beli compra sola el 1° de cada mes, dentro de sus límites. No es asesoramiento: explicá el porqué con sus datos.',
      input_schema: obj({ asset_id: { type: 'string' }, amount_usd: { type: 'number' }, reason: REASON }, ['asset_id', 'amount_usd', 'reason']),
    },
    run: (ctx, i) => {
      const r = proposeOperation(ctx.world, { payload: { kind: 'invest_setup', assetId: str(i.asset_id, 10), amountUsd: num(i.amount_usd) }, reason: str(i.reason) });
      ctx.cards.push(...r.cards);
      return opResult(r.operation);
    },
  },
  monotributo_status: {
    mcp: 'tax.monotributo',
    mcpStatus: 'propuesta',
    label: () => 'Revisé tu monotributo: lo facturado contra el tope',
    definition: {
      name: 'monotributo_status',
      description:
        'Estado del monotributo: categoría, cuota, lo facturado en 12 meses contra el tope (estimado con lo cobrado en belo: las facturas están en ARCA), el ritmo, la proyección a 12 meses, si conviene recategorizarse en la próxima ventana (enero o julio), cuándo vence la cuota y si el apartado Impuestos la cubre. Montos en pesos. Muestra una tarjeta con el estado.',
      input_schema: obj({}, []),
    },
    run: (ctx) => {
      const status = monotributoStatus(ctx.world);
      if (!status) return { monotributista: false, nota: 'Todavía no sé si es monotributista ni su categoría. Preguntaselo.' };
      if (!ctx.cards.some((c) => c.type === 'monotributo')) ctx.cards.push({ type: 'monotributo', status });
      return status;
    },
  },
  monotributo_pay: {
    mcp: 'tax.pay',
    mcpStatus: 'propuesta',
    label: (_i, r) => `${pendingOf(r) ? 'Te pedí aprobación para pagar' : 'Pagué'} la cuota del monotributo`,
    definition: {
      name: 'monotributo_pay',
      description: 'Paga la cuota del monotributo del mes: sale primero del apartado Impuestos y lo que falte, de los pesos. El motor de reglas decide si se ejecuta o espera aprobación.',
      input_schema: obj({ reason: REASON }, ['reason']),
    },
    run: (ctx, i) => {
      const r = proposeOperation(ctx.world, { payload: { kind: 'pay_monotributo' }, reason: str(i.reason) });
      ctx.cards.push(...r.cards);
      // La tarjeta del monotributo se armó antes del pago: se actualiza para que diga «pagada este mes».
      const status = monotributoStatus(ctx.world);
      ctx.cards = ctx.cards.map((c) => (c.type === 'monotributo' && status ? { type: 'monotributo', status } : c));
      return opResult(r.operation);
    },
  },
  memory_save: {
    mcp: 'memory.save',
    mcpStatus: 'propuesta',
    label: () => 'Anoté lo que me contaste',
    definition: {
      name: 'memory_save',
      description:
        'Guarda algo que la persona contó, en una frase clara en tercera persona (ej.: "Es monotributista, categoría D", "Las transferencias a Martín Gómez son el alquiler", "Necesita $ 1.000.000 por mes para vivir"). La persona lo puede ver y borrar.',
      input_schema: obj({ fact: { type: 'string' } }, ['fact']),
    },
    run: (ctx, i) => {
      const fact = saveFact(ctx.world, str(i.fact));
      need(!!fact, 'fact vacío.');
      return { guardado: true, perfil: { monotributo: ctx.world.profile.monotributo, necesitaPorMesArs: ctx.world.profile.monthlyNeedArs } };
    },
  },
  beli_diagnosis: {
    mcp: 'beli.diagnosis',
    mcpStatus: 'interna',
    label: () => 'Armé tu diagnóstico',
    definition: {
      name: 'beli_diagnosis',
      description:
        'Entrega el diagnóstico a la app: 3 o 4 hallazgos con una cifra grande y una propuesta, y las preguntas que te faltan para armar el plan (con opciones cortas para tocar). Llamala una sola vez, al final.',
      input_schema: obj(
        {
          findings: {
            type: 'array',
            items: obj(
              {
                id: { type: 'string' },
                figure: { type: 'string', description: 'Cifra corta: "3,1×", "$ 10.500", "USD 14".' },
                title: { type: 'string' },
                text: { type: 'string', description: 'Una o dos frases simples con los datos.' },
                proposal: { type: 'string', description: 'Qué propone Beli, en una frase.' },
                severity: { type: 'string', enum: ['info', 'attention', 'opportunity'] },
              },
              ['id', 'figure', 'title', 'text', 'severity'],
            ),
          },
          questions: {
            type: 'array',
            items: obj(
              {
                id: { type: 'string' },
                text: { type: 'string' },
                options: { type: 'array', items: { type: 'string' } },
                allow_free_text: { type: 'boolean' },
                multiple: { type: 'boolean', description: 'true si puede elegir varias opciones a la vez (por ejemplo, qué suscripciones ya no usa).' },
              },
              ['id', 'text', 'options'],
            ),
          },
        },
        ['findings', 'questions'],
      ),
    },
    run: (ctx, i) => {
      const findings = (Array.isArray(i.findings) ? i.findings : [])
        .map((f: Record<string, unknown>, n: number): Finding | null => {
          const title = str(f?.title, 80);
          const text = str(f?.text, 300);
          if (!title || !text) return null;
          const sev = f.severity === 'attention' || f.severity === 'opportunity' ? f.severity : 'info';
          return { id: str(f.id, 30) || `fd_${n}`, figure: str(f.figure, 16), title, text, proposal: str(f.proposal, 160) || undefined, severity: sev };
        })
        .filter((f): f is Finding => !!f)
        .slice(0, 5);
      const questions = (Array.isArray(i.questions) ? i.questions : [])
        .map((q, n) => parseQuestion(q, n))
        .filter((q): q is Question => !!q)
        // Las preguntas se reconocen por su tema y llevan los ids que entiende el motor (applyAnswers), así las respuestas
        // se guardan como datos de la persona. La del monotributo siempre ofrece las categorías: sin ella, Beli no puede
        // cuidarle el tope ni pagar la cuota.
        .map((q) => {
          if (/monotribut/i.test(q.text)) return { ...q, id: 'q_mono', options: ['Sí, categoría C', 'Sí, categoría D', 'Sí, categoría E', 'No'], allowFreeText: false };
          if (/alquiler|transfer/i.test(q.text)) return { ...q, id: 'q_rent' };
          if (/necesit|vivir|por mes/i.test(q.text)) return { ...q, id: 'q_need' };
          if (/lograr|meta|objetivo|juntar/i.test(q.text)) return { ...q, id: 'q_goals' };
          return q;
        })
        .slice(0, 5);
      need(findings.length > 0, 'Faltan hallazgos.');
      ctx.diagnosis = { findings, questions };
      return { entregado: true };
    },
  },
  beli_propose_plan: {
    mcp: 'beli.plan',
    mcpStatus: 'interna',
    label: () => 'Armé tu plan',
    definition: {
      name: 'beli_propose_plan',
      description:
        'Entrega la propuesta de plan a la app: sueldo propio por mes en dólares (se paga en pesos), ítems de base (emergency, retirement, taxes) y metas con monto y fecha, y cuáles prender de entrada. El sistema calcula la salud del plan y te la devuelve: si da "No alcanza", ajustá y volvé a llamar.',
      input_schema: obj(
        {
          salary_usd: { type: 'number' },
          items: {
            type: 'array',
            items: obj(
              {
                id: { type: 'string', description: 'Id corto en minúscula, sin espacios.' },
                kind: { type: 'string', enum: ['base', 'goal'] },
                category: { type: 'string', enum: CATEGORIES },
                name: { type: 'string' },
                detail: { type: 'string', description: 'Detalle corto: "3 meses de gastos · USD 1.620".' },
                monthly_usd: { type: 'number' },
                target_usd: { type: 'number' },
                due_date: { type: 'string', description: 'AAAA-MM-DD' },
                product_query: { type: 'string', description: 'Si la meta es un producto que Beli puede comprar.' },
              },
              ['id', 'kind', 'category', 'name', 'detail', 'monthly_usd'],
            ),
          },
          selected_ids: { type: 'array', items: { type: 'string' } },
          rationale: { type: 'string', description: 'Por qué este plan, en 1 o 2 frases simples.' },
        },
        ['salary_usd', 'items', 'selected_ids', 'rationale'],
      ),
    },
    run: (ctx, i) => {
      const items: PlanItem[] = (Array.isArray(i.items) ? i.items : []).map((x: Record<string, unknown>, n: number) => ({
        id: str(x.id, 30) || `item_${n}`,
        kind: x.kind === 'base' ? 'base' : 'goal',
        category: CATEGORIES.includes(x.category as PlanCategory) ? (x.category as PlanCategory) : 'other',
        name: str(x.name, 50),
        detail: str(x.detail, 80),
        monthlyUsd: num(x.monthly_usd) || 0,
        targetUsd: num(x.target_usd) || undefined,
        dueDate: /^\d{4}-\d{2}-\d{2}$/.test(str(x.due_date)) ? str(x.due_date) : undefined,
        productQuery: str(x.product_query, 40) || undefined,
        recommended: x.kind === 'base',
      }));
      const salary = num(i.salary_usd);
      need(salary > 0 && items.length > 0, 'Faltan el sueldo o los ítems.');
      const plan = setProposedPlan(ctx.world, { salaryUsd: salary, items, selectedIds: Array.isArray(i.selected_ids) ? i.selected_ids.map((s) => str(s, 30)) : [], rationale: str(i.rationale, 300) });
      const health = planHealth(plan, plan.selectedIds);
      ctx.planProposed = true;
      ctx.cards = ctx.cards.filter((c) => c.type !== 'plan');
      ctx.cards.push({ type: 'plan', plan: structuredClone(plan), health });
      return { salud: health };
    },
  },
  beli_reply: {
    mcp: 'beli.reply',
    mcpStatus: 'interna',
    label: () => 'Te respondí',
    definition: {
      name: 'beli_reply',
      description:
        'Tu mensaje final a la persona. Llamala UNA vez, al terminar. text: corto (máximo 3 frases), en segunda persona, voseo rioplatense, con números concretos. mood: tu emoción. question: opcional, una pregunta con opciones para tocar. quick_replies: hasta 3 respuestas rápidas.',
      input_schema: obj(
        {
          text: { type: 'string' },
          mood: { type: 'string', enum: MOODS },
          question: obj({ id: { type: 'string' }, text: { type: 'string' }, options: { type: 'array', items: { type: 'string' } }, allow_free_text: { type: 'boolean' }, multiple: { type: 'boolean' } }, ['id', 'text', 'options']),
          quick_replies: { type: 'array', items: { type: 'string' } },
        },
        ['text', 'mood'],
      ),
    },
    run: (ctx, i) => {
      const text = str(i.text, 600);
      need(!!text, 'text vacío.');
      ctx.reply = {
        text,
        mood: MOODS.includes(i.mood as Mood) ? (i.mood as Mood) : 'tranqui',
        question: parseQuestion(i.question),
        quickReplies: Array.isArray(i.quick_replies) ? i.quick_replies.map((q) => str(q, 40)).filter(Boolean).slice(0, 3) : [],
      };
      return { entregado: true };
    },
  },
};

/** Lo que el agente ve después de una operación: el estado y la regla que aplicó el motor. */
function opResult(op: import('./types').Operation) {
  const base = { operacionId: op.id, estado: op.status, regla: op.rule, monto: op.amount, recibido: op.received, destino: op.to };
  if (op.status === 'pending') return { ...base, importante: 'NO se ejecutó: quedó esperando la aprobación de la persona. Decíselo así.' };
  if (op.status === 'blocked') return { ...base, importante: 'NO se puede hacer: la persona apagó ese permiso.' };
  return base;
}

export function toolDefinitions(names: ToolName[]): Anthropic.Tool[] {
  return names.map((n) => TOOLS[n].definition);
}

/** Ejecuta una herramienta, registra el paso en el rastro y devuelve el resultado como texto para el modelo. */
export function runTool(ctx: RunContext, name: string, input: unknown): { content: string; isError: boolean } {
  const tool = TOOLS[name as ToolName];
  const args = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>;
  if (!tool) return { content: `Herramienta desconocida: ${name}`, isError: true };
  try {
    const result = tool.run(ctx, args);
    if (tool.mcpStatus !== 'interna' || name === 'beli_propose_plan' || name === 'beli_diagnosis') {
      ctx.trace.push({ tool: name, mcp: tool.mcp, mcpStatus: tool.mcpStatus, label: tool.label(args, result), ok: true });
    }
    return { content: JSON.stringify(result), isError: false };
  } catch (e) {
    const msg = e instanceof EngineError ? e.message : 'Error interno de la herramienta.';
    ctx.trace.push({ tool: name, mcp: tool.mcp, mcpStatus: tool.mcpStatus, label: `${tool.label(args, null)} (no se pudo: ${msg})`, ok: false });
    return { content: JSON.stringify({ error: msg }), isError: true };
  }
}

