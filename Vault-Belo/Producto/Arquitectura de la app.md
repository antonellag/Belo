---
tags: [belo, producto, tecnico, arquitectura]
actualizado: 2026-11-26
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
| Tipografía | **Outfit** (Google Fonts): títulos en Medium y el resto en Regular | Es la de los diseños de Figma de Anto. Fina, para una sensación refinada y elegante. |
| Face ID | **expo-local-authentication** | Biometría nativa. En la web y en Expo Go se simula. |
| Guardar la sesión | **expo-secure-store** | Guarda datos sensibles cifrados en el teléfono. En la web, memoria del navegador. |
| Vibración sutil | **expo-haptics** | Respuesta táctil en las acciones importantes. |
| Backend (próximo) | **Funciones de Vercel** en `/api` (TypeScript) | Mismo proyecto de Vercel que ya existe. Las claves quedan en variables de entorno, nunca en la app. |
| Agente Beli (próximo) | **Claude con herramientas** que se llaman igual que las del MCP de belo, sobre datos simulados | Si el viernes dan el sandbox del MCP, se cambia la fuente de datos y nada más. Modelo a confirmar al implementarlo. |

## Cómo está organizado

```
mobile/
  app.json            configuración de la app (nombre, íconos, permisos de Face ID)
  src/
    app/              pantallas (cada archivo es una ruta)
      _layout.tsx     raíz: tipografías, sesión y rutas protegidas
      (auth)/         pantallas sin sesión: bienvenida, iniciar sesión, email, código, Face ID
      (app)/          pantallas con sesión: novedad, inicio, beli (charla), cuenta, plan, menú
    theme/tokens.ts   colores, espacios, radios, tipografía y tiempos de animación
    components/ui/    componentes reutilizables: botón, texto, campo, código, pantalla
    components/brand/ Beli, logo de belo e íconos de Google, Apple y mail
    data/             acceso a datos: beli-api.ts llama al backend; beli-types.ts es la copia de los tipos
    state/            sesión del usuario y estado de Beli (cuenta simulada y charla)
    components/beli/  tarjetas de Beli: operaciones, aprobaciones, ofertas, metas, plan
    lib/              ayudas, como la biometría con su versión simulada
```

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
- **En el celular:** instalar Expo Go y correr `npx expo start` en la carpeta `mobile`; se escanea el QR.
- **En la compu:** `npx expo start --web`.
- **Verificación automática:** `npx tsc --noEmit` (tipos) y `npx expo lint` antes de cada subida.
- Face ID real necesita una compilación propia (no funciona en Expo Go); mientras tanto se simula.

## Próximos pasos
1. ~~Home nueva (diseño de Figma) con su barra de navegación.~~ Hecha: saldo, acciones, diagnóstico, carrusel, movimientos, barra con QR; Beli con avisos y ayuda; menú con cerrar sesión.
2. ~~Beli como asistente: charla y avisos.~~ Hecho. Falta la voz.
3. ~~Backend en `/api` con el agente y las herramientas del MCP.~~ Hecho: ver [[Agente Beli]].
4. Publicar la versión web en Vercel para el jurado.

Relacionado: [[Herramientas MCP]], [[Confianza y límites]], [[Dirección visual]], [[Personaje Beli]], [[Repositorio y deploy]].
