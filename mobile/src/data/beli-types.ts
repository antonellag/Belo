/**
 * Tipos del dominio de Beli. Son el contrato entre el backend (/api) y la app.
 * La app usa una copia (mobile/src/data/beli-types.ts): después de cambiar este archivo, corré `npm run sync:types`.
 *
 * Todos los datos son simulados e imitan los productos de belo. Ningún dato es de una persona real.
 */

/** ARS = pesos. USD = dólares digitales (USDT/USDC) en la cuenta de belo. */
export type Currency = 'ARS' | 'USD';

export type Money = { currency: Currency; amount: number };

/** Fecha en formato AAAA-MM-DD. La demo tiene su propio reloj (World.today). */
export type IsoDate = string;

export type MovementCategory =
  | 'clientes'
  | 'alquiler'
  | 'supermercado'
  | 'delivery'
  | 'transporte'
  | 'servicios'
  | 'suscripciones'
  | 'monotributo'
  | 'inversion'
  | 'salidas'
  | 'salud'
  | 'compras'
  | 'ahorro'
  | 'cambio'
  | 'otros';

export type Movement = {
  id: string;
  date: IsoDate;
  title: string;
  category: MovementCategory;
  /** Positivo = entra plata. Negativo = sale. */
  amount: Money;
  /** Cobro del exterior (pista de que puede ser monotributista; las facturas están en ARCA, no en belo). */
  fromAbroad?: true;
  /** Lo que Beli aprendió de este movimiento (ej.: "es el alquiler"). */
  note?: string;
  /** Operación de Beli que generó este movimiento, si la hubo. */
  operationId?: string;
};

export type Subscription = {
  id: string;
  name: string;
  amount: Money;
  /** Día del mes en que se cobra. */
  day: number;
  /** Desde cuándo se paga: sale de los cobros de la cuenta (account.activity), se puede verificar. */
  since: IsoDate;
  /**
   * Si la persona la sigue usando. Belo ve el cobro, no el uso: este dato solo lo sabe ella.
   * Sin definir = todavía no se lo preguntó.
   */
  stillUsed?: boolean;
  active: boolean;
};

export type Bill = {
  id: string;
  name: string;
  provider: string;
  amount: Money;
  /** Día del mes en que vence. */
  dueDay: number;
  /** Si Beli lo paga solo (con el mandato activo). */
  autopay: boolean;
  /** Monto anterior, si subió. */
  previousAmount?: number;
  paidThisMonth: boolean;
};

export type Monotributo = {
  category: string;
  /** Cuota mensual (incluye jubilación y obra social). */
  monthlyFeeArs: number;
  /** Tope anual de facturación de la categoría. */
  annualCapArs: number;
  /** Lo facturado en los últimos 12 meses. */
  billedLast12Ars: number;
  /** Si la cuota del mes ya está paga (se reinicia el 1°). */
  paidThisMonth?: boolean;
};

/** Cómo viene el monotributo: lo que calcula Beli para vigilar el tope y la cuota (tax.monotributo, propuesta). */
export type MonotributoStatus = {
  category: string;
  monthlyFeeArs: number;
  capArs: number;
  /** Facturado en los últimos 12 meses. */
  billedArs: number;
  usedPct: number;
  remainingArs: number;
  /** Promedio mensual de lo que cobrás, en pesos. */
  avgMonthlyArs: number;
  /** Lo que vas a facturar en 12 meses si seguís igual. */
  projectedArs: number;
  /** Meses que faltan para llegar al tope a este ritmo (null si no llegás). */
  monthsToCap: number | null;
  /** ok: lejos del tope · watch: cerca o la proyección lo pasa · over: ya lo pasaste. */
  level: 'ok' | 'watch' | 'over';
  /** Categoría que corresponde según la proyección, si es otra. */
  suggestedCategory: string | null;
  suggestedFeeArs: number | null;
  /** Próxima ventana de recategorización (enero o julio). */
  recategorization: string;
  nextDue: IsoDate;
  paidThisMonth: boolean;
  /** Lo que hay en tu apartado Impuestos y si alcanza para la cuota. */
  /** El facturado es una estimación con lo que cobró en belo: las facturas reales están en ARCA. */
  estimated: true;
  taxesPocketUsd: number;
  feeUsd: number;
  covered: boolean;
};

