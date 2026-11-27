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
}).listen(PORT, () => {
  const mode = process.env.BELI_MODE === 'guion' || !(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN) ? 'modo guion (sin IA)' : 'con Claude';
  console.log(`Beli API en http://localhost:${PORT} · ${mode}`);
});
