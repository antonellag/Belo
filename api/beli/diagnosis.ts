/** POST /api/beli/diagnosis { world } → diagnóstico de la cuenta, preguntas y mensaje para la home. */
import { diagnose } from '../../agent/flows';
import { handler, json, readBody, requireMethod } from '../../agent/http';

const run = handler(async (req) => {
  requireMethod(req, 'POST');
  const { world } = await readBody(req);
  return json(await diagnose(world));
});

export const POST = run;
export const OPTIONS = run;
