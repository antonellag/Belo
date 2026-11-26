/** Tipos del dominio de sesión. Tienen la misma forma que va a devolver la API real. */

export type AuthMethod = 'google' | 'apple' | 'email';

export type Session = {
  userId: string;
  name: string;
  handle: string;
  email: string;
  method: AuthMethod;
};

export type AuthErrorCode = 'invalid_email' | 'invalid_code' | 'expired_code' | 'rate_limited' | 'provider_error' | 'network';

export class AuthError extends Error {
  code: AuthErrorCode;
  constructor(code: AuthErrorCode, message: string) {
    super(message);
    this.code = code;
  }
}

export type EmailCodeRequest = {
  sentTo: string;
  /** Segundos hasta poder pedir otro código. */
  resendIn: number;
};
