/**
 * Belo Air de verdad: lo que comparten las cuentas entre sí.
 *  - Quién usa Beli (para encontrar a alguien por su belotag).
 *  - Quién está cerca: cada celular manda su ubicación aproximada y se junta con los que están a pocos
 *    metros en los mismos segundos (como Mercado Pago con los comercios cercanos). La ubicación vence sola.
 *  - Los pedidos entre cuentas (cobrar, prestar, pagar): quién paga, quién cobra y en qué estado está.
 *
 * La plata no se mueve acá: cada celular la mueve en su cuenta cuando corresponde (el que paga, al aprobar;
 * el que cobra, cuando ve que ya le pagaron). Sin KV_REDIS_URL (en local) se guarda en memoria.
 */
import { createClient } from 'redis';

export type AirPerson = { tag: string; name: string };
export type AirKind = 'charge' | 'loan' | 'pay';
/** pending → (approved, si quien aprueba es quien cobra) → paid → done. O rejected. */
export type AirStatus = 'pending' | 'approved' | 'paid' | 'done' | 'rejected';
export type AirRequest = {
  id: string;
  kind: AirKind;
  from: AirPerson;
  to: AirPerson;
  /** Quién pone la plata y quién la recibe (en un cobro paga «to»; en un préstamo o un pago paga «from»). */
  payer: string;
  payee: string;
  currency: 'ARS' | 'USD';
  amount: number;
  purpose: string;
  installments?: number;
  via: 'air' | 'belotag';
  status: AirStatus;
  createdAt: number;
  updatedAt: number;
};
export type NearbyPerson = AirPerson & { meters: number };

const DAY = 86_400;
const HERE_TTL = 60;

// ── Almacenamiento: Redis en Vercel, memoria en local ─────────────────────────

interface Store {
  get(key: string): Promise<string | null>;
  mget(keys: string[]): Promise<(string | null)[]>;
  set(key: string, value: string, ttl: number): Promise<void>;
  sadd(key: string, member: string, ttl: number): Promise<void>;
  srem(key: string, member: string): Promise<void>;
  smembers(key: string): Promise<string[]>;
}

function memoryStore(): Store {
  const kv = new Map<string, { v: string; exp: number }>();
  const sets = new Map<string, { v: Set<string>; exp: number }>();
  const alive = <T extends { exp: number }>(e: T | undefined) => (e && e.exp > Date.now() ? e : undefined);
  return {
    async get(k) {
      return alive(kv.get(k))?.v ?? null;
    },
    async mget(ks) {
      return ks.map((k) => alive(kv.get(k))?.v ?? null);
    },
    async set(k, v, ttl) {
      kv.set(k, { v, exp: Date.now() + ttl * 1000 });
    },
    async sadd(k, m, ttl) {
      const s = alive(sets.get(k)) ?? { v: new Set<string>(), exp: 0 };
      s.v.add(m);
      s.exp = Date.now() + ttl * 1000;
      sets.set(k, s);
    },
    async srem(k, m) {
      sets.get(k)?.v.delete(m);
    },
    async smembers(k) {
      return [...(alive(sets.get(k))?.v ?? [])];
    },
  };
}

function redisStore(url: string): Store {
  const client = createClient({ url, socket: { connectTimeout: 5000 } });
  client.on('error', (e) => console.error('[air] redis', e.message));
  let ready: Promise<unknown> | null = null;
  const c = async () => {
    ready ??= client.connect();
    await ready;
    return client;
  };
  return {
    async get(k) {
      return (await c()).get(k);
    },
    async mget(ks) {
      return ks.length ? (await c()).mGet(ks) : [];
    },
    async set(k, v, ttl) {
      await (await c()).set(k, v, { EX: ttl });
    },
    async sadd(k, m, ttl) {
      const r = await c();
      await r.sAdd(k, m);
      await r.expire(k, ttl);
    },
    async srem(k, m) {
      await (await c()).sRem(k, m);
    },
    async smembers(k) {
      return (await c()).sMembers(k);
    },
  };
}

const g = globalThis as unknown as { __airStore?: Store };
function store(): Store {
  g.__airStore ??= process.env.KV_REDIS_URL || process.env.REDIS_URL ? redisStore((process.env.KV_REDIS_URL || process.env.REDIS_URL)!) : memoryStore();
  return g.__airStore;
}
export const storeKind = () => (process.env.KV_REDIS_URL || process.env.REDIS_URL ? 'redis' : 'memoria');

// ── Reglas ────────────────────────────────────────────────────────────────────

