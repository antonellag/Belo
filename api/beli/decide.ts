/**
 * POST /api/beli/decide { world, decision } → decisiones de la persona. Sin IA: rápidas y predecibles.
 * approve (transaction.approve), reject, undo, activate_plan, set_mandate, add_goal, forget_fact, set_color,
 * buy_offer (la persona toca "Comprar" en una oferta), watch_product ("Avisame si baja").
 */
import { decide } from '../../agent/flows';
import { handler, HttpError, json, readBody, requireMethod } from '../../agent/http';
import type { Decision } from '../../agent/types';

const TYPES = ['approve', 'reject', 'undo', 'activate_plan', 'set_mandate', 'add_goal', 'forget_fact', 'set_color', 'buy_offer', 'watch_product', 'convert', 'send', 'air_receive', 'card_freeze', 'card_top_up', 'pay_bill', 'invest_pause', 'shared_approve', 'shared_reject', 'air_loan'];

const run = handler(async (req) => {
  requireMethod(req, 'POST');
  const { world, decision } = await readBody<{ decision?: Decision }>(req);
  if (!decision || !TYPES.includes(decision.type)) throw new HttpError(400, 'invalid_decision', `decision.type tiene que ser uno de: ${TYPES.join(', ')}.`);
  return json(decide(world, decision));
});

export const POST = run;
export const OPTIONS = run;
