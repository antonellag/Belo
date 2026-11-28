---
tags: [belo, producto, app]
actualizado: 2026-11-28
---

# Mapa de la app

Todas las pantallas de la app (`mobile/`), cómo se llega, qué hacen y qué funciona de verdad en la demo. Para el código, ver [[Arquitectura de la app]]; para el agente, [[Agente Beli]].

> [!info] Qué significa "funciona"
> **Funciona**: hace la operación sobre la cuenta simulada, pasa por el backend y queda en los movimientos.
> **Simulado**: se ve y responde, pero la parte técnica de afuera (cámara, ubicación, conexión entre celulares) está fingida.
> **Próximo paso**: muestra un aviso "llega en el próximo paso del prototipo".

## Barra de abajo
| Botón | Pantalla |
|---|---|
| Inicio | Home |
| Finanzas | Portfolio y Mercado (qué te conviene comprar e invertir) |
| QR (centro) | Pagar con QR |
| Tarjetas | Vitrina de tarjetas |
| Descubrir | Acciones y Beneficios |

## 1. Entrar
| Pantalla | Ruta | Qué hace | Estado |
|---|---|---|---|
| Carga | — | Fondo violeta con el logo de belo | Funciona |
| Bienvenida | `/bienvenida` | Carrusel con las 3 fotos oficiales | Funciona |
| Iniciar sesión | `/iniciar-sesion` | Google, Apple o email | Simulado (entra como Anto) |
| Código | `/codigo` | Código de 6 dígitos (`123456`) | Funciona |
| Face ID | `/face-id` | Ofrece activarlo | Simulado en la web |
| **Novedad "¡Conocé a Beli!"** | `/novedad` | Elegir el color de Beli y ver sus reglas. Orbe viva | Funciona |

## 2. Home (`/inicio`)
- **Saludo con tu foto** (toca → **Tu perfil**) y **globito de Beli** con contador de avisos sin ver (toca → charla).
- **Cuenta disponible** siempre arriba. La moneda se elige en una **hoja** ("Elegí la moneda de referencia": ARS o USDT, con "¿Cómo funciona?").
- Acciones: **Ingresar, Cambiar, Enviar, Air**.
- **Carrusel de avisos de Beli** (tarjeta violeta): cada tarjeta dice algo distinto: lo que espera tu OK, el último mensaje, **una pregunta para conocerte** (por ejemplo, si sos monotributista), algo que encontró o tu plan, y los avisos. No se repiten. La tarjeta siguiente asoma al costado.
- **Carrusel de novedades**: Beli Card, sueldo propio, Black Friday, comprar afuera, Pix, pesos que rinden.
- **Movimientos**: los últimos (los apartados de Beli no se muestran acá, se ven en la charla).
- Al entrar por primera vez después de la novedad, Beli analiza la cuenta sola y deja su mensaje.

## 3. Beli
| Pantalla | Ruta | Qué hace | Estado |
|---|---|---|---|
| **Beli** | `/beli` | Une al agente, las notificaciones y el soporte. Arriba, una barra fija con volver y **"?"** a la misma altura (hoja "¿Cómo funciona?": agente, notificaciones, soporte y dudas frecuentes que se le preguntan a Beli). Debajo, el título grande con la bajada, que sube al hacer scroll (queda "Beli" chico en la barra) mientras las pestañas quedan fijas. Pestañas: **Beli** (la charla, con separadores por día y la línea **"Nuevo"** donde arranca lo no leído; al entrar se abre ahí) y **Notificaciones** (arriba "Necesitan tu OK" con aprobar o rechazar, debajo los avisos de la cuenta con un puntito en los no leídos y "Marcar todas como leídas"). Cada pestaña muestra su contador | Funciona |
| **Tu cuenta** | `/cuenta` | Pestañas **Cuenta** y **Alcancía**. Se entra desde el chevron de «Cuenta disponible» en la home. Ver abajo | Funciona |
| Tu plan | `/plan` | Salud del plan, base y metas que se prenden y apagan, activar con Face ID. Con el plan activo muestra la plata real de cada apartado (lo mismo que la Alcancía) y el botón pasa a «Guardar cambios» | Funciona |
| **Beli Card** | `/beli-card` | Saldo que administra Beli, rendimiento estimado, cargar, congelar, presupuesto del mes, qué paga, metas, lo último que hizo | Funciona |

### Tu cuenta (`/cuenta`)
Todo lo que tenés y lo que pasó con tu plata, hecho por vos o por Beli. Finanzas es para explorar el mercado; Tu cuenta es lo tuyo.

