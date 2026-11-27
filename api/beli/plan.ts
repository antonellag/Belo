/** POST /api/beli/plan { world, answers: [{ questionId, answer }] } → propuesta de plan con su salud. */
import { proposePlan, type Answer } from '../../agent/flows';
import { handler, HttpError, json, readBody, requireMethod } from '../../agent/http';

const run = handler(async (req) => {
  requireMethod(req, 'POST');
  const { world, answers = [] } = await readBody<{ answers?: Answer[] }>(req);
  if (!Array.isArray(answers) || answers.some((a) => typeof a?.questionId !== 'string' || typeof a?.answer !== 'string')) {
    throw new HttpError(400, 'invalid_answers', 'answers tiene que ser una lista de { questionId, answer }.');
  }
  return json(await proposePlan(world, answers));
});

export const POST = run;
export const OPTIONS = run;
