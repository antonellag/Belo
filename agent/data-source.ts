/**
 * El interruptor de la fuente de datos de Beli.
 *
 *   BELI_DATA_SOURCE=simulada (por defecto) → la cuenta de ejemplo de `agent/seed.ts`. Es la de la demo:
 *     no depende de datos reales de nadie, como pide la consigna.
 *   BELI_DATA_SOURCE=belo + BELO_MCP_TOKEN → antes de cada pedido, Beli lee la cuenta real por el MCP de belo
 *     (saldos, rendimiento y movimientos), solo con herramientas de lectura.
 *
 * En modo belo las operaciones (repartir un cobro, comprar una meta) se siguen calculando con el motor de
 * reglas sobre esa foto de la cuenta, pero no salen a belo: para ejecutarlas haría falta el permiso de
 * operar y aprobarlas con `transaction.approve`. Si belo no responde, Beli sigue con la cuenta simulada y lo dice.
 *
 * El token es el de OAuth de belo para el cliente de esta app (lo que hoy da el alta del MCP de la hackatón).
 * Nunca viaja a la app: vive solo en las variables del servidor.
 */
import { BeloMcpClient, BeloMcpError } from './belo-mcp';
import type { Movement, MovementCategory, World } from './types';

export type DataSourceKind = 'simulada' | 'belo';

/** Qué fuente está pedida en este servidor. Sin token, aunque se pida belo, queda la simulada. */
export function requestedDataSource(): DataSourceKind {
  return process.env.BELI_DATA_SOURCE === 'belo' && !!process.env.BELO_MCP_TOKEN ? 'belo' : 'simulada';
}

// ── Lo que devuelve el MCP de belo ─────────────────────────────────────────────
// belo_get_balances (forma real, verificada el 28/11 con la cuenta de la hackatón).
type BeloBalance = { currencyCode: string; available: string; yield?: { rate?: string; extraYield?: string; totalYield?: string } };
type BeloBalances = { data: BeloBalance[] };
// belo_list_transactions: la envoltura es real ({ data, pagination }); los campos de cada movimiento se leen
// con tolerancia porque la cuenta de prueba no tenía movimientos para verlos. Verificar con una cuenta con historial.
type BeloTransaction = {
  id?: string;
  transactionId?: string;
  type?: 'deposit' | 'withdrawal' | 'swap' | 'transfer' | 'pix_payout' | string;
  status?: string;
  currency?: string;
  currencyCode?: string;
  amount?: string | number;
  createdAt?: string;
  date?: string;
  receipt?: { counterparty?: { name?: string | null; belotag?: string | null } | null; netAmount?: string | number | null } | null;
};
type BeloTransactions = { data: BeloTransaction[]; pagination?: { nextPage?: number | null } };

const pct = (s?: string) => {
  const n = Number(String(s ?? '').replace('%', '').trim());
  return Number.isFinite(n) ? n : undefined;
};
const num = (v: unknown) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

/** Pesos = ARGt. Dólar digital = USDT + USDC. Las demás monedas no entran en la cuenta de Beli. */
function mapBalances(world: World, b: BeloBalances) {
  const by = (code: string) => b.data.find((x) => x.currencyCode === code);
  const ars = by('ARGt');
  const usdt = by('USDT');
  const usdc = by('USDC');
  world.balances = { ARS: num(ars?.available), USD: Math.round((num(usdt?.available) + num(usdc?.available)) * 100) / 100 };
  const arsApy = pct(ars?.yield?.rate);
  const usdApy = pct(usdt?.yield?.totalYield ?? usdt?.yield?.rate);
  world.fx.apyEstimated = { ARS: arsApy ?? world.fx.apyEstimated.ARS, USD: usdApy ?? world.fx.apyEstimated.USD };
}

const CATEGORY: Record<string, MovementCategory> = { deposit: 'clientes', withdrawal: 'otros', transfer: 'otros', pix_payout: 'otros', swap: 'cambio' };

function mapMovement(t: BeloTransaction, i: number): Movement | null {
  const code = t.currency ?? t.currencyCode ?? '';
  const currency = code === 'ARGt' || code === 'ARS' ? 'ARS' : code === 'USDT' || code === 'USDC' ? 'USD' : null;
  const date = (t.createdAt ?? t.date ?? '').slice(0, 10);
  if (!currency || !/^\d{4}-\d{2}-\d{2}$/.test(date) || t.status === 'failed') return null;
  const value = Math.abs(num(t.amount ?? t.receipt?.netAmount));
  if (!value) return null;
  const incoming = t.type === 'deposit';
  const who = t.receipt?.counterparty?.name || t.receipt?.counterparty?.belotag || null;
  return {
    id: `belo_${t.id ?? t.transactionId ?? i}`,
    date,
    title: (who ?? (incoming ? 'Ingreso' : t.type === 'swap' ? 'Cambio de moneda' : 'Envío')).slice(0, 40),
    category: CATEGORY[t.type ?? ''] ?? 'otros',
    amount: { currency, amount: incoming ? value : -value },
    // Un ingreso que no es en pesos se marca como cobro del exterior, igual que en la cuenta simulada.
    ...(incoming && currency === 'USD' ? { fromAbroad: true as const } : {}),
  };
}

/** Lee la cuenta real de belo y la vuelca en la cuenta de Beli. No mueve plata. */
export async function loadFromBelo(world: World, client = new BeloMcpClient(process.env.BELO_MCP_TOKEN ?? '')) {
  const balances = await client.read<BeloBalances>('belo_get_balances');
  if (!Array.isArray(balances?.data)) throw new BeloMcpError('belo_get_balances no devolvió saldos.');
  mapBalances(world, balances);

  // Seis meses de movimientos, como el análisis de la cuenta simulada (hasta 300).
  const from = new Date(Date.parse(`${world.today}T00:00:00Z`) - 183 * 864e5).toISOString();
  const movements: Movement[] = [];
  for (let page = 1; page <= 3; page++) {
    const r = await client.read<BeloTransactions>('belo_list_transactions', { from, limit: 100, page });
    (r?.data ?? []).forEach((t, i) => {
      const m = mapMovement(t, (page - 1) * 100 + i);
      if (m) movements.push(m);
    });
    if (!r?.pagination?.nextPage) break;
  }
  world.movements = movements.sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * Aplica el interruptor a la cuenta que llega en cada pedido. Con la simulada no hace nada.
 * Con belo, la lee; si falla, queda la simulada y se avisa en `world.dataSource.note`.
 */
export async function applyDataSource(world: World, client?: BeloMcpClient) {
  if (requestedDataSource() !== 'belo') {
    world.dataSource = { kind: 'simulada' };
    return world;
  }
  try {
    await loadFromBelo(world, client);
    world.dataSource = {
      kind: 'belo',
      readOnly: true,
      syncedAt: new Date().toISOString(),
      note: 'Cuenta real de belo, solo lectura. Las operaciones se simulan hasta tener el permiso de operar.',
    };
  } catch (e) {
    world.dataSource = { kind: 'simulada', note: `No pude leer belo (${e instanceof Error ? e.message.slice(0, 120) : 'error'}). Sigo con la cuenta simulada.` };
  }
  return world;
}