/** Algo que Beli recuerda de la persona. Se puede ver y borrar desde "Tu control". */
export type Fact = { id: string; text: string; source: 'conversacion' | 'movimientos' | 'pregunta'; date: IsoDate };

export type Profile = {
  name: string;
  handle: string;
  occupation: string;
  city: string;
  /** null = todavía no sabemos. false = no es monotributista. */
  monotributo: Monotributo | false | null;
  /** Cuánto necesita por mes para vivir, en pesos (si lo contó). */
  monthlyNeedArs?: number;
  facts: Fact[];
  /** Color de Beli elegido en la bienvenida. */
  beliColor: string;
};

export type PlanCategory = 'emergency' | 'retirement' | 'taxes' | 'laptop' | 'trip' | 'course' | 'car' | 'home' | 'card' | 'other';

/** Apartado (evolución de las Alcancías): plata separada para algo. */
export type Pocket = {
  id: string;
  /** 'card' = la Beli Card: la plata que administra el agente (suscripciones, metas, rendimiento). */
  kind: 'base' | 'goal' | 'salary' | 'cushion' | 'card';
  category: PlanCategory;
  name: string;
  /** Saldo del apartado, en dólares. */
  balanceUsd: number;
  /** Meta: cuánto hace falta juntar. */
  targetUsd?: number;
  /** Meta: para cuándo. */
  dueDate?: IsoDate;
  /** Cuánto separa el plan por mes. */
  monthlyUsd: number;
  /** Lo que ya separó este mes (se reinicia el 1°). */
  filledThisMonthUsd: number;
  status: 'active' | 'reached' | 'done' | 'paused';
  /** Solo la Beli Card: congelada, Beli no la puede usar. */
  frozen?: boolean;
  /** Producto asociado a la meta, si Beli lo puede comprar. */
  productQuery?: string;
};

export type PlanItem = {
  id: string;
  kind: 'base' | 'goal';
  category: PlanCategory;
  name: string;
  detail: string;
  monthlyUsd: number;
  targetUsd?: number;
  dueDate?: IsoDate;
  recommended?: boolean;
  productQuery?: string;
};

export type PlanHealth = { level: 'ok' | 'warn' | 'risk'; label: string; message: string; cushionUsd: number; meterPct: number };

export type Plan = {
  status: 'none' | 'proposed' | 'active';
  avgIncomeUsd: number;
  /** Sueldo propio por mes, en dólares (se paga en pesos). */
  salaryUsd: number;
  /** Cuánto del sueldo de este mes ya se separó y pasó a pesos. */
  salaryFilledThisMonthUsd: number;
  /** Lo que Beli propone (solo en status 'proposed'). */
  items: PlanItem[];
  selectedIds: string[];
  /** Por qué Beli propone este plan, en simple. */
  rationale?: string;
  activeFrom?: IsoDate;
};

/** Lo que Beli puede hacer: 'auto' lo hace solo dentro de los límites, 'ask' siempre pregunta, 'off' no lo hace. */
export type Permission = 'auto' | 'ask' | 'off';

export type ActionType = 'move_to_pocket' | 'convert' | 'pay_bill' | 'pay_subscription' | 'card_purchase' | 'transfer_to_person' | 'cancel_subscription' | 'invest';

/** Las reglas de Beli (el mandato que firma la persona). */
export type Mandate = {
  signed: boolean;
  signedAt?: IsoDate;
  /** Máximo por operación que Beli hace sola, en dólares. */
  perOperationLimitUsd: number;
  /** Máximo que Beli mueve sola por mes, en dólares. */
  monthlyLimitUsd: number;
  /** Presupuesto mensual de la tarjeta de Beli, en dólares. */
  cardBudgetUsd: number;
  usedThisMonthUsd: number;
  cardSpentThisMonthUsd: number;
  /** Horas para deshacer una operación automática. */
  undoHours: number;
  permissions: Record<ActionType, Permission>;
};

export type OperationStatus = 'executed' | 'pending' | 'rejected' | 'undone' | 'blocked';

