/**
 * Belo Air entre cuentas de verdad (POST /api/air). Ver agent/air-relay.ts en la raíz.
 * Cada cuenta se identifica por su belotag (el handle de la sesión, sin el $).
 */
import Constants from 'expo-constants';
import { Platform } from 'react-native';

import type { Session } from '@/data/types';

export type AirPerson = { tag: string; name: string };
export type AirKind = 'charge' | 'loan' | 'pay';
export type AirStatus = 'pending' | 'approved' | 'paid' | 'done' | 'rejected';
export type AirRequest = {
  id: string;
  kind: AirKind;
  from: AirPerson;
  to: AirPerson;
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

function base() {
  const fromEnv = process.env.EXPO_PUBLIC_BELI_API_URL;
  if (fromEnv !== undefined) return fromEnv.replace(/\/$/, '');
  if (Platform.OS === 'web') return 'http://localhost:3001';
  const host = Constants.expoConfig?.hostUri?.split(':')[0];
  return host ? `http://${host}:3001` : 'http://localhost:3001';
}

export class AirApiError extends Error {
  constructor(
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

export const tagOf = (handle: string) => handle.replace(/^[$@]+/, '').toLowerCase();
export const meOf = (s: Pick<Session, 'handle' | 'name'>): AirPerson => ({ tag: tagOf(s.handle), name: s.name });

async function call<T>(action: string, me: AirPerson, body: Record<string, unknown> = {}): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const token = process.env.EXPO_PUBLIC_BELI_DEMO_TOKEN;
  if (token) headers['X-Beli-Demo-Token'] = token;
  let res: Response;
  try {
    res = await fetch(`${base()}/api/air`, { method: 'POST', headers, body: JSON.stringify({ action, me, ...body }) });
  } catch {
    throw new AirApiError('network', 'No me pude conectar. Revisá tu internet.');
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new AirApiError(data?.error?.code ?? 'http_error', data?.error?.message ?? 'No pude hablar con Belo Air.');
  return data as T;
}

export const air = {
  register: (me: AirPerson) => call<{ ok: true }>('register', me),
  lookup: (me: AirPerson, tag: string) => call<{ person: AirPerson | null }>('lookup', me, { tag }).then((r) => r.person),
  nearby: (me: AirPerson, pos: { lat?: number; lng?: number; acc?: number }) => call<{ people: NearbyPerson[] }>('nearby', me, pos).then((r) => r.people),
  leave: (me: AirPerson) => call<{ ok: true }>('leave', me).catch(() => undefined),
  send: (me: AirPerson, r: { to: AirPerson; kind: AirKind; currency: 'ARS' | 'USD'; amount: number; purpose: string; installments?: number; via: 'air' | 'belotag' }) => call<{ request: AirRequest }>('send', me, r).then((x) => x.request),
  update: (me: AirPerson, id: string, step: 'approve' | 'reject' | 'paid' | 'done' | 'cancel') => call<{ request: AirRequest }>('update', me, { id, step }).then((x) => x.request),
  sync: (me: AirPerson) => call<{ incoming: AirRequest[]; outgoing: AirRequest[] }>('sync', me),
};

/** Ubicación del navegador o del celular (con permiso). En la web pide alta precisión. */
export function locate(): Promise<{ lat: number; lng: number; acc: number }> {
  return new Promise((resolve, reject) => {
    const geo = typeof navigator !== 'undefined' ? navigator.geolocation : undefined;
    if (!geo) return reject(new AirApiError('no_geo', 'Este celular no comparte la ubicación.'));
    geo.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy }),
      (e) => reject(new AirApiError(e.code === 1 ? 'denied' : 'no_fix', e.code === 1 ? 'Sin permiso de ubicación. Activalo para encontrar a quien tenés cerca, o usá su belotag.' : 'No pude saber dónde estás. Probá de nuevo o usá su belotag.')),
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 5000 },
    );
  });
}

export const kindLabel = (r: Pick<AirRequest, 'kind' | 'installments'>) => (r.kind === 'loan' ? `préstamo${r.installments && r.installments > 1 ? ` en ${r.installments} cuotas` : ''}` : r.kind === 'pay' ? 'pago' : 'cobro');
