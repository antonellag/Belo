/**
 * Servidor local para probar /api sin Vercel: `npm run dev:api` (puerto 3001).
 * Lee las claves de .env.local si existe (ANTHROPIC_API_KEY, BELI_MODE, BELI_DEMO_TOKEN).
 */
import { existsSync } from 'node:fs';
import { createServer } from 'node:http';

if (existsSync('.env.local')) process.loadEnvFile('.env.local');

const ROUTES: Record<string, () => Promise<Record<string, (req: Request) => Promise<Response>>>> = {
  '/api/beli/world': () => import('../api/beli/world'),
  '/api/beli/diagnosis': () => import('../api/beli/diagnosis'),
  '/api/beli/plan': () => import('../api/beli/plan'),
  '/api/beli/chat': () => import('../api/beli/chat'),
  '/api/beli/event': () => import('../api/beli/event'),
  '/api/beli/decide': () => import('../api/beli/decide'),
  '/api/beli/ticket': () => import('../api/beli/ticket'),
  '/api/beli/air': () => import('../api/beli/air'),
};

const PORT = Number(process.env.PORT ?? 3001);

createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', `http://localhost:${PORT}`);
  const load = ROUTES[url.pathname];
  const started = Date.now();
  if (!load) {
    res.writeHead(404, { 'Content-Type': 'application/json' }).end(JSON.stringify({ error: { code: 'not_found', message: 'Ruta desconocida.' } }));
    return;
  }
  const chunks: Buffer[] = [];
  for await (const c of req) chunks.push(c as Buffer);
  const body = chunks.length ? Buffer.concat(chunks) : undefined;
  const request = new Request(url, { method: req.method, headers: req.headers as Record<string, string>, body: req.method === 'GET' || req.method === 'HEAD' ? undefined : body });
  const mod = await load();
  const fn = mod[req.method ?? 'GET'];
  const response = fn ? await fn(request) : new Response(JSON.stringify({ error: { code: 'method_not_allowed' } }), { status: 405 });
  res.writeHead(response.status, Object.fromEntries(response.headers));
  res.end(Buffer.from(await response.arrayBuffer()));
  console.log(`${req.method} ${url.pathname} → ${response.status} (${Date.now() - started} ms)`);
}).listen(PORT, async () => {
  // Se importa recién acá: el agente lee el modelo y el camino de .env.local, que se carga arriba.
  const { agentAvailable, MODEL, PROVIDER } = await import('../agent/runner');
  const mode = !agentAvailable() ? 'modo guion (sin IA)' : `con Claude (${MODEL}, ${PROVIDER === 'vertex' ? 'Google Cloud' : 'API de Anthropic'})`;
  console.log(`Beli API en http://localhost:${PORT} · ${mode}`);
});
