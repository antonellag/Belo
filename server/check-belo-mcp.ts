/**
 * Prueba del interruptor de la fuente de datos contra un MCP falso que responde como el de belo
 * (misma envoltura y mismos campos de belo_get_balances que devolvió el real el 28/11).
 * No usa la red ni la cuenta real: corre en cada PR (npm run check:belo).
 */
import { createServer, type IncomingMessage } from 'node:http';
import type { AddressInfo } from 'node:net';

import { BeloMcpClient, BeloMcpError } from '../agent/belo-mcp';
import { applyDataSource } from '../agent/data-source';
import { seedWorld } from '../agent/seed';

const TOKEN = 'token-de-prueba';
const calls: string[] = [];

const BALANCES = {
  data: [
    { currencyCode: 'ARGt', name: 'Argentine Peso Token', type: 'fiat_token', decimals: 2, available: '150000.00', earned: { total: '0', today: '0', month: '0' }, yield: { rate: '19.00%' } },
    { currencyCode: 'USDT', name: 'Tether USD', type: 'stablecoin', decimals: 6, available: '25.500000', earned: { total: '0', today: '0', month: '0' }, yield: { rate: '3.32%', extraYield: '6.67%', totalYield: '10.00%' } },
    { currencyCode: 'USDC', name: 'USD Coin', type: 'stablecoin', decimals: 6, available: '4.500000', earned: { total: '0', today: '0', month: '0' }, yield: { rate: '2.32%' } },
    { currencyCode: 'BTC', name: 'Bitcoin', type: 'crypto', decimals: 8, available: '0.00100000', earned: { total: '0', today: '0', month: '0' }, yield: { rate: '0.10%' } },
  ],
};
const TRANSACTIONS = {
  data: [
    { id: 'tx1', type: 'deposit', status: 'success', currency: 'USDT', amount: '1200.00', createdAt: '2026-11-03T14:00:00Z', receipt: { counterparty: { name: 'Acme Inc.' } } },
    { id: 'tx2', type: 'transfer', status: 'success', currency: 'ARGt', amount: '260000.00', createdAt: '2026-11-05T10:00:00Z', receipt: { counterparty: { name: 'Martín Gómez' } } },
    { id: 'tx3', type: 'withdrawal', status: 'failed', currency: 'ARGt', amount: '999.00', createdAt: '2026-11-06T10:00:00Z' },
    { id: 'tx4', type: 'swap', status: 'success', currency: 'BTC', amount: '0.001', createdAt: '2026-11-07T10:00:00Z' },
  ],
  pagination: { total: 4, limit: 100, currentPage: 1, nextPage: null, prevPage: null },
};

const readBody = (req: IncomingMessage) => new Promise<string>((ok) => {
  let b = '';
  req.on('data', (c) => (b += c));
  req.on('end', () => ok(b));
});

const server = createServer(async (req, res) => {
  if (req.headers.authorization !== `Bearer ${TOKEN}`) return res.writeHead(401).end();
  const msg = JSON.parse(await readBody(req)) as { id?: number; method: string; params?: { name?: string } };
  calls.push(msg.params?.name ? `${msg.method}:${msg.params.name}` : msg.method);
  if (msg.id === undefined) return res.writeHead(202).end();
  let result: unknown;
  if (msg.method === 'initialize') result = { protocolVersion: '2025-06-18', capabilities: { tools: {} }, serverInfo: { name: 'belo-falso', version: '0' } };
  else if (msg.params?.name === 'belo_get_balances') result = { content: [{ type: 'text', text: JSON.stringify(BALANCES) }] };
  else if (msg.params?.name === 'belo_list_transactions') result = { content: [{ type: 'text', text: JSON.stringify(TRANSACTIONS) }] };
  else result = { isError: true, content: [{ type: 'text', text: 'herramienta desconocida' }] };
  // El MCP real puede responder por eventos (text/event-stream): se prueba ese camino.
  res.writeHead(200, { 'content-type': 'text/event-stream', 'mcp-session-id': 'sesion-1' });
  res.end(`event: message\ndata: ${JSON.stringify({ jsonrpc: '2.0', id: msg.id, result })}\n\n`);
});

function check(cond: unknown, what: string) {
  if (!cond) {
    console.error(`✗ ${what}`);
    process.exitCode = 1;
  } else console.log(`✓ ${what}`);
}

async function main() {
  await new Promise<void>((ok) => server.listen(0, '127.0.0.1', ok));
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/mcp`;

  // 1. Con el interruptor en «simulada» (por defecto) no se toca nada.
  delete process.env.BELI_DATA_SOURCE;
  const sim = await applyDataSource(seedWorld());
  check(sim.dataSource?.kind === 'simulada' && sim.balances.ARS === 100000, 'Simulada por defecto: la cuenta de ejemplo queda igual');

  // 2. Con «belo» pero sin token, sigue simulada.
  process.env.BELI_DATA_SOURCE = 'belo';
  delete process.env.BELO_MCP_TOKEN;
  check((await applyDataSource(seedWorld())).dataSource?.kind === 'simulada', 'Sin token, aunque se pida belo, queda la simulada');

  // 3. Con «belo» y token: lee el MCP y vuelca saldos, rendimiento y movimientos.
  process.env.BELO_MCP_TOKEN = TOKEN;
  const real = await applyDataSource(seedWorld(), new BeloMcpClient(TOKEN, url));
  check(real.dataSource?.kind === 'belo' && real.dataSource.readOnly, 'Con token: fuente belo, solo lectura');
  check(real.balances.ARS === 150000 && real.balances.USD === 30, `Saldos: ARGt → $ ${real.balances.ARS}, USDT + USDC → USD ${real.balances.USD}`);
  check(real.fx.apyEstimated.ARS === 19 && real.fx.apyEstimated.USD === 10, 'Rendimiento: 19 % pesos y 10 % dólar digital (con el extra)');
  check(real.movements.length === 2, `Movimientos: ${real.movements.length} (se saltean el fallido y el de BTC)`);
  const acme = real.movements.find((m) => m.title === 'Acme Inc.');
  check(acme?.amount.amount === 1200 && acme.fromAbroad, 'Un depósito en dólares entra como cobro del exterior');
  check(real.movements.find((m) => m.title === 'Martín Gómez')?.amount.amount === -260000, 'Una transferencia sale en negativo');
  check(calls.includes('notifications/initialized') && calls.includes('tools/call:belo_get_balances'), 'Abre la sesión MCP y llama las herramientas de lectura');

  // 4. Nunca llama algo que mueva plata.
  let refused = false;
  try {
    await new BeloMcpClient(TOKEN, url).read('belo_send_transfer' as never);
  } catch (e) {
    refused = e instanceof BeloMcpError;
  }
  check(refused && !calls.some((c) => /send|pay|swap|convert|pix_payout/.test(c)), 'Una herramienta que mueve plata se rechaza antes de salir');

  // 5. Si belo no responde o el token no sirve, sigue con la simulada y lo dice.
  const down = await applyDataSource(seedWorld(), new BeloMcpClient('token-malo', url));
  check(down.dataSource?.kind === 'simulada' && /No pude leer belo/.test(down.dataSource.note ?? '') && down.balances.ARS === 100000, 'Token inválido: vuelve a la simulada y avisa');

  server.close();
  if (process.exitCode) console.error('\nLa prueba del interruptor falló.');
  else console.log('\nEl interruptor funciona: simulada por defecto, belo real (solo lectura) con BELI_DATA_SOURCE=belo.');
}

void main();
