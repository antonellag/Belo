---
tags: [belo, proyecto]
actualizado: 2026-11-26
---

# Registro de cambios

## 2026-11-25
- Informe de investigación: [Radar agéntico Belo](https://claude.ai/artifact/1TqQ4v2zCLosvmefDcXXna).
- Prototipo v1 (Copiloto multimoneda): reglas escritas por el usuario y reparto de un cobro.
- Prototipo v2 (Sueldo propio): diagnóstico, metas, sueldo, mandato y monotributo.
- Prototipo v3 (Beli): personaje, estética negra, cuenta inteligente, audios, base y metas, compra al mejor precio, tarjeta de Beli y centro de control.
- Vault de Obsidian creado.
- Presentación web animada en `presentacion/index.html` con capturas del antes (`presentacion/antes/`) y logo (`presentacion/assets/`).
- Mejora: ayuda y notificaciones dentro de Beli.
- Proyecto subido a GitHub (antonellag/Belo) y publicado en Vercel (belohackathon30x.vercel.app). Ver [[Repositorio y deploy]].
- Prototipo v3: Beli esmerilado nuevo y ayuda y notificaciones dentro de Beli (sin campana, contador en el globito).
- Prototipo v3: nueva home según el diseño de Figma de Anto, con microanimaciones (saldo que cuenta, ojo, moneda, rendimiento que sube, tarjeta con brillo, carrusel, barra con QR).
- App móvil: base en Expo (mobile/) y flujo de inicio de sesión completo (bienvenida, iniciar sesión con el diseño de Figma, email, código, Face ID, ayuda con Beli). Logo oficial de belo en la app, la presentación y la portada.
- App móvil: bienvenida con las fotos oficiales de belo y tipografía Outfit fina (títulos Medium, resto Regular).
- App móvil: pantalla de carga violeta con el logo y carrusel de bienvenida automático y arrastrable.
- App móvil: home del diseño de Figma (saldo con ojo y moneda, acciones, diagnóstico, carrusel, movimientos, barra con QR), pantalla de Beli con avisos y ayuda, y menú con cerrar sesión. Reemplaza el marcador provisorio.
- App móvil: la usuaria de la demo es Anto ($antogisegon) con su foto; redirecciones de sesión más directas.
- App móvil: simulador de celular en la versión web (iPhone 17 Pro o Pixel 10, barra de estado con hora real, cámara, indicador de inicio, áreas seguras reales, se achica si la ventana es baja y botón "Reiniciar demo"). Código en `mobile/src/components/ui/WebFrame.tsx`.
- App móvil: botón de pago con el anillo centrado y completo; Beli ya no se dibuja como un cuadrado en la web (nombre único por Beli).
- App móvil: pantalla "Tu cuenta", enfocada en el plan para que Beli empiece a administrar: qué tan bien te conozco, pendientes (solo lo que falta saber), ingresos de mayo a octubre con tu gasto y lo que encontró Beli. Sin movimientos. Llevan ahí la tarjeta "Ya te conozco un poco" y la flecha de "Rindiendo".
- App móvil: "Tu cuenta" termina con el botón "Armar plan", que lleva a "Tu plan" (como en el v3): salud del plan (Sano, Exigente, No alcanza), base y metas que se prenden y apagan, nueva meta y botón "Activar plan" (se desactiva si el plan no alcanza). Al activarlo, Beli confirma cuánto separa por mes y vuelve al inicio.

## 2026-11-26
- Consigna oficial incorporada al vault. El proyecto encaja con el reto (agente para freelancers). Ver [[Hackatón - consigna y contexto]].
- **Agente Beli**: backend en `/api/beli` (world, diagnosis, plan, chat, event, decide) con Claude y 18 herramientas con su par en el MCP. Motor de reglas que decide si cada operación se hace sola, espera aprobación o se bloquea. Modo guion sin IA. Perfil simulado de Anto (freelance, monotributista, ingresos que varían 3,1 veces). Ver [[Agente Beli]].
- App: pantalla de novedad "¡Conocé a Beli!" con color, mensaje de Beli en la home con contador, charla con preguntas del diagnóstico, tarjetas de operaciones (aprobar con Face ID, rechazar, deshacer), ofertas con historial de precio y Black Friday, meta cumplida y meta nueva. Activar el plan pide Face ID. Panel de demo en el menú para simular cobros, precios y servicios. La home, Tu cuenta y Tu plan leen la cuenta simulada real.
- Prueba de punta a punta (`npm run test:agent`) y en la app web: todo el recorrido funciona en modo guion.
- Correcciones de Anto en la novedad: sin la etiqueta "Novedad", botón violeta y tipografía de la web en toda la app (Outfit fina en títulos, Figtree en el resto). Beli es una orbe viva: los colores de adentro se mueven y, cada tanto, parpadea, mira a un costado o sonríe más (solo donde es protagonista: la novedad y la charla vacía).
- Correcciones de Anto en la home: la cuenta queda siempre arriba y a la vista (sin mensajes encima). Los avisos de Beli pasan a un carrusel en la tarjeta violeta (lo que espera tu OK, el último mensaje, el plan o el diagnóstico y los avisos). El carrusel de novedades tiene 6 tarjetas (Beli Card, sueldo propio, Black Friday, comprar afuera, Pix, pesos que rinden) y se arrastra con el dedo o el mouse. El selector de moneda abre una hoja desde abajo («Elegí la moneda de referencia», ARS y USDT, «¿Cómo funciona?»).
- Arreglo: las compras con la tarjeta solo miraban los dólares libres y fallaban aunque alcanzara con los pesos. Ahora pagan con los pesos y completan con dólares, y aparecen en los movimientos. Lo que Beli separa en tus apartados ya no llena la lista de movimientos: se ve en la charla.

## 2026-11-27
- Carruseles de la home sin puntos: la tarjeta siguiente asoma al costado para que se entienda que se desliza.
- Indicador de avisos en el globito de Beli: cada mensaje nuevo queda sin ver hasta que aparece en la charla, y el número baja de a uno mientras la persona lee. Los mensajes nuevos tienen un punto menta.
- Pantalla **Ingresar** a pantalla completa (botón Ingresar de la home): monedas fiat (ARS, USD, Reales con PIX, Euros, MEXt, CHLt, COLt, BOLt, PERt) con su rendimiento estimado, plataformas digitales (Airtm, Payoneer), dólares digitales (USDT, USDC), criptomonedas (BTC, ETH, SOL) y oro digital (XAUT). Rendimientos de la demo en `mobile/src/data/deposit.ts`.
- Ingresar más corta: arriba las dos más usadas (pesos y USDT) y abajo las categorías como botones que abren una pantalla nueva con su lista completa (`/ingresar/[seccion]`). Cada botón dice cuántas opciones tiene y hasta cuánto rinde.
- Pantalla **Cambiar** (botón Cambiar de la home), al estilo de la referencia de Anto: «Pagás» y «Recibís» con montos grandes y la moneda elegida (ARS o USDT), botón para invertir, saldo con «MÁX», y la cotización que se despliega con lo que cuesta el cambio (spread) para que no haya costos escondidos. El cambio lo hace la persona (`decide: convert`, sin pasar por las reglas de Beli), queda registrado y aparece en los movimientos.
- Recorrido **Enviar** (botón Enviar de la home): moneda (pesos o dólar digital) → a dónde. En pesos: cuenta belo (belotag) o transferencia (CBU, CVU o alias). En dólares: cuenta belo, wallet, banco o billetera de Argentina, Airtm o Payoneer. Wallet → USDT o USDC y la red (Tron, Ethereum, Polygon, Solana) con su costo y un aviso de usar la misma red. Destinatario: pegar, escanear QR (simulado: en el teléfono abriría la cámara) o elegir uno guardado o al que ya se envió. Cada formato se valida (belotag, CBU de 22 números, alias, direcciones por red, emails). Monto con MÁX, costo y lo que recibe, confirmación con Face ID. El envío queda registrado (`decide: send`) y aparece en movimientos.
- Los campos de texto grandes ya no muestran el borde naranja de foco del navegador.
- **Belo Air** reemplaza al botón «Más» de la home (ícono de celular con señal). Pantalla principal «Solicitá y enviá dinero acercando los celulares» con «¿Cómo funciona?» (hoja con los 3 pasos).
  - **Solicitar dinero:** «¿Cuánto querés recibir?», monto cerrado o abierto, moneda (pesos o USDT) y dividir entre 2 a 10 personas. Después, la pantalla de espera con radar y brillo arriba; en la demo cada persona «acerca su celular» y paga a los pocos segundos (`decide: air_receive`), y la plata entra a la cuenta y a los movimientos.
  - **Enviar dinero:** aviso de permiso de ubicación (simulado; en el teléfono sería el del sistema), búsqueda con radar y brillo en el borde superior como al acercar dos iPhone, «Todavía nada…» si tarda, y al encontrar la solicitud (Lucía, $ 12.000) se confirma con Face ID y queda en movimientos.
- **Pagar con QR** (botón QR de la barra): pestañas «Escanear» y «Mostrar QR».
  - **Escanear:** visor con esquinas y línea que barre. La pill de arriba abre «Tipo de cambio» con Argentina (QR interoperable), Brasil (Pix), Colombia (Bre-B), Perú (Yape y Plin) y Bolivia (QR Simple): cuánto vale 1 USDT en cada moneda y cuánto es en pesos (cotizaciones estimadas en `mobile/src/data/qr.ts`). En la demo el visor «lee» un comercio de ejemplo del país elegido a los pocos segundos; se paga con Face ID (fuera de Argentina, con dólares convertidos) y queda en movimientos como «Pago con QR …».
  - **Mostrar QR:** «Acercá tu QR al lector» con un código QR real que se renueva cada 30 segundos, el medio de pago elegible (Tarjeta Beli, pesos, dólar digital o tarjeta LUX) y la aclaración de que sirve en comercios, subte y colectivos de Argentina.
- Corrección de nombres: la tarjeta de la persona es **Belo Lux** (medios de pago del QR, donde además se sacó la «Tarjeta Beli»). La novedad «Beli Card» del carrusel de la home se mantiene: promociona la tarjeta del agente. La **tarjeta de Beli** es la plata asignada al agente, no la tarjeta de la persona.
- **Beli Card** como saldo del agente: apartado propio que rinde, recibe una recarga en el plan (las suscripciones dejan de salir del sueldo), paga las suscripciones (con el presupuesto de USD 200 como regla) y compra las metas «con la plata de tu meta». Se puede congelar (Beli no la puede usar) y cargar a mano. Pantalla **Beli Card** (desde la novedad del carrusel) con saldo, rendimiento estimado, presupuesto del mes, qué paga, metas y lo último que hizo. Nuevo evento de demo «Llegan las suscripciones del mes»: paga 4 con la Beli Card y propone dar de baja las 2 que no se usan.
- **Finanzas** (antes «Mi dinero» en la barra de abajo; el nombre cambió porque ahora también incluye Mercado). Tres pestañas:
  - **Cuenta:** tu plata en belo con el rendimiento estimado del mes, métricas (ingreso y gasto promedio, separado este mes, rendimiento), gráfico de ingresos y gastos de mayo a noviembre, el plan de Beli con cada apartado y su avance, y lo que logró Beli (movimientos que hizo sola, metas cumplidas, ahorro en suscripciones, separado en total). Sin plan, invita a armarlo.
  - **Portfolio:** valor total con la variación del día, barra de distribución (pesos, dólar digital, cripto, acciones, oro digital) y cada activo con su valor.
  - **Mercado:** filtros Explorar, Acciones, Dólar digital y Cripto; las más elegidas, tendencias del día con gráfico chico, e ideas para invertir en carrusel. Con la aclaración de que es información y no recomendación, y que las acciones se operan con socio CNV.
  - Precios, tenencias e ideas simulados en `mobile/src/data/market.ts`.
- **Tarjetas** (barra de abajo): carrusel con las 3 tarjetas y, debajo, la información de la que está a la vista, sus acciones y beneficios.
  - **Tarjeta Local:** violeta belo con filo menta, Mastercard prepaga, virtual y física, para Argentina con tus pesos. Acción extra: pedir la física.
  - **Tarjeta Global LUX:** holográfica multicolor plateada, Visa Platinum, virtual, para el exterior sin impuestos con tus dólares. Acción extra: Apple Pay y Google Pay.
  - **Beli Card:** negra metálica con brillo violeta, filo dorado, la orbe de Beli y «World Elite»: la versión VIP. Muestra su saldo y presupuesto; congelarla usa la misma regla que la pantalla Beli Card. Acción extra: ver detalle.
  - **Ver datos** pide Face ID y muestra número, titular, vencimiento y código (de ejemplo). **Pausar / Reactivar** (reactivar pide Face ID).
- **Tarjetas, versión 2** (referencia: vitrina de tarjetas de Revolut). La pantalla principal tiene una vitrina 3D: la tarjeta flota inclinada y gira sobre su eje para pasar a la siguiente, como un carrusel animado (tocarla la abre). Debajo, «Tus tarjetas» con miniaturas para elegir. Cada tarjeta tiene su pantalla (`/tarjetas/[id]`): la Local, que es física y virtual, tiene pestañas **Virtual | Física** (la tarjeta da media vuelta al cambiar; la física muestra su número, «Ver PIN» y «Pedir otra»); la Global LUX y la Beli Card dicen «Solo virtual». Abajo: estado, saldo, acciones (ver datos con Face ID, pausar o congelar, billetera o detalle) y beneficios.
- Nuevo diseño de la **Beli Card**, a pedido de Anto: en lugar de la negra con dorado, un degradado de luz en el turquesa y menta de belo (esquina oscura, brillo fuerte al centro, luz clara abajo, arcos finos), con «Virtual ✦», chip y Mastercard plateados, logo de belo y «Beli Card · •••• 4821». Se usa en Tarjetas y en la pantalla Beli Card.
- **Tu perfil** (tocando tu foto en la home): tus datos, seguridad y Face ID, **lo que Beli sabe de vos** (cada dato con «Borrar»), **permisos de agentes** (las reglas firmadas y qué hace Beli sola o pregunta), el panel **Demo para el jurado** y cerrar sesión.
- **Menú → Servicios**: un mercado de funcionalidades con buscador y categorías (pagos y trámites, viajes y movilidad, gift cards y entretenimiento, tu plata), en grilla de íconos. Funcionan **Pagar servicios** (lista de servicios del mes, se paga con Face ID y queda en movimientos) y **ARCA** (cuota del monotributo y avance contra el tope de la categoría; valores de ejemplo). Pix, Belo Air, Enviar y Beli Card llevan a sus pantallas; el resto queda listo para conectar (`mobile/src/data/services.ts`).
- **Menú → pestañas Acciones | Beneficios.** Acciones es la grilla de servicios (sin el grupo «Tu plata», que ya está en la home). **Beneficios**: filtros por categoría, método de pago (Tarjeta Local, Global LUX, QR, Beli Card) y marca, cada uno en una hoja desde abajo, y la lista de 12 beneficios de ejemplo (YPF, Hard Rock Café, PedidosYa, hospedajes, Cabify, Coto, Starbucks, Cinemark, Steam, Farmacity, Aerolíneas, Spotify) con su detalle: cuándo vale, con qué se paga, tope y condiciones. Datos en `mobile/src/data/benefits.ts`.
- «Menú» pasa a llamarse **Descubrir** (título y barra de abajo): engloba Acciones y Beneficios.

## 2026-11-28
- Historial de `main` rehecho en 59 commits atómicos por sección y funcionalidad (Conventional Commits en español); cada uno compila y el código final es idéntico. Respaldo en la etiqueta `respaldo/historial-original`.
- Reglas de trabajo: `CONTRIBUTING.md`, plantilla de PR y chequeos automáticos en GitHub Actions (tipos, lint, prueba del agente y formato del título). Ver [[Forma de trabajo]].
