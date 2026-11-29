/**
 * Cliente del backend de Beli (/api/beli/*). Las pantallas no lo llaman directo: usan el estado de Beli
 * (src/state/beli.ts), que guarda la cuenta simulada y la conversación.
 *
 * Dónde está el backend:
 *  - EXPO_PUBLIC_BELI_API_URL, si está definida (ej.: https://belohackathon30x.vercel.app).
 *  - En la web local: http://localhost:3001 (npm run dev:api en la raíz del proyecto).
 *  - En el celular con Expo Go: la IP de la compu que corre Expo, puerto 3001.
 */
import Constants from 'expo-constants';
import { Platform } from 'react-native';

import type { AgentResult, AirIntent, AirPlan, BeliEvent, Decision, Diagnosis, Plan, PlanHealth, World } from './beli-types';

export type ChatTurn = { role: 'user' | 'beli'; text: string };
export type Answer = { questionId: string; answer: string };

export class BeliApiError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}

function apiBase() {
  const fromEnv = process.env.EXPO_PUBLIC_BELI_API_URL;
  if (fromEnv !== undefined) return fromEnv.replace(/\/$/, '');
  if (Platform.OS === 'web') return 'http://localhost:3001';
  const host = Constants.expoConfig?.hostUri?.split(':')[0];
  return host ? `http://${host}:3001` : 'http://localhost:3001';
}

const TIMEOUT_MS = 70_000;

async function call<T>(path: string, body?: unknown): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    const token = process.env.EXPO_PUBLIC_BELI_DEMO_TOKEN;
    if (token) headers['X-Beli-Demo-Token'] = token;
    const res = await fetch(`${apiBase()}/api/beli/${path}`, {
      method: body === undefined ? 'GET' : 'POST',
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) throw new BeliApiError(data?.error?.code ?? 'http_error', data?.error?.message ?? 'Beli no pudo responder. Probá de nuevo.');
    return data as T;
  } catch (e) {
    if (e instanceof BeliApiError) throw e;
    throw new BeliApiError('network', 'No me pude conectar. Revisá que el backend esté prendido.');
  } finally {
    clearTimeout(timer);
  }
}

export const beliApi = {
  world: () => call<{ world: World; engine: 'claude' | 'guion'; model: string | null }>('world'),
  diagnosis: (world: World) => call<AgentResult<Diagnosis>>('diagnosis', { world }),
  plan: (world: World, answers: Answer[]) => call<AgentResult<{ plan: Plan; health: PlanHealth; knownPct: number }>>('plan', { world, answers }),
  chat: (world: World, message: string, history: ChatTurn[]) => call<AgentResult>('chat', { world, message, history }),
  event: (world: World, event: BeliEvent) => call<AgentResult>('event', { world, event }),
  decide: (world: World, decision: Decision) => call<AgentResult>('decide', { world, decision }),
  /** Belo Air de verdad: qué pidió (sin personas: las elige quien pide). */
  airIntent: (world: World, instruction: string, opts: { image?: { data: string; mediaType: string }; sampleTicket?: boolean }) => call<{ intent: AirIntent }>('air', { world, instruction, mode: 'intent', ...opts }).then((r) => r.intent),
  air: (world: World, instruction: string, opts: { image?: { data: string; mediaType: string }; sampleTicket?: boolean }) => call<{ plan: AirPlan }>('air', { world, instruction, ...opts }),
};
