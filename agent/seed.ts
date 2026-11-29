/**
 * Perfil simulado de la demo: Anto, diseñadora freelance que cobra en dólares del exterior.
 * Todos los montos, comercios y precios son DE EJEMPLO. No hay datos reales de ninguna persona.
 *
 * Los movimientos se generan con una semilla fija: siempre salen iguales.
 */
import type { Bill, InvestAsset, Monotributo, Movement, MovementCategory, Pocket, Product, SaleEvent, Subscription, World } from './types';

const TODAY = '2026-11-26';

/** Ingresos en dólares por mes (mayo a octubre): varían hasta 3 veces. Mismos números que la app. */
const INCOME_PLAN: { month: string; payments: { payer: string; usd: number; day: number }[] }[] = [
  { month: '2026-05', payments: [{ payer: 'Acme Inc.', usd: 750, day: 8 }, { payer: 'Studio Nórdico', usd: 400, day: 22 }] },
  { month: '2026-06', payments: [{ payer: 'Acme Inc.', usd: 1100, day: 6 }, { payer: 'Lumen Labs', usd: 800, day: 19 }] },
  { month: '2026-07', payments: [{ payer: 'Studio Nórdico', usd: 700, day: 15 }] },
  { month: '2026-08', payments: [{ payer: 'Acme Inc.', usd: 950, day: 7 }, { payer: 'Studio Nórdico', usd: 500, day: 25 }] },
  { month: '2026-09', payments: [{ payer: 'Acme Inc.', usd: 1200, day: 5 }, { payer: 'Lumen Labs', usd: 1000, day: 18 }] },
  { month: '2026-10', payments: [{ payer: 'Acme Inc.', usd: 1050, day: 9 }, { payer: 'Studio Nórdico', usd: 600, day: 27 }] },
];

/** Generador pseudoaleatorio con semilla: la demo es siempre igual. */
function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

const pad = (n: number) => String(n).padStart(2, '0');

