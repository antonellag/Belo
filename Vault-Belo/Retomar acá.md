---
tags: [belo, proyecto]
actualizado: 2026-11-26
---

# Retomar acá

## Dónde quedamos (26/11)
- Leímos la **consigna oficial** y el proyecto encaja: es el "agente para freelancers" que proponían. Ver [[Hackatón - consigna y contexto]].
- **Agente Beli hecho**: backend en `/api` con Claude, 18 herramientas con su par en el MCP, motor de reglas y modo guion. Ver [[Agente Beli]].
- **App conectada**: novedad "¡Conocé a Beli!", mensaje de Beli en la home, charla con preguntas, plan con Face ID, cobro de USD 1.500 con aprobaciones, meta cumplida y meta nueva con precios. Probado de punta a punta en modo guion.
- Anto está diseñando en Figma las pantallas que faltan (novedad, charla y tarjetas de Beli). Las actuales son provisorias, con la lógica ya conectada.

## Hecho el 27/11
Correcciones de Anto pantalla por pantalla: novedad, home (avisos de Beli en carrusel, novedades, hoja de moneda), Ingresar, Cambiar, Enviar, Belo Air, QR, Beli Card (la plata del agente), Finanzas, Tarjetas (vitrina 3D, Local, Global LUX y Beli Card), Tu perfil y Servicios. Detalle en [[Registro de cambios]].

## Qué sigue (para retomar)
1. **Clave de la API de Claude**: cargarla en `.env.local` y en Vercel (variable `ANTHROPIC_API_KEY`) y probar el recorrido con IA (`npm run test:agent`). Sin clave, Beli responde en modo guion.
2. **MCP de belo** (se publicaba el viernes 27/11 a las 17 h): enchufar las herramientas que ya existen. Ver [[Agente Beli#Cuando llegue el MCP (viernes 17 h)]].
3. **Publicar la app web** en Vercel para el jurado (hoy Vercel publica la portada, la presentación, los prototipos y el backend en `/api`; la carpeta `mobile/` no se sube) y sacar la protección de Vercel o usar un link para compartir.
4. **Repositorio público** (lo pide la consigna): revisar qué se publica (vault, foto de Anto, logo y fotos de belo) antes de abrirlo.
5. Pantallas que quedan con «llega en el próximo paso»: tus datos, seguridad, pedir tarjeta física, billeteras, gift cards, recargas, hospedajes, ver un activo en Finanzas.
6. Registrar el belotag y publicar en Construye en Público (hasta el martes 1/12).
