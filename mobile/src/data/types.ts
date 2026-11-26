/** Tipos del dominio de sesión. Tienen la misma forma que va a devolver la API real. */

export type AuthMethod = 'google' | 'apple' | 'email';

export type Session = {
  userId: string;
  name: string;
  handle: string;
  email: string;
  method: AuthMethod;
  /** Foto de perfil: URL cuando venga de la API; recurso local en la demo. */
  avatar?: string | number;
};

export type AuthErrorCode = 'invalid_email' | 'invalid_code' | 'expired_code' | 'rate_limited' | 'provider_error' | 'network';

export class AuthError extends Error {
  code: AuthErrorCode;
  constructor(code: AuthErrorCode, message: string) {
    super(message);
    this.code = code;
  }
}

export type Currency = 'ARS' | 'USDT' | 'USD';

export type Money = { currency: Currency; amount: number };

export type AccountSummary = {
  /** Saldo disponible expresado en cada moneda de referencia. */
  available: Record<Currency, number>;
  /** Lo que rindió hoy, en dólares. */
  yieldTodayUsd: number;
};

export type MovementKind = 'withdrawal' | 'income' | 'subscription' | 'transfer';

export type Movement = {
  id: string;
  kind: MovementKind;
  title: string;
  detail: string;
  amount: Money;
};

export type BeliNotice = {
  id: string;
  title: string;
  body: string;
  tone: 'info' | 'attention';
};

export type EmailCodeRequest = {
  sentTo: string;
  /** Segundos hasta poder pedir otro código. */
  resendIn: number;
};
