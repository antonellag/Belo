---
tags: [belo, producto, tecnico, arquitectura]
actualizado: 2026-11-27
---

# Arquitectura de la app

La app de Beli se construye de a poco, empezando por el inicio de sesión. Esta nota explica qué tecnologías usamos, por qué, cómo está organizado el código y qué falta. Se actualiza al cerrar cada paso.

## Resumen en una línea
Una app **Expo (React Native) con TypeScript** que corre en iPhone, Android y web con el mismo código, sobre una **capa de datos simulada** con la misma forma que va a tener la API real, y un **backend en Vercel** donde va a vivir el agente de Beli, conectado al MCP de belo.

## Decisiones de tecnología

| Necesidad | Elección | Por qué |
|---|---|---|
| App para iPhone y Android | **Expo SDK 58** (React Native 0.88) | Un solo código para las dos plataformas. Se prueba en el celular con Expo Go sin compilar nada. No hay Xcode en la compu, y Expo permite compilar en la nube (EAS) si hace falta una app instalable. |
| Demo para el jurado | **Versión web de la misma app**, publicada en Vercel | El jurado la abre desde un link, sin instalar nada. |
| Lenguaje | **TypeScript estricto** | Cada dato tiene tipo declarado. Evita errores que la IA no ve. |
| Navegación | **Expo Router** (rutas por archivos en `src/app/`) | Es el estándar de Expo. Permite separar las pantallas de sesión de las de la app con grupos y rutas protegidas. |
| Animaciones | **React Native Reanimated 4** | Animaciones fluidas en el hilo nativo. Regla: **una sola animación protagonista por pantalla** (ver más abajo). |
| Vidrio y degradados | **expo-blur**, **expo-linear-gradient** y **expo-glass-effect** (vidrio líquido nativo en iOS 26) | Componentes oficiales de Expo, compatibles con la web. |
| Beli | **react-native-svg** | Beli se dibuja con vectores: cualquier tamaño, color elegible y emociones sin imágenes. |
| Tipografía | **Outfit Light** para títulos y montos, **Figtree** para el resto (Google Fonts) | La misma que la web de Beli, a pedido de Anto (26/11). |
| Face ID | **expo-local-authentication** | Biometría nativa. En la web y en Expo Go se simula. |
| Guardar la sesión | **expo-secure-store** | Guarda datos sensibles cifrados en el teléfono. En la web, memoria del navegador. |
| Vibración sutil | **expo-haptics** | Respuesta táctil en las acciones importantes. |
| Backend | **Funciones de Vercel** en `/api` (TypeScript) | Mismo proyecto de Vercel que ya existe. Las claves quedan en variables de entorno, nunca en la app. |
| Agente Beli | **Claude Opus 5.5** con herramientas que se llaman igual que las del MCP de belo, sobre datos simulados, y un **motor de reglas** que decide cada operación | Cuando llegue el MCP se cambia la fuente de datos y nada más. Sin clave, responde en modo guion. Ver [[Agente Beli]]. |
| Códigos QR | **react-native-qrcode-svg** | Genera el QR real de "Mostrar QR". |
| Portapapeles | **expo-clipboard** | Botón "Pegar" en Enviar. |

## Cómo está organizado

```
agent/                 núcleo del agente (lo usa el backend)
  types.ts             la cuenta (World), operaciones, reglas, respuestas
  seed.ts              cuenta simulada de Anto
  engine.ts            motor de reglas, cuentas de plata, operaciones
  tools.ts             herramientas con su par en el MCP de belo
  prompts.ts           instrucciones de Beli
  runner.ts            bucle con Claude
  flows.ts             diagnóstico, plan, charla, eventos y decisiones (con modo guion)
  http.ts              utilidades de las funciones (CORS, errores, migración)
api/beli/              funciones de Vercel: world, diagnosis, plan, chat, event, decide
server/                servidor local (npm run dev:api) y prueba de punta a punta (npm run test:agent)

mobile/src/
  app/                 pantallas (cada archivo es una ruta; ver [[Mapa de la app]])
    (auth)/            sin sesión: bienvenida, iniciar sesión, email, código, Face ID
    (app)/             con sesión: novedad, inicio, beli, cuenta, plan, beli-card, ingresar/, cambiar,
                       enviar/, air/, qr, finanzas, tarjetas/, menu (Descubrir), servicios/, perfil
  components/
    ui/                botón, texto, campo, pantalla, Carousel (arrastre, la siguiente asoma), Sheet (hoja desde abajo), ListRow, Toast
    brand/             Beli (orbe viva), logo, íconos
    home/              barra de abajo, partes de la home, hoja de moneda
    beli/              tarjetas de la charla de Beli
    cards/             dibujo de las 3 tarjetas, vitrina 3D, pausa de tarjetas
    air/               radar, brillo y "¿Cómo funciona?" de Belo Air
    benefits/          beneficios con filtros
    deposit/           filas de Ingresar
  data/                acceso a datos y datos de ejemplo (beli-api.ts llama al backend; beli-types.ts es copia de agent/types.ts)
  state/               sesión y estado de Beli (cuenta simulada, charla, avisos sin ver)
  theme/tokens.ts      colores, espacios, radios, tipografía (Outfit + Figtree) y tiempos de animación
  lib/                 biometría (simulada en la web), formato de números, guardado
```

