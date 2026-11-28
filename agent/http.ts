/**
 * Utilidades HTTP compartidas por las funciones de /api (formato Web: Request → Response).
 */
import { EngineError } from './engine';
import { applyDataSource } from './data-source';
import { APY_BELO, seedWorld } from './seed';
import type { World } from './types';

/** Alcanza para una foto de ticket comprimida (Vercel corta en 4,5 MB). */
const MAX_BODY = 4_000_000;

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, X-Beli-Demo-Token',
};

export function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...CORS } });
}

export const preflight = () => new Response(null, { status: 204, headers: CORS });

export class HttpError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

/** Si BELI_DEMO_TOKEN está configurado, solo responde a quien lo mande (protege la clave de la API de Claude). */
export function checkToken(req: Request) {
  const expected = process.env.BELI_DEMO_TOKEN;
  if (expected && req.headers.get('x-beli-demo-token') !== expected) throw new HttpError(401, 'unauthorized', 'Falta el token de la demo.');
}

export async function readBody<T extends object>(req: Request): Promise<T & { world: World }> {
  checkToken(req);
  const raw = await req.text();
  if (raw.length > MAX_BODY) throw new HttpError(413, 'too_large', 'El pedido es demasiado grande.');
  let body: Record<string, unknown>;
  try {
    body = raw ? JSON.parse(raw) : {};
  } catch {
    throw new HttpError(400, 'invalid_json', 'El cuerpo no es JSON válido.');
  }
  const world = body.world === undefined ? seedWorld() : body.world;
  if (!isWorld(world)) throw new HttpError(400, 'invalid_world', 'El estado de la cuenta no es válido. Reiniciá la demo.');
  migrate(world);
  // El interruptor: con BELI_DATA_SOURCE=belo, la cuenta se lee del MCP real de belo antes de cada pedido.
  await applyDataSource(world);
  return { ...(body as T), world };
}

/** Cuentas guardadas antes de que existiera la Beli Card: se la agregamos. */
function migrate(w: World) {
  if (!w.pockets.some((p) => p.kind === 'card')) {
    w.pockets.unshift({ id: 'beli_card', kind: 'card', category: 'card', name: 'Beli Card', balanceUsd: 65, monthlyUsd: 0, filledThisMonthUsd: 0, status: 'active', frozen: false });
  }
  // Mundos guardados antes de las inversiones automáticas.
  w.investRules ??= [];
  w.holdings ??= {};
  w.sharedGoals ??= [];
  w.loans ??= [];
  w.mandate.permissions.invest ??= 'ask';
  // El rendimiento es dato de mercado: siempre el de belo hoy, aunque la cuenta guardada tenga otro.
  if (w.fx) w.fx.apyEstimated = { ...APY_BELO };
  // Mundos guardados antes de dejar de asumir el uso de las suscripciones.
  for (const sub of w.subscriptions) sub.since ??= '2026-01-01';
  // Lo que la persona escribe va a las instrucciones de la IA: con tope, para que nadie infle el costo.
  if (w.profile) {
    w.profile.name = String(w.profile.name ?? '').slice(0, 24);
    w.profile.handle = String(w.profile.handle ?? '').slice(0, 32);
    if (Array.isArray(w.profile.facts)) w.profile.facts = w.profile.facts.slice(-30).map((f) => ({ ...f, text: String(f.text ?? '').slice(0, 300) }));
  }
}

function isWorld(w: unknown): w is World {
  if (!w || typeof w !== 'object') return false;
  const x = w as Record<string, unknown>;
  return x.version === 1 && typeof x.today === 'string' && Array.isArray(x.movements) && Array.isArray(x.pockets) && Array.isArray(x.operations) && typeof x.balances === 'object' && typeof x.mandate === 'object';
}

/** Envuelve un handler: errores conocidos → respuesta clara; el resto → 500 sin detalles internos. */
export function handler(fn: (req: Request) => Promise<Response> | Response) {
  return async (req: Request) => {
    if (req.method === 'OPTIONS') return preflight();
    try {
      return await fn(req);
    } catch (e) {
      if (e instanceof HttpError) return json({ error: { code: e.code, message: e.message } }, e.status);
      if (e instanceof EngineError) return json({ error: { code: e.code, message: e.message } }, 422);
      console.error('[beli] error inesperado', e);
      return json({ error: { code: 'internal', message: 'Algo salió mal. Probá de nuevo.' } }, 500);
    }
  };
}

export function requireMethod(req: Request, method: 'GET' | 'POST') {
  if (req.method !== method) throw new HttpError(405, 'method_not_allowed', `Usá ${method}.`);
}