/** Cada cosa que Beli hace o propone queda registrada acá. */
export type Operation = {
  id: string;
  type: ActionType;
  status: OperationStatus;
  /** Título corto: "Separé USD 60 para impuestos". */
  title: string;
  /** Monto principal. */
  amount: Money;
  /** Equivalente en dólares, para comparar contra los límites. */
  amountUsd: number;
  /** Lo que recibe (en conversiones). */
  received?: Money;
  from: string;
  to: string;
  /** Por qué lo hizo, en simple (lo escribe Beli). */
  reason: string;
  /** Qué regla aplicó: "Dentro de tu límite de USD 500 por operación". */
  rule: string;
  createdAt: string;
  undoUntil?: string;
  /** Datos para ejecutarla cuando se apruebe. */
  payload: OperationPayload;
};

export type OperationPayload =
  | { kind: 'move_to_pocket'; pocketId: string; amountUsd: number; fromPocketId?: string }
  | { kind: 'convert'; from: Currency; to: Currency; amount: number; fromPocketId?: string }
  | { kind: 'pay_bill'; billId: string }
  | { kind: 'pay_monotributo' }
  /** Crear una inversión automática: siempre pide aprobación; al aprobarla hace la primera compra. */
  | { kind: 'invest_setup'; assetId: string; amountUsd: number }
  /** Compra de una inversión automática ya aprobada (ruleId) o una compra suelta (sin ruleId, pide aprobación). */
  | { kind: 'invest_buy'; assetId: string; amountUsd: number; ruleId?: string }
  | { kind: 'pay_subscription'; subscriptionId: string }
  | { kind: 'cancel_subscription'; subscriptionId: string }
  | { kind: 'card_purchase'; offerId: string; pocketId?: string }
  | { kind: 'transfer_to_person'; to: string; amount: Money; /** Por dónde sale: belotag, CBU/CVU/alias, wallet, Airtm o Payoneer. */ via?: string; destination?: string };

/** Activo en el que Beli puede invertir (precios de ejemplo; con el MCP de belo vendrían en vivo). */
export type InvestAsset = { id: string; symbol: string; name: string; kind: 'crypto' | 'stock' | 'gold'; priceUsd: number; change24h: number };

/** Inversión automática: un monto fijo por mes en un activo. La persona la aprueba una vez; después Beli la ejecuta sola el 1° de cada mes. */
export type InvestRule = {
  id: string;
  assetId: string;
  assetName: string;
  amountUsd: number;
  status: 'active' | 'paused';
  createdAt: IsoDate;
  /** Mes (AAAA-MM) de la última compra: una por mes. */
  lastBoughtMonth?: string;
  boughtCount: number;
  investedUsd: number;
  /** De dónde sale cada compra: tus dólares, o la Beli Card (Beli la carga cada mes con el plan). Sin definir = todavía no se lo preguntó. */
  fundFrom?: 'usd' | 'beli_card';
};

/** Resumen de la semana que arma Beli sola (agent.weekly, propuesta). Montos en dólares. */
export type WeekSummary = {
  from: IsoDate;
  to: IsoDate;
  inUsd: number;
  spentUsd: number;
  /** Lo que suele gastar en una semana (promedio de mayo a octubre). */
  usualSpentUsd: number;
  /** Categorías donde más gastó esta semana, comparadas con su semana habitual. */
  topCategories: { category: string; spentUsd: number; usualUsd: number }[];
  /** Compras pagadas con una meta ahorrada (no cuentan como gasto del día a día). */
  goalPurchases: { title: string; amountUsd: number }[];
  /** Lo que Beli hizo sola (operaciones ejecutadas por ella en los últimos 7 días). */
  beliDid: { title: string; amountUsd: number }[];
  pendingCount: number;
  /** Lo que viene en los próximos 7 días. */
  upcoming: string[];
  goals: { name: string; pct: number }[];
  /** Ideas concretas: suscripciones que la persona dijo que no usa, revisar las que no confirmó, colchón que sobra. */
  ideas: { id: string; text: string; amountUsd?: number }[];
};

// ── Metas compartidas entre países (agentes que negocian entre sí) ───────────