function buildMovements(): Movement[] {
  const rand = rng(42);
  const out: Movement[] = [];
  let n = 0;
  const add = (date: string, title: string, category: MovementCategory, currency: 'ARS' | 'USD', amount: number, extra: Partial<Movement> = {}) => {
    if (date > TODAY) return;
    out.push({ id: `mv_${++n}`, date, title, category, amount: { currency, amount: Math.round(amount * 100) / 100 }, ...extra });
  };
  const vary = (base: number, pct: number) => Math.round(base * (1 + (rand() * 2 - 1) * pct) / 100) * 100;

  const months = ['2026-05', '2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11'];
  for (const m of months) {
    const inc = INCOME_PLAN.find((p) => p.month === m);
    for (const p of inc?.payments ?? []) add(`${m}-${pad(p.day)}`, p.payer, 'clientes', 'USD', p.usd, { fromAbroad: true });

    // Cambio de dólares a pesos para vivir (lo hace a mano, cuando se queda sin pesos).
    if (inc) add(`${m}-${pad(Math.min(28, inc.payments[0].day + 1))}`, 'Venta de dólares', 'cambio', 'USD', -Math.round(380 + rand() * 120));

    add(`${m}-05`, 'Martín Gómez', 'otros', 'ARS', -260000); // belo ve una transferencia; que es el alquiler lo confirma ella (q_rent)
    for (const d of [3, 11, 18, 26]) add(`${m}-${pad(d)}`, ['Coto', 'Carrefour', 'Día', 'Coto'][d % 4], 'supermercado', 'ARS', -vary(42000, 0.25));
    const deliveries = 3 + Math.floor(rand() * 4);
    for (let i = 0; i < deliveries; i++) add(`${m}-${pad(2 + Math.floor(rand() * 26))}`, rand() > 0.5 ? 'Rappi' : 'PedidosYa', 'delivery', 'ARS', -vary(13500, 0.3));
    add(`${m}-${pad(1 + Math.floor(rand() * 5))}`, 'Carga SUBE', 'transporte', 'ARS', -vary(18000, 0.2));
    add(`${m}-${pad(10 + Math.floor(rand() * 15))}`, 'Cabify', 'transporte', 'ARS', -vary(9500, 0.4));
    add(`${m}-10`, 'Telecentro · Internet', 'servicios', 'ARS', m >= '2026-09' ? -32000 : -29000);
    add(`${m}-12`, 'Edesur · Luz', 'servicios', 'ARS', -vary(26000, 0.3));
    add(`${m}-15`, 'Metrogas · Gas', 'servicios', 'ARS', -vary(m < '2026-09' ? 21000 : 12000, 0.2));
    add(`${m}-17`, 'Personal · Celular', 'servicios', 'ARS', -22000);
    const outings = 2 + Math.floor(rand() * 3);
    for (let i = 0; i < outings; i++) add(`${m}-${pad(3 + Math.floor(rand() * 24))}`, ['Bar Los Galgos', 'Cine Gaumont', 'Café Tortoni', 'Parrilla Don Julio'][i % 4], 'salidas', 'ARS', -vary(28000, 0.4));
    add(`${m}-14`, 'Farmacity', 'salud', 'ARS', -vary(15000, 0.5));
    for (const s of SUBSCRIPTIONS) add(`${m}-${pad(s.day)}`, s.name, 'suscripciones', s.amount.currency, -s.amount.amount);
  }
  // Compras grandes que explican meses de más gasto.
  add('2026-06-21', 'Mercado Libre · Silla ergonómica', 'compras', 'ARS', -310000);
  add('2026-09-20', 'Aerolíneas Argentinas', 'compras', 'ARS', -420000);

  return out.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

export const SUBSCRIPTIONS: Subscription[] = [
  { id: 'sub_figma', name: 'Figma Professional', amount: { currency: 'USD', amount: 15 }, day: 3, since: '2025-08-03', active: true },
  { id: 'sub_chatgpt', name: 'ChatGPT Plus', amount: { currency: 'USD', amount: 20 }, day: 9, since: '2025-11-09', active: true },
  { id: 'sub_spotify', name: 'Spotify', amount: { currency: 'ARS', amount: 4599 }, day: 13, since: '2024-05-13', active: true },
  { id: 'sub_netflix', name: 'Netflix', amount: { currency: 'ARS', amount: 11999 }, day: 20, since: '2023-10-20', active: true },
  { id: 'sub_duolingo', name: 'Duolingo Super', amount: { currency: 'USD', amount: 6.99 }, day: 16, since: '2026-03-16', active: true },
  { id: 'sub_headspace', name: 'Headspace', amount: { currency: 'USD', amount: 6.99 }, day: 23, since: '2026-03-23', active: true },
];

const BILLS: Bill[] = [
  { id: 'bill_internet', name: 'Internet', provider: 'Telecentro', amount: { currency: 'ARS', amount: 32000 }, dueDay: 10, autopay: false, previousAmount: 29000, paidThisMonth: true },
  { id: 'bill_luz', name: 'Luz', provider: 'Edesur', amount: { currency: 'ARS', amount: 26500 }, dueDay: 12, autopay: false, paidThisMonth: true },
  { id: 'bill_gas', name: 'Gas', provider: 'Metrogas', amount: { currency: 'ARS', amount: 12400 }, dueDay: 15, autopay: false, paidThisMonth: true },
  { id: 'bill_celular', name: 'Celular', provider: 'Personal', amount: { currency: 'ARS', amount: 22000 }, dueDay: 17, autopay: false, paidThisMonth: true },
  { id: 'bill_expensas', name: 'Expensas', provider: 'Administración Ruiz', amount: { currency: 'ARS', amount: 68000 }, dueDay: 28, autopay: false, paidThisMonth: false },
];

/** Valores simulados de la categoría que la persona dice tener. No son los valores oficiales de ARCA. */
export const MONOTRIBUTO_TABLE: Record<string, Monotributo> = {
  C: { category: 'C', monthlyFeeArs: 64000, annualCapArs: 21500000, billedLast12Ars: 0 },
  D: { category: 'D', monthlyFeeArs: 82000, annualCapArs: 30000000, billedLast12Ars: 0 },
  E: { category: 'E', monthlyFeeArs: 118000, annualCapArs: 36500000, billedLast12Ars: 0 },
  F: { category: 'F', monthlyFeeArs: 142000, annualCapArs: 45500000, billedLast12Ars: 0 },
  G: { category: 'G', monthlyFeeArs: 176000, annualCapArs: 54500000, billedLast12Ars: 0 },
};

/** Activos para invertir (precios de ejemplo, los mismos que muestra Mercado en la app). */
export const INVEST_ASSETS: InvestAsset[] = [
  { id: 'btc', symbol: 'BTC', name: 'Bitcoin', kind: 'crypto', priceUsd: 96420, change24h: 2.4 },
  { id: 'eth', symbol: 'ETH', name: 'Ethereum', kind: 'crypto', priceUsd: 3380, change24h: -1.2 },
  { id: 'sol', symbol: 'SOL', name: 'Solana', kind: 'crypto', priceUsd: 241, change24h: 5.8 },
  { id: 'spy', symbol: 'SPY', name: 'S&P 500', kind: 'stock', priceUsd: 29.7, change24h: 0.4 },
  { id: 'meli', symbol: 'MELI', name: 'Mercado Libre', kind: 'stock', priceUsd: 20.1, change24h: 1.9 },
  { id: 'aapl', symbol: 'AAPL', name: 'Apple', kind: 'stock', priceUsd: 15.8, change24h: 0.7 },
  { id: 'nvda', symbol: 'NVDA', name: 'Nvidia', kind: 'stock', priceUsd: 6.9, change24h: 3.6 },
  { id: 'xaut', symbol: 'XAUT', name: 'Oro digital', kind: 'gold', priceUsd: 2655, change24h: 0.6 },
];

/** Cotizaciones para el viaje compartido (las mismas que usa Pagar con QR; de ejemplo). */
export const FX_SHARED = { BRL: 5.45, COP: 4050 } as const;

/**
 * Amigas de Anto para la meta compartida, cada una con su Beli (simuladas en la demo).
 * De cada una solo se sabe lo que eligió compartir con el grupo: cuánto puede poner por mes y lo que ya separó.
 */
export const SHARED_FRIENDS = [
  { id: 'lu', name: 'Lu', belotag: '$lusantos', country: 'Brasil', flag: '🇧🇷', currency: 'BRL' as const, monthlyCapUsd: 100, savedUsd: 150 },
  { id: 'cami', name: 'Cami', belotag: '$camirojas', country: 'Colombia', flag: '🇨🇴', currency: 'COP' as const, monthlyCapUsd: 90, savedUsd: 300 },
];

const POCKETS: Pocket[] = [
  // La Beli Card: la plata que administra el agente. Arranca con lo justo para las suscripciones del mes.
  { id: 'beli_card', kind: 'card', category: 'card', name: 'Beli Card', balanceUsd: 65, monthlyUsd: 0, filledThisMonthUsd: 0, status: 'active', frozen: false },
];

const CATALOG: Product[] = [
  {
    id: 'prd_macbook',
    name: 'MacBook Air 13" (16 GB, 512 GB)',
    keywords: ['macbook', 'mac', 'apple', 'macbook air'],
    low90Usd: 1329,
    historyUsd: [1449, 1449, 1429, 1419, 1399, 1389, 1369, 1349],
    offers: [
      { id: 'of_mb_amazon', productId: 'prd_macbook', store: 'Amazon (EE.UU.) con courier', price: { currency: 'USD', amount: 1349 }, priceUsd: 1349, shipping: 'Llega en 10 días, impuestos incluidos', abroad: true, note: 'Pagás con la tarjeta en dólares: sin conversión a pesos.' },
      { id: 'of_mb_ishop', productId: 'prd_macbook', store: 'iShop', price: { currency: 'ARS', amount: 2599000 }, priceUsd: 1792, shipping: 'Retiro hoy en sucursal', abroad: false, note: '12 cuotas sin interés' },
      { id: 'of_mb_ml', productId: 'prd_macbook', store: 'Mercado Libre', price: { currency: 'ARS', amount: 2690000 }, priceUsd: 1855, shipping: 'Llega mañana', abroad: false },
    ],
  },
  {
    id: 'prd_notebook',
    name: 'Notebook 14" para diseño (16 GB, 512 GB)',
    keywords: ['notebook', 'laptop', 'computadora', 'compu'],
    low90Usd: 1389,
    historyUsd: [1520, 1510, 1495, 1480, 1470, 1452, 1441, 1389],
    offers: [
      { id: 'of_nb_ml', productId: 'prd_notebook', store: 'Mercado Libre', price: { currency: 'ARS', amount: 2150000 }, priceUsd: 1483, shipping: 'Llega mañana', abroad: false },
      { id: 'of_nb_fravega', productId: 'prd_notebook', store: 'Frávega', price: { currency: 'ARS', amount: 2090000 }, priceUsd: 1441, shipping: 'Llega en 3 días', abroad: false },
      { id: 'of_nb_amazon', productId: 'prd_notebook', store: 'Amazon (EE.UU.) con courier', price: { currency: 'USD', amount: 1389 }, priceUsd: 1389, shipping: 'Llega en 10 días, impuestos incluidos', abroad: true, note: 'Pagás con la tarjeta en dólares: sin conversión a pesos.' },
    ],
  },
  {
    id: 'prd_licuadora',
    name: 'Licuadora de vaso de vidrio 1,5 L (800 W)',
    keywords: ['licuadora', 'licuar', 'batidora', 'minipimer', 'smoothie'],
    low90Usd: 108,
    historyUsd: [135, 132, 131, 128, 131, 129, 124, 121],
    offers: [
      { id: 'of_li_fravega', productId: 'prd_licuadora', store: 'Frávega', price: { currency: 'ARS', amount: 174999 }, priceUsd: 121, shipping: 'Retiro hoy en sucursal', abroad: false },
      { id: 'of_li_ml', productId: 'prd_licuadora', store: 'Mercado Libre', price: { currency: 'ARS', amount: 189999 }, priceUsd: 131, shipping: 'Llega mañana', abroad: false },
      { id: 'of_li_musimundo', productId: 'prd_licuadora', store: 'Musimundo', price: { currency: 'ARS', amount: 199999 }, priceUsd: 138, shipping: 'Llega en 4 días', abroad: false, note: '6 cuotas sin interés' },
    ],
  },
  {
    id: 'prd_auriculares',
    name: 'Auriculares inalámbricos con cancelación de ruido',
    keywords: ['auriculares', 'headphones', 'audifonos', 'auris'],
    low90Usd: 165,
    historyUsd: [210, 205, 199, 199, 189, 185, 179, 179],
    offers: [
      { id: 'of_au_ml', productId: 'prd_auriculares', store: 'Mercado Libre', price: { currency: 'ARS', amount: 279999 }, priceUsd: 193, shipping: 'Llega mañana', abroad: false },
      { id: 'of_au_amazon', productId: 'prd_auriculares', store: 'Amazon (EE.UU.) con courier', price: { currency: 'USD', amount: 179 }, priceUsd: 179, shipping: 'Llega en 10 días, impuestos incluidos', abroad: true },
    ],
  },
  {
    id: 'prd_floripa',
    name: 'Vuelo Buenos Aires – Florianópolis (ida y vuelta, enero)',
    keywords: ['floripa', 'florianopolis', 'florianópolis', 'vuelo', 'pasaje', 'brasil'],
    low90Usd: 312,
    historyUsd: [380, 372, 365, 349, 341, 338, 330, 329],
    offers: [
      { id: 'of_fl_aero', productId: 'prd_floripa', store: 'Aerolíneas Argentinas', price: { currency: 'ARS', amount: 489000 }, priceUsd: 337, shipping: 'Pasaje electrónico', abroad: false },
      { id: 'of_fl_gol', productId: 'prd_floripa', store: 'GOL', price: { currency: 'USD', amount: 329 }, priceUsd: 329, shipping: 'Pasaje electrónico', abroad: true, note: 'Se paga en dólares.' },
    ],
  },
];

/** Fechas de ofertas (estimadas para la demo). */
const SALE_EVENTS: SaleEvent[] = [
  { id: 'ev_blackfriday', name: 'Black Friday', start: '2026-11-27', end: '2026-11-30', expectedDiscountPct: 20, categories: ['electro', 'licuadora', 'auriculares', 'notebook'] },
  { id: 'ev_navidad', name: 'Ofertas de Navidad', start: '2026-12-15', end: '2026-12-24', expectedDiscountPct: 10, categories: ['electro', 'auriculares'] },
  { id: 'ev_hotsale', name: 'Hot Sale', start: '2027-05-10', end: '2027-05-12', expectedDiscountPct: 25, categories: ['electro', 'notebook', 'vuelo'] },
];

/** Estado inicial de la cuenta de la demo. Cada llamada devuelve una copia nueva. */
/**
 * Rendimiento anual estimado, igual al que informa el MCP real de belo (belo_get_balances, 28/11/2026):
 * pesos (ARGt) 19 % y dólar digital (USDT) 10 % con el extra de belo. Se usan como estimado, nunca garantizado.
 */
export const APY_BELO = { ARS: 19, USD: 10 } as const;

export function seedWorld(): World {
  return {
    version: 1,
    today: TODAY,
    profile: {
      name: 'Anto',
      handle: '$antogisegon',
      occupation: 'Diseñadora freelance',
      city: 'Buenos Aires',
      monotributo: null,
      facts: [],
      beliColor: 'violeta',
    },
    balances: { ARS: 100000, USD: 78.43 },
    movements: buildMovements(),
    subscriptions: structuredClone(SUBSCRIPTIONS),
    bills: structuredClone(BILLS),
    pockets: structuredClone(POCKETS),
    plan: { status: 'none', avgIncomeUsd: 0, salaryUsd: 0, salaryFilledThisMonthUsd: 0, items: [], selectedIds: [] },
    mandate: {
      signed: false,
      perOperationLimitUsd: 500,
      monthlyLimitUsd: 2500,
      cardBudgetUsd: 200,
      usedThisMonthUsd: 0,
      cardSpentThisMonthUsd: 0,
      undoHours: 24,
      permissions: {
        move_to_pocket: 'auto',
        convert: 'auto',
        pay_bill: 'auto',
        pay_subscription: 'auto',
        card_purchase: 'auto',
        transfer_to_person: 'ask',
        cancel_subscription: 'ask',
        invest: 'ask',
      },
    },
    operations: [],
    investRules: [],
    holdings: {},
    sharedGoals: [],
    loans: [],
    notices: [],
    watchlist: [],
    catalog: structuredClone(CATALOG),
    saleEvents: structuredClone(SALE_EVENTS),
    fx: { usdArsSell: 1450, usdArsBuy: 1490, apyEstimated: { ...APY_BELO } },
    seq: 0,
    stage: 'new',
  };
}
