---
tags: [belo, presentacion]
actualizado: 2026-11-27
---

# Guion de demo

La demo se hace en la **app** (versión web en el marco de celular, o el teléfono con Expo Go). Usuaria: Anto ($antogisegon), diseñadora freelance monotributista que cobra en dólares. Antes de empezar: **Tu perfil → Reiniciar demo** (o "Reiniciar demo" arriba del marco).

## Estructura del pitch (lo que pidieron en la preparación)
| Tiempo | Qué | En Beli |
|---|---|---|
| 30 s | La persona y su dolor | Anto cobra en dólares, sin jefe ni sueldo fijo: muchas monedas, muchas decisiones, nadie que le explique. |
| 2 min | Demo del camino feliz hasta el momento WOW | El cobro de USD 1.500 repartido solo, con el sueldo esperando su Face ID. Sin configuraciones previas. |
| 1 min | Por qué IA y métricas | La IA propone, las reglas deciden, vos aprobás. **20 de 20 casos difíciles** con Sonnet (seguridad, no inventar, cuentas exactas, control humano). |
| 1 min | Viabilidad | ≈ USD 0,01 por interacción con IA; ≈ USD 0,45 por usuario activo por mes (supuesto de 40 usos). Lo paga belo con más plata rindiendo adentro y uso semanal. |
| 30 s | Próximos pasos y cierre | Enchufar el MCP de belo, ARCA y precios reales. «Por primera vez, Anto tiene aguinaldo». |

- **No mostrar código** en pantalla.
- **Plan B:** grabar un video de la demo en la compu antes del domingo, por si falla internet o la API.
- **Un solo flujo impecable:** los extras (Floripa, Air, préstamo) solo si sobra tiempo.

## Recorrido principal (≈ 4 minutos)
| Tiempo | Momento | Qué se hace | Qué mostrar |
|---|---|---|---|
| 0:00 | El problema | — | Cobra en dólares, un mes cobra 3 veces más que otro, no sabe cuánto separar |
| 0:20 | Entrar | Iniciar sesión con Google | — |
| 0:30 | ¡Conocé a Beli! | Elegir el color | La orbe viva y sus 4 reglas |
| 0:45 | Beli te conoce | Llegar a la home | Beli analiza sola y deja su mensaje; el globito con 1 |
| 1:00 | Diagnóstico y preguntas | Tocar el aviso → charla | 4 hallazgos; preguntas de a una (monotributo, alquiler, cuánto necesita, metas) |
| 1:30 | El plan | "Ver y activar mi plan" | Sueldo propio, Beli Card para suscripciones, base y metas, salud "Sano"; activar con Face ID = **firmar las reglas** |
| 2:00 | **Operación de punta a punta** | Tu perfil → Demo → "Llega un cobro de USD 1.500" | Beli separa sola impuestos, Beli Card, base, metas y colchón; **pasar el sueldo a pesos y comprar la notebook esperan tu OK** porque superan USD 500 |
| 2:30 | Control humano | Aprobar la compra con Face ID | La tarjeta dice qué, por qué, con cuánta plata y qué regla aplicó; "Cómo lo hice" con las herramientas del MCP |
| 2:45 | Meta cumplida | — | "¿Cuál es tu próxima meta?" → licuadora |
| 3:00 | Beli recomienda | — | Dónde está más barata y "se viene Black Friday" |
| 3:15 | Beli Card | Demo → "Llegan las suscripciones del mes" | Paga 4 sola con su presupuesto y propone dar de baja las 2 que no usás |
| 3:30 | Monotributo | Demo → "Vence el monotributo" | Paga la cuota desde Impuestos y avisa: "estás al 99% del tope de la D; en enero te conviene la E". La recategorización la hacés vos |
| 3:50 | Invertir sin pensar | Finanzas → Mercado → "Que Beli lo arme" (Bitcoin) → aprobar | Arma USD 30 por mes, pide el OK una vez y hace la primera compra |
| 4:10 | Agente que trabaja solo | Demo → "Empieza un mes nuevo" y "Resumen del domingo" | Compra sola el Bitcoin del mes ("es la inversión que aprobaste") y deja el resumen de la semana con propuestas |
| 4:40 | Cierre | Tarjetas | La vitrina 3D y la Beli Card: "lo que está en la Beli Card lo maneja Beli; lo de tu cuenta, no lo toca sin tu OK" |

## Ensayo del 27/11 (con IA, Claude Sonnet)
Recorrido completo en el navegador, de «Reiniciar demo» al resumen del domingo. Funciona de punta a punta. Lo que apareció y se arregló:
- **Las respuestas a las preguntas no se guardaban**: la IA nombraba las preguntas a su manera y el motor no las reconocía (monotributo, alquiler, cuánto necesita, metas). Ahora se reconocen por su tema y la del monotributo siempre ofrece las categorías.
- **Rangos en dólares** en «¿cuánto necesitás para vivir?» se leían como pesos. Ahora «USD 600 a 900» queda como $ 1.088.000.
- **La tarjeta del monotributo** decía «vence el 20» después de pagar. Ahora dice «pagada este mes».

Tips para el domingo:
- Manejar la demo una sola persona: dos clics a la vez cortan el login.
- Cada respuesta con IA tarda 5 a 12 segundos: hablar mientras Beli trabaja ("Beli está mirando tu cuenta…").
- Para presentar con Opus, borrar `BELI_MODEL` de `.env.local` y reiniciar el backend.

## Extras si hay tiempo
- **Pedidos por Air**: Air → «Pedile algo a Beli» → tocar «Dividir el ticket del bar» (o subir una foto real) → «Pedírselo a Beli» → «Mandar a sus Belis». Después «Prestarle a Cami» → «Prestar con Face ID» y, si hay tiempo, «Empieza un mes nuevo» para que vuelva la primera cuota sola. Frase: "Le saqué foto al ticket, le dije quién pidió qué y las Belis se arreglaron solas; cada una aprobó lo suyo".
- **Belis que negocian (Floripa)**: Tu perfil → Demo → «Organizar Floripa con Lu y Cami». Abrir la novedad de Beli, mostrar la charla entre Belis, **Firmar** (Face ID). Después «Empieza un mes nuevo» (aporta sola) y «Volvieron de Floripa» (cuentas cerradas y comparación de costos). Frase: "Beli negocia con las Belis de tus amigas; vos solo firmás".
- **Belo Air**: Enviar dinero (radar, brillo arriba, encuentra a Lucía, Face ID).
- **QR en Brasil**: Escanear → Tipo de cambio → Brasil → paga R$ 32 con dólares.
- **Finanzas**: Cuenta con lo que logró Beli.
- **Descubrir**: Pagar servicios (expensas) y Beneficios con filtros.

## Frase de cierre
"Por primera vez, Anto tiene un sueldo fijo y un agente que trabaja para ella, sin perder el control."

Ver [[Estructura de la presentación]], [[Agente Beli]] y [[Mapa de la app]].
