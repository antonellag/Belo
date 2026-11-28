---
tags: [belo, proyecto, decisiones]
actualizado: 2026-11-27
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
- **Decisión:** el asistente detecta cobros del exterior y pregunta si es monotributista; no se asume. (Hasta el 28/11 los datos los marcaban como «factura E» y Beli decía que veía facturas; se corrigió: belo no ve facturas.)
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

## 2026-11-27 · La cuenta siempre a la vista
- **Decisión:** nada por encima del saldo en la home. Los avisos de Beli van en un carrusel en la tarjeta violeta, debajo de las acciones.
- **Por qué:** es lo más importante de la plataforma: la plata del usuario (Anto).

## 2026-11-27 · Carruseles sin puntos
- **Decisión:** la tarjeta siguiente asoma cortada al costado.
- **Por qué:** se entiende que se desliza sin agregar elementos.

## 2026-11-27 · Avisos que bajan al leerlos
- **Decisión:** el número del globito baja de a uno a medida que cada mensaje aparece en la charla.
- **Por qué:** pedido de Anto; se siente como leer notificaciones, no como borrarlas de golpe.

## 2026-11-27 · Tipografía de la web
- **Decisión:** Outfit fina para títulos y montos, Figtree para el resto, igual que la web de Beli.
- **Por qué:** misma identidad en la presentación y en la app.

## 2026-11-27 · Voseo en todos los textos
- **Decisión:** los textos que pasa Anto se adaptan al voseo ("Elegí", "Acercá", "Solicitá").
- **Por qué:** el resto de la app ya habla así.

## 2026-11-27 · "Más" pasa a ser Belo Air
- **Decisión:** la cuarta acción de la home es **Air**: pedir y mandar plata acercando los celulares.
- **Por qué:** "Más" repetía acciones; Air es nuevo y muestra producto.

## 2026-11-27 · Belo Lux vs Beli Card
- **Decisión:** Belo Lux (Global LUX) es la tarjeta de la persona; la Beli Card es la plata del agente. En QR se paga con Belo Lux, pesos o dólares.
- **Por qué:** aclaración de Anto. Ver [[Tarjetas]].

## 2026-11-27 · Rendimiento, no inversiones
- **Decisión:** la Beli Card y Finanzas hablan de "rendimiento estimado" del dólar digital. Invertir en acciones o fondos se muestra "con socio CNV" y las ideas son "información, no recomendación".
- **Por qué:** que un agente invierta sin preguntar es administración de carteras y requiere un agente registrado en la CNV (el antecedente de ARGt). Ver [[Regulación CNV e inversiones]].

## 2026-11-27 · Finanzas en lugar de "Mi dinero"
- **Decisión:** la pestaña se llama Finanzas, con Cuenta, Portfolio y Mercado.
- **Por qué:** "Mi dinero" no abarca Mercado (lo que todavía no tenés).

## 2026-11-27 · Descubrir en lugar de "Menú"
- **Decisión:** Menú pasa a ser un mercado de funcionalidades llamado **Descubrir**, con Acciones (servicios, ARCA, recargas, gift cards…) y Beneficios (descuentos con filtros). Lo que estaba en el menú (perfil, seguridad, lo que Beli sabe, permisos, demo) va a **Tu perfil**, tocando la foto.
- **Por qué:** esas acciones no quedan bien entre las principales de la home; "Servicios" no englobaba los beneficios.

## 2026-11-27 · Simular lo de afuera, con honestidad
- **Decisión:** cámara del QR, ubicación y conexión entre celulares de Belo Air están simuladas en la web, y la app lo dice cuando corresponde. Los datos (precios, cotizaciones, beneficios) son de ejemplo y están en archivos propios.
- **Por qué:** la demo tiene que funcionar en un navegador; la consigna excluye soluciones con datos reales.

## 2026-11-28 · Historial atómico y PRs chicos
- **Decisión:** rehacer el historial de `main` en commits atómicos (Conventional Commits en español) y, de acá en adelante, trabajar con ramas y PRs chicos con chequeos automáticos. Ver [[Forma de trabajo]].
- **Por qué:** el repo va a ser público (lo pide la consigna) y se revisa más fácil. Se hizo ahora porque el repo es privado y trabaja una sola persona; el historial viejo quedó respaldado.

## 2026-11-28 · Beli une agente, notificaciones y soporte
- **Decisión:** la sección Beli tiene dos pestañas, la charla y las notificaciones del sistema, y un «?» que explica las tres partes. El soporte no es un canal aparte: es preguntarle a Beli en la charla.
- **Por qué:** cuando Beli habla mucho, los avisos importantes (aprobaciones, aumentos) se perdían entre los mensajes. Separarlos asegura que se vean; lo que necesita tu OK queda fijo arriba. La línea «Nuevo» permite leer en orden desde donde quedaste.

