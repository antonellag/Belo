/**
 * Bucle del agente con Claude (Messages API + herramientas propias).
 *
 * Por qué Messages API y no Managed Agents: las herramientas trabajan sobre el estado simulado que viaja
 * en cada pedido y el motor de reglas tiene que correr en nuestro backend (funciones de Vercel, sin estado).
 *
 * Dos caminos para llegar a Claude, con el interruptor BELI_PROVIDER:
 *  - "anthropic" (por defecto): la API de Anthropic con ANTHROPIC_API_KEY.
 *  - "vertex": Claude en Google Cloud (Vertex AI), pagado con créditos de Google Cloud.
 *    Usa ANTHROPIC_VERTEX_PROJECT_ID, CLOUD_ML_REGION (por defecto "global") y, en Vercel,
 *    GOOGLE_SERVICE_ACCOUNT_JSON (el JSON de la cuenta de servicio). En la compu alcanza con
 *    `gcloud auth application-default login`.
 */
import Anthropic from '@anthropic-ai/sdk';
import { AnthropicVertex } from '@anthropic-ai/vertex-sdk';
import { GoogleAuth } from 'google-auth-library';

import { SYSTEM_PROMPT } from './prompts';
import { runTool, toolDefinitions, type RunContext, type ToolName } from './tools';

export const MODEL = process.env.BELI_MODEL || 'claude-opus-5-5';
export const PROVIDER: 'anthropic' | 'vertex' = process.env.BELI_PROVIDER === 'vertex' ? 'vertex' : 'anthropic';
const PROVIDER_NAME = PROVIDER === 'vertex' ? 'Claude en Google Cloud' : 'la API de Claude';

/** Tiempo máximo de todo el bucle. Las funciones de Vercel cortan a los 60 s. */
const DEADLINE_MS = 50_000;

export class AgentUnavailable extends Error {}

let client: Anthropic | null = null;
let vertex: AnthropicVertex | null = null;

/** Hay IA si hay credenciales del camino elegido y no se pidió el modo guion. */
export function agentAvailable() {
  if (process.env.BELI_MODE === 'guion') return false;
  if (PROVIDER === 'vertex') return !!process.env.ANTHROPIC_VERTEX_PROJECT_ID;
  return !!(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);
}

function getClient() {
  if (!client) client = new Anthropic({ timeout: 45_000, maxRetries: 1 });
  return client;
}

function getVertex() {
  if (!vertex) {
    // En Vercel no hay archivo de credenciales: la cuenta de servicio viaja como JSON en una variable.
    const json = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
    vertex = new AnthropicVertex({
      projectId: process.env.ANTHROPIC_VERTEX_PROJECT_ID,
      region: process.env.CLOUD_ML_REGION || 'global',
      timeout: 45_000,
      maxRetries: 1,
      ...(json ? { googleAuth: new GoogleAuth({ scopes: 'https://www.googleapis.com/auth/cloud-platform', credentials: JSON.parse(json) }) } : {}),
    });
  }
  return vertex;
}

/** Vertex no tiene el respaldo automático del lado del servidor (fallbacks); si rechaza el nivel de esfuerzo, se reintenta sin él. */
let vertexEffort = true;

/** Tokens usados desde que arrancó el proceso (para medir costos en las evals). */
export const usageTotals = { calls: 0, input: 0, output: 0, cacheRead: 0, cacheWrite: 0 };

function track(r: Anthropic.Beta.Messages.BetaMessage) {
  usageTotals.calls++;
  usageTotals.input += r.usage.input_tokens ?? 0;
  usageTotals.output += r.usage.output_tokens ?? 0;
  usageTotals.cacheRead += r.usage.cache_read_input_tokens ?? 0;
  usageTotals.cacheWrite += r.usage.cache_creation_input_tokens ?? 0;
  return r;
}

/** timeoutMs: lo que queda del plazo del bucle; sin reintentos para no pasarse de los 60 s de Vercel. */
type ReqOpts = { timeout: number; maxRetries: number } | undefined;

async function create(params: Anthropic.Beta.Messages.MessageCreateParamsNonStreaming, effort: 'low' | 'medium' | 'high', timeoutMs?: number) {
  const opts: ReqOpts = timeoutMs ? { timeout: timeoutMs, maxRetries: 0 } : undefined;
  return track(await createRaw(params, effort, opts));
}