/** Una persona del grupo, con su propia Beli. Solo se sabe lo que ella eligió compartir (cuánto puede poner), no sus saldos. */
export type SharedMember = {
  id: string;
  name: string;
  belotag: string;
  country: string;
  flag: string;
  /** Moneda en la que vive y paga. */
  currency: 'ARS' | 'BRL' | 'COP' | 'USD';
  /** Cuánto puede poner por mes, según las reglas que su dueña le dio a su Beli (dato compartido, en dólares). */
  monthlyCapUsd: number;
  /** Lo que ya tiene separado para el viaje (dato compartido, en dólares). */
  savedUsd: number;
  approved: boolean;
};

/** Un gasto del viaje: quién lo paga, con qué y en qué moneda. */
export type SharedCost = { id: string; label: string; payerId: string; method: string; amount: Money | { currency: 'BRL' | 'COP'; amount: number }; usd: number };

/** Un mensaje de la negociación entre Belis (se muestra tal cual en la app). */
export type AgentMessage = { from: string; text: string };

export type SharedGoal = {
  id: string;
  name: string;
  /** Fecha del viaje. */
  date: IsoDate;
  members: SharedMember[];
  costs: SharedCost[];
  /** Parte de cada una, en dólares (iguales). */
  shareUsd: number;
  /** Aporte por mes de cada una al pozo, hasta el viaje. */
  monthlyUsd: Record<string, number>;
  /** Adelanto entre amigas: quién le adelanta a quién y cómo se devuelve. */
  advance?: { fromId: string; toId: string; amountUsd: number; repayMonths: string[] };
  /** Lo que alguna pone después del viaje, en cuotas, si no le alcanzaba antes. */
  postTrip?: { memberId: string; amountUsd: number }[];
  log: AgentMessage[];
  /** Pozo en dólar digital. */
  potUsd: number;
  /** Mes (AAAA-MM) en que firmaron: los aportes arrancan el mes siguiente. */
  signedMonth?: string;
  /** Meses (AAAA-MM) en que ya se aportó. */
  contributedMonths: string[];
  status: 'proposed' | 'active' | 'settled' | 'rejected';
  /** Resultado de la compensación al volver. */
  settlement?: { lines: string[]; feeBeloUsd: number; feeTraditionalUsd: number };
};

/** Un renglón del ticket. */
export type TicketItem = { id: string; name: string; qty: number; amountArs: number };

export type Ticket = {
  store: string;
  items: TicketItem[];
  /** Propina o servicio de mesa, si el ticket lo trae. */
  tipArs: number;
  totalArs: number;
  /** De dónde salió: una foto leída por la IA, el ticket de ejemplo de la demo o un monto que dijo la persona. */
  source: 'foto' | 'ejemplo' | 'monto';
};

/** La parte de cada una, en pesos (lo que llega) y en su moneda (lo que paga). */
export type SplitPart = {
  memberId: string;
  name: string;
  flag: string;
  belotag: string;
  amountArs: number;
  local: { currency: 'ARS' | 'BRL' | 'COP' | 'USD'; amount: number };
  items: string[];
};

/** Dividir un ticket por Belo Air: la propuesta que arma Beli y que cada una aprueba en su app. */
export type TicketSplit = {
  ticket: Ticket;
  instruction: string;
  parts: SplitPart[];
  /** Avisos honestos: lo que no cierra, lo que se supuso, lo que se simuló. */
  notes: string[];
  log: AgentMessage[];
  engine: 'claude' | 'guion';
};

/** La parte de cada una en una vaquita, en la moneda de la vaquita y en la suya. */
export type PoolPart = { memberId: string; name: string; flag: string; amount: number; local: { currency: 'ARS' | 'BRL' | 'COP' | 'USD'; amount: number } };

/** Un préstamo por Belo Air: la Beli de quien lo recibe devuelve las cuotas sola, el 1° de cada mes. */
export type Loan = {
  id: string;
  memberId: string;
  name: string;
  flag: string;
  currency: Currency;
  amount: number;
  purpose: string;
  installments: { month: string; amount: number; paid: boolean }[];
};

