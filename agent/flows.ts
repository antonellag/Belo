/**
 * Flujos de Beli. Cada uno intenta con Claude y, si no hay IA disponible o falla, responde en "modo guion":
 * mismas operaciones y mismas reglas, con textos armados. Así la demo nunca se cae.
 */
import {
  activatePlan,
  addGoal,
  applyBillIncrease,
  applyIncome,
  applyPriceDrop,
  approve,
  ars,
  buildDiagnosis,
  EngineError,
  knownPct,
  money,
  monotributoStatus,
  monthNameEs,
  itemLabel,
  inPesos,
  listEs,
  runInvestRules,
  setInvestFunding,
  weekSummary,
  addNotice,
  offersCard,
  planHealth,
  pocketById,
  proposeOperation,
  allocateIncome,
  reject,
  saveFact,
  scriptedPlanItems,
  searchCatalog,
  setProposedPlan,
  undo,
  usd,
  airReceive,
  beliCard,
  round2,
  setCardFrozen,
  topUpCard,
  userPayBill,
  userConvert,
  userSend,
  watchProduct,
} from './engine';
import { TASKS } from './prompts';
import { AgentUnavailable, agentAvailable, runAgent } from './runner';
import { collectLoanInstallments, lendByAir } from './air';
import { approveSharedTrip, sharedSignText, proposeSharedTrip, rejectSharedTrip, runSharedContributions, settleSharedTrip } from './shared';
import type { RunContext, ToolName } from './tools';
import type { AgentResult, BeliEvent, BeliReply, Card, Decision, Diagnosis, Mood, Plan, PlanHealth, TraceStep, World } from './types';

const clone = <T>(v: T): T => structuredClone(v);

function newCtx(world: World): RunContext {
  return { world, cards: [], trace: [] };
}

function finish<T>(ctx: RunContext, engine: 'claude' | 'guion', fallback: BeliReply, data?: T): AgentResult<T> {
  const reply: BeliReply = ctx.reply ? { ...ctx.reply, cards: ctx.cards } : { ...fallback, cards: ctx.cards.length ? ctx.cards : fallback.cards };
  return { world: ctx.world, reply, trace: ctx.trace, engine, data };
}

const reply = (text: string, mood: Mood = 'tranqui', extra: Partial<BeliReply> = {}): BeliReply => ({ text, mood, cards: [], quickReplies: [], ...extra });

/** Corre con Claude; si no se puede, con el guion sobre una copia limpia del mundo. */
async function withFallback<T>(input: World, withClaude: (w: World) => Promise<AgentResult<T>>, withScript: (w: World) => AgentResult<T>): Promise<AgentResult<T>> {
  if (agentAvailable()) {
    try {
      return await withClaude(clone(input));
    } catch (e) {
      if (!(e instanceof AgentUnavailable)) throw e;
      console.warn(`[beli] modo guion: ${e.message}`);
    }
  }
  return withScript(clone(input));
}

const trace = (ctx: RunContext, step: Omit<TraceStep, 'ok'>, ok = true) => ctx.trace.push({ ...step, ok });

// ── 1. Bienvenida: color de Beli ─────────────────────────────────────────────

export function onboard(input: World, color: string): AgentResult {
  const w = clone(input);
  w.profile.beliColor = color.slice(0, 20) || 'violeta';
  if (w.stage === 'new') w.stage = 'onboarded';
  const ctx = newCtx(w);
  return finish(ctx, 'guion', reply('¡Hola! Ya tengo color. Dame un segundo que miro tu cuenta y te cuento lo que encuentro.', 'contento'));
}

// ── 2. Diagnóstico: lo primero que ve en la home ─────────────────────────────

export async function diagnose(input: World): Promise<AgentResult<Diagnosis>> {
  return withFallback(
    input,
    async (w) => {
      const ctx = newCtx(w);
      await runAgent({
        ctx,
        effort: 'medium',
        tools: ['account_activity', 'account_balances', 'account_yields', 'subscriptions_list', 'beli_diagnosis', 'beli_reply'],
        prompt: `${TASKS.diagnosis}\n\nHOY: ${w.today}. PERSONA: ${w.profile.name}, ${w.profile.occupation}.`,
      });
      w.stage = 'diagnosed';
      const diagnosis = buildDiagnosis(w, ctx.diagnosis?.findings, ctx.diagnosis?.questions);
      ctx.cards.push(...diagnosis.findings.map((finding): Card => ({ type: 'finding', finding })));
      // Las preguntas son las del diagnóstico (una por vez, en la charla): el mensaje no suma otra.
      const r = finish(ctx, 'claude', diagnosisReply(diagnosis, w.profile.name), diagnosis);
      r.reply = { ...r.reply, question: undefined };
      return r;
    },
    (w) => {
      const ctx = newCtx(w);
      trace(ctx, { tool: 'account_activity', mcp: 'account.activity', mcpStatus: 'belo', label: 'Analicé tus movimientos de mayo a octubre' });
      trace(ctx, { tool: 'account_balances', mcp: 'account.balances', mcpStatus: 'belo', label: 'Miré tus saldos' });
      trace(ctx, { tool: 'account_yields', mcp: 'account.yields', mcpStatus: 'belo', label: 'Revisé cuánto rinde tu plata' });
      trace(ctx, { tool: 'subscriptions_list', mcp: 'card.manage', mcpStatus: 'belo', label: 'Revisé tus suscripciones' });
      w.stage = 'diagnosed';
      const diagnosis = buildDiagnosis(w);
      ctx.cards.push(...diagnosis.findings.map((finding): Card => ({ type: 'finding', finding })));
      return finish(ctx, 'guion', diagnosisReply(diagnosis, w.profile.name), diagnosis);
    },
  );
}

function diagnosisReply(d: Diagnosis, name?: string): BeliReply {
  const first = name?.trim().split(/\s+/)[0];
  const found = d.findings.length > 0 ? `Ya miré tus movimientos de ${d.period} y encontré ${d.findings.length} cosas que podemos mejorar.` : `Ya miré tus movimientos de ${d.period}.`;
  return reply(
    `¡Hola${first ? `, ${first}` : ''}! ${found} Para armarte un plan que te sirva de verdad, te voy a hacer ${d.questions.length} preguntas cortas: hay cosas que desde belo no veo. Respondé con las opciones o escribime con tus palabras.`,
    'contento',
  );
}

// ── 3. Preguntas y plan ──────────────────────────────────────────────────────

export type Answer = { questionId: string; answer: string };

