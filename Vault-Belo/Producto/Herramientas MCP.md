---
tags: [belo, producto, tecnico]
actualizado: 2026-11-25
---

# Herramientas MCP

## Las 8 de Belo (V1.0, 7/10/2026)
| Herramienta | Para qué |
|---|---|
| `auth.sign_in` | Iniciar sesión con Belo |
| `account.balances` | Saldos |
| `account.yields` | Rendimientos |
| `account.activity` | Actividad |
| `exchange.fx` | Cambio de monedas |
| `ramp.fiat_crypto` | Entrada y salida fiat ↔ cripto |
| `card.manage` | Emitir, usar y congelar tarjeta |
| `transaction.approve` | Aprobar transacciones |

Marcadas como próximas por Belo: Pix desde el agente, límites de tarjeta, permisos por agente y alertas proactivas.

## Las que proponemos sumar
| Herramienta | Para qué | Pantalla |
|---|---|---|
| `memory.save` | Guardar y borrar lo que el asistente aprende | Cuenta, charla, control |
| `voice.transcribe` | Entender audios | Charla |
| `commerce.search` | Buscar y comparar precios | Compra |
| `agent.mandate` | Límites de lo que el agente hace solo | Tarjeta, avisos, control |
| `invest.profile` / `invest.order` | Perfil del inversor e inversión vía socio CNV | Tarjeta |
| `doc.read` | Leer resúmenes de otras cuentas | Cuenta |
| `agents.negotiate` | Que la Beli negocie con las Belis de otras personas (con firma de cada una) | Charla |
| `air.split` | Dividir, vaquitas y préstamos con cuotas entre personas cerca por Belo Air (cada una aprueba lo suyo) | Air |
| `pockets.shared` | Pozo compartido en dólar digital entre cuentas de distintos países | Charla, Alcancía |

## Parte real de la demo
Hecha: el agente usa herramientas con estos nombres sobre datos simulados. Cuáles usa y su estado en [[Agente Beli]]. Sumamos además `account.pockets` (apartados) y `bills.list` / `bills.pay` (servicios).

## Conexión real (28/11)
- Autenticado en Claude Code de este proyecto (`belo`, https://b2b.belo.app/mcp) con la cuenta de Anto y **solo permisos de lectura**.
- Herramientas de lectura disponibles (11): `belo_get_balances`, `belo_list_transactions`, `belo_get_transaction`, `belo_list_contacts`, `belo_get_contact`, `belo_get_deposit_addresses`, `belo_list_vaults`, `belo_get_vault`, `belo_get_transfer_networks`, `belo_find_pix_recipient`, `belo_get_pix_payout_price`. Las de pagos, transferencias y conversiones no se habilitaron.
- La cuenta está en cero; las tasas anuales que informa: ARGt 19 %, USDT 3,32 % + 6,67 % extra (10 %), USDC 2,32 %, BRAt 17,30 %. La demo usa 19 % y 10 %.
- **Interruptor en el código** (`agent/data-source.ts`, `agent/belo-mcp.ts`): `BELI_DATA_SOURCE=simulada|belo`. Con `belo` y `BELO_MCP_TOKEN`, el backend lee saldos, rendimiento y movimientos de la cuenta real por el MCP (cliente JSON-RPC propio, solo herramientas de lectura) antes de cada pedido; las operaciones se siguen simulando. Probado con un MCP falso (`npm run check:belo`, también en CI). La forma de `belo_get_balances` es la real; la de cada movimiento de `belo_list_transactions` se lee con tolerancia porque la cuenta no tenía movimientos para verla.
- **Interruptor para mostrarlo:** `/belo-real` (comando en `.claude/commands/belo-real.md`, local). La app sigue sobre la cuenta simulada: conectarla al MCP real necesita que belo dé un cliente OAuth para web (dirección de retorno propia), que hoy no existe.

