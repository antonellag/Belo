/**
 * Opciones para ingresar plata. Rendimientos anuales ESTIMADOS de la demo (nunca garantizados).
 * Con la API de belo vendrían de account.yields.
 */
export type DepositOption = { id: string; code: string; name: string; detail: string; yieldPct?: number };
export type DepositSection = { id: string; title: string; options: DepositOption[] };

export const DEPOSIT_SECTIONS: DepositSection[] = [
  {
    id: 'fiat',
    title: 'Monedas fiat',
    options: [
      { id: 'ars', code: 'ARS', name: 'Pesos argentinos', detail: 'Transferencia o CVU', yieldPct: 21 },
      { id: 'usd', code: 'USD', name: 'Dólares', detail: 'Desde tu banco o del exterior', yieldPct: 4.5 },
      { id: 'brl', code: 'BRL', name: 'Reales con PIX', detail: 'Desde Brasil, al instante', yieldPct: 12 },
      { id: 'eur', code: 'EUR', name: 'Euros', detail: 'Transferencia SEPA', yieldPct: 2.5 },
      { id: 'mext', code: 'MEXt', name: 'Peso mexicano', detail: 'Moneda tokenizada', yieldPct: 8 },
      { id: 'chlt', code: 'CHLt', name: 'Peso chileno', detail: 'Moneda tokenizada', yieldPct: 4 },
      { id: 'colt', code: 'COLt', name: 'Peso colombiano', detail: 'Moneda tokenizada', yieldPct: 7 },
      { id: 'bolt', code: 'BOLt', name: 'Boliviano', detail: 'Moneda tokenizada', yieldPct: 3 },
      { id: 'pert', code: 'PERt', name: 'Sol peruano', detail: 'Moneda tokenizada', yieldPct: 4 },
    ],
  },
  {
    id: 'platforms',
    title: 'Plataformas digitales',
    options: [
      { id: 'airtm', code: 'Airtm', name: 'Airtm', detail: 'Traé tu saldo de Airtm' },
      { id: 'payoneer', code: 'Pay', name: 'Payoneer', detail: 'Cobrá a tus clientes del exterior' },
    ],
  },
  {
    id: 'stable',
    title: 'Dólares digitales',
    options: [
      { id: 'usdt', code: 'USDT', name: 'Tether', detail: 'Red Tron, Ethereum o Polygon', yieldPct: 4.5 },
      { id: 'usdc', code: 'USDC', name: 'USD Coin', detail: 'Red Ethereum, Polygon o Solana', yieldPct: 4 },
    ],
  },
  {
    id: 'crypto',
    title: 'Criptomonedas',
    options: [
      { id: 'btc', code: 'BTC', name: 'Bitcoin', detail: 'Red Bitcoin o Lightning' },
      { id: 'eth', code: 'ETH', name: 'Ethereum', detail: 'Red Ethereum' },
      { id: 'sol', code: 'SOL', name: 'Solana', detail: 'Red Solana' },
    ],
  },
  {
    id: 'gold',
    title: 'Oro digital',
    options: [{ id: 'xaut', code: 'XAUT', name: 'Tether Gold', detail: 'Cada token es una onza de oro' }],
  },
];

/** Las dos que más se usan: van arriba de todo. */
export const MOST_USED_IDS = ['ars', 'usdt'];

export const MOST_USED = MOST_USED_IDS.map((id) => DEPOSIT_SECTIONS.flatMap((s) => s.options).find((o) => o.id === id)).filter((o): o is DepositOption => !!o);

/** Resumen corto de una categoría: cuántas opciones y hasta cuánto rinde. */
export function depositSummary(s: DepositSection) {
  const top = Math.max(...s.options.map((o) => o.yieldPct ?? 0));
  const n = s.options.length;
  const pct = top ? ` · hasta ${String(top).replace('.', ',')}% anual` : '';
  return `${n} ${n === 1 ? 'opción' : 'opciones'}${pct}`;
}

