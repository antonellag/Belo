/**
 * Acceso a datos de autenticación. HOY: simulado. MAÑANA: llama al backend sin cambiar ninguna pantalla.
 *
 * Contrato previsto (ver Vault-Belo/Producto/Arquitectura de la app.md):
 *  POST /api/auth/provider      { provider, idToken }  → Session          errores: provider_error
 *  POST /api/auth/email/code    { email }              → EmailCodeRequest errores: invalid_email, rate_limited
 *  POST /api/auth/email/verify  { email, code }        → Session          errores: invalid_code, expired_code
 */
import { AuthError, type EmailCodeRequest, type Session } from './types';

/** Código que acepta la demo. */
export const DEMO_CODE = '123456';

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const demoUser = (email: string, method: Session['method']): Session => ({
  userId: 'usr_demo_anto',
  name: 'Anto',
  handle: '$antogisegon',
  avatar: require('@/assets/images/avatar-anto.png'),
  email,
  method,
});

export function isValidEmail(email: string) {
  return EMAIL_RE.test(email.trim());
}

export async function signInWithProvider(provider: 'google' | 'apple'): Promise<Session> {
  await wait(900);
  return demoUser('anto@ejemplo.com', provider);
}

export async function requestEmailCode(email: string): Promise<EmailCodeRequest> {
  await wait(700);
  if (!isValidEmail(email)) throw new AuthError('invalid_email', 'Revisá el email: le falta algo para ser válido.');
  return { sentTo: email.trim().toLowerCase(), resendIn: 30 };
}

export async function verifyEmailCode(email: string, code: string): Promise<Session> {
  await wait(800);
  if (code !== DEMO_CODE) throw new AuthError('invalid_code', 'Ese código no coincide. Revisá el mail o pedí uno nuevo.');
  return demoUser(email, 'email');
}