## 2026-11-27 · Beli no asume lo que no se puede verificar
- **Decisión:** Beli solo afirma lo que ve en belo (cobros, pagos, saldos, cotización, cobros recurrentes) o lo que la persona le contó. Lo que belo no ve, lo pregunta; lo que es una estimación, lo dice.
  - **Suscripciones**: belo ve el cobro y desde cuándo se paga, no el uso. Beli pregunta «¿hay alguna que ya no uses?» y solo propone la baja de las que la persona dice que no usa (siempre con su OK). Se quitó el dato inventado «no la usás hace 104 días».
  - **Monotributo**: lo facturado es un estimado con lo que cobró en belo; las facturas están en ARCA. Beli lo dice y pide confirmarlo ahí. Se dejó de hablar de «Factura E» (belo no ve facturas): ahora son «cobros del exterior».
  - **Datos de ejemplo** marcados en la app: precios de tiendas, porcentajes de la comunidad y valores de las categorías del monotributo.
  - Regla en las instrucciones de la IA: «Solo afirmás lo que ves en tus herramientas o lo que la persona te contó. Lo que belo no ve, no lo inventes: preguntalo».
- **Por qué:** un agente que mueve plata no puede afirmar cosas que no sabe. Además, es lo que haría falta para llevarlo a producto: para el resto, belo necesitaría acceso a ARCA, precios de comercios y datos agregados de su comunidad (lo dice la presentación).


## 2026-11-27 · Metas compartidas entre países: las Belis negocian, las personas firman
- **Decisión:** sumar un agente que negocia con los agentes de otras personas, en este caso un viaje entre Argentina, Brasil y Colombia. La negociación es determinística (reglas que cada persona compartió con su Beli) y se muestra completa. Nada se mueve hasta que firman todas. Los aportes arrancan el mes siguiente a la firma y, si no alcanza, Beli avisa en vez de mover plata.
- **Por qué:** es lo más difícil de copiar (agente a agente, entre países y monedas) y muestra el valor de belo para pagos internacionales sin salirnos del reto 1: el reto 2 excluye agentes que operan solos con la plata de la persona, y acá siempre firma el humano.

## 2026-11-27 · Air divide tickets: la IA lee, el motor cuenta
- **Decisión:** sumar a Belo Air «Dividir un ticket con Beli», con foto (o el ticket de ejemplo) más una indicación escrita o dictada. Claude solo lee el ticket y la indicación; las cuentas (lo compartido, la propina proporcional, el redondeo) las hace el motor. Cada amiga aprueba su parte en su app.
- **Por qué:** le da a Air un uso cotidiano («dividir la cuenta en la mesa»), muestra agentes que se hablan entre sí en un momento que todos entienden y mantiene el control humano. Separar lectura y cálculo evita que la IA invente montos.
- **Sobre el audio:** la API de Claude no transcribe audio, así que en la web se usa el dictado del navegador y en el celular el micrófono del teclado. Lo dice la pantalla.

## 2026-11-27 · Air: un solo pedido a Beli para dividir, vaquita y préstamo
- **Decisión:** «Dividir un ticket» pasa a ser «Pedile algo a Beli», que entiende tres pedidos: dividir, vaquita y préstamo con cuotas. «Devolver lo que debés» queda afuera.
- **Por qué:** muestran agentes que se hablan entre sí con el mismo patrón (vos pedís, sus Belis lo muestran, cada una aprueba). «Devolver lo que debés» obligaría a Beli a adivinar qué movimiento es, y no asumimos lo que no podemos verificar.

## 2026-11-28 · Evals con casos difíciles y costo por usuario
- **Decisión:** medir a Beli con 20 casos difíciles y verificables (`npm run evals`), mostrar el resultado en la presentación («20 de 20») y el costo medido por interacción. Contar la arquitectura con los roles de la preparación: Claude orquesta y explora, el motor de reglas es el juez, la persona firma.
- **Por qué:** en la preparación de la hackatón pidieron evidencia medible en vez de adjetivos («8 de 10 casos funcionan»), un minuto de viabilidad (quién paga y cuánto cuesta) y control humano en lo crítico. Ver el artículo de Anto sobre la semana de preparación.

## 2026-11-28 · La presentación con la estética de belo (y toques de mowa.studio)
- **Decisión:** la presentación web deja el vidrio, los brillos, los títulos ultrafinos y las etiquetas de código, y pasa a la estética de belo.app: Inter en negrita, fondo #0F0F0F, tarjetas lisas #1A1A1A muy redondeadas, botones en pastilla blancos o violeta #5818D7, la sonrisa de belo arriba de cada título y banners violeta con sus ilustraciones 3D. Se suman toques de mowa.studio: líneas de columnas de fondo, una cinta de texto, títulos que suben desde una máscara, listas numeradas con flecha en círculo y botones que se acercan al cursor. La sección 12 pasa de proponer una identidad nueva a «Beli es belo».
- **Por qué:** la presentación se alejaba de la marca. Beli tiene que sentirse parte de belo desde el primer día.
