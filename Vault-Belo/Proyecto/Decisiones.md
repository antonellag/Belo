---
tags: [belo, proyecto, decisiones]
actualizado: 2026-11-26
---

# Decisiones

Cada decisión con su porqué, para poder explicarla en la presentación.

## 2026-11-25 · Una historia, no diez funciones
- **Decisión:** construir una sola historia de producto alrededor de un freelancer que cobra en dólares.
- **Por qué:** Mercado Pago ya tiene asistente general desde enero. El terreno de Belo es la plata en varias monedas y entre países. Ver [[Mercado agentic banking]].

## 2026-11-25 · Del "contame qué querés" al diagnóstico (v1 → v2)
- **Decisión:** empezar analizando ingresos y gastos, no pidiéndole reglas al usuario.
- **Por qué:** si la persona no sabe qué necesita, usa el 10% de la herramienta. Mostrar su propio comportamiento genera el valor antes de pedir esfuerzo.

## 2026-11-25 · Sueldo propio como diferencial
- **Decisión:** convertir ingresos irregulares en un sueldo fijo en pesos el 1° de cada mes, con colchón en dólares y aguinaldo propio.
- **Por qué:** es el dolor emocional del freelancer (no sabe cuánto va a cobrar) y la cuota del monotributo ya incluye jubilación y obra social, así que el "recibo" cierra solo.

## 2026-11-25 · Monotributo dentro del plan
- **Decisión:** el asistente detecta cobros con Factura E y pregunta si es monotributista; no se asume.
- **Por qué:** casi nadie se arma un apartado de impuestos solo, pero no todos lo necesitan.

## 2026-11-25 · Asistente siempre presente con personaje (v2 → v3)
- **Decisión:** un globito flotante con voz y chat, y un personaje con emociones: Beli.
- **Por qué:** la presencia constante hace que se sienta un asistente, no una función. Los audios son naturales en Argentina.

## 2026-11-25 · Diagnóstico automático en la cuenta
- **Decisión:** el diagnóstico aparece solo al tocar el saldo, junto con el perfil que se completa de a poco.
- **Por qué:** menos fricción que un onboarding de varias pantallas.

## 2026-11-25 · Metas sin límite, con salud del plan
- **Decisión:** separar **base** (fondo de emergencia, jubilación, impuestos) y **metas** (compras y viajes con fecha), sin tope de cantidad.
- **Por qué:** limitar a 3 se sentía restrictivo. La viabilidad se cuida con un indicador de salud y el ánimo de Beli.

## 2026-11-25 · Tarjeta de Beli
- **Decisión:** una tarjeta virtual separada, con plata asignada y límites, que Beli usa sola.
- **Por qué:** es el modelo de WeChat Pay (tarjeta exclusiva para agentes) y permite autonomía sin darle la cuenta entera. Ver [[China y Asia]].

## 2026-11-25 · Sin ubicación
- **Decisión:** no pedir ubicación para categorizar; preguntar lo ambiguo una vez y recordarlo.
- **Por qué:** permiso sensible en una marca con la confianza golpeada, y casi no hace falta.

## 2026-11-25 · Estética negra premium
- **Decisión:** negro, vidrio, bordes redondeados y animaciones, con el violeta y la sonrisa menta de Belo como acentos.
- **Por qué:** más premium y joven, sin perder reconocimiento de marca. Ver [[Dirección visual]].

## 2026-11-25 · Ayuda y notificaciones viven dentro de Beli
- **Decisión:** sacar los botones sueltos de ayuda (?) y campana del inicio. Beli concentra la ayuda y los avisos, con un contador en el globito.
- **Por qué:** hoy el inicio de Belo tiene tres botones arriba (ayuda, otro ícono y campana). Un solo lugar para preguntar y enterarse refuerza a Beli como asistente y limpia la pantalla.

## 2026-11-25 · Metas como evolución de las Alcancías
- **Decisión:** presentar base y metas como la evolución de las Alcancías que Belo ya tiene, no como algo nuevo.
- **Por qué:** hoy la alcancía pide elegir categoría y moneda sin guía, y marca como "Sugerida" la tasa más alta (ARGt). Con Beli, la moneda sale de cuándo se usa la plata y el rendimiento siempre es "estimado".

## 2026-11-25 · Presentación como web animada, archivo local
- **Decisión:** la presentación es una web con intro (cubo de vidrio líquido que se convierte en Beli, una sola frase de voz) y capítulos con scroll al estilo flowty.co.
- **Por qué:** muestra la nueva identidad en movimiento. Queda como archivo local porque usa el logo y capturas reales de Belo; se publica solo si Anto lo decide.

## 2026-11-25 · App móvil con Expo
- **Decisión:** construir la app con Expo SDK 58 (React Native + TypeScript), empezando por el inicio de sesión.
- **Por qué:** un solo código para iPhone, Android y web; se prueba con Expo Go sin Xcode (no está instalado) y la versión web sirve para el jurado. Detalle en [[Arquitectura de la app]].

## 2026-11-25 · Movimiento con mesura
- **Decisión:** una sola animación protagonista por pantalla; el resto, respuesta sutil al toque.
- **Por qué:** Anto sintió que la home del prototipo tenía demasiados estímulos.

## 2026-11-25 · Boca de Beli sin borde
- **Decisión:** la sonrisa turquesa va lisa, sin halo alrededor.
- **Por qué:** pedido de Anto al ver la app.

## 2026-11-26 · El motor de reglas decide, no la IA
- **Decisión:** Claude propone y explica, pero cada operación pasa por un motor de reglas en código que decide si se hace sola, espera aprobación o se bloquea. Las cuentas de plata también las hace el código.
- **Por qué:** la consigna pide reglas claras y control humano. Si la IA se equivoca, el motor la frena igual. Es el mejor argumento de confianza para Belo.

## 2026-11-26 · Modo guion
- **Decisión:** si no hay IA disponible, cada flujo responde con las mismas operaciones y reglas, con textos armados.
- **Por qué:** la demo en vivo no se puede caer por la red o por la API.

## 2026-11-26 · Recorrido de la demo
- **Decisión:** inicio de sesión → novedad de Beli con color → mensaje de Beli en la home → diagnóstico y preguntas → plan → cobro de USD 1.500 repartido → aprobación → meta cumplida y meta nueva → recomendaciones de precio.
- **Por qué:** lo definió Anto. Muestra los tres requisitos en una sola historia, y pagar una meta y pedir la siguiente invita a seguir usando la billetera.

## 2026-11-26 · Messages API con herramientas propias
- **Decisión:** el agente corre en funciones de Vercel con la Messages API de Claude y herramientas propias, sobre una cuenta simulada que viaja en cada pedido.
- **Por qué:** el motor de reglas tiene que correr en nuestro backend, y así cuando llegue el MCP solo cambia la implementación de las herramientas.

## 2026-11-27 · Beli Card: la plata del agente, para todo lo que hace sola
- **Decisión:** la Beli Card es un saldo propio del agente que rinde, paga suscripciones y metas dentro de un presupuesto mensual y se puede congelar. Belo Lux es la tarjeta de la persona.
- **Por qué:** deja una regla simple de confianza (lo de la Beli Card lo maneja Beli, lo demás no sin tu OK), limita el daño si algo sale mal y genera uso diario. Se habla de "rendimiento" y no de "inversiones" para no necesitar un socio CNV en la demo.