/** Lo que Beli entendió de un pedido por Belo Air, listo para revisar antes de mover plata. */
export type AirPlan =
  | { kind: 'split'; split: TicketSplit }
  | { kind: 'pool'; purpose: string; currency: Currency; perPerson: number; parts: PoolPart[]; notes: string[]; log: AgentMessage[]; engine: 'claude' | 'guion' }
  | {
      kind: 'loan';
      purpose: string;
      to: { memberId: string; name: string; flag: string; belotag: string };
      currency: Currency;
      amount: number;
      installments: { month: string; amount: number }[];
      /** Si hoy te alcanza la plata para prestarlo. */
      canAfford: boolean;
      notes: string[];
      log: AgentMessage[];
      engine: 'claude' | 'guion';
    }
  | { kind: 'unclear'; question: string; engine: 'claude' | 'guion' };

export type Notice = { id: string; date: IsoDate; title: string; body: string; tone: 'info' | 'attention' | 'success'; read: boolean };

export type Offer = {
  id: string;
  productId: string;
  store: string;
  /** Precio en la moneda de la tienda. */
  price: Money;
  /** Precio en dólares, para comparar. */
  priceUsd: number;
  shipping: string;
  abroad: boolean;
  note?: string;
};

export type Product = {
  id: string;
  name: string;
  keywords: string[];
  offers: Offer[];
  /** Precio más bajo de los últimos 90 días, en dólares. */
  low90Usd: number;
  /** Historial semanal del mejor precio, en dólares (más viejo primero). */
  historyUsd: number[];
};

export type SaleEvent = { id: string; name: string; start: IsoDate; end: IsoDate; expectedDiscountPct: number; categories: string[] };

export type WatchItem = { id: string; productId: string; name: string; targetUsd: number; pocketId?: string; createdAt: IsoDate };

export type FxRates = {
  /** Pesos que recibís por cada dólar que vendés. */
  usdArsSell: number;
  /** Pesos que pagás por cada dólar que comprás. */
  usdArsBuy: number;
  /** Rendimiento anual estimado de cada moneda (nunca garantizado). */
  apyEstimated: Record<Currency, number>;
};

/** Todo el estado simulado de la cuenta. Viaja entre la app y el backend en cada pedido. */
/** De dónde salen los datos de la cuenta: la simulada de la demo o la real de belo (solo lectura). Ver agent/data-source.ts. */
export type DataSource = { kind: 'simulada' | 'belo'; readOnly?: boolean; syncedAt?: string; note?: string };

export type World = {
  version: 1;
  today: IsoDate;
  /** Fuente de los datos de este pedido (la pone el backend). */
  dataSource?: DataSource;
  profile: Profile;
  balances: Record<Currency, number>;
  movements: Movement[];
  subscriptions: Subscription[];
  bills: Bill[];
  pockets: Pocket[];
  plan: Plan;
  mandate: Mandate;
  operations: Operation[];
  /** Inversiones automáticas que la persona aprobó. */
  investRules: InvestRule[];
  /** Lo que Beli compró en inversiones, en unidades de cada activo. */
  holdings: Record<string, number>;
  /** Metas compartidas con otras personas, cada una con su Beli. */
  sharedGoals: SharedGoal[];
  /** Préstamos por Belo Air que te están devolviendo. */
  loans: Loan[];
  notices: Notice[];
  watchlist: WatchItem[];
  catalog: Product[];
  saleEvents: SaleEvent[];
  fx: FxRates;
  /** Contador para ids nuevos (determinístico). */
  seq: number;
  /** Etapa de la demo, para que la app sepa qué mostrar. */
  stage: 'new' | 'onboarded' | 'diagnosed' | 'planning' | 'plan_active';
};

// ── Respuestas de Beli ────────────────────────────────────────────────────────

export type Mood = 'tranqui' | 'escucha' | 'piensa' | 'contento' | 'preocupado' | 'festeja';

/** multiple: se pueden elegir varias opciones (ej.: qué suscripciones ya no usa) y se confirma con un botón. */
export type Question = { id: string; text: string; options: string[]; allowFreeText: boolean; multiple?: boolean };

export type Finding = { id: string; figure: string; title: string; text: string; proposal?: string; severity: 'info' | 'attention' | 'opportunity' };

