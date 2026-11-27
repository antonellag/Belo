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

## Qué sigue
1. **Cargar la clave de la API de Claude** en `.env.local` y en Vercel, y probar el recorrido con IA (`npm run test:agent`).
2. **Viernes 17 h**: llega el MCP de belo. Enchufar las herramientas que ya existen (ver [[Agente Beli#Cuando llegue el MCP (viernes 17 h)]]).
3. Pasar a código los diseños de Figma de las pantallas de Beli.
4. Publicar la versión web de la app en Vercel para el jurado (y sacar la protección de Vercel o usar un link para compartir).
5. **Repositorio público**: revisar qué se publica (vault, fotos, logo de belo) antes de abrirlo.
6. Registrar el belotag y publicar avances en Construye en Público (hasta el martes 1/12).
