import type { Currency, Money } from '@/data/types';

const SYMBOL: Record<Currency, string> = { ARS: '$', USDT: '₮ ', USD: 'USD ' };

/** Número en formato argentino: 100.000,00 */
export function formatNumber(n: number, decimals = 2) {
  return Math.abs(n).toLocaleString('es-AR', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}

/** Separa entero y decimales para mostrar los decimales más chicos: ["$100.000", ",00"] */
export function splitAmount(currency: Currency, n: number): [string, string] {
  const [int, dec] = formatNumber(n).split(',');
  return [`${SYMBOL[currency]}${int}`, `,${dec}`];
}

/** Monto con signo para movimientos: -$1.500,00 · +USD 1.200,00 */
export function formatMoney({ currency, amount }: Money) {
  const sign = amount < 0 ? '-' : '+';
  return `${sign}${SYMBOL[currency]}${formatNumber(amount)}`;
}
