/**
 * POST /api/beli/ticket { world, instruction, image? } → la propuesta para dividir un ticket por Belo Air.
 * image: { data (base64), mediaType }. Sin foto, usa el ticket de ejemplo. No cambia la cuenta:
 * la plata llega cuando cada una aprueba su parte (en la demo, la app manda air_receive por cada una).
 */
import { handler, HttpError, json, readBody, requireMethod } from '../../agent/http';
import { splitTicket } from '../../agent/ticket';

const MEDIA = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

const run = handler(async (req) => {
  requireMethod(req, 'POST');
  const { world, instruction, image } = await readBody<{ instruction?: string; image?: { data?: string; mediaType?: string } }>(req);
  if (typeof instruction !== 'string') throw new HttpError(400, 'invalid_instruction', 'Falta la indicación.');
  if (image && (typeof image.data !== 'string' || !MEDIA.includes(image.mediaType ?? ''))) throw new HttpError(400, 'invalid_image', 'La foto tiene que ser JPG, PNG, WebP o GIF.');
  const split = await splitTicket(world, { instruction, image: image ? { data: image.data!, mediaType: image.mediaType! } : undefined });
  return json({ split });
});

export const POST = run;
export const OPTIONS = run;