async function createRaw(params: Anthropic.Beta.Messages.MessageCreateParamsNonStreaming, effort: 'low' | 'medium' | 'high', opts: ReqOpts) {
  if (PROVIDER === 'anthropic') {
    return getClient().beta.messages.create({
      ...params,
      output_config: { effort },
      // Si el modelo declina por un falso positivo de seguridad, la API reintenta con otro modelo.
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
    }, opts);
  }
  if (vertexEffort) {
    try {
      return await getVertex().beta.messages.create({ ...params, output_config: { effort } }, opts);
    } catch (e) {
      if (!(e instanceof Anthropic.BadRequestError)) throw e;
      vertexEffort = false;
    }
  }
  return getVertex().beta.messages.create(params, opts);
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
  if (!agentAvailable()) throw new AgentUnavailable(`Sin credenciales de ${PROVIDER_NAME}.`);
  const started = Date.now();
  const messages: Anthropic.Beta.Messages.BetaMessageParam[] = [{ role: 'user', content: prompt }];
  const defs = toolDefinitions(tools);
  let lastText = '';

  for (let turn = 0; turn < maxTurns; turn++) {
    // Cada pedido usa solo lo que queda del plazo: si se pasa, cae al modo guion en vez de cortar en Vercel (504).
    const left = DEADLINE_MS - (Date.now() - started);
    if (left < 4_000) {
      if (!ctx.reply && !lastText) throw new AgentUnavailable('Se terminó el tiempo para responder.');
      break;
    }
    let response: Anthropic.Beta.Messages.BetaMessage;
    try {
      response = await create(
        {
          model: MODEL,
          max_tokens: 16000,
          system: [{ type: 'text', text: SYSTEM_PROMPT, cache_control: { type: 'ephemeral' } }],
          tools: defs,
          messages,
        },
        effort,
        left,
      );
    } catch (e) {
      if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) throw new AgentUnavailable(`Las credenciales de ${PROVIDER_NAME} no son válidas o no tienen permiso.`);
      if (e instanceof Anthropic.RateLimitError) throw new AgentUnavailable(`${PROVIDER_NAME} está saturada.`);
      if (e instanceof Anthropic.APIError) throw new AgentUnavailable(`Error de ${PROVIDER_NAME} (${e.status ?? 'sin estado'}).`);
      throw new AgentUnavailable(`No se pudo conectar con ${PROVIDER_NAME}: ${e instanceof Error ? e.message.slice(0, 120) : 'error desconocido'}.`);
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

/**
 * Un pedido de un solo paso que devuelve datos con forma fija: le pide a Claude que use una herramienta
 * y devuelve lo que puso en ella (algunos modelos no aceptan forzarla con tool_choice). Sirve para leer una foto (ticket) junto con una indicación.
 */
export async function extract<T>({ system, content, tool, effort = 'low' }: { system: string; content: Anthropic.Beta.Messages.BetaContentBlockParam[]; tool: Anthropic.Beta.Messages.BetaTool; effort?: 'low' | 'medium' | 'high' }): Promise<T> {
  if (!agentAvailable()) throw new AgentUnavailable(`Sin credenciales de ${PROVIDER_NAME}.`);
  let response: Anthropic.Beta.Messages.BetaMessage;
  try {
    response = await create({ model: MODEL, max_tokens: 4000, system: `${system}\nRespondé SIEMPRE usando la herramienta ${tool.name}, sin texto aparte.`, tools: [tool], messages: [{ role: 'user', content }] }, effort);
  } catch (e) {
    if (e instanceof Anthropic.APIError) throw new AgentUnavailable(`Error de ${PROVIDER_NAME} (${e.status ?? 'sin estado'}): ${e.message.slice(0, 200)}`);
    throw new AgentUnavailable(`No se pudo conectar con ${PROVIDER_NAME}.`);
  }
  if (response.stop_reason === 'refusal' || response.stop_reason === 'max_tokens') throw new AgentUnavailable('El modelo no pudo leer el pedido.');
  const use = response.content.find((b): b is Anthropic.Beta.Messages.BetaToolUseBlock => b.type === 'tool_use' && b.name === tool.name);
  if (!use) throw new AgentUnavailable('El modelo no devolvió datos.');
  return use.input as T;
}
