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

## Parte real de la demo (propuesta)
Un modelo de IA que llama herramientas con estos nombres sobre datos simulados, o sobre el sandbox si lo dan el viernes. Candidato: el audio de la charla → `voice.transcribe` + `memory.save` + `account.activity`.
