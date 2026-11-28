/**
 * POST /api/beli/air { world, instruction, image?, sampleTicket? } → lo que Beli entendió de un pedido por Belo Air:
 * dividir (ticket o monto), vaquita o préstamo, listo para revisar. No cambia la cuenta: la plata se mueve
 * cuando cada una aprueba (air_receive por lo que llega; la decisión air_loan para prestar).
 */
import { planAir, understandAir } from '../../agent/air';
import { handler, HttpError, json, readBody, requireMethod } from '../../agent/http';

const MEDIA = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

const run = handler(async (req) => {
  requireMethod(req, 'POST');
  const { world, instruction, image, sampleTicket, mode } = await readBody<{ instruction?: string; image?: { data?: string; mediaType?: string }; sampleTicket?: boolean; mode?: string }>(req);
  if (typeof instruction !== 'string') throw new HttpError(400, 'invalid_instruction', 'Falta el pedido.');
  if (image && (typeof image.data !== 'string' || !MEDIA.includes(image.mediaType ?? ''))) throw new HttpError(400, 'invalid_image', 'La foto tiene que ser JPG, PNG, WebP o GIF.');
  const opts = { instruction, image: image ? { data: image.data!, mediaType: image.mediaType! } : undefined, sampleTicket: sampleTicket === true };
  // mode "intent": Belo Air de verdad, sin personas inventadas (las elige quien pide).
  if (mode === 'intent') return json({ intent: await understandAir(world, opts) });
  const plan = await planAir(world, { instruction, image: image ? { data: image.data!, mediaType: image.mediaType! } : undefined, sampleTicket: sampleTicket === true });
  return json({ plan });
});

export const POST = run;
export const OPTIONS = run;