export type Card =
  | { type: 'operation'; operation: Operation }
  | { type: 'approval'; operation: Operation }
  | { type: 'offers'; product: { id: string; name: string; low90Usd: number; historyUsd: number[] }; offers: Offer[]; bestOfferId: string; saleEvent?: SaleEvent }
  | { type: 'goal_reached'; pocket: Pocket }
  | { type: 'goal_done'; pocket: Pocket }
  | { type: 'finding'; finding: Finding }
  | { type: 'plan'; plan: Plan; health: PlanHealth }
  | { type: 'bill_impact'; bill: Bill; deltaArs: number; deltaPctOfIncome: number }
  | { type: 'monotributo'; status: MonotributoStatus }
  | { type: 'weekly'; summary: WeekSummary }
  | { type: 'shared_goal'; goal: SharedGoal };

export type BeliReply = {
  text: string;
  mood: Mood;
  cards: Card[];
  question?: Question;
  quickReplies: string[];
};

/** Rastro de lo que hizo Beli, para mostrarlo en la app (transparencia). */
export type TraceStep = {
  tool: string;
  /** Herramienta del MCP de belo que corresponde (o la que proponemos sumar). */
  mcp: string;
  mcpStatus: 'belo' | 'propuesta' | 'interna';
  label: string;
  ok: boolean;
};

export type Diagnosis = {
  knownPct: number;
  period: string;
  incomeUsd: { month: string; usd: number }[];
  spendUsd: number;
  findings: Finding[];
  questions: Question[];
};

/** Lo que devuelve cada endpoint de Beli. */
export type AgentResult<T = undefined> = {
  world: World;
  reply: BeliReply;
  trace: TraceStep[];
  /** 'claude' si pensó el modelo, 'guion' si respondió el modo sin IA. */
  engine: 'claude' | 'guion';
  data?: T;
};

export type BeliEvent =
  | { type: 'income'; amountUsd: number; payer: string }
  | { type: 'price_drop'; productId: string; newPriceUsd: number }
  | { type: 'bill_increase'; billId: string; newAmountArs: number }
  | { type: 'bill_due'; billId: string }
  | { type: 'month_start' }
  | { type: 'subscriptions_due' }
  | { type: 'monotributo_due' }
  | { type: 'weekly_review' }
  | { type: 'shared_trip_start' }
  | { type: 'shared_trip_settle' };

export type Decision =
  | { type: 'approve'; operationId: string }
  | { type: 'invest_pause'; ruleId: string; paused: boolean }
  | { type: 'shared_approve'; goalId: string }
  | { type: 'shared_reject'; goalId: string }
  | { type: 'reject'; operationId: string }
  | { type: 'undo'; operationId: string }
  | { type: 'activate_plan'; selectedIds: string[] }
  | { type: 'set_mandate'; mandate: Partial<Pick<Mandate, 'perOperationLimitUsd' | 'monthlyLimitUsd' | 'cardBudgetUsd' | 'permissions'>> }
  | { type: 'add_goal'; name: string; targetUsd: number; dueDate?: IsoDate; monthlyUsd?: number; productQuery?: string }
  | { type: 'forget_fact'; factId: string }
  | { type: 'buy_offer'; offerId: string; pocketId?: string }
  | { type: 'convert'; from: Currency; to: Currency; amount: number }
  | { type: 'send'; currency: Currency; amount: number; to: string; via: string; destination: string }
  | { type: 'air_loan'; memberId: string; currency: Currency; amount: number; installments: number; purpose: string }
  | { type: 'air_receive'; currency: Currency; amount: number; from: string }
  | { type: 'card_freeze'; frozen: boolean }
  | { type: 'pay_bill'; billId: string }
  | { type: 'card_top_up'; amountUsd: number }
  | { type: 'watch_product'; productId: string; targetUsd: number; pocketId?: string }
  | { type: 'set_color'; color: string };

/** Belo Air de verdad: lo que Beli entendió de un pedido (igual que AirIntent en agent/air.ts). */
export type AirIntent =
  | { kind: 'unclear'; question: string; engine: 'claude' | 'guion' }
  | { kind: 'split' | 'pool' | 'loan'; purpose: string; currency: Currency; amount: number; installments: number; ticket?: { store: string; totalArs: number; items: { name: string; amountArs: number }[] }; engine: 'claude' | 'guion' };
