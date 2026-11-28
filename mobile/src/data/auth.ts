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

/**
 * Nombre sugerido a partir del mail: «juan.perez@…» → «Juan». Es solo una sugerencia: la persona lo confirma
 * en la pantalla de nombre. Si no se puede adivinar, queda vacío.
 */
export function nameFromEmail(email: string): string {
  const parts = email.split('@')[0].split(/[._\-+\d]+/).filter(Boolean);
  const first = parts.find((p) => p.length >= 3) ?? [...parts].sort((a, b) => b.length - a.length)[0] ?? '';
  return first ? first[0].toUpperCase() + first.slice(1).toLowerCase() : '';
}

/** Belotag de la demo a partir del mail (o del nombre): «$juanperez». */
export function handleFor(name: string, email: string): string {
  const base = (email.split('@')[0] || name).toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '').slice(0, 15);
  return `$${base || 'usuario'}`;
}

/** La foto de perfil de la demo es la de Anto: solo aparece si la cuenta es suya. */
export const avatarFor = (name: string) => (name.trim().toLowerCase() === 'anto' ? require('@/assets/images/avatar-anto.png') : undefined);

/** Sesión de la demo con el mail que pone la persona. El nombre lo confirma después, en la pantalla de nombre. */
export const demoUser = (email: string, method: Session['method'], name = nameFromEmail(email) || 'Anto'): Session => ({
  userId: `usr_demo_${handleFor(name, email).slice(1)}`,
  name,
  handle: handleFor(name, email),
  avatar: avatarFor(name),
  email: email.trim().toLowerCase(),
  method,
});

export function isValidEmail(email: string) {
  return EMAIL_RE.test(email.trim());
}

/** En la demo no hay conexión real con Google ni Apple: la persona escribe el mail de esa cuenta. */
export async function signInWithProvider(provider: 'google' | 'apple', email: string): Promise<Session> {
  await wait(900);
  if (!isValidEmail(email)) throw new AuthError('invalid_email', 'Revisá el email: le falta algo para ser válido.');
  return demoUser(email, provider);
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
