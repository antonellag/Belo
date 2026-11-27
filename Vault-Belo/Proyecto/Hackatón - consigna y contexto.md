---
tags: [belo, proyecto]
actualizado: 2026-11-26
---

# Hackatón — consigna y contexto

- **Empresa:** Belo, billetera virtual argentina ("tu dinero sin fronteras").
- **Reto:** *Banca agéntica*. Construir un agente de IA que **paga, ahorra o invierte** por la persona, con reglas claras, aprobación humana y una explicación simple de cada movimiento.
- **Para quién:** personas y negocios de Latinoamérica que manejan su plata entre varias monedas y países y quieren delegar tareas repetitivas sin perder el control.
- **Lo que ya hizo Belo:** lanzó *Agentic Banking MCP V1.0* el 7/10 (ver [[Herramientas MCP]]) y organizó una hackatón interna el 28/10. Su lema: «El agente propone. Vos decidís».
- **MCP y API:** los publican el **viernes 27/11 a las 17 h**. Hasta entonces, el agente trabaja con datos simulados que imitan sus productos (está permitido).

## Lo que todo proyecto tiene que resolver
| Requisito | Cómo lo resuelve Beli |
|---|---|
| **Reglas claras**: qué puede hacer el agente, con qué límites y presupuesto | Mandato firmado con Face ID: USD 500 por operación, USD 2.500 por mes, USD 200 de tarjeta, permisos por acción. Ver [[Agente Beli]] |
| **Control humano**: lo importante se aprueba antes | Lo que supera un límite queda "Espera tu OK" y se aprueba con Face ID |
| **Transparencia**: qué hizo, por qué y con cuánta plata | Cada operación muestra el porqué, la regla aplicada y el monto. "Cómo lo hice" muestra cada herramienta usada |

## Qué entra y qué no
- **Entra:** agentes que usan el MCP o la API de Belo, o datos simulados que imiten sus productos.
- **No entra:** agentes sin límites ni aprobación, ni soluciones que dependan de datos reales de usuarios.

## Entregable
- **Presentación (pitch y demo): domingo 29/11.**
**Pitch, demo y repositorio público.** La demo tiene que mostrar al agente ejecutando **al menos una operación de punta a punta**, con sus reglas y su explicación. En Beli: el cobro de USD 1.500 repartido según el plan.

## Cómo se evalúa (escala de 1 a 5, el top 10 pasa a la final)
| Criterio | Peso | Qué preguntan |
|---|---|---|
| Impacto en el reto | 30% | ¿Resuelve el problema real del sponsor? |
| Innovación | 20% | ¿Va más allá de lo obvio y usa la IA con intención? |
| Viabilidad técnica | 20% | ¿Funciona de punta a punta? |
| Viabilidad de implementación | 20% | ¿Belo lo podría llevar a producto pronto? |
| Presentación | 10% | ¿Se entiende el problema, la solución y para quién es? |

Las ideas de arranque que daba la consigna incluían un **agente para freelancers** que cobra, convierte, guarda lo de impuestos y paga gastos fijos: es exactamente la historia de Beli.

## Otros
- **Belotag:** registrarlo en Equipos.
- **Reto extra "Construye en Público":** publicar en redes lo que se construye y mandarlo al grupo de WhatsApp hasta el **martes 1/12**.

## Enfoque de Anto
- Rediseñar el front con una versión moderna que aplique IA a lo que ya existe y a funciones nuevas.
- Que se sienta como una app real, con el agente funcionando de verdad por detrás.
- Público objetivo: más joven, sin borrar la identidad de Belo.
- "Todo entra por los ojos": el diseño tiene que destacar, pero el agente es lo que más puntos suma.