## Backend: endpoints
| Endpoint | Qué hace |
|---|---|
| `GET /api/beli/world` | Cuenta inicial y si hay IA |
| `POST /api/beli/diagnosis` | Diagnóstico, preguntas y mensaje para la home |
| `POST /api/beli/plan` | Plan con las respuestas |
| `POST /api/beli/chat` | Charla libre |
| `POST /api/beli/event` | Algo que pasa en la cuenta: `income`, `price_drop`, `bill_increase`, `bill_due`, `month_start`, `subscriptions_due` |
| `POST /api/beli/decide` | Decisiones de la persona (sin IA): `approve`, `reject`, `undo`, `activate_plan`, `set_mandate`, `add_goal`, `forget_fact`, `set_color`, `buy_offer`, `watch_product`, `convert`, `send`, `air_receive`, `card_freeze`, `card_top_up`, `pay_bill` |

La cuenta simulada viaja en cada pedido (el backend no guarda nada) y se guarda en el teléfono. Si cambia `agent/types.ts`, correr `npm run sync:types`.

## Reglas del código
1. **Ningún valor visual fuera de los tokens.** Colores, espacios, radios y tipografías salen de `theme/tokens.ts`. Cuando llegue la identidad final de Figma, se cambia ese archivo y se actualiza toda la app.
2. **Las pantallas no llaman a la API.** Usan funciones de `data/`, que hoy devuelven datos simulados y mañana llaman al backend sin tocar ninguna pantalla.
3. **Cada pantalla contempla sus estados:** cargando, error y listo.
4. **Sin claves ni secretos en la app.** Todo lo sensible vive en el backend.
5. **Movimiento con mesura.** Una animación protagonista por pantalla. El resto es respuesta al toque (un leve achique del botón y una vibración suave). Viene de la devolución de Anto sobre la home del prototipo.

## Flujo de inicio de sesión (paso 1)

```
Carga violeta ──► Bienvenida (3 fotos) ──► Iniciar sesión ──► Google / Apple ──────────────┐
                                    └──► Email ──► Código de 6 dígitos ──┤
                                                                         ▼
                                                    Activar Face ID ──► Inicio
```

- **Carga:** fondo violeta con el logo de belo durante unos segundos (también es la pantalla de inicio nativa).
- **Bienvenida:** carrusel con las tres fotos oficiales y los mensajes actuales de belo. Avanza solo cada 4,5 segundos y se puede arrastrar con el dedo o con el mouse; los puntos llevan a cada foto. "Crear cuenta" e "Iniciar sesión".
- **Iniciar sesión:** el diseño de Figma de Anto (degradado violeta, logo, Google, Apple y email).
- **Email y código:** se manda un código de 6 dígitos. En la demo el código es **123456**. Errores contemplados: email inválido, código incorrecto, reenviar con espera.
- **Face ID:** se ofrece activarlo para entrar más rápido. Se puede saltear.
- **Sesión:** al terminar, la sesión se guarda. Cada grupo de pantallas decide con una redirección: sin sesión, `(app)` manda a la bienvenida; con sesión, `(auth)` manda al inicio.
- **Usuaria de la demo:** Anto ($antogisegon), con su foto, a pedido de ella.

### Contrato de API previsto (para el backend)
| Acción | Endpoint | Pide | Devuelve | Errores |
|---|---|---|---|---|
| Entrar con Google o Apple | `POST /api/auth/provider` | `{ provider, idToken }` | `Session` | `provider_error` |
| Pedir código por email | `POST /api/auth/email/code` | `{ email }` | `{ sentTo, resendIn }` | `invalid_email`, `rate_limited` |
| Validar el código | `POST /api/auth/email/verify` | `{ email, code }` | `Session` | `invalid_code`, `expired_code` |

`Session` = `{ userId, name, handle, email, method }`.

## Cómo se prueba
- **Backend local:** `npm run dev:api` en la raíz (puerto 3001). La clave de Claude va en `.env.local` (ver `.env.example`).
- **App en la compu:** `npx expo start --web` en `mobile/`. Busca el backend en `localhost:3001`.
- **App en el celular:** Expo Go escaneando el QR de `npx expo start`. Busca el backend en la IP de la compu.
- **Prueba de punta a punta del agente:** `npm run test:agent`.
- **Antes de subir:** `npm run typecheck` (raíz), `npx tsc --noEmit` y `npx expo lint` (mobile).
- Face ID, cámara y ubicación reales necesitan una compilación propia; en la web se simulan.

## Próximos pasos
1. Clave de Claude en Vercel y prueba con IA.
2. Enchufar el MCP de belo.
3. Publicar la versión web de la app en Vercel para el jurado.
4. Cámara (`expo-camera`) para el QR y ubicación (`expo-location`) para Belo Air en el teléfono.
5. Voz de Beli.

Relacionado: [[Herramientas MCP]], [[Confianza y límites]], [[Dirección visual]], [[Personaje Beli]], [[Repositorio y deploy]].