/** Guarda las respuestas de las preguntas del diagnóstico de forma determinística. */
/** Si la respuesta nombra la suscripción: el nombre entero o su primera palabra («Duolingo» por «Duolingo Super»). */
function namesSub(answer: string, name: string) {
  const a = answer.toLowerCase();
  const n = name.toLowerCase();
  const first = n.split(/\s+/)[0];
  return a.includes(n) || (first.length >= 4 && new RegExp(`\\b${first.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(a));
}

function applyAnswers(w: World, answers: Answer[]) {
  for (const { questionId, answer } of answers.slice(0, 10)) {
    const a = answer.trim().slice(0, 200);
    if (!a) continue;
    if (questionId === 'q_mono') {
      if (/^no\b/i.test(a)) {
        w.profile.monotributo = false;
        saveFact(w, 'No es monotributista', 'pregunta');
      } else {
        const cat = a.match(/\b([A-K])\b/)?.[1] ?? 'D';
        saveFact(w, `Es monotributista, categoría ${cat}`, 'pregunta');
      }
    } else if (questionId === 'q_rent' || /(^|[^a-z])rent([^a-z]|$)|alquiler|martin|transfer/i.test(questionId)) {
      // La IA a veces le pone otro id a la pregunta de Martín Gómez.
      saveFact(w, /^s[ií]|alquiler/i.test(a) ? 'Las transferencias a Martín Gómez son el alquiler ($ 260.000 por mes)' : `Las transferencias a Martín Gómez son: ${a}`, 'pregunta');
    } else if (questionId === 'q_need') {
      // Puede venir en pesos («$ 930.000») o en dólares, a veces como rango («USD 600 a 900» → el medio).
      const nums = (a.replace(/\./g, '').match(/\d+/g) ?? []).map(Number);
      const inUsd = /usd|u\$s|d[oó]lar/i.test(a);
      const usdNeed = nums.length > 1 ? (nums[0] + nums[1]) / 2 : /m[aá]s de/i.test(a) ? (nums[0] ?? 0) * 1.15 : (nums[0] ?? 0);
      const n = inUsd ? Math.round((usdNeed * w.fx.usdArsSell) / 1000) * 1000 : Number(a.replace(/[^\d]/g, ''));
      if (n >= 100000 && n <= 20000000) {
        w.profile.monthlyNeedArs = n;
        saveFact(w, `Necesita ${ars(n)} por mes para vivir`, 'pregunta');
      }
    } else if (questionId === 'q_goals') {
      saveFact(w, `Quiere: ${a}`, 'pregunta');
    } else if (questionId === 'q_card') {
      saveFact(w, /^s[ií]|sumala/i.test(a) ? 'Quiere la Beli Card para sus suscripciones' : 'No quiere la Beli Card por ahora: paga sus suscripciones por su cuenta', 'pregunta');
    } else if (/sub|suscrip/i.test(questionId) || w.subscriptions.some((s) => namesSub(a, s.name)) || /uso todas/i.test(a)) {
      // Qué suscripciones ya no usa: belo ve el cobro, no el uso. Lo que no nombra queda como que la usa.
      const active = w.subscriptions.filter((s) => s.active);
      const notUsed = /uso todas|ninguna/i.test(a) ? [] : active.filter((s) => namesSub(a, s.name));
      for (const s of active) s.stillUsed = !notUsed.includes(s);
      saveFact(w, notUsed.length ? `Ya no usa: ${notUsed.map((s) => s.name).join(', ')}` : 'Usa todas sus suscripciones', 'pregunta');
    } else {
      saveFact(w, a, 'pregunta');
    }
  }
}

export async function proposePlan(input: World, answers: Answer[]): Promise<AgentResult<{ plan: Plan; health: PlanHealth; knownPct: number }>> {
  const prepared = clone(input);
  applyAnswers(prepared, answers);
  const data = (w: World) => ({ plan: w.plan, health: planHealth(w.plan, w.plan.selectedIds), knownPct: knownPct(w) });
  const planCard = (w: World): Card => ({ type: 'plan', plan: clone(w.plan), health: planHealth(w.plan, w.plan.selectedIds) });
  return withFallback(
    prepared,
    async (w) => {
      const ctx = newCtx(w);
      const base = scriptedPlanItems(w);
      await runAgent({
        ctx,
        effort: 'medium',
        tools: ['plan_get', 'account_activity', 'memory_save', 'beli_propose_plan', 'beli_reply'],
        prompt: `${TASKS.plan}\n\nHOY: ${w.today}\nRESPUESTAS:\n${answers.map((a) => `- ${a.questionId}: ${a.answer}`).join('\n') || '(ninguna)'}\nLO QUE SABÉS: ${w.profile.facts.map((f) => f.text).join(' · ') || '(nada)'}\nPROPUESTA BASE: ${JSON.stringify(base)}`,
      });
      if (!ctx.planProposed) {
        setProposedPlan(w, base);
        ctx.cards.push(planCard(w));
      }
      // El plan se cierra con «Ver mi plan»: sin preguntas nuevas que corten el paso de revisarlo y activarlo.
      const r = finish(ctx, 'claude', planReply(w), data(w));
      r.reply = { ...r.reply, question: undefined, quickReplies: ['Ver mi plan'] };
      return r;
    },
    (w) => {
      const ctx = newCtx(w);
      trace(ctx, { tool: 'memory_save', mcp: 'memory.save', mcpStatus: 'propuesta', label: 'Anoté lo que me contaste' });
      trace(ctx, { tool: 'plan_get', mcp: 'agent.mandate', mcpStatus: 'propuesta', label: 'Leí tu perfil y tus metas' });
      setProposedPlan(w, scriptedPlanItems(w));
      trace(ctx, { tool: 'beli_propose_plan', mcp: 'beli.plan', mcpStatus: 'interna', label: 'Armé tu plan' });
      ctx.cards.push(planCard(w));
      return finish(ctx, 'guion', planReply(w), data(w));
    },
  );
}

function planReply(w: World): BeliReply {
  const h = planHealth(w.plan, w.plan.selectedIds);
  const sep = w.plan.items.filter((i) => w.plan.selectedIds.includes(i.id)).reduce((s, i) => s + i.monthlyUsd, 0);
  const later = w.plan.items.filter((i) => !w.plan.selectedIds.includes(i.id) && /^Arranca en/i.test(i.detail));
  const card = w.plan.items.find((i) => i.id === 'beli_card' && w.plan.selectedIds.includes(i.id));
  // Si eligió $ 1.000.000 y el sueldo dice menos, es porque las suscripciones ya las paga la Beli Card.
  const cardText = card ? ` (tus suscripciones las paga la Beli Card, ${inPesos(w, card.monthlyUsd)})` : '';
  const laterText = later.length ? ` Para que te alcance, ${listEs(later.map(itemLabel))} ${later.length === 1 ? 'arranca' : 'arrancan'} el mes que viene.` : '';
  return reply(`Te armé un plan: ${inPesos(w, w.plan.salaryUsd)} de sueldo el 1° de cada mes${cardText} y ${usd(sep)} por mes que separo en dólares para tu base y tus metas.${laterText} Está ${h.label.toLowerCase()}. ¿Lo revisamos?`, h.level === 'risk' ? 'preocupado' : 'contento', {
    quickReplies: ['Ver mi plan'],
  });
}

// ── 4. Charla libre (texto o audio transcripto) ──────────────────────────────

const CHAT_TOOLS: ToolName[] = [
  'week_summary',
  'invest_assets',
  'invest_setup',
  'monotributo_status',
  'account_balances',
  'account_yields',
  'account_activity',
  'subscriptions_list',
  'bills_list',
  'plan_get',
  'pocket_transfer',
  'exchange_fx',
  'bills_pay',
  'subscription_cancel',
  'commerce_search',
  'commerce_watch',
  'goal_create',
  'goal_update',
  'goal_delete',
  'card_purchase',
  'memory_save',
  'beli_reply',
];

export type ChatTurn = { role: 'user' | 'beli'; text: string };

/** Las metas activas, para que Beli sepa qué ya existe (y su id) antes de crear o cambiar una. */
const goalsLine = (w: World) =>
  w.pockets
    .filter((p) => p.kind === 'goal' && p.status !== 'done')
    .map((p) => `${p.name} (id ${p.id}, ${usd(p.targetUsd ?? 0)}, juntado ${usd(p.balanceUsd)}, ${p.dueDate ? `para ${p.dueDate}` : `${usd(p.monthlyUsd ?? 0)} por mes`})`)
    .join(' · ') || '(ninguna)';

const INVEST_CARD_YES = 'Sí, cargá la Beli Card';
const INVEST_CARD_NO = 'No, de mis dólares';

/** Respuesta a «¿Querés que salga de la Beli Card?»: se resuelve sin IA (rápido y predecible). */
function answerInvestFunding(input: World, text: string): AgentResult | null {
  const yes = /beli card/i.test(text) && /^s[ií]/i.test(text);
  const no = /^no\b/i.test(text) && /d[oó]lares/i.test(text);
  const rule = [...(input.investRules ?? [])].reverse().find((r) => r.status === 'active' && !r.fundFrom);
  if (!rule || (!yes && !no)) return null;
  const w = clone(input);
  const ctx = newCtx(w);
  setInvestFunding(w, rule.id, yes ? 'beli_card' : 'usd');
  const card = beliCard(w);
  trace(ctx, { tool: 'invest_recurring', mcp: 'invest.recurring', mcpStatus: 'propuesta', label: yes ? `La inversión en ${rule.assetName} sale de la Beli Card` : `La inversión en ${rule.assetName} sale de tus dólares` });
  return finish(
    ctx,
    'guion',
    reply(
      yes
        ? `Listo: desde ahora tu inversión de ${usd(rule.amountUsd)} en ${rule.assetName} sale de la Beli Card. Le sumé ${usd(rule.amountUsd)} a su carga de cada mes en tu plan y ya la cargué para el próximo: tiene ${usd(card?.balanceUsd ?? 0)}.`
        : `Listo: tu inversión de ${usd(rule.amountUsd)} en ${rule.assetName} sale de tus dólares, el 1° de cada mes.`,
      'contento',
    ),
  );
}

export async function chat(input: World, message: string, history: ChatTurn[] = []): Promise<AgentResult> {
  const text = message.trim().slice(0, 1000);
  if (!text) throw new EngineError('empty_message', 'El mensaje está vacío.');
  const funding = answerInvestFunding(input, text);
  if (funding) return funding;
  const subsUse = answerSubscriptionUse(input, text);
  if (subsUse) return subsUse;
  if (/(organiz|arm|plane)\w*.*(floripa|viaje).*(lu|cami)/i.test(text)) return onSharedTripStart(input);
  const recent = history.slice(-8).map((t) => `${t.role === 'user' ? 'Persona' : 'Beli'}: ${t.text.slice(0, 400)}`).join('\n');
  return withFallback(
    input,
    async (w) => {
      const ctx = newCtx(w);
      await runAgent({
        ctx,
        tools: CHAT_TOOLS,
        prompt: `${TASKS.chat}\n\nHOY: ${w.today}\nLO QUE SABÉS: ${w.profile.facts.map((f) => f.text).join(' · ') || '(nada todavía)'}\nMETAS ACTUALES: ${goalsLine(w)}\nCHARLA RECIENTE:\n${recent || '(empieza ahora)'}\n\nMENSAJE: ${text}`,
      });
      return finish(ctx, 'claude', reply('Listo, lo tengo en cuenta.', 'tranqui'));
    },
    (w) => scriptedChat(w, text),
  );
}

/** Dudas de soporte que Beli responde con los datos de la cuenta (el soporte es preguntarle a Beli). */
function scriptedSupport(w: World, ctx: RunContext, text: string): BeliReply | null {
  const t = text.toLowerCase();
  if (/d[oó]nde est[aá] mi plata|mi saldo|cu[aá]nta plata tengo/.test(t)) {
    trace(ctx, { tool: 'account_balances', mcp: 'account.balances', mcpStatus: 'belo', label: 'Miré tus saldos' });
    const pockets = w.pockets.filter((p) => p.status !== 'done');
    const card = pockets.find((p) => p.kind === 'card');
    const saved = round2(pockets.filter((p) => p.kind !== 'card').reduce((sum, p) => sum + p.balanceUsd, 0));
    const pending = w.operations.filter((o) => o.status === 'pending').length;
    return reply(
      `Tenés ${ars(w.balances.ARS)} y ${usd(w.balances.USD)} libres, ${usd(saved)} separados en tus apartados${card ? ` y ${usd(card.balanceUsd)} en la Beli Card` : ''}.${pending ? ` Hay ${pending} ${pending === 1 ? 'operación que espera' : 'operaciones que esperan'} tu OK en Notificaciones.` : ' No hay nada en proceso.'}`,
      'tranqui',
    );
  }
  if (/cuesta cambiar|comisi[oó]n|spread|cotizaci[oó]n/.test(t)) {
    trace(ctx, { tool: 'exchange_fx', mcp: 'exchange.fx', mcpStatus: 'belo', label: 'Consulté la cotización' });
    const pct = round2((((w.fx.usdArsBuy - w.fx.usdArsSell) / 2) / ((w.fx.usdArsBuy + w.fx.usdArsSell) / 2)) * 100);
    return reply(`Hoy vendés dólares a ${ars(w.fx.usdArsSell)} y comprás a ${ars(w.fx.usdArsBuy)}. El costo está en esa diferencia: alrededor de ${String(pct).replace('.', ',')}%. No hay otras comisiones, y antes de cada cambio te lo muestro.`, 'tranqui');
  }
  if (/qu[eé] puede hacer|sola|mis reglas|l[ií]mite/.test(t)) {
    trace(ctx, { tool: 'plan_get', mcp: 'agent.mandate', mcpStatus: 'propuesta', label: 'Leí tus reglas' });
    const m = w.mandate;
    return reply(
      m.signed
        ? `Sola puedo ordenar tu plata en apartados, pasar tu sueldo a pesos y pagar suscripciones y servicios, hasta ${usd(m.perOperationLimitUsd)} por operación y ${usd(m.monthlyLimitUsd)} por mes. Mandarle plata a otra persona o dar de baja algo siempre te lo pregunto.`
        : 'Todavía no firmaste mis reglas, así que te pregunto todo antes de hacerlo. Cuando actives tu plan, te muestro qué puedo hacer sola y con qué límites.',
      'tranqui',
    );
  }
  if (/deshac|deshago|volver atr[aá]s/.test(t)) {
    const undoable = w.operations.filter((o) => o.status === 'executed' && o.undoUntil).length;
    return reply(`Lo que hago sola (separar plata, cambiar de moneda, dar de baja algo) se puede deshacer durante ${w.mandate.undoHours} horas: tocá «Deshacer» en esa operación, acá en la charla.${undoable ? ` Ahora tenés ${undoable} que podés deshacer.` : ''} Los pagos y las compras no se deshacen: por eso, si son grandes, te pido tu OK antes.`, 'tranqui');
  }
  // «Que Beli lo arme» desde Finanzas: una compra fija por mes en un activo → inversión automática (siempre con tu OK).
  const recurring = t.match(/(bitcoin|ethereum|solana|s&p ?500|mercado libre|apple|nvidia|oro)[^\d]*usd\s*(\d+(?:[.,]\d+)?)\s*por mes/) ?? t.match(/usd\s*(\d+(?:[.,]\d+)?)\s*por mes[^a-z]*(?:en|de)\s*(bitcoin|ethereum|solana|s&p ?500|mercado libre|apple|nvidia|oro)/);
  if (recurring) {
    const [name, amount] = /\d/.test(recurring[1]) ? [recurring[2], recurring[1]] : [recurring[1], recurring[2]];
    const ids: Record<string, string> = { bitcoin: 'btc', ethereum: 'eth', solana: 'sol', 'mercado libre': 'meli', apple: 'aapl', nvidia: 'nvda', oro: 'xaut' };
    const assetId = /s&p/.test(name) ? 'spy' : ids[name];
    try {
      const r = proposeOperation(w, { payload: { kind: 'invest_setup', assetId, amountUsd: Number(amount.replace(',', '.')) }, reason: 'Comprar un monto fijo cada mes suaviza las subas y bajas.' });
      ctx.cards.push(...r.cards);
      trace(ctx, { tool: 'invest_setup', mcp: 'invest.recurring', mcpStatus: 'propuesta', label: `Te pedí aprobación para ${r.operation.title.charAt(0).toLowerCase()}${r.operation.title.slice(1)}` });
      return reply(`Te la armé: ${r.operation.title.charAt(0).toLowerCase()}${r.operation.title.slice(1)}. Invertir siempre te lo pregunto: si la aprobás, hago la primera compra ahora y después compro sola el 1° de cada mes, dentro de tus límites. La podés pausar cuando quieras desde tu Alcancía. Es información para decidir, no asesoramiento.`, 'contento');
    } catch (e) {
      if (e instanceof EngineError) return reply(e.message, 'piensa');
      throw e;
    }
  }
  // Lo que llega desde "Lo que te conviene", en Finanzas.
  if (/bitcoin|s&p|invert|inversi[oó]n|seguir comprando|equilibrar/.test(t)) {
    trace(ctx, { tool: 'plan_get', mcp: 'agent.mandate', mcpStatus: 'propuesta', label: 'Leí tu plan y tus reglas' });
    const margin = w.plan.status === 'active' ? ` Con tu plan te quedan ${usd(planHealth(w.plan, w.plan.selectedIds).cushionUsd)} por mes de margen, así que entra sin tocar tu colchón.` : ' Primero conviene armar tu plan, así sé cuánto podés invertir sin tocar lo que necesitás.';
    const close = ' Invertir siempre te lo pregunto antes: nunca compro sin tu OK. Es información para decidir, no asesoramiento.';
    if (/por qu[eé] no|seguir comprando/.test(t)) {
      return reply(`Porque ya es una parte grande de lo que invertiste. Si a esa empresa le va mal, te pega en todo junto. Mejor mantenerla y que lo nuevo vaya a otra cosa, como el S&P 500, que reparte entre 500 empresas.${close}`, 'piensa');
    }
    if (/s&p|equilibrar/.test(t)) {
      return reply(`Casi todo lo que invertiste está en cripto, que sube y baja mucho. El S&P 500 reparte tu plata entre 500 empresas de Estados Unidos y suaviza esos saltos.${margin}${close}`, 'piensa');
    }
    return reply(`Comprar un monto fijo todos los meses, pase lo que pase con el precio, suaviza las subas y bajas: a veces comprás más caro y a veces más barato.${margin}${close}`, 'piensa');
  }
  if (/persona|humano|hablar con alguien/.test(t)) {
    return reply('Te paso con alguien del equipo con tu caso ya armado, para que no tengas que explicarlo de nuevo. Suele responder en menos de una hora.', 'tranqui');
  }
  return null;
}

function scriptedChat(w: World, text: string): AgentResult {
  const ctx = newCtx(w);
  const support = scriptedSupport(w, ctx, text);
  if (support) return finish(ctx, 'guion', support);
  const found = searchCatalog(w, text);
  if (found) {
    trace(ctx, { tool: 'commerce_search', mcp: 'commerce.search', mcpStatus: 'propuesta', label: `Busqué precios de "${found.product.name}"` });
    ctx.cards.push(offersCard(found));
    const { best, saleEvent, product } = found;
    const wait = saleEvent ? ` Ojo: el ${saleEvent.start.slice(8, 10)}/${saleEvent.start.slice(5, 7)} empieza ${saleEvent.name} y suele bajar alrededor de ${saleEvent.expectedDiscountPct}% (estimado). Si querés, espero y te aviso.` : '';
    return finish(ctx, 'guion', reply(`Lo más barato hoy es ${best.store}: ${money(best.price)}. El mínimo de los últimos 90 días fue ${best.price.currency === 'ARS' ? ars(Math.round(product.low90Usd * w.fx.usdArsSell / 100) * 100) : usd(product.low90Usd)}.${wait}`, 'contento', { quickReplies: saleEvent ? ['Esperá y avisame', 'Comprala ahora', 'Guardala como meta'] : ['Comprala', 'Guardala como meta'] }));
  }
  if (/alcanza|puedo|me da/i.test(text)) {
    trace(ctx, { tool: 'plan_get', mcp: 'agent.mandate', mcpStatus: 'propuesta', label: 'Leí tu plan y tus reglas' });
    const h = planHealth(w.plan, w.plan.selectedIds);
    return finish(ctx, 'guion', reply(w.plan.status === 'active' ? `Con tu plan actual te quedan ${usd(h.cushionUsd)} por mes de margen. Contame cuánto sale y te digo si entra.` : 'Para saberlo bien primero armemos tu plan. ¿Arrancamos?', 'piensa'));
  }
  // Una pregunta no es un dato sobre la persona: no se guarda en la memoria.
  if (text.trim().endsWith('?')) {
    return finish(ctx, 'guion', reply('Buena pregunta. En el modo demo no tengo esa respuesta; con la IA prendida te respondo con los datos de tu cuenta.', 'piensa'));
  }
  saveFact(w, text);
  trace(ctx, { tool: 'memory_save', mcp: 'memory.save', mcpStatus: 'propuesta', label: 'Anoté lo que me contaste' });
  return finish(ctx, 'guion', reply('Anotado. Lo tengo en cuenta para tu plan y tus avisos.', 'contento'));
}

// ── 5. Eventos: cobros, precios, servicios ───────────────────────────────────

export async function handleEvent(input: World, event: BeliEvent): Promise<AgentResult> {
  switch (event.type) {
    case 'income':
      return onIncome(input, event.amountUsd, event.payer);
    case 'price_drop':
      return onPriceDrop(input, event.productId, event.newPriceUsd);
    case 'bill_increase':
      return onBillIncrease(input, event.billId, event.newAmountArs);
    case 'bill_due':
      return onBillDue(input, event.billId);
    case 'month_start':
      return onMonthStart(input);
    case 'subscriptions_due':
      return onSubscriptionsDue(input);
    case 'monotributo_due':
      return onMonotributoDue(input);
    case 'weekly_review':
      return onWeeklyReview(input);
    case 'shared_trip_start':
      return onSharedTripStart(input);
    case 'shared_trip_settle':
      return onSharedTripSettle(input);
  }
}

/** «Organizá Floripa con Lu y Cami»: la Beli de Anto negocia con las Belis de Lu y Cami y trae el acuerdo para firmar. */
function onSharedTripStart(input: World): AgentResult {
  const w = clone(input);
  const ctx = newCtx(w);
  const goal = proposeSharedTrip(w);
  ctx.cards.push({ type: 'shared_goal', goal });
  trace(ctx, { tool: 'pockets_shared', mcp: 'pockets.shared', mcpStatus: 'propuesta', label: 'Armé un pozo compartido en dólar digital' });
  trace(ctx, { tool: 'agents_negotiate', mcp: 'agents.negotiate', mcpStatus: 'propuesta', label: 'Negocié con la Beli de Lu (Brasil) y la de Cami (Colombia)' });
  const others = goal.members.filter((m) => m.id !== 'anto');
  const text =
    goal.status === 'proposed'
      ? `Hablé con la Beli de ${others.map((m) => `${m.name} (${m.country})`).join(' y la de ')}. Llegamos a un acuerdo: ${usd(goal.shareUsd)} cada una, con un pozo en dólar digital, y cada una paga lo suyo en su moneda. Vos ponés ${usd(goal.monthlyUsd.anto ?? 0)} por mes${goal.advance?.fromId === 'anto' ? ` y le adelantás ${usd(goal.advance.amountUsd)} a ${goal.members.find((m) => m.id === goal.advance!.toId)!.name}, que te los devuelve en 2 cuotas` : ''}. Nada se mueve hasta que firmen las tres.`
      : `Ya tenés un acuerdo con ${others.map((m) => m.name).join(' y ')} para ${goal.name}.`;
  return finish(ctx, 'guion', reply(text, 'contento'));
}

/** Volvieron del viaje: cada una pagó lo suyo desde el pozo y las Belis compensan entre países. */
function onSharedTripSettle(input: World): AgentResult {
  const w = clone(input);
  const ctx = newCtx(w);
  const goal = settleSharedTrip(w);
  ctx.cards.push({ type: 'shared_goal', goal });
  trace(ctx, { tool: 'agents_negotiate', mcp: 'agents.negotiate', mcpStatus: 'propuesta', label: 'Cerré las cuentas del viaje con las Belis de Lu y Cami' });
  const s = goal.settlement!;
  return finish(
    ctx,
    'guion',
    reply(
      `¡Bienvenida! Cerramos las cuentas de ${goal.name} entre Argentina, Brasil y Colombia: cada una pagó lo suyo en su moneda, al instante, desde el pozo. Mover esa plata entre países costó alrededor de ${usd(s.feeBeloUsd)} en belo, contra unos ${usd(s.feeTraditionalUsd)} con transferencias internacionales tradicionales (estimado).`,
      'festeja',
    ),
  );
}

/**
 * Resumen del domingo: Beli repasa la semana sola, actúa dentro de sus reglas (baja de suscripciones con tu OK,
 * colchón que sobra a una meta, deshacible) y deja el resumen en Notificaciones.
 */
function onWeeklyReview(input: World): Promise<AgentResult> {
  return withFallback(
    input,
    async (w) => {
      const ctx = newCtx(w);
      await runAgent({
        ctx,
        tools: ['week_summary', 'subscription_cancel', 'pocket_transfer', 'plan_get', 'beli_reply'],
        prompt: `${TASKS.weekly_review}\n\nHOY: ${w.today} (domingo)\nCOLCHÓN: ${w.pockets.find((p) => p.kind === 'cushion')?.id ?? 'colchon'}`,
      });
      noticeWeek(w, ctx);
      return finish(ctx, 'claude', reply('Te dejé el resumen de la semana.', 'tranqui'));
    },
    (w) => scriptedWeekly(w),
  );
}

/** Deja el resumen en Notificaciones, para leerlo aunque no se abra la charla. */
function noticeWeek(w: World, ctx: RunContext) {
  const s = weekSummary(w);
  addNotice(w, { tone: 'info', title: 'Tu resumen de la semana', body: `Entraron ${usd(s.inUsd)} y gastaste ${usd(s.spentUsd)} (solés gastar ${usd(s.usualSpentUsd)}). Hice ${s.beliDid.length} movimientos sola${s.pendingCount ? ` y ${s.pendingCount} esperan tu OK` : ''}.` });
  if (!ctx.cards.some((c) => c.type === 'weekly')) ctx.cards.unshift({ type: 'weekly', summary: s });
}

function scriptedWeekly(w: World): AgentResult {
  const ctx = newCtx(w);
  const s = weekSummary(w);
  trace(ctx, { tool: 'week_summary', mcp: 'agent.weekly', mcpStatus: 'propuesta', label: 'Repasé tu semana: lo que entró, lo que gastaste y lo que hice' });
  ctx.cards.push({ type: 'weekly', summary: s });
  const acted: string[] = [];
  for (const idea of s.ideas) {
    try {
      if (idea.id.startsWith('cancel:')) {
        const r = proposeOperation(w, { payload: { kind: 'cancel_subscription', subscriptionId: idea.id.slice(7) }, reason: idea.text });
        ctx.cards.push(...r.cards);
        trace(ctx, { tool: 'subscription_cancel', mcp: 'card.manage', mcpStatus: 'belo', label: `Te pedí aprobación: ${r.operation.title}` });
      } else if (idea.id.startsWith('boost:')) {
        const cushion = w.pockets.find((p) => p.kind === 'cushion')!;
        const r = proposeOperation(w, { payload: { kind: 'move_to_pocket', pocketId: idea.id.slice(6), amountUsd: idea.amountUsd!, fromPocketId: cushion.id }, reason: idea.text });
        ctx.cards.push(...r.cards);
        trace(ctx, { tool: 'pocket_transfer', mcp: 'account.pockets', mcpStatus: 'propuesta', label: r.operation.title });
        if (r.operation.status === 'executed') acted.push(`${r.operation.title.charAt(0).toLowerCase()}${r.operation.title.slice(1)} (lo podés deshacer)`);
      }
    } catch {
      // Si una idea ya no aplica, se saltea.
    }
  }
  const pending = w.operations.filter((o) => o.status === 'pending').length;
  const vs = s.spentUsd > s.usualSpentUsd * 1.15 ? `más que lo habitual (${usd(s.usualSpentUsd)})` : s.spentUsd < s.usualSpentUsd * 0.85 ? `menos que lo habitual (${usd(s.usualSpentUsd)})` : 'como siempre';
  const top = s.topCategories[0] ? ` Lo que más se llevó: ${s.topCategories[0].category} (${usd(s.topCategories[0].spentUsd)}).` : '';
  const goalBuy = s.goalPurchases.length ? ` Aparte, usaste tu meta: ${s.goalPurchases.map((g) => `${g.title} (${usd(g.amountUsd)})`).join(', ')}.` : '';
  const parts = [
    `Tu semana: entraron ${usd(s.inUsd)} y gastaste ${usd(s.spentUsd)} en el día a día, ${vs}.${top}${goalBuy}`,
    `Hice ${s.beliDid.length} movimientos sola${acted.length ? `; además, ${acted.join(' y ')}` : ''}.`,
    pending ? `${pending === 1 ? 'Una cosa espera' : `${pending} cosas esperan`} tu OK en Notificaciones.` : '',
    s.upcoming.length ? `Lo que viene: ${s.upcoming.slice(0, 2).join('; ')}.` : '',
  ].filter(Boolean);
  noticeWeek(w, ctx);
  // Lo que belo no ve (si usás una suscripción), se pregunta.
  const toAsk = subscriptionsToAsk(w);
  if (toAsk.length) parts.push('¿Seguís usando todas tus suscripciones?');
  return finish(ctx, 'guion', reply(parts.join(' '), 'tranqui', { quickReplies: toAsk.length ? [...toAsk.slice(0, 3).map((x) => `Ya no uso ${x.name}`), SUBS_ALL_USED] : [] }));
}

/**
 * Vence la cuota del monotributo: Beli la paga desde el apartado Impuestos (dentro de sus reglas)
 * y vigila el tope de la categoría: avisa si se acerca y propone recategorizarse en la próxima ventana.
 */
function onMonotributoDue(input: World): Promise<AgentResult> {
  return withFallback(
    input,
    async (w) => {
      const ctx = newCtx(w);
      const s = monotributoStatus(w);
      await runAgent({
        ctx,
        tools: ['monotributo_status', 'monotributo_pay', 'plan_get', 'exchange_fx', 'beli_reply'],
        prompt: `${TASKS.monotributo_due}\n\nHOY: ${w.today}\nVENCE: ${s?.nextDue ?? 'el 20'}`,
      });
      return finish(ctx, 'claude', reply('Revisé tu monotributo.', 'tranqui'));
    },
    (w) => scriptedMonotributo(w),
  );
}

function scriptedMonotributo(w: World): AgentResult {
  const ctx = newCtx(w);
  const s = monotributoStatus(w);
  if (!s) return finish(ctx, 'guion', reply('Para cuidarte el monotributo necesito saber tu categoría. ¿Sos monotributista? ¿En qué categoría estás?', 'piensa'));
  const cardAt = ctx.cards.push({ type: 'monotributo', status: s }) - 1;
  trace(ctx, { tool: 'monotributo_status', mcp: 'tax.monotributo', mcpStatus: 'propuesta', label: 'Revisé tu monotributo: lo facturado contra el tope' });
  let paid = '';
  if (!s.paidThisMonth) {
    try {
      const r = proposeOperation(w, { payload: { kind: 'pay_monotributo' }, reason: `Vence el ${Number(s.nextDue.slice(8, 10))} de ${monthNameEs(s.nextDue)} y ${s.taxesPocketUsd * w.fx.usdArsSell >= s.monthlyFeeArs ? 'la tenés separada en Impuestos' : 'te alcanza entre Impuestos y tus pesos'}.` });
      ctx.cards.push(...r.cards);
      trace(ctx, { tool: 'monotributo_pay', mcp: 'tax.pay', mcpStatus: 'propuesta', label: r.operation.status === 'executed' ? 'Pagué la cuota del monotributo' : 'Te pedí aprobación para pagar la cuota del monotributo' });
      paid = r.operation.status === 'executed' ? `Pagué la cuota de ${ars(s.monthlyFeeArs)} (categoría ${s.category}) desde tu apartado Impuestos. ` : `La cuota de ${ars(s.monthlyFeeArs)} espera tu OK: ${r.operation.rule} `;
    } catch (e) {
      paid = e instanceof EngineError ? `${e.message} ` : '';
    }
  }
  // La tarjeta se actualiza después del pago, para que diga «pagada este mes».
  ctx.cards[cardAt] = { type: 'monotributo', status: monotributoStatus(w) ?? s };
  const pct = `Según lo que cobraste en belo, en 12 meses facturaste unos ${ars(s.billedArs)} (estimado): el ${s.usedPct}% del tope de la ${s.category}.`;
  const warn =
    s.level === 'over'
      ? ` Ya pasaste el tope: en la recategorización de ${s.recategorization} te corresponde la ${s.suggestedCategory ?? 'siguiente'}${s.suggestedFeeArs ? ` (cuota de ${ars(s.suggestedFeeArs)})` : ''}.`
      : s.suggestedCategory
        ? ` A este ritmo pasás el tope ${s.monthsToCap !== null && s.monthsToCap < 1 ? 'este mes' : `en ${Math.round(s.monthsToCap ?? 1)} meses`}: en la recategorización de ${s.recategorization} te conviene pasar a la ${s.suggestedCategory} (cuota de ${ars(s.suggestedFeeArs ?? 0)}). La recategorización la hacés vos en ARCA; yo te aviso antes y separo la diferencia.`
        : s.level === 'watch'
          ? ' Estás cerca del tope: lo sigo de cerca y te aviso si hace falta recategorizarte.'
          : ' Vas bien: no te acercás al tope.';
  const check = ' Confirmalo en ARCA, sobre todo si cobrás por fuera de belo: ahí están tus facturas.';
  return finish(ctx, 'guion', reply(`${paid}${pct}${warn}${check}`, s.level === 'over' ? 'preocupado' : 'tranqui'));
}

async function onIncome(input: World, amountUsd: number, payer: string): Promise<AgentResult> {
  const prepared = clone(input);
  applyIncome(prepared, amountUsd, payer);
  if (prepared.plan.status !== 'active') {
    const ctx = newCtx(prepared);
    trace(ctx, { tool: 'account_activity', mcp: 'account.activity', mcpStatus: 'belo', label: `Vi que cobraste ${usd(amountUsd)} de ${payer}` });
    return finish(ctx, 'guion', reply(`Te entraron ${usd(amountUsd)} de ${payer.replace(/\.$/, '')}. Todavía no tenés un plan, así que no los toqué. ¿Armamos uno para que los reparta sola?`, 'piensa', { quickReplies: ['Armemos el plan'] }));
  }
  // Repartir un cobro son reglas, no IA: los montos salen exactos del plan y lo que supera el límite firmado
  // siempre espera el OK (la IA a veces achicaba un paso para no pasar el límite).
  return ((w: World) => {
      const ctx = newCtx(w);
      trace(ctx, { tool: 'plan_get', mcp: 'agent.mandate', mcpStatus: 'propuesta', label: 'Leí tu plan y tus reglas' });
      trace(ctx, { tool: 'plan_allocate_income', mcp: 'agent.mandate', mcpStatus: 'propuesta', label: `Calculé cómo repartir ${usd(amountUsd)} según tu plan` });
      for (const step of allocateIncome(w, amountUsd).steps) {
        const r =
          step.action === 'convert'
            ? proposeOperation(w, { payload: { kind: 'convert', from: 'USD', to: 'ARS', amount: step.amountUsd }, reason: `Sueldo de este mes: ${step.why}` })
            : proposeOperation(w, { payload: { kind: 'move_to_pocket', pocketId: step.pocketId!, amountUsd: step.amountUsd }, reason: step.why });
        ctx.cards.push(...r.cards);
        trace(ctx, step.action === 'convert'
          ? { tool: 'exchange_fx', mcp: 'exchange.fx', mcpStatus: 'belo', label: r.operation.status === 'executed' ? `Pasé ${usd(step.amountUsd)} de tu sueldo a pesos` : `Te pedí aprobación para pasar ${usd(step.amountUsd)} de tu sueldo a pesos` }
          : { tool: 'pocket_transfer', mcp: 'account.pockets', mcpStatus: 'propuesta', label: `Separé ${usd(step.amountUsd)} para ${step.label}` });
      }
      buyReachedGoals(w, ctx);
      return finish(ctx, 'guion', incomeReply(w, ctx, amountUsd, payer));
  })(prepared);
}

/** Si una meta se completó, busca el mejor precio y propone la compra (queda esperando aprobación si es grande). */
function buyReachedGoals(w: World, ctx: RunContext) {
  for (const card of [...ctx.cards]) {
    if (card.type !== 'goal_reached' || !card.pocket.productQuery) continue;
    const found = searchCatalog(w, card.pocket.productQuery);
    if (!found) continue;
    trace(ctx, { tool: 'commerce_search', mcp: 'commerce.search', mcpStatus: 'propuesta', label: `Busqué el mejor precio para ${card.pocket.name}` });
    ctx.cards.push(offersCard(found));
    const r = proposeOperation(w, { payload: { kind: 'card_purchase', offerId: found.best.id, pocketId: card.pocket.id }, reason: `Juntaste lo de tu meta y ${found.best.store} tiene el mejor precio: ${money(found.best.price)}.` });
    ctx.cards.push(...r.cards);
    trace(ctx, { tool: 'card_purchase', mcp: 'card.manage', mcpStatus: 'belo', label: `Te pedí aprobación para comprar en ${found.best.store}` });
  }
}

function incomeReply(w: World, ctx: RunContext, amountUsd: number, payer: string): BeliReply {
  const ops = ctx.cards.flatMap((c) => (c.type === 'operation' || c.type === 'approval' ? [c.operation] : []));
  const done = ops.filter((o) => o.status === 'executed');
  const pending = ops.filter((o) => o.status === 'pending');
  const goal = ctx.cards.find((c) => c.type === 'goal_reached');
  const parts = [`Llegaron ${usd(amountUsd)} de ${payer.replace(/\.$/, '')}. Hice ${done.length} movimientos sola, dentro de tus reglas.`];
  if (pending.length) parts.push(`${pending.length === 1 ? 'Una espera' : `${pending.length} esperan`} tu OK: ${pending.map((p) => p.title.charAt(0).toLowerCase() + p.title.slice(1)).join(' y ')}.`);
  if (goal && goal.type === 'goal_reached') parts.push(`¡Y juntaste lo de ${goal.pocket.name}!`);
  return reply(parts.join(' '), goal ? 'festeja' : 'contento', { quickReplies: pending.length ? ['Ver qué hiciste'] : [] });
}

async function onPriceDrop(input: World, productId: string, newPriceUsd: number): Promise<AgentResult> {
  const prepared = clone(input);
  const { product, best } = applyPriceDrop(prepared, productId, newPriceUsd);
  return withFallback(
    prepared,
    async (w) => {
      const ctx = newCtx(w);
      await runAgent({ ctx, tools: ['commerce_search', 'plan_get', 'account_balances', 'card_purchase', 'commerce_watch', 'beli_reply'], prompt: `${TASKS.price_drop}\n\nHOY: ${w.today}\nPRODUCTO: ${product.name} (id ${product.id}, buscalo como "${product.keywords[0]}"). Nuevo mejor precio: ${usd(newPriceUsd)} en ${best.store}.` });
      return finish(ctx, 'claude', reply(`Bajó ${product.name}: ahora ${money(best.price)} en ${best.store}.`, 'contento'));
    },
    (w) => {
      const ctx = newCtx(w);
      const found = searchCatalog(w, product.keywords[0])!;
      trace(ctx, { tool: 'commerce_search', mcp: 'commerce.search', mcpStatus: 'propuesta', label: `Vi que bajó ${product.name}` });
      ctx.cards.push(offersCard(found));
      const watch = w.watchlist.find((x) => x.productId === product.id);
      const pocket = watch?.pocketId ? pocketById(w, watch.pocketId) : undefined;
      if (watch && newPriceUsd <= watch.targetUsd) {
        const r = proposeOperation(w, { payload: { kind: 'card_purchase', offerId: best.id, pocketId: pocket?.id }, reason: `Llegó a tu precio objetivo de ${usd(watch.targetUsd)}.` });
        ctx.cards.push(...r.cards);
        trace(ctx, { tool: 'card_purchase', mcp: 'card.manage', mcpStatus: 'belo', label: r.operation.status === 'executed' ? `Compré en ${best.store}` : `Te pedí aprobación para comprar en ${best.store}` });
        return finish(ctx, 'guion', reply(r.operation.status === 'executed' ? `¡Llegó a tu precio! Compré ${product.name} en ${best.store} a ${money(best.price)}.` : `¡Llegó a tu precio objetivo! ${best.store} lo tiene a ${money(best.price)}. ¿Lo compro?`, 'festeja'));
      }
      return finish(ctx, 'guion', reply(`Bajó ${product.name}: ahora ${money(best.price)} en ${best.store}, el precio más bajo de los últimos 90 días.`, 'contento', { quickReplies: ['Comprala', 'Seguí esperando'] }));
    },
  );
}

async function onBillIncrease(input: World, billId: string, newAmountArs: number): Promise<AgentResult> {
  const prepared = clone(input);
  const { bill, card, deltaArs } = applyBillIncrease(prepared, billId, newAmountArs);
  return withFallback(
    prepared,
    async (w) => {
      const ctx = newCtx(w);
      ctx.cards.push(card);
      await runAgent({ ctx, tools: ['bills_list', 'plan_get', 'account_activity', 'exchange_fx', 'beli_reply'], prompt: `${TASKS.bill_increase}\n\nHOY: ${w.today}\nSERVICIO: ${bill.name} de ${bill.provider} pasó de ${ars(bill.previousAmount!)} a ${ars(bill.amount.amount)} por mes (+${ars(deltaArs)}).` });
      return finish(ctx, 'claude', reply(`Subió ${bill.name}: ${ars(deltaArs)} más por mes.`, 'preocupado'));
    },
    (w) => {
      const ctx = newCtx(w);
      ctx.cards.push(card);
      trace(ctx, { tool: 'bills_list', mcp: 'bills.list', mcpStatus: 'propuesta', label: `Vi que subió ${bill.name}` });
      trace(ctx, { tool: 'plan_get', mcp: 'agent.mandate', mcpStatus: 'propuesta', label: 'Revisé cómo impacta en tu plan' });
      const pct = card.type === 'bill_impact' ? card.deltaPctOfIncome : 0;
      const pctTxt = pct.toLocaleString('es-AR', { maximumFractionDigits: 1 });
      return finish(ctx, 'guion', reply(`${bill.provider} subió ${bill.name} ${ars(deltaArs)} por mes (${Math.round((deltaArs / bill.previousAmount!) * 100)}%). Es ${pctTxt}% de lo que cobrás en belo: tu plan sigue en pie, lo descuento del colchón.`, 'preocupado', { quickReplies: ['Buscar algo más barato', 'Está bien'] }));
    },
  );
}

function onBillDue(input: World, billId: string): AgentResult {
  const w = clone(input);
  const ctx = newCtx(w);
  const bill = w.bills.find((b) => b.id === billId);
  if (!bill) throw new EngineError('unknown_bill', 'No encontré ese servicio.');
  const r = proposeOperation(w, { payload: { kind: 'pay_bill', billId }, reason: `Vence hoy y lo tenés en débito con Beli.` });
  ctx.cards.push(...r.cards);
  trace(ctx, { tool: 'bills_pay', mcp: 'bills.pay', mcpStatus: 'propuesta', label: r.operation.status === 'executed' ? `Pagué ${bill.name}` : `Te pedí aprobación para pagar ${bill.name}` });
  return finish(ctx, 'guion', reply(r.operation.status === 'executed' ? `Pagué ${bill.name} (${ars(bill.amount.amount)}). ${r.operation.rule}` : `${bill.name} vence hoy (${ars(bill.amount.amount)}). ${r.operation.rule} ¿Lo pago?`, 'contento'));
}

/**
 * Llegan las suscripciones del mes: Beli las paga con la Beli Card (dentro de su presupuesto).
 * No sabe cuáles se usan (belo ve el cobro, no el uso): pregunta, y solo propone la baja de las que la persona dice que no usa.
 */
function onSubscriptionsDue(input: World): AgentResult {
  const w = clone(input);
  const ctx = newCtx(w);
  const card = beliCard(w);
  let paidUsd = 0;
  let paid = 0;
  const failed: string[] = [];
  for (const sub of w.subscriptions.filter((s) => s.active)) {
    try {
      if (sub.stillUsed === false) {
        // Si la baja ya espera su OK, no se vuelve a pedir.
        if (w.operations.some((o) => o.status === 'pending' && o.payload.kind === 'cancel_subscription' && o.payload.subscriptionId === sub.id)) continue;
        const r = proposeOperation(w, { payload: { kind: 'cancel_subscription', subscriptionId: sub.id }, reason: `Me dijiste que ya no la usás: son ${money(sub.amount)} por mes.` });
        ctx.cards.push(...r.cards);
        continue;
      }
      const r = proposeOperation(w, { payload: { kind: 'pay_subscription', subscriptionId: sub.id }, reason: 'Vence este mes y la pagás con la Beli Card.' });
      ctx.cards.push(...r.cards);
      if (r.operation.status === 'executed') {
        paid += 1;
        paidUsd += r.operation.amountUsd;
      }
    } catch (e) {
      failed.push(e instanceof EngineError ? e.message : sub.name);
    }
  }
  trace(ctx, { tool: 'subscriptions_list', mcp: 'card.manage', mcpStatus: 'belo', label: 'Revisé tus suscripciones' });
  trace(ctx, { tool: 'card_manage', mcp: 'card.manage', mcpStatus: 'belo', label: `Pagué ${paid} con la Beli Card` });
  const parts = [paid ? `Pagué ${paid} suscripciones con la Beli Card (${usd(round2(paidUsd))}). Le quedan ${usd(card?.balanceUsd ?? 0)}.` : 'No pude pagar las suscripciones con la Beli Card.'];
  const pending = ctx.cards.filter((c) => c.type === 'approval').length;
  if (pending) parts.push(`${pending === 1 ? 'Una baja espera' : `${pending} bajas esperan`} tu OK, como me pediste.`);
  if (failed.length) parts.push(failed[0]);
  // Lo que no se puede ver desde belo, se pregunta.
  const toAsk = subscriptionsToAsk(w);
  if (toAsk.length) parts.push('Veo los cobros, pero no sé cuáles usás: ¿hay alguna que ya no uses?');
  return finish(ctx, 'guion', reply(parts.join(' '), failed.length ? 'preocupado' : 'contento', { quickReplies: toAsk.length ? [...toAsk.slice(0, 3).map((s) => `Ya no uso ${s.name}`), SUBS_ALL_USED] : [] }));
}

const SUBS_ALL_USED = 'Las uso todas';

/** Suscripciones que todavía no se sabe si se usan, las más nuevas primero (son las que más se abandonan). */
function subscriptionsToAsk(w: World) {
  return w.subscriptions.filter((s) => s.active && s.stillUsed === undefined).sort((a, b) => b.since.localeCompare(a.since));
}

/** Respuestas a «¿hay alguna que ya no uses?»: se resuelven sin IA y la baja siempre espera el OK. */
function answerSubscriptionUse(input: World, text: string): AgentResult | null {
  const t = text.trim();
  const all = /^las uso todas$/i.test(t);
  const m = t.match(/^ya no uso (.+)$/i);
  if (!all && !m) return null;
  const w = clone(input);
  const ctx = newCtx(w);
  if (all) {
    for (const s of w.subscriptions.filter((x) => x.active && x.stillUsed === undefined)) s.stillUsed = true;
    trace(ctx, { tool: 'memory_save', mcp: 'memory.save', mcpStatus: 'propuesta', label: 'Anoté que usás todas tus suscripciones' });
    return finish(ctx, 'guion', reply('Anotado: las usás todas. No te las vuelvo a preguntar hasta que sume una nueva.', 'contento'));
  }
  const name = m![1].toLowerCase();
  const sub = w.subscriptions.find((s) => s.active && s.name.toLowerCase() === name);
  if (!sub) return null;
  sub.stillUsed = false;
  const r = proposeOperation(w, { payload: { kind: 'cancel_subscription', subscriptionId: sub.id }, reason: `Me dijiste que ya no la usás: son ${money(sub.amount)} por mes.` });
  ctx.cards.push(...r.cards);
  trace(ctx, { tool: 'subscription_cancel', mcp: 'card.manage', mcpStatus: 'belo', label: `Te pedí aprobación para dar de baja ${sub.name}` });
  const rest = subscriptionsToAsk(w);
  return finish(
    ctx,
    'guion',
    reply(`Listo: te dejé la baja de ${sub.name} lista para aprobar (${money(sub.amount)} por mes).${rest.length ? ' ¿Alguna más?' : ''}`, 'contento', { quickReplies: rest.length ? [...rest.slice(0, 3).map((s) => `Ya no uso ${s.name}`), SUBS_ALL_USED] : [] }),
  );
}

function onMonthStart(input: World): AgentResult {
  const w = clone(input);
  const ctx = newCtx(w);
  const [y, m] = w.today.split('-').map(Number);
  w.today = m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, '0')}-01`;
  for (const p of w.pockets) p.filledThisMonthUsd = 0;
  for (const b of w.bills) b.paidThisMonth = false;
  if (w.profile.monotributo) w.profile.monotributo.paidThisMonth = false;
  w.plan.salaryFilledThisMonthUsd = 0;
  w.mandate.usedThisMonthUsd = 0;
  w.mandate.cardSpentThisMonthUsd = 0;
  trace(ctx, { tool: 'plan_get', mcp: 'agent.mandate', mcpStatus: 'propuesta', label: 'Empecé el mes: reinicié tus límites' });
  // El 1° de cada mes, los aportes a metas compartidas que firmaste.
  const { operations: sharedOps, missed: sharedMissed } = runSharedContributions(w);
  const loanBack = collectLoanInstallments(w);
  for (const l of loanBack) trace(ctx, { tool: 'air_receive', mcp: 'belo.air', mcpStatus: 'propuesta', label: l });
  for (const op of sharedOps) {
    ctx.cards.push({ type: 'operation', operation: op });
    trace(ctx, { tool: 'pockets_shared', mcp: 'pockets.shared', mcpStatus: 'propuesta', label: op.title });
  }
  // El 1° de cada mes, las inversiones automáticas que aprobaste.
  const invested = runInvestRules(w);
  ctx.cards.push(...invested.cards);
  for (const op of invested.operations) trace(ctx, { tool: 'invest_recurring', mcp: 'invest.recurring', mcpStatus: 'propuesta', label: op.status === 'executed' ? op.title : `Te pedí aprobación para invertir en ${op.to}` });
  const done = invested.operations.filter((o) => o.status === 'executed');
  const investText = (done.length ? ` Hice tus inversiones automáticas: ${done.map((o) => o.title.replace(/^Compré /, '')).join(' y ')}.` : '') + (sharedOps.length ? ` Aporté ${sharedOps.map((o) => usd(o.amountUsd)).join(' y ')} al pozo de Floripa, como acordamos con Lu y Cami.` : '') + sharedMissed.map((m) => ` ${m}`).join('') + loanBack.map((m) => ` ${m}`).join('');
  return finish(ctx, 'guion', reply(`Arrancó un mes nuevo. Reinicié tus límites y voy separando a medida que cobres.${investText}`, done.length || sharedOps.length || loanBack.length ? 'contento' : 'tranqui'));
}

// ── 6. Decisiones de la persona (sin IA: rápidas y predecibles) ──────────────

export function decide(input: World, d: Decision): AgentResult {
  const w = clone(input);
  const ctx = newCtx(w);
  switch (d.type) {
    case 'approve': {
      const { operation, cards } = approve(w, d.operationId);
      ctx.cards.push(...cards);
      trace(ctx, { tool: 'transaction_approve', mcp: 'transaction.approve', mcpStatus: 'belo', label: 'Aprobaste con Face ID' });
      const done = cards.find((c) => c.type === 'goal_done');
      if (done && done.type === 'goal_done') {
        return finish(ctx, 'guion', reply(`¡Listo! ${operation.title}. Cumpliste tu meta ${done.pocket.name}. ¿Qué querés lograr ahora?`, 'festeja', {
          question: { id: 'q_new_goal', text: '¿Tenés otra meta en mente? Contámela con tus palabras.', options: ['Por ahora no', 'Ahorrar, sin algo puntual'], allowFreeText: true },
          quickReplies: ['Cargar una meta nueva', 'Más tarde'],
        }));
      }
      if (operation.payload.kind === 'invest_setup') {
        return finish(ctx, 'guion', reply(`¡Listo! Activé tu inversión automática e hice la primera compra: ${usd(operation.amountUsd)} de ${operation.to}. Desde ahora compro sola el 1° de cada mes, dentro de tus límites. ¿Querés que salga de la Beli Card? Le sumo ${usd(operation.amountUsd)} a su carga de cada mes y la invierto desde ahí, sin tocar tu cuenta.`, 'festeja', { quickReplies: [INVEST_CARD_YES, INVEST_CARD_NO] }));
      }
      const text = operation.type === 'convert' && operation.received ? `Listo, ${operation.title.charAt(0).toLowerCase() + operation.title.slice(1)}: te entraron ${money(operation.received)} en pesos.` : `Listo: ${operation.title.charAt(0).toLowerCase() + operation.title.slice(1)}.`;
      return finish(ctx, 'guion', reply(text, 'contento'));
    }
    case 'reject': {
      const op = reject(w, d.operationId);
      trace(ctx, { tool: 'transaction_approve', mcp: 'transaction.approve', mcpStatus: 'belo', label: 'Rechazaste la operación' });
      return finish(ctx, 'guion', reply(`Listo, no lo hago. ${op.type === 'convert' ? 'La plata queda en dólares.' : 'Queda todo como estaba.'}`, 'tranqui'));
    }
    case 'undo': {
      const op = undo(w, d.operationId);
      trace(ctx, { tool: 'transaction_undo', mcp: 'transaction.approve', mcpStatus: 'belo', label: 'Deshiciste la operación' });
      return finish(ctx, 'guion', reply(`Deshecho: ${op.title.charAt(0).toLowerCase() + op.title.slice(1)}. La plata volvió a donde estaba.`, 'tranqui'));
    }
    case 'activate_plan': {
      const { monthlyUsd } = activatePlan(w, d.selectedIds);
      trace(ctx, { tool: 'agent_mandate', mcp: 'agent.mandate', mcpStatus: 'propuesta', label: 'Firmaste mis reglas con Face ID' });
      return finish(ctx, 'guion', reply(`¡Plan activo! Cada vez que cobres separo ${usd(monthlyUsd)} por mes para tu base y tus metas, y te pago ${inPesos(w, w.plan.salaryUsd)} de sueldo. Todo lo que haga te lo cuento.`, 'festeja'));
    }
    case 'set_mandate': {
      const m = d.mandate;
      const ok = (n: unknown, min: number, max: number) => n === undefined || (typeof n === 'number' && n >= min && n <= max);
      if (!ok(m.perOperationLimitUsd, 0, 10000) || !ok(m.monthlyLimitUsd, 0, 50000) || !ok(m.cardBudgetUsd, 0, 10000)) throw new EngineError('invalid_mandate', 'Los límites tienen que ser números razonables.');
      if (m.perOperationLimitUsd !== undefined) w.mandate.perOperationLimitUsd = m.perOperationLimitUsd;
      if (m.monthlyLimitUsd !== undefined) w.mandate.monthlyLimitUsd = m.monthlyLimitUsd;
      if (m.cardBudgetUsd !== undefined) w.mandate.cardBudgetUsd = m.cardBudgetUsd;
      if (m.permissions) {
        for (const [k, v] of Object.entries(m.permissions)) if (k in w.mandate.permissions && ['auto', 'ask', 'off'].includes(v as string)) w.mandate.permissions[k as keyof typeof w.mandate.permissions] = v;
        w.mandate.permissions.transfer_to_person = w.mandate.permissions.transfer_to_person === 'off' ? 'off' : 'ask';
      }
      trace(ctx, { tool: 'agent_mandate', mcp: 'agent.mandate', mcpStatus: 'propuesta', label: 'Cambiaste mis reglas' });
      return finish(ctx, 'guion', reply(`Listo, actualicé mis reglas: hasta ${usd(w.mandate.perOperationLimitUsd)} por operación y ${usd(w.mandate.monthlyLimitUsd)} por mes.`, 'tranqui'));
    }
    case 'add_goal': {
      const p = addGoal(w, d);
      trace(ctx, { tool: 'agent_mandate', mcp: 'agent.mandate', mcpStatus: 'propuesta', label: `Sumé la meta ${p.name}` });
      const found = d.productQuery || p.name ? searchCatalog(w, d.productQuery ?? p.name) : null;
      if (found) {
        ctx.cards.push(offersCard(found));
        trace(ctx, { tool: 'commerce_search', mcp: 'commerce.search', mcpStatus: 'propuesta', label: `Busqué precios de ${found.product.name}` });
        p.productQuery = found.product.keywords[0];
      }
      const months = Math.ceil(p.targetUsd! / Math.max(1, p.monthlyUsd));
      const when = p.dueDate ? `hasta ${monthNameEs(p.dueDate)} de ${p.dueDate.slice(0, 4)}` : `de a poco: en unos ${months} ${months === 1 ? 'mes' : 'meses'} la juntás`;
      return finish(ctx, 'guion', reply(`Anotada: ${p.name}, ${usd(p.targetUsd!)}. Cada vez que cobres separo ${usd(p.monthlyUsd)} por mes, ${when}${found ? `. Y quedo atenta al precio: hoy lo más barato es ${found.best.store}` : ''}.`, 'contento'));
    }
    case 'forget_fact': {
      w.profile.facts = w.profile.facts.filter((f) => f.id !== d.factId);
      return finish(ctx, 'guion', reply('Listo, me olvidé de eso.', 'tranqui'));
    }
    case 'set_color':
      return onboard(w, d.color);
    case 'buy_offer': {
      // La persona pidió comprar: igual pasa por el motor de reglas (puede quedar esperando su Face ID).
      const offer = w.catalog.flatMap((p) => p.offers).find((o) => o.id === d.offerId);
      if (!offer) throw new EngineError('unknown_offer', 'No encontré esa oferta.');
      const r = proposeOperation(w, { payload: { kind: 'card_purchase', offerId: d.offerId, pocketId: d.pocketId }, reason: `Me pediste comprarlo en ${offer.store}.` });
      ctx.cards.push(...r.cards);
      trace(ctx, { tool: 'card_purchase', mcp: 'card.manage', mcpStatus: 'belo', label: r.operation.status === 'executed' ? `Compré en ${offer.store}` : `Te pedí aprobación para comprar en ${offer.store}` });
      if (r.operation.status === 'executed') return finish(ctx, 'guion', reply(`Listo: ${r.operation.title.charAt(0).toLowerCase() + r.operation.title.slice(1)}. ${r.operation.rule}`, 'contento'));
      if (r.operation.status === 'blocked') return finish(ctx, 'guion', reply(r.operation.rule, 'tranqui'));
      return finish(ctx, 'guion', reply(`${r.operation.rule} Confirmala con Face ID y la hago.`, 'piensa'));
    }
    case 'pay_bill': {
      const { operation } = userPayBill(w, d.billId);
      trace(ctx, { tool: 'bills_pay', mcp: 'bills.pay', mcpStatus: 'propuesta', label: operation.title });
      return finish(ctx, 'guion', reply(`Listo: ${operation.title.charAt(0).toLowerCase() + operation.title.slice(1)} (${money(operation.amount)}).`, 'contento'));
    }
    case 'shared_approve': {
      const { goal, cards } = approveSharedTrip(w, d.goalId);
      ctx.cards.push({ type: 'shared_goal', goal }, ...cards);
      trace(ctx, { tool: 'transaction_approve', mcp: 'transaction.approve', mcpStatus: 'belo', label: 'Firmaste el acuerdo con Face ID' });
      trace(ctx, { tool: 'agents_negotiate', mcp: 'agents.negotiate', mcpStatus: 'propuesta', label: 'Lu y Cami firmaron en sus apps' });
      return finish(ctx, 'guion', reply(`¡Firmado por las tres! ${sharedSignText(goal)}Desde el 1° del mes que viene aporto sola ${usd(goal.monthlyUsd.anto ?? 0)} por mes hasta el viaje. El pozo tiene ${usd(goal.potUsd)}.`, 'festeja'));
    }
    case 'shared_reject': {
      rejectSharedTrip(w, d.goalId);
      return finish(ctx, 'guion', reply('Listo, no firmé nada. Si querés, le pido a las otras Belis que propongan de nuevo.', 'tranqui'));
    }
    case 'air_loan': {
      const { loan, cards } = lendByAir(w, d);
      ctx.cards.push(...cards);
      trace(ctx, { tool: 'transaction_approve', mcp: 'transaction.approve', mcpStatus: 'belo', label: 'Aprobaste el préstamo con Face ID' });
      trace(ctx, { tool: 'agents_negotiate', mcp: 'agents.negotiate', mcpStatus: 'propuesta', label: `La Beli de ${loan.name} agendó las cuotas` });
      return finish(ctx, 'guion', reply(`Listo, le prestaste ${loan.currency === 'USD' ? usd(loan.amount) : `$ ${loan.amount.toLocaleString('es-AR')}`} a ${loan.name}. Su Beli te devuelve ${loan.installments.length === 1 ? 'el pago' : `las ${loan.installments.length} cuotas`} sola, el 1° de cada mes.`, 'contento'));
    }
    case 'invest_pause': {
      const rule = w.investRules.find((r) => r.id === d.ruleId);
      if (!rule) throw new EngineError('unknown_rule', 'No encontré esa inversión automática.');
      rule.status = d.paused ? 'paused' : 'active';
      trace(ctx, { tool: 'invest_recurring', mcp: 'invest.recurring', mcpStatus: 'propuesta', label: d.paused ? `Pausaste tu inversión en ${rule.assetName}` : `Reactivaste tu inversión en ${rule.assetName}` });
      return finish(ctx, 'guion', reply(d.paused ? `Listo, pausé tu inversión automática en ${rule.assetName}. Lo que ya compraste sigue siendo tuyo.` : `Listo, tu inversión de ${usd(rule.amountUsd)} por mes en ${rule.assetName} vuelve a estar activa.`, 'tranqui'));
    }
    case 'card_freeze': {
      const card = setCardFrozen(w, d.frozen);
      trace(ctx, { tool: 'card_manage', mcp: 'card.manage', mcpStatus: 'belo', label: d.frozen ? 'Congelaste la Beli Card' : 'Descongelaste la Beli Card' });
      return finish(ctx, 'guion', reply(d.frozen ? `Listo, congelé la Beli Card. Mientras esté así no pago nada con ella (tiene ${usd(card.balanceUsd)}).` : 'Listo, la Beli Card vuelve a funcionar.', 'tranqui'));
    }
    case 'card_top_up': {
      const card = topUpCard(w, d.amountUsd);
      trace(ctx, { tool: 'pocket_transfer', mcp: 'account.pockets', mcpStatus: 'propuesta', label: `Le cargaste ${usd(d.amountUsd)} a la Beli Card` });
      return finish(ctx, 'guion', reply(`Listo: la Beli Card tiene ${usd(card.balanceUsd)}. Mientras no la uso, rinde.`, 'contento'));
    }
    case 'air_receive': {
      if (!['ARS', 'USD'].includes(d.currency)) throw new EngineError('invalid_amount', 'Moneda inválida.');
      const r = airReceive(w, d.currency, d.amount, d.from);
      trace(ctx, { tool: 'air_receive', mcp: 'belo.air', mcpStatus: 'propuesta', label: `Recibiste ${money(r)} de ${d.from} por Belo Air` });
      return finish(ctx, 'guion', reply(`Te llegaron ${money(r)} de ${d.from} por Belo Air.`, 'contento'));
    }
    case 'send': {
      if (!['ARS', 'USD'].includes(d.currency)) throw new EngineError('invalid_send', 'Moneda inválida.');
      const { operation, cards } = userSend(w, d);
      ctx.cards.push(...cards);
      trace(ctx, { tool: 'transaction_approve', mcp: 'transaction.approve', mcpStatus: 'belo', label: 'Confirmaste el envío con Face ID' });
      return finish(ctx, 'guion', reply(`Listo: ${operation.title.charAt(0).toLowerCase() + operation.title.slice(1)}.`, 'contento'));
    }
    case 'convert': {
      if (!(d.amount > 0) || d.from === d.to || !['ARS', 'USD'].includes(d.from) || !['ARS', 'USD'].includes(d.to)) throw new EngineError('invalid_amount', 'Conversión inválida.');
      const { operation, cards } = userConvert(w, d.from, d.to, d.amount);
      ctx.cards.push(...cards);
      trace(ctx, { tool: 'exchange_fx', mcp: 'exchange.fx', mcpStatus: 'belo', label: operation.title });
      return finish(ctx, 'guion', reply(`Listo: cambiaste ${money(operation.amount)} y recibiste ${money(operation.received!)}.`, 'contento'));
    }
    case 'watch_product': {
      const item = watchProduct(w, d.productId, d.targetUsd, d.pocketId);
      trace(ctx, { tool: 'commerce_watch', mcp: 'commerce.search', mcpStatus: 'propuesta', label: `Quedé atenta al precio de ${item.name}` });
      return finish(ctx, 'guion', reply(`Quedo atenta. Si ${item.name} baja a ${usd(item.targetUsd)} o menos, te aviso al toque.`, 'contento'));
    }
  }
}
