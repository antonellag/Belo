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

