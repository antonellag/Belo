---
tags: [belo, proyecto, pendientes]
actualizado: 2026-11-28
---

# Pendientes

## Hoy, sábado 28/11
> [!important] Todo el código está en `main`. Lo último (nombre propio, Face ID real, preguntas con varias respuestas, avatar, entrada directa a la presentación) no está publicado porque Vercel llegó al límite de 100 publicaciones por día. Ver [[Repositorio y deploy]].

1. **Revisión de código** antes de publicar (en curso).
2. **16 h · Publicar:** Redeploy del último deploy de `main` en los dos proyectos de Vercel (belo y belo.hackathon.30x). Si sigue frenado, probar más tarde o el domingo temprano.
3. **Prueba final en el celular:** Reiniciar demo y hacer el recorrido del [[Guion de demo]]: mail y nombre, Face ID real, «Conocé a Beli», las cinco preguntas, el plan, el cobro de USD 1.500 y la aprobación.
4. **Belo Air en el celular:** probar «Pedile algo a Beli» con una foto real de un ticket. La conexión entre celulares está simulada (la app lo dice); decidir si se deja así o se suma una conexión real por QR.
5. **Grabar el video de la demo** (plan B por si falla internet).
6. **Combinar el PR #32** (cierre de la presentación con la demo en video y los dos artículos) con el link del video y el de la parte 2.
7. **Ensayar el guion** con Opus, en voz alta y con el tiempo.
8. **Crédito de la API:** quedan USD 14,39 (gastados USD 5,61 en noviembre). Sumar un poco más y bajar el límite de gasto (hoy USD 200.000) a algo chico, porque el token de la demo viaja en la app.

## Domingo 29/11
- Antes de presentar: Reiniciar demo, probar una respuesta con IA, tener el video a mano.
- Presentar con el [[Guion de demo]].

## Hasta el martes 1/12
- **Construye en Público:** el primer posteo (artículo parte 1) ya está. Falta publicar la parte 2 en LinkedIn y mandar los posteos al grupo de WhatsApp. Idea: un video corto de cómo se trabajó con Claude.

## Si llega
- **MCP de belo:** está agregado en Claude Code (`belo`, con el client id que pasó Deyvi) pero falta iniciar sesión con la cuenta de belo (`/mcp` en una terminal con `claude`). Anto prefiere hacerlo desde su cuenta personal de Claude, no la del trabajo. No conectarlo a la app antes del domingo.
- **Google Cloud:** solo si se termina el saldo de Anthropic (ver [[Repositorio y deploy]]).

## Hecho el 28/11
- API y app publicadas en Vercel; la app se instala como PWA y respeta la zona de la hora del iPhone.
- Face ID real con passkeys en el celular; nombre y mail propios al entrar; avatar moneda para quien no es Anto.
- Revisión de datos que Beli no puede comprobar (facturas E, alquiler, uso de suscripciones, «tus ingresos»).
- Preguntas con varias respuestas y respuestas guardadas; arreglos de navegación después del Face ID.
- Presentación: estética de belo, QR y «Descargar la app», confeti, entrada directa sin portada.
- Evals 20 de 20 con Sonnet y con Opus.
- Documento con la historia completa y el artículo parte 2.

## Fuera de alcance (no sumar)
Pantallas en «próximo paso», cámara del QR y ubicación reales en el teléfono (simuladas y la app lo dice).

## Datos por verificar
- Reseñas de 1 y 2 estrellas de Google Play de los últimos 3 meses (no se pudieron leer).
- Cifras de las propias empresas (usuarios, rentabilidad, volumen).
- Texto oficial de las resoluciones de la CNV. Ver [[Regulación CNV e inversiones]].
