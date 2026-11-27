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

export type MovementKind = 'withdrawal' | 'income' | 'subscription' | 'transfer' | 'purchase' | 'saving' | 'exchange';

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

/** Tarea que completa el perfil para que Beli te conozca mejor. */
export type DiagnosisTask = { id: string; label: string; /** Puntos que suma al "qué tan bien te conozco". */ gain: number; done: boolean };

/** Algo que Beli encontró en tu plata: una cifra grande y la explicación. */
export type DiagnosisFinding = { id: string; figure: string; text: string; /** Propuesta de Beli, va resaltada al final. */ proposal?: string };

export type MonthlyIncome = { month: string; usd: number };

/** Diagnóstico de Beli: lo que ya sabe de vos y lo que encontró. */
export type BeliDiagnosis = {
  knownPct: number;
  tasks: DiagnosisTask[];
  period: string;
  incomeUsd: MonthlyIncome[];
  /** Gasto mensual promedio, en dólares, para comparar con los ingresos. */
  spendUsd: number;
  findings: DiagnosisFinding[];
};

export type PlanCategory = 'emergency' | 'retirement' | 'taxes' | 'laptop' | 'trip' | 'course' | 'car' | 'home' | 'card' | 'other';

/** Algo que el plan separa todos los meses: parte de la base (sin fecha) o una meta (con monto y fecha). */
export type PlanItem = {
  id: string;
  kind: 'base' | 'goal';
  category: PlanCategory;
  name: string;
  detail: string;
  monthlyUsd: number;
  recommended?: boolean;
};

/** Propuesta de plan que arma Beli con lo que sabe de tu plata. */
export type PlanProposal = {
  /** Ingreso mensual promedio, en dólares. */
  avgIncomeUsd: number;
  /** Sueldo propio que te pagás todos los meses, en dólares. */
  salaryUsd: number;
  items: PlanItem[];
  /** Lo que Beli propone prender de entrada. */
  selectedIds: string[];
};
