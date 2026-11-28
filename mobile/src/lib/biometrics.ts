import Constants from 'expo-constants';
import * as LocalAuthentication from 'expo-local-authentication';
import { Platform } from 'react-native';

export type BiometricResult = { ok: true; simulated: boolean } | { ok: false; reason: 'cancelled' | 'unavailable' | 'failed' };

/** Expo Go no trae Face ID: se simula para poder mostrar el flujo. */
const isExpoGo = () => Constants.executionEnvironment === 'storeClient';

async function simulate(): Promise<BiometricResult> {
  await new Promise((r) => setTimeout(r, 1200));
  return { ok: true, simulated: true };
}

export async function authenticate(prompt: string): Promise<BiometricResult> {
  if (Platform.OS === 'web') return (await webPasskey()) ?? simulate();
  if (isExpoGo()) return simulate();
  try {
    const hasHardware = await LocalAuthentication.hasHardwareAsync();
    const enrolled = hasHardware && (await LocalAuthentication.isEnrolledAsync());
    if (!enrolled) return { ok: false, reason: 'unavailable' };
    const res = await LocalAuthentication.authenticateAsync({ promptMessage: prompt, cancelLabel: 'Ahora no' });
    if (res.success) return { ok: true, simulated: false };
    return { ok: false, reason: res.error === 'user_cancel' || res.error === 'system_cancel' ? 'cancelled' : 'failed' };
  } catch {
    return { ok: false, reason: 'failed' };
  }
}

// ── Web: Face ID / huella de verdad con una passkey ──────────────────────────
//
// En el celular (la app instalada o en el navegador), una passkey del propio teléfono pide el
// Face ID o la huella reales. La primera vez se crea; después se pide la misma.
// Ojo: en la demo la verificación la hace el teléfono y no un servidor de belo. Sirve para mostrar
// la experiencia, no como seguridad: en producción, el desafío y la firma los valida el backend.
// En la compu (el marco de teléfono) sigue simulado, para que la presentación no pida Touch ID.

const PASSKEY_KEY = 'beli.passkey.v1';

const random = (n: number) => globalThis.crypto.getRandomValues(new Uint8Array(n));
const toB64 = (buf: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const fromB64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

function readId(): string | null {
  try {
    return globalThis.localStorage?.getItem(PASSKEY_KEY) ?? null;
  } catch {
    return null;
  }
}

function saveId(id: string | null) {
  try {
    if (id) globalThis.localStorage?.setItem(PASSKEY_KEY, id);
    else globalThis.localStorage?.removeItem(PASSKEY_KEY);
  } catch {
    // Sin almacenamiento: la próxima vez se vuelve a crear.
  }
}

/** Devuelve null cuando la passkey no aplica (compu, navegador sin soporte): ahí se simula. */
async function webPasskey(): Promise<BiometricResult | null> {
  const w = globalThis as typeof globalThis & { PublicKeyCredential?: { isUserVerifyingPlatformAuthenticatorAvailable?: () => Promise<boolean> } };
  const touch = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  if (!touch || !w.PublicKeyCredential || !navigator.credentials) return null;
  try {
    if (!(await w.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable?.())) return null;
  } catch {
    return null;
  }

  const saved = readId();
  try {
    if (saved) {
      await navigator.credentials.get({
        publicKey: {
          challenge: random(32),
          allowCredentials: [{ type: 'public-key', id: fromB64(saved) }],
          userVerification: 'required',
          timeout: 60_000,
        },
      });
    } else {
      const cred = (await navigator.credentials.create({
        publicKey: {
          challenge: random(32),
          rp: { name: 'Beli · belo' },
          user: { id: random(16), name: 'beli.demo', displayName: 'Beli · belo' },
          pubKeyCredParams: [
            { type: 'public-key', alg: -7 },
            { type: 'public-key', alg: -257 },
          ],
          authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'preferred' },
          timeout: 60_000,
        },
      })) as PublicKeyCredential | null;
      if (!cred) return { ok: false, reason: 'failed' };
      saveId(toB64(cred.rawId));
    }
    return { ok: true, simulated: false };
  } catch (e) {
    const name = (e as { name?: string })?.name;
    // Se borró la passkey del teléfono: la próxima vez se crea de nuevo.
    if (saved && (name === 'InvalidStateError' || name === 'NotFoundError')) saveId(null);
    if (name === 'NotAllowedError' || name === 'AbortError') return { ok: false, reason: 'cancelled' };
    return { ok: false, reason: 'failed' };
  }
}