**Cuenta**: elegís **Pesos** o **Dólares**.
- Saldo disponible, cuánto rinde y, en dólares, cuánto tenés en la Alcancía.
- Atajos: Ingresar, Enviar, Cambiar y Pagar (pesos) o Air (dólares).
- En dólares, la **cotización** del dólar digital: compra, venta y costo del cambio.
- **Movimientos** de esa moneda, con filtro Todos / Tuyos / De Beli.
- **Análisis**: lo que entró y gastaste en 30 días, lo que Beli separó en la Alcancía, en qué gastaste, qué tan bien te conoce Beli con sus preguntas pendientes, tus ingresos de mayo a octubre y lo que encontró.

**Alcancía** (como en Mercado Pago, con el plan de Beli):
- Total guardado (objetivos, reservas e inversiones) y lo que rinde por mes.
- Tu sueldo propio o, si no hay plan, «Armar mi plan».
- **Objetivos** con barra de avance, monto por mes y fecha; «Nuevo» le pide a Beli un objetivo.
- **Reservas**: fondo de emergencia, jubilación, impuestos, colchón y la Beli Card.
- **Inversiones**: lo que tenés en cripto, acciones y oro, con «Ver en Finanzas».
- **Lo que logró Beli**.

Se puede abrir directo: `/cuenta?tab=alcancia` o `/cuenta?moneda=USD`.

## 4. Acciones de la home
| Pantalla | Ruta | Qué hace | Estado |
|---|---|---|---|
| **Ingresar** | `/ingresar` | Las dos más usadas (pesos y USDT) y 5 categorías como botones | Pantalla lista; ingresar en sí es próximo paso |
| Categoría de Ingresar | `/ingresar/[seccion]` | Monedas fiat (ARS, USD, Reales PIX, EUR, MEXt, CHLt, COLt, BOLt, PERt), plataformas (Airtm, Payoneer), dólares digitales (USDT, USDC), cripto (BTC, ETH, SOL), oro (XAUT), con rendimiento estimado | Igual que arriba |
| **Cambiar** | `/cambiar` | Pagás / Recibís, MÁX, invertir monedas, cotización y costo del cambio | Funciona (ARS ⇄ USDT) |
| **Enviar** | `/enviar` → `/enviar/[moneda]` → `/enviar/wallet` → `/enviar/destino` → `/enviar/monto` | Moneda, a dónde (belotag, CBU/CVU/alias, wallet, banco en Argentina, Airtm, Payoneer), red de la wallet, destinatario (pegar, QR o guardados), monto y Face ID | Funciona (el QR es simulado) |
| **Belo Air** | `/air` | "Solicitá y enviá dinero acercando los celulares", con "¿Cómo funciona?" | Funciona |
| Air · Solicitar | `/air/solicitar` | Monto cerrado o abierto, moneda, dividir entre 2 a 10 personas, espera con radar y brillo | Funciona (la otra persona es simulada) |
| Air · Enviar | `/air/enviar` | Permiso de ubicación, búsqueda con radar y brillo arriba, "Todavía nada…", solicitud encontrada, Face ID | Funciona (ubicación y conexión simuladas) |

## 5. Pagar con QR (`/qr`)
- **Escanear**: visor con línea que barre. La pill abre **"Tipo de cambio"** con Argentina (QR interoperable), Brasil (Pix), Colombia (Bre-B), Perú (Yape y Plin) y Bolivia (QR Simple). El visor "lee" un comercio de ejemplo y abre una **pantalla aparte** (`/qr/pagar`): «¿Cuánto vas a pagar?», con el comercio, el monto en la moneda del país, tipo de cambio fuera de Argentina, costo y cuánto sale de tu cuenta. Se paga con Face ID y termina en «¡Pagaste…!». **Funciona** (cámara simulada).
- **Mostrar QR**: código QR real que se renueva cada 30 s, "Pagás con" (Belo Lux, pesos o dólar digital), comercios, subte y colectivos. **Funciona como pantalla**.

## 6. Finanzas (`/finanzas`)
Dos pestañas: primero **Portfolio** (ver lo que tenés) y después **Mercado** (comprar e invertir). Abre en Portfolio. Lo de tu plata del día a día (métricas, movimientos, plan) va a **Tu cuenta**.

**Portfolio**: valor total, variación del día, distribución (pesos, dólar digital, cripto, acciones, oro) y cada activo con su logo.

