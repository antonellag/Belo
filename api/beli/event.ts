/**
 * POST /api/beli/event { world, event } → lo que hace Beli cuando pasa algo en la cuenta.
 * Eventos: income (cobro), price_drop (bajó un precio), bill_increase (subió un servicio), bill_due, month_start,
 * subscriptions_due (llegan las suscripciones), monotributo_due (vence la cuota del monotributo) y
 * weekly_review (el resumen del domingo), shared_trip_start y shared_trip_settle (meta compartida entre países).
 * En la demo los dispara la app; con el MCP real llegarían como alertas proactivas.
 */
import { handleEvent } from '../../agent/flows';
import { handler, HttpError, json, readBody, requireMethod } from '../../agent/http';
import type { BeliEvent } from '../../agent/types';

const TYPES = ['income', 'price_drop', 'bill_increase', 'bill_due', 'month_start', 'subscriptions_due', 'monotributo_due', 'weekly_review', 'shared_trip_start', 'shared_trip_settle'];

const run = handler(async (req) => {
  requireMethod(req, 'POST');
  const { world, event } = await readBody<{ event?: BeliEvent }>(req);
  if (!event || !TYPES.includes(event.type)) throw new HttpError(400, 'invalid_event', `event.type tiene que ser uno de: ${TYPES.join(', ')}.`);
  return json(await handleEvent(world, event));
});

export const POST = run;
export const OPTIONS = run;
