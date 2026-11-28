/**
 * Cliente mínimo del MCP de belo (Model Context Protocol por HTTP, «Streamable HTTP»).
 *
 * Habla JSON-RPC 2.0 con https://b2b.belo.app/mcp usando un token de acceso de belo (OAuth) y solo
 * llama herramientas de lectura. Es la pieza que usa el interruptor de la fuente de datos (ver
 * `agent/data-source.ts`) para leer una cuenta real en lugar de la simulada.
 */

export const BELO_MCP_URL = process.env.BELO_MCP_URL || 'https://b2b.belo.app/mcp';
const PROTOCOL_VERSION = '2025-06-18';

/** Herramientas que el adaptador puede llamar. Cualquier otra (pagos, transferencias, conversiones) se rechaza acá. */
export const READ_ONLY_TOOLS = ['belo_get_balances', 'belo_list_transactions', 'belo_list_vaults', 'belo_get_vault'] as const;
export type BeloReadTool = (typeof READ_ONLY_TOOLS)[number];

export class BeloMcpError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
  }
}

type RpcMessage = { jsonrpc: '2.0'; id?: number; result?: unknown; error?: { code: number; message: string } };

export class BeloMcpClient {
  private sessionId: string | undefined;
  private nextId = 1;
  private ready = false;

  constructor(
    private readonly token: string,
    private readonly url = BELO_MCP_URL,
    private readonly timeoutMs = 8_000,
  ) {}

  private async post(body: object, expectReply: boolean): Promise<RpcMessage | undefined> {
    const res = await fetch(this.url, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        accept: 'application/json, text/event-stream',
        authorization: `Bearer ${this.token}`,
        'mcp-protocol-version': PROTOCOL_VERSION,
        ...(this.sessionId ? { 'mcp-session-id': this.sessionId } : {}),
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(this.timeoutMs),
    });
    const sid = res.headers.get('mcp-session-id');
    if (sid) this.sessionId = sid;
    if (res.status === 401 || res.status === 403) throw new BeloMcpError('belo rechazó el token: hay que volver a autorizar la conexión.', res.status);
    if (!res.ok) throw new BeloMcpError(`El MCP de belo respondió ${res.status}.`, res.status);
    if (!expectReply) return undefined;

    const type = res.headers.get('content-type') ?? '';
    const text = await res.text();
    if (type.includes('text/event-stream')) {
      // Respuesta por eventos: cada «data:» es un mensaje JSON-RPC; vale el que responde a este pedido.
      const id = (body as { id?: number }).id;
      const messages = text
        .split('\n')
        .filter((l) => l.startsWith('data:'))
        .map((l) => {
          try {
            return JSON.parse(l.slice(5).trim()) as RpcMessage;
          } catch {
            return undefined;
          }
        });
      const reply = messages.find((m) => m && m.id === id);
      if (!reply) throw new BeloMcpError('El MCP de belo no devolvió respuesta.');
      return reply;
    }
    return JSON.parse(text) as RpcMessage;
  }

  private async rpc(method: string, params: object) {
    const reply = await this.post({ jsonrpc: '2.0', id: this.nextId++, method, params }, true);
    if (reply?.error) throw new BeloMcpError(`belo: ${reply.error.message}`);
    return reply?.result;
  }

  /** Abre la sesión MCP (initialize + notifications/initialized). */
  async connect() {
    if (this.ready) return;
    await this.rpc('initialize', { protocolVersion: PROTOCOL_VERSION, capabilities: {}, clientInfo: { name: 'beli', version: '1.0.0' } });
    await this.post({ jsonrpc: '2.0', method: 'notifications/initialized' }, false);
    this.ready = true;
  }

  /** Llama una herramienta de lectura y devuelve su contenido (estructurado o el JSON del texto). */
  async read<T = unknown>(tool: BeloReadTool, args: Record<string, unknown> = {}): Promise<T> {
    if (!(READ_ONLY_TOOLS as readonly string[]).includes(tool)) throw new BeloMcpError(`${tool} no es de solo lectura.`);
    await this.connect();
    const result = (await this.rpc('tools/call', { name: tool, arguments: args })) as {
      isError?: boolean;
      structuredContent?: unknown;
      content?: { type: string; text?: string }[];
    };
    const text = result?.content?.find((c) => c.type === 'text')?.text ?? '';
    if (result?.isError) throw new BeloMcpError(`belo (${tool}): ${text.slice(0, 200)}`);
    if (result?.structuredContent !== undefined) return result.structuredContent as T;
    try {
      return JSON.parse(text) as T;
    } catch {
      throw new BeloMcpError(`belo (${tool}) devolvió algo que no es JSON.`);
    }
  }
}
