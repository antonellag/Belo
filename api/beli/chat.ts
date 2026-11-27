/** POST /api/beli/chat { world, message, history? } → respuesta de Beli (texto o audio ya transcripto). */
import { chat, type ChatTurn } from '../../agent/flows';
import { handler, HttpError, json, readBody, requireMethod } from '../../agent/http';

const run = handler(async (req) => {
  requireMethod(req, 'POST');
  const { world, message, history = [] } = await readBody<{ message?: string; history?: ChatTurn[] }>(req);
  if (typeof message !== 'string' || !message.trim()) throw new HttpError(400, 'empty_message', 'Falta el mensaje.');
  const safeHistory = Array.isArray(history) ? history.filter((t) => (t?.role === 'user' || t?.role === 'beli') && typeof t.text === 'string') : [];
  return json(await chat(world, message, safeHistory));
});

export const POST = run;
export const OPTIONS = run;