**Mercado**: secciones con color y distinta jerarquía, para decidir sin ir y volver.
| Sección | Qué tiene |
|---|---|
| Tus inversiones | Resumen chico: total, cambio de hoy y cada activo con su logo |
| **Lo que te conviene** (banda violeta) | Beli dice qué **seguir comprando**, qué **sumar** y qué **mantener sin sumar**, con el porqué. «Que Beli lo arme» le pregunta en la charla |
| Lo más elegido hoy | Logos grandes con la variación |
| Tendencias | Más subieron / Más bajaron en 24 h, con "Tenés USD …" si es tuyo |
| **Lo que hacen otros** (banda menta) | Datos de freelancers como vos y lo más comprado hoy con la barra compra/vende |
| Quienes tienen Bitcoin, como vos | Qué más eligieron para no tener todo en cripto |
| Explorá por categoría | Acciones, Dólar digital, Cripto y Oro con ilustraciones; al tocar, filtra la lista y baja hasta ella |
| Todos los activos | Filtros (Todo, Lo que tenés, Acciones, Dólar digital, Cripto, Oro) |

Reglas de «Lo que te conviene» (simuladas, explicables): compra fija mensual de lo que ya acumulás, diversificar si una clase pesa más del 40%, no sumar a una acción que ya es más del 15%. Aclaración: información para decidir, no asesoramiento; Beli no compra sin tu OK. Logos dibujados (sin marcas reales), precios y datos de ejemplo. Referencia de onda: Lemon (bandas de color, ilustraciones), sin copiarlo.

## 7. Tarjetas
| Pantalla | Ruta | Qué hace |
|---|---|---|
| **Vitrina** | `/tarjetas` | La tarjeta flota y gira en 3D pasando por las tres (como Revolut). Debajo, "Tus tarjetas" |
| **Una tarjeta** | `/tarjetas/[id]` | La Local tiene pestañas **Virtual / Física**; la Global LUX y la Beli Card dicen "Solo virtual". Estado, saldo, ver datos o PIN (Face ID), pausar o congelar, billetera o detalle, beneficios |

Ver [[Tarjetas]].

## 8. Descubrir (`/menu`)
- **Acciones**: carrusel publicitario con ilustraciones de belo (Pix en Brasil, Cobrá de afuera, Tu $belotag), buscador y grilla de servicios con íconos al estilo belo (placa violeta, canto negro, contorno menta). Pagos y trámites (**Pagar servicios** y **ARCA** funcionan; recargas, SUBE y patentes son próximo paso), viajes y movilidad (Pix lleva al QR; **belo travel** abre la app de viajes de belo en `travel.belo.app`), gift cards.
- **Beneficios**: carrusel publicitario (Pagá con tu tarjeta y ahorrá, Comprá afuera sin vueltas), filtros por categoría, método de pago y marca; **belo travel** como primera tarjeta del carrusel (la app de viajes de belo: hoteles y alquileres con 15%, con las valijas) y 12 beneficios de ejemplo (YPF, Hard Rock, PedidosYa, belo travel, Cabify…) con el **logo real de cada marca** (el ícono de su sitio, vía el servicio de íconos de Google; si no carga, un emoji) y su detalle.

| Pantalla | Ruta | Estado |
|---|---|---|
| Pagar servicios | `/servicios/pagar` | Funciona |
| ARCA | `/servicios/arca` | Funciona (cuota y tope de la categoría, valores de ejemplo) |

## 9. Tu perfil (`/perfil`, tocando tu foto)
- **Lo que Beli sabe de vos**: cada dato con "Borrar". **Funciona**.
- **Permisos de agentes**: reglas firmadas y qué hace Beli sola o pregunta. **Funciona** (solo lectura).
- **Demo para el jurado**: cobro de USD 1.500, baja de la licuadora, sube el internet, vencen las expensas, llegan las suscripciones, reiniciar demo.
- Tus datos y Seguridad: próximo paso.

## Dónde están los datos de ejemplo
| Archivo | Qué tiene |
|---|---|
| `agent/seed.ts` | La cuenta de Anto: movimientos, suscripciones, servicios, catálogo de precios, fechas de ofertas |
| `mobile/src/data/deposit.ts` | Opciones de Ingresar y sus rendimientos |
| `mobile/src/data/send.ts` | Formas de enviar, redes, destinatarios guardados, validaciones |
| `mobile/src/data/qr.ts` | Países, cotizaciones, comercios, medios de pago |
| `mobile/src/data/market.ts` | Activos, precios, tenencias, ideas |
| `mobile/src/data/cards.ts` | Las tres tarjetas y sus datos |
| `mobile/src/data/services.ts` | Acciones de Descubrir |
| `mobile/src/data/benefits.ts` | Beneficios |
