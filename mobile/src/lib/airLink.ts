import { Platform } from 'react-native';

/**
 * Belo Air entre dos celulares de verdad, sin servidor:
 * 1. Quien pide muestra un QR con el pedido (un link a /pagar con los datos).
 * 2. Quien paga lo escanea con la cámara, aprueba con Face ID y recibe un código de 6 números.
 * 3. Quien pide escribe ese código: su app lo verifica con la misma cuenta y acredita la plata.
 * En la demo el código es una comprobación simple, no una firma criptográfica: en producción el pago
 * lo confirmaría el backend de belo.
 */
export type AirRequest = {
  /** Id del pedido. */
  id: string;
  /** Nombre y belotag de quien pide. */
  name: string;
  tag: string;
  /** Monto que paga cada persona. */
  amount: number;
  currency: 'ARS' | 'USD';
  concept?: string;
};

/** Dirección pública de la app: el QR tiene que abrir aunque se escanee desde otro celular. */
const PUBLIC_URL = 'https://belo-tau.vercel.app';

export function appOrigin() {
  if (Platform.OS === 'web' && typeof window !== 'undefined') return window.location.origin;
  return PUBLIC_URL;
}

const toB64url = (s: string) => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromB64url = (s: string) => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)));

export function newRequestId() {
  return Math.random().toString(36).slice(2, 10);
}

/** El link que va en el QR. */
export function payLink(req: AirRequest) {
  const data = { i: req.id, n: req.name, t: req.tag, a: req.amount, c: req.currency, k: req.concept ?? '' };
  return `${appOrigin()}/pagar?r=${toB64url(JSON.stringify(data))}`;
}

/** Lee el pedido del link. Devuelve null si no es válido. */
export function readRequest(r: string | undefined): AirRequest | null {
  if (!r || r.length > 600) return null;
  try {
    const d = JSON.parse(fromB64url(r)) as { i?: unknown; n?: unknown; t?: unknown; a?: unknown; c?: unknown; k?: unknown };
    const amount = Number(d.a);
    if (typeof d.i !== 'string' || typeof d.n !== 'string' || !(amount > 0) || amount > 10_000_000 || (d.c !== 'ARS' && d.c !== 'USD')) return null;
    return {
      id: d.i.slice(0, 16),
      name: d.n.replace(/["\\$`<>{}]/g, '').slice(0, 24),
      tag: typeof d.t === 'string' ? d.t.slice(0, 32) : '',
      amount,
      currency: d.c,
      concept: typeof d.k === 'string' ? d.k.slice(0, 40) : '',
    };
  } catch {
    return null;
  }
}

/** Hash corto y estable (FNV-1a) para armar el código. */
function hash(text: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h;
}

const check = (req: Pick<AirRequest, 'id' | 'amount' | 'currency'>, nonce: string) => String(hash(`${req.id}|${req.amount}|${req.currency}|${nonce}`) % 10000).padStart(4, '0');

/** Código que ve quien pagó: 2 números al azar + 4 de comprobación. Cada pago tiene el suyo. */
export function receiptCode(req: AirRequest) {
  const nonce = String(Math.floor(Math.random() * 100)).padStart(2, '0');
  return `${nonce}${check(req, nonce)}`;
}

/** Quien pidió verifica el código que le dicen. */
export function verifyCode(req: Pick<AirRequest, 'id' | 'amount' | 'currency'>, code: string) {
  const clean = code.replace(/\D/g, '');
  return clean.length === 6 && check(req, clean.slice(0, 2)) === clean.slice(2);
}
