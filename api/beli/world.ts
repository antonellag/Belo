/** GET /api/beli/world → estado inicial (cuenta simulada, o la real de belo si el interruptor está en belo) y si el agente tiene IA. */
import { handler, json, requireMethod } from '../../agent/http';
import { agentAvailable, MODEL, PROVIDER } from '../../agent/runner';
import { applyDataSource } from '../../agent/data-source';
import { seedWorld } from '../../agent/seed';

const run = handler(async (req) => {
  requireMethod(req, 'GET');
  const world = await applyDataSource(seedWorld());
  return json({ world, engine: agentAvailable() ? 'claude' : 'guion', model: agentAvailable() ? MODEL : null, provider: agentAvailable() ? PROVIDER : null });
});

export const GET = run;
export const OPTIONS = run;
