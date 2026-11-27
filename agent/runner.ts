/**
 * Bucle del agente con Claude (Messages API + herramientas propias).
 *
 * Por qué Messages API y no Managed Agents: las herramientas trabajan sobre el estado simulado que viaja
 * en cada pedido y el motor de reglas tiene que correr en nuestro backend (funciones de Vercel, sin estado).
 */
import Anthropic from '@anthropic-ai/sdk';

import { SYSTEM_PROMPT } from './prompts';
import { runTool, toolDefinitions, type RunContext, type ToolName } from './tools';

export const MODEL = process.env.BELI_MODEL || 'claude-opus-5-5';

/** Tiempo máximo de todo el bucle. Las funciones de Vercel cortan a los 60 s. */
const DEADLINE_MS = 50_000;

export class AgentUnavailable extends Error {}

let client: Anthropic | null = null;

/** Hay IA si hay credenciales y no se pidió el modo guion. */
export function agentAvailable() {
  if (process.env.BELI_MODE === 'guion') return false;
  return !!(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);
}

function getClient() {
  if (!client) client = new Anthropic({ timeout: 45_000, maxRetries: 1 });
  return client;
}

type RunOptions = {
  tools: ToolName[];
  /** Tarea y datos del pedido. */
  prompt: string;
  ctx: RunContext;
  effort?: 'low' | 'medium' | 'high';
  maxTurns?: number;
  /** Corta el bucle apenas se cumple (ej.: ya respondió). */
  done?: (ctx: RunContext) => boolean;
};

/** Corre el agente hasta que responde. Si la API falla, tira AgentUnavailable y el flujo usa el modo guion. */
export async function runAgent({ tools, prompt, ctx, effort = 'low', maxTurns = 8, done = (c) => !!c.reply }: RunOptions) {
  if (!agentAvailable()) throw new AgentUnavailable('Sin credenciales de la API de Claude.');
  const started = Date.now();
  const messages: Anthropic.Beta.Messages.BetaMessageParam[] = [{ role: 'user', content: prompt }];
  const defs = toolDefinitions(tools);
  let lastText = '';

  for (let turn = 0; turn < maxTurns; turn++) {
    if (Date.now() - started > DEADLINE_MS) break;
    let response: Anthropic.Beta.Messages.BetaMessage;
    try {
      response = await getClient().beta.messages.create({
        model: MODEL,
        max_tokens: 16000,
        system: [{ type: 'text', text: SYSTEM_PROMPT, cache_control: { type: 'ephemeral' } }],
        tools: defs,
        messages,
        output_config: { effort },
        // Si el modelo declina por un falso positivo de seguridad, la API reintenta con otro modelo.
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
      });
    } catch (e) {
      if (e instanceof Anthropic.AuthenticationError) throw new AgentUnavailable('La clave de la API de Claude no es válida.');
      if (e instanceof Anthropic.RateLimitError) throw new AgentUnavailable('La API de Claude está saturada.');
      if (e instanceof Anthropic.APIError) throw new AgentUnavailable(`Error de la API de Claude (${e.status ?? 'sin estado'}).`);
      throw new AgentUnavailable('No se pudo conectar con la API de Claude.');
    }

    if (response.stop_reason === 'refusal') throw new AgentUnavailable('El modelo no quiso responder.');
    messages.push({ role: 'assistant', content: response.content });

    for (const block of response.content) if (block.type === 'text' && block.text.trim()) lastText = block.text.trim();
    const toolUses = response.content.filter((b): b is Anthropic.Beta.Messages.BetaToolUseBlock => b.type === 'tool_use');
    if (response.stop_reason === 'pause_turn') continue;
    if (!toolUses.length) break;

    const results: Anthropic.Beta.Messages.BetaToolResultBlockParam[] = toolUses.map((t) => {
      const r = runTool(ctx, t.name, t.input);
      return { type: 'tool_result', tool_use_id: t.id, content: r.content, is_error: r.isError };
    });
    messages.push({ role: 'user', content: results });
    if (done(ctx)) break;
  }

  if (!ctx.reply && lastText) ctx.reply = { text: lastText.slice(0, 600), mood: 'tranqui', quickReplies: [] };
  return { elapsedMs: Date.now() - started };
}
