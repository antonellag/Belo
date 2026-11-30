# Handover de Beli

Este documento es para quien tome Beli después de la hackatón, sobre todo el equipo de belo. Explica cómo está hecho, cómo levantarlo y qué hay que cambiar para llevarlo a producción. Lo que ya está escrito en otro lado no lo repito: lo enlazo.

## Qué es, en un párrafo

Beli es un agente que vive dentro de la app de belo. Lee la cuenta, arma un plan para la plata (gastos, ahorro, impuestos, metas), lo ejecuta dentro de límites que la persona aprueba y pide Face ID para todo lo que se sale de eso. Con Beli Air también se coordina con otras cuentas cercanas para dividir gastos, juntar plata o prestar. La demo está en [belo-tau.vercel.app](https://belo-tau.vercel.app).

## Cómo está armado

Son tres partes que se publican en Vercel:

| Parte | Carpeta | Tecnología | Qué hace |
|---|---|---|---|
| App | `mobile/` | Expo SDK 58, React Native 0.88, TypeScript estricto, Expo Router | Las pantallas de belo más Beli. Corre en iPhone, Android y web con el mismo código. En la compu se ve dentro de un simulador de iPhone o Android. |
| API | `api/` | Funciones de Vercel en TypeScript | Recibe los pedidos de la app y llama al agente. No guarda estado, salvo Beli Air en Redis. |
| Agente | `agent/` | Claude Opus 5.5 con herramientas y un motor de reglas | Claude decide qué preguntar, qué proponer y qué contestar. Las cuentas de plata las hace el motor de reglas (`agent/engine.ts`), que es determinístico. |

El diagrama está en el [README](README.md#arquitectura). El detalle de cada decisión de tecnología y de la estructura de carpetas está en [Arquitectura de la app](Vault-Belo/Producto/Arquitectura%20de%20la%20app.md), y el del agente en [Agente Beli](Vault-Belo/Producto/Agente%20Beli.md).

Hay tres ideas que conviene tener claras antes de tocar el código:

1. **La IA propone, el código decide.** Claude nunca calcula un monto ni mueve plata. Elige una herramienta, y el motor de reglas valida los límites, hace la cuenta y devuelve la operación. Si algo se sale de lo pactado, queda pendiente hasta que la persona lo apruebe con Face ID.
2. **Las herramientas se llaman como las del MCP de belo** (`account.balances`, `account.activity`, `exchange.fx`, `card.manage`, `transaction.approve`). La lista completa, con las que proponemos agregar, está en [Herramientas MCP](Vault-Belo/Producto/Herramientas%20MCP.md). La idea es que conectarlo a belo sea cambiar la fuente de datos y no reescribir el agente.
3. **Sin clave de API funciona igual, en modo guion.** Mismo flujo y mismas reglas, sin IA. Sirve para desarrollar, para las pruebas y como respaldo si la API falla en vivo.

### Endpoints

Todos son `POST` salvo `world`, y todos reciben la cuenta (`world`) en el cuerpo.

| Endpoint | Para qué | Usa IA |
|---|---|---|
| `GET /api/beli/world` | Cuenta inicial y si hay IA disponible | No |
| `/api/beli/diagnosis` | Diagnóstico de la cuenta y preguntas | Sí |
| `/api/beli/plan` | Plan con las respuestas de la persona | Sí |
| `/api/beli/chat` | Charla libre con Beli | Sí |
| `/api/beli/event` | Algo que pasa en la cuenta: cobro, baja de precio, suba de un servicio, vencimientos, resumen semanal | Sí |
| `/api/beli/decide` | Lo que decide la persona: aprobar, rechazar, deshacer, activar el plan, pagar, convertir, enviar | No |
| `/api/beli/ticket` | Leer un ticket (con foto) y proponer cómo dividirlo | Sí |
| `/api/beli/air` | Entender un pedido de Beli Air: dividir, vaquita o préstamo | Sí |
| `/api/air` | Relay entre cuentas: registrarse, buscar por belotag, quién está cerca, pedidos | No |

Los tipos compartidos están en `agent/types.ts`. La app tiene una copia en `mobile/src/data/beli-types.ts`: si cambiás uno, corré `npm run sync:types`.

## Cómo levantarlo

Necesitás Node 20 o más nuevo.

```bash
npm install
cp .env.example .env.local
npm run dev:api
```

```bash
cd mobile && npm install && npx expo start --web
```

El backend queda en `localhost:3001` y la app lo encuentra sola. Sin `ANTHROPIC_API_KEY` todo anda en modo guion. En la demo, el código que llega "por mail" es `123456`. Más detalle en el [README](README.md#app-móvil).

### Variables de entorno

Todas van en el servidor (en `.env.local` en la compu, o en el proyecto de Vercel). Ninguna clave va en la app.

| Variable | Obligatoria | Para qué |
|---|---|---|
| `ANTHROPIC_API_KEY` | No | Activa la IA. Sin ella, modo guion. |
| `BELI_MODE=guion` | No | Fuerza el modo guion aunque haya clave. |
| `BELI_MODEL` | No | Otro modelo. Por defecto `claude-opus-5-5`. |
| `BELI_PROVIDER=vertex` | No | Usar Claude por Google Cloud. Pide `ANTHROPIC_VERTEX_PROJECT_ID`, `CLOUD_ML_REGION` y `GOOGLE_SERVICE_ACCOUNT_JSON` (en Vercel) o `GOOGLE_APPLICATION_CREDENTIALS` (en local). |
| `BELI_DEMO_TOKEN` | No | Si está, la API solo responde a quien mande ese token. |
| `BELI_DATA_SOURCE` | No | `simulada` (por defecto) o `belo`. |
| `BELO_MCP_TOKEN` | Con `belo` | Token de belo para leer la cuenta real. |
| `BELO_MCP_URL` | No | Otra dirección del MCP. Por defecto `https://b2b.belo.app/mcp`. |
| `KV_REDIS_URL` o `REDIS_URL` | En producción | Redis para Beli Air. Sin ella se guarda en memoria, que alcanza solo en local. |

Y en la app (son públicas, quedan dentro del código que baja el navegador):

| Variable | Para qué |
|---|---|
| `EXPO_PUBLIC_BELI_API_URL` | Dónde está el backend, si no es el de siempre. |
| `EXPO_PUBLIC_BELI_DEMO_TOKEN` | El token de demo que manda la app. |

## Cómo se prueba

| Comando | Qué prueba | Cuándo corre |
|---|---|---|
| `npm run typecheck` | Tipos del backend | En cada PR |
| `npm run test:agent` | Recorre toda la demo de punta a punta | En cada PR |
| `npm run evals` | 20 casos de seguridad, de no inventar, de cuentas exactas y de control humano. Sin clave corre contra el motor de reglas; con clave usa Claude (unos USD 0,33 la corrida completa) | En cada PR, en modo guion |
| `npm run check:belo` | El interruptor contra un MCP falso, sin red | En cada PR |
| `cd mobile && npx tsc --noEmit && npx expo lint` | Tipos y estilo de la app | En cada PR |

La última corrida con Claude dio 20 de 20 (`evals/resultados.json`).

## Publicación

Cada push a `main` publica en dos proyectos de Vercel, y cada uno se vuelve a publicar solo si cambiaron sus archivos:

- **`belo`** (carpeta `mobile/`): la app web.
- **`belo.hackathon.30x`** (raíz): la API, la presentación, los prototipos y el [Radar](https://belohackathon30x.vercel.app/radar/).

Las ramas no generan vista previa, así que los cambios se prueban en local antes de combinar.

## Qué hay que cambiar para producción

Esto es lo importante. Lo que hoy está simulado, por qué, y qué haría falta.

### Lo que depende de belo

1. **Iniciar sesión con la cuenta de belo desde la app.** Hoy el MCP solo se conecta desde clientes como Claude Code o Claude Desktop. Para que cada persona entre desde Beli hace falta un cliente OAuth para apps web, con una dirección de retorno a la app. El token tiene que quedar en el servidor, nunca en el teléfono.
2. **Permisos para operar.** Solo están habilitadas las herramientas de lectura. Para que Beli reparta un cobro, pague o convierta de verdad hacen falta las de pagos, transferencias y conversiones, y que cada operación pase por `transaction.approve`.
3. **Alertas desde belo.** En la demo los eventos (un cobro, una baja de precio, un vencimiento) los dispara la app desde el panel para el jurado. En producción tendrían que llegar desde belo, por webhook o como alertas del MCP, a `/api/beli/event`.

### Lo que nos toca a nosotros

1. **Guardar la cuenta en el servidor.** Hoy la cuenta viaja en cada pedido y se guarda en el teléfono, y el backend no guarda nada. Para una demo está bien, pero en producción quiere decir que el servidor confía en lo que manda la app. Hay que guardar el estado de Beli (plan, límites, metas, lo que aprendió de la persona) en una base del lado del servidor, y que la fuente de verdad del saldo sea siempre belo.
2. **Autenticación real en la API.** El token de demo está dentro del código de la app, así que no protege nada en serio. Hay que reemplazarlo por la sesión de belo: cada pedido con la identidad de la persona y el servidor resolviendo su cuenta.
3. **Conectar las operaciones.** El motor de reglas ya calcula cada operación y su porqué. Falta mandar cada una a la herramienta de belo que corresponda y esperar la aprobación. El punto de entrada es `agent/engine.ts` y `api/beli/decide.ts`.
4. **Face ID en todos lados.** En la app nativa se usa `expo-local-authentication`, que ya pide la biometría del teléfono. En la web desde el celular se usa una passkey, que también pide Face ID o huella. En la compu se simula (`mobile/src/lib/biometrics.ts`). Para producción falta compilar la app instalable con EAS y atar la aprobación del lado del servidor, para que una operación no se pueda aprobar sin esa verificación.
5. **Revisar los movimientos con una cuenta con historial.** La cuenta de prueba estaba en cero, así que el formato de cada movimiento se lee de forma tolerante (`agent/data-source.ts`). Hay que confirmarlo con datos reales.
6. **Beli Air.** Funciona entre cuentas de verdad con Redis, con presencia por 60 segundos y búsqueda a menos de 200 metros. Para producción conviene sumar límites por cuenta y que la ubicación se borre al salir.

### Orden sugerido

1. Cliente OAuth y lectura de la cuenta real por persona. La lectura ya está hecha y probada: es activar `BELI_DATA_SOURCE=belo` con el token de cada persona.
2. Estado en el servidor y autenticación real en la API.
3. Alertas de belo hacia `/api/beli/event`.
4. Operaciones con `transaction.approve`, empezando por una sola (por ejemplo, separar para una meta) y con montos chicos.
5. App instalable con EAS y Face ID nativo.

## Riesgos y límites que conviene saber

- **Costo de la IA.** Cada interacción con IA cuesta unos USD 0,02 con Opus 5.5 (medido en las evals). Para ensayos sirve `BELI_MODEL=claude-sonnet-5-5`. Las decisiones de la persona no usan IA.
- **Si la IA falla**, el modo guion mantiene el flujo. Si belo no responde, Beli vuelve a la cuenta simulada y lo avisa en Tu perfil → Datos de la cuenta. En producción esto último tendría que ser un error visible, no un cambio silencioso de datos.
- **La consigna pedía no usar plata real**, así que nada de esto movió plata de nadie.
- **Las evals cubren 20 casos.** Antes de operar con plata real conviene sumar casos con datos reales de belo y correrlas con IA en cada cambio de prompt o de modelo.

## Dónde seguir leyendo

- [README](README.md): links, flujos principales y cómo correr todo.
- [CONTRIBUTING](CONTRIBUTING.md): ramas, commits y chequeos.
- [Arquitectura de la app](Vault-Belo/Producto/Arquitectura%20de%20la%20app.md), [Agente Beli](Vault-Belo/Producto/Agente%20Beli.md), [Herramientas MCP](Vault-Belo/Producto/Herramientas%20MCP.md) y [Confianza y límites](Vault-Belo/Producto/Confianza%20y%20l%C3%ADmites.md): el detalle de cada parte.
- [Decisiones](Vault-Belo/Proyecto/Decisiones.md): qué decidimos y por qué.
- [Radar](https://belohackathon30x.vercel.app/radar/): la investigación y cómo validamos el problema.
