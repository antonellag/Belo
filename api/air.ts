/**
 * POST /api/air { action, me, ... } → Belo Air entre cuentas de verdad (ver agent/air-relay.ts).
 *  - register: la cuenta queda registrada para que la encuentren por belotag.
 *  - lookup { tag }: si ese belotag usa Beli.
 *  - nearby { lat?, lng?, acc? }: deja tu ubicación (y tu conexión) por 60 s y devuelve quién está cerca.
 *  - leave: dejás de aparecer cerca.
 *  - send { to, kind, currency, amount, purpose, installments, via }: le manda un pedido a otra cuenta.
 *  - update { id, step }: aprobar, rechazar, avisar que pagaste o que te llegó.
 *  - sync: lo que te pidieron y lo que pediste.
 * GET /api/air → estado (qué almacenamiento usa), para revisar el deploy.
 */
import { AirError, cleanPerson, leave, lookup, nearby, register, send, storeKind, sync, update } from '../agent/air-relay';
import { checkToken, handler, HttpError, json } from '../agent/http';

/** La IP pública con la que sale el celular (en Vercel, la primera de x-forwarded-for). */
const clientIp = (req: Request) => (req.headers.get('x-forwarded-for') ?? req.headers.get('x-real-ip') ?? '').split(',')[0].trim();

const run = handler(async (req) => {
  if (req.method === 'GET') return json({ ok: true, store: storeKind() });
  if (req.method !== 'POST') throw new HttpError(405, 'method_not_allowed', 'Usá POST.');
  checkToken(req);
  const raw = await req.text();
  if (raw.length > 20_000) throw new HttpError(413, 'too_large', 'El pedido es demasiado grande.');
  let body: Record<string, unknown>;
  try {
    body = raw ? JSON.parse(raw) : {};
  } catch {
    throw new HttpError(400, 'invalid_json', 'El cuerpo no es JSON válido.');
  }
  try {
    const me = cleanPerson(body.me);
    switch (body.action) {
      case 'register':
        await register(me);
        return json({ ok: true });
      case 'lookup':
        return json({ person: await lookup(String(body.tag ?? '')) });
      case 'nearby':
        return json({ people: await nearby(me, { lat: body.lat == null ? undefined : Number(body.lat), lng: body.lng == null ? undefined : Number(body.lng), acc: Number(body.acc), ip: clientIp(req) }) });
      case 'leave':
        await leave(me);
        return json({ ok: true });
      case 'send':
        return json({ request: await send(me, body as Parameters<typeof send>[1]) });
      case 'update':
        return json({ request: await update(me, String(body.id ?? ''), body.step) });
      case 'sync':
        return json(await sync(me));
      default:
        throw new HttpError(400, 'invalid_action', 'Acción desconocida.');
    }
  } catch (e) {
    if (e instanceof AirError) throw new HttpError(e.code === 'not_found' ? 404 : 422, e.code, e.message);
    throw e;
  }
});

export const GET = run;
export const POST = run;
export const OPTIONS = run;
