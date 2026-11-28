/** GET /api/beli/world → estado inicial de la demo (cuenta simulada) y si el agente tiene IA. */
import { handler, json, requireMethod } from '../../agent/http';
import { agentAvailable, MODEL, PROVIDER } from '../../agent/runner';
import { seedWorld } from '../../agent/seed';

const run = handler((req) => {
  requireMethod(req, 'GET');
  return json({ world: seedWorld(), engine: agentAvailable() ? 'claude' : 'guion', model: agentAvailable() ? MODEL : null, provider: agentAvailable() ? PROVIDER : null });
});

export const GET = run;
export const OPTIONS = run;