export class AirError extends Error {
  constructor(
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

/** belotag normalizado: minúsculas, sin $ ni @ ni espacios. */
export function cleanTag(tag: unknown): string {
  const t = String(tag ?? '').trim().toLowerCase().replace(/^[$@]+/, '').replace(/[^a-z0-9._]/g, '');
  if (t.length < 2 || t.length > 30) throw new AirError('invalid_tag', 'Ese belotag no es válido.');
  return t;
}

export function cleanPerson(p: unknown): AirPerson {
  const o = (p ?? {}) as Record<string, unknown>;
  const name = String(o.name ?? '').replace(/[<>"\\]/g, '').trim().slice(0, 40);
  return { tag: cleanTag(o.tag), name: name || 'Alguien' };
}

/** Distancia en metros entre dos puntos (fórmula del haversine). */
export function meters(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6_371_000;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/**
 * Cerca = a menos de 200 m, o dentro de lo que dicen las precisiones de los dos GPS (adentro de un bar el
 * celular puede errarle por 100 m o más). Nunca más de 1 km.
 */
export const isNear = (d: number, accA: number, accB: number) => d <= Math.max(200, Math.min(1000, accA + accB));

const MAX: Record<'ARS' | 'USD', number> = { ARS: 2_000_000, USD: 2_000 };

// ── Acciones ──────────────────────────────────────────────────────────────────

/** La cuenta abre Beli: queda registrada para que la encuentren por belotag. */
export async function register(me: AirPerson) {
  await store().set(`air:user:${me.tag}`, JSON.stringify({ ...me, seen: Date.now() }), 30 * DAY);
}

export async function lookup(tag: string): Promise<AirPerson | null> {
  const raw = await store().get(`air:user:${cleanTag(tag)}`);
  if (!raw) return null;
  const p = JSON.parse(raw) as AirPerson;
  return { tag: p.tag, name: p.name };
}

/**
 * Ubicación de ahora (vence en 60 s) y la gente cerca. Cerca es una de dos:
 *  - Por GPS: a pocos metros (ver isNear).
 *  - Por la misma conexión: los dos celulares salen a internet por la misma IP (la misma Wi-Fi del bar o de la
 *    casa). Sirve cuando el GPS adentro de un lugar le erra por kilómetros o la persona no dio permiso.
 * Sin ubicación (permiso negado) igual se busca por la conexión.
 */
export async function nearby(me: AirPerson, pos: { lat?: number; lng?: number; acc?: number; ip?: string }): Promise<NearbyPerson[]> {
  const hasPos = [pos.lat, pos.lng].every((n) => typeof n === 'number' && Number.isFinite(n)) && Math.abs(pos.lat!) <= 90 && Math.abs(pos.lng!) <= 180;
  const ip = String(pos.ip ?? '').slice(0, 64);
  if (!hasPos && !ip) throw new AirError('invalid_location', 'No pude leer tu ubicación.');
  const acc = Math.min(5000, Math.max(5, Number(pos.acc) || 100));
  const s = store();
  await register(me);
  await s.set(`air:here:${me.tag}`, JSON.stringify({ ...me, ...(hasPos ? { lat: pos.lat, lng: pos.lng, acc } : {}), ip, ts: Date.now() }), HERE_TTL);
  await s.sadd('air:here', me.tag, HERE_TTL * 4);
  const tags = (await s.smembers('air:here')).filter((t) => t !== me.tag);
  const raws = await s.mget(tags.map((t) => `air:here:${t}`));
  const out: NearbyPerson[] = [];
  for (let i = 0; i < tags.length; i++) {
    const raw = raws[i];
    if (!raw) {
      await s.srem('air:here', tags[i]);
      continue;
    }
    const o = JSON.parse(raw) as AirPerson & { lat?: number; lng?: number; acc?: number; ip?: string };
    const d = hasPos && typeof o.lat === 'number' && typeof o.lng === 'number' ? meters({ lat: pos.lat!, lng: pos.lng! }, { lat: o.lat, lng: o.lng }) : null;
    const byGps = d !== null && isNear(d, acc, o.acc ?? 100);
    const byNet = !!ip && o.ip === ip;
    if (byGps || byNet) out.push({ tag: o.tag, name: o.name, meters: d !== null && d < 1000 ? Math.round(d) : 0 });
  }
  return out.sort((a, b) => a.meters - b.meters).slice(0, 12);
}

/** Deja de aparecer cerca (al salir de la pantalla). */
export async function leave(me: AirPerson) {
  await store().set(`air:here:${me.tag}`, '', 1);
  await store().srem('air:here', me.tag);
}

let seq = 0;
const newReqId = () => `air_${Date.now().toString(36)}${(seq++ % 1296).toString(36).padStart(2, '0')}${Math.random().toString(36).slice(2, 6)}`;

async function save(r: AirRequest) {
  await store().set(`air:req:${r.id}`, JSON.stringify(r), DAY);
}

async function load(id: string): Promise<AirRequest> {
  const raw = await store().get(`air:req:${String(id).slice(0, 40)}`);
  if (!raw) throw new AirError('not_found', 'Ese pedido ya no existe.');
  return JSON.parse(raw) as AirRequest;
}

/** Manda un pedido a otra cuenta: le llega a su Beli como notificación. */
export async function send(me: AirPerson, input: { to: unknown; kind: unknown; currency: unknown; amount: unknown; purpose?: unknown; installments?: unknown; via?: unknown }): Promise<AirRequest> {
  const to = cleanPerson(input.to);
  if (to.tag === me.tag) throw new AirError('self', 'No te podés mandar un pedido a vos.');
  const kind = (['charge', 'loan', 'pay'] as const).find((k) => k === input.kind);
  if (!kind) throw new AirError('invalid_kind', 'Tipo de pedido inválido.');
  const currency = input.currency === 'USD' ? 'USD' : 'ARS';
  const raw = Number(input.amount);
  const amount = currency === 'USD' ? Math.round(raw * 100) / 100 : Math.round(raw);
  if (!(amount > 0) || amount > MAX[currency]) throw new AirError('invalid_amount', 'El monto no es válido.');
  const known = await lookup(to.tag);
  const now = Date.now();
  const r: AirRequest = {
    id: newReqId(),
    kind,
    from: me,
    to: known ?? to,
    payer: kind === 'charge' ? to.tag : me.tag,
    payee: kind === 'charge' ? me.tag : to.tag,
    currency,
    amount,
    purpose: String(input.purpose ?? '').replace(/[<>"\\]/g, '').trim().slice(0, 60),
    installments: kind === 'loan' ? Math.min(12, Math.max(1, Math.round(Number(input.installments) || 1))) : undefined,
    via: input.via === 'belotag' ? 'belotag' : 'air',
    status: 'pending',
    createdAt: now,
    updatedAt: now,
  };
  await save(r);
  await store().sadd(`air:in:${to.tag}`, r.id, DAY);
  await store().sadd(`air:out:${me.tag}`, r.id, DAY);
  return r;
}

/**
 * Lo que cambia el estado. Cada paso lo puede dar solo quien corresponde:
 *  - approve / reject: quien recibió el pedido. Si es quien paga, aprobar ya es pagar (paid).
 *  - paid: quien paga, después de mover la plata en su cuenta (préstamos y pagos aprobados).
 *  - done: quien cobra, después de acreditarla en su cuenta.
 */
export async function update(me: AirPerson, id: string, action: unknown): Promise<AirRequest> {
  const r = await load(id);
  const is = (tag: string) => tag === me.tag;
  if (action === 'reject' && is(r.to.tag) && r.status === 'pending') r.status = 'rejected';
  else if (action === 'approve' && is(r.to.tag) && r.status === 'pending') r.status = is(r.payer) ? 'paid' : 'approved';
  else if (action === 'paid' && is(r.payer) && r.status === 'approved') r.status = 'paid';
  else if (action === 'done' && is(r.payee) && r.status === 'paid') r.status = 'done';
  else if (action === 'cancel' && is(r.from.tag) && r.status === 'pending') r.status = 'rejected';
  else throw new AirError('invalid_step', 'Ese paso ya no corresponde.');
  r.updatedAt = Date.now();
  await save(r);
  return r;
}

/** Todo lo mío de las últimas 24 h: lo que me pidieron y lo que pedí. */
export async function sync(me: AirPerson): Promise<{ incoming: AirRequest[]; outgoing: AirRequest[] }> {
  await register(me);
  const s = store();
  const [inIds, outIds] = await Promise.all([s.smembers(`air:in:${me.tag}`), s.smembers(`air:out:${me.tag}`)]);
  const read = async (ids: string[]) => (await s.mget(ids.map((id) => `air:req:${id}`))).filter((x): x is string => !!x).map((x) => JSON.parse(x) as AirRequest).sort((a, b) => b.createdAt - a.createdAt);
  return { incoming: await read(inIds), outgoing: await read(outIds) };
}
