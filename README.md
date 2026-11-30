# Beli · Hackatón belo

Propuesta para el reto **Banca agéntica** de la hackatón de 30x y belo: **Beli, la app que te conoce**.

Beli es un agente financiero dentro de belo. Mira tu cuenta real, entiende cuánto cobrás y cuánto gastás, y te arma un plan para que la plata rinda: cada vez que cobrás, reparte solo entre gastos fijos, ahorro, metas e inversiones. Está pensado sobre todo para quien cobra en dólares y montos distintos cada mes, como un freelancer. Con la **Beli Card** el agente puede ejecutar ese plan dentro de los límites que le ponés, y con **Beli Air** los agentes de distintas cuentas se hablan entre sí para dividir gastos, cobrar o juntar plata.

> Prototipo conceptual para la hackatón. No es la app oficial de belo. Los montos de la cuenta de ejemplo son simulados.

## Links

| | |
|---|---|
| **App** (se instala como app desde el navegador) | [belo-tau.vercel.app](https://belo-tau.vercel.app) |
| **Pitch** (presentación web) | [belohackathon30x.vercel.app/presentacion](https://belohackathon30x.vercel.app/presentacion/) |
| **Demo en video** | [youtu.be/Be6mLn5JolQ](https://youtu.be/Be6mLn5JolQ) |
| **Diapositivas** | [belohackathon30x.vercel.app/diapositivas](https://belohackathon30x.vercel.app/diapositivas/) |
| **Investigación** (Radar: mercado, belo y cómo validamos el problema) | [belohackathon30x.vercel.app/radar](https://belohackathon30x.vercel.app/radar/) |
| **Artículo** (cómo se investigó, se descartó y se construyó) | [Hackathon 30X – Reto belo «Banca agéntica» (parte 2)](https://www.linkedin.com/pulse/hackathon-30x-reto-belo-banca-ag%C3%A9ntica-parte-2-antonella-gonzalez-lrstf/) |

## Qué hace la app

La propuesta se apoya en cuatro pilares:

1. **Una belo rediseñada.** Inicio, cuentas, tarjetas, cambio, servicios y QR, rediseñados para que lo nuevo tenga su lugar.
2. **Beli, el agente.** Lee la cuenta y arma un diagnóstico y un plan. Te habla en pesos, con tus números, y las metas las decidís vos.
3. **Beli Card.** Le da al agente el poder de mover la plata y ejecutar el plan, con límites. Lo que sale de lo pactado se aprueba con Face ID.
4. **Beli Air.** Los agentes de dos cuentas se coordinan para dividir, cobrar o prestar. Te encuentran por cercanía o por belotag.

### Flujos principales

**1. Conocerte y armar el plan.**
- Al entrar, Beli analiza los últimos meses: cobros, gastos, suscripciones y monotributo.
- Te hace unas pocas preguntas para confirmar lo que vio. Una es cuánto necesitás para vivir, con tu promedio real como punto de partida. Otra es si querés sumar la Beli Card.
- Con eso arma un plan por fases: fondo de emergencia, gastos fijos, ahorro e inversión.
- Cuando el plan te convence, lo activás.

**2. Metas que pedís vos.**
- Beli nunca inventa metas: las pedís en el chat, escribiendo o con audio, o las cargás en Plan → Nueva meta.
- Cada meta se junta de a poco, con un monto por mes, o para una fecha. En ese caso Beli calcula cuánto separar por mes.

**3. Llega un cobro.**
- Llega, por ejemplo, un cobro de USD 1.500.
- Beli lo reparte según el plan con un motor de reglas determinístico, no con la IA, porque es plata.
- Si una parte supera el límite de la Beli Card, queda pendiente hasta que la apruebes con Face ID.

**4. Beli Air.**
- Le pedís a Beli, por ejemplo, «dividí la cena de $ 60.000 entre los que estamos».
- Beli encuentra a quien tiene la app abierta a pocos metros, por ubicación, o lo buscás por belotag.
- A la otra persona le llega el pedido y lo aprueba con Face ID.
- Cada celular mueve su propia plata.

## Arquitectura

```mermaid
flowchart LR
  subgraph Cliente["App · Expo + React Native (web PWA, iOS, Android)"]
    UI[Pantallas de belo + Beli]
    Inbox[Bandeja de Air<br/>consulta cada 3 s]
  end
  subgraph API["API · funciones de Vercel (TypeScript)"]
    Beli["/api/beli/*<br/>diagnóstico, plan, chat, eventos, ticket"]
    Air["/api/air<br/>relay entre cuentas"]
  end
  subgraph Agente["agent/"]
    Claude[Claude Opus 5.5<br/>con herramientas]
    Reglas[Motor de reglas<br/>reparto, límites, metas]
    Datos[Fuente de datos<br/>simulada o MCP de belo]
  end
  Redis[(Redis<br/>presencia y pedidos de Air)]
  MCP[(MCP de belo<br/>solo lectura)]

  UI --> Beli --> Claude
  Claude --> Reglas
  Beli --> Datos --> MCP
  UI --> Air --> Redis
  Inbox --> Air
```

- **App (`mobile/`):** Expo Router con TypeScript. Se publica como PWA en Vercel y también corre en Expo Go. El estado de la cuenta vive en el dispositivo y cada cambio pasa por el agente.
- **Agente (`agent/`, `api/beli/`):** Claude decide qué preguntar, qué proponer y qué contestar. Usa herramientas con los nombres del MCP de belo (`account_balances`, `plan_allocate_income`, `goal_create`, `card_purchase`…). Las cuentas de plata (repartir un cobro, respetar límites, separar para metas) las hace un motor de reglas determinístico (`agent/engine.ts`). Sin clave de API, todo funciona en modo guion.
- **Beli Air (`agent/air-relay.ts`, `api/air.ts`):** cada app registra su presencia con ubicación por 45 s. El relay encuentra a quien está a menos de 200 m, o por belotag, y guarda los pedidos en Redis. Un pedido pasa por pendiente → aprobado → pagado → listo.
- **Datos:** por defecto, una cuenta de ejemplo (`agent/seed.ts`). Con `BELI_DATA_SOURCE=belo`, Beli lee una cuenta real por el MCP de belo, solo con herramientas de lectura.
- **Seguridad:** la API en producción exige un token de demo. No hay claves en el repo (ver `.env.example`), y toda operación fuera de lo pactado se aprueba con Face ID.

## Qué hay en el repo

| Carpeta o archivo | Qué es |
|---|---|
| `mobile/` | **App** (Expo + React Native + TypeScript). Ver `Vault-Belo/Producto/Arquitectura de la app.md` |
| `agent/`, `api/` | **Agente Beli y Beli Air**: funciones de Vercel, herramientas, prompts y motor de reglas. Ver `Vault-Belo/Producto/Agente Beli.md` |
| `server/` | Servidor local del backend, prueba de punta a punta y chequeos |
| `evals/` | Evaluaciones del agente |
| `demo/` | Demo automática para grabar (`npm run demo:local`) |
| `presentacion/`, `diapositivas/` | Pitch web animado y diapositivas |
| `prototipos/`, `index.html` | Prototipos clickeables v1, v2 y v3 y la portada |
| `Vault-Belo/` | Documentación en Obsidian: investigación, decisiones, diseño y guion |

## Publicación

Cada push a `main` se publica en Vercel en dos proyectos:
- **`belo`** (carpeta `mobile/`): la app web.
- **`belo.hackathon.30x`** (raíz): la API, la presentación y los prototipos.

Cada proyecto se vuelve a publicar solo si cambiaron sus archivos.

## App móvil

```bash
cd mobile
npm install
npx expo start          # escaneá el QR con Expo Go en el celular
npx expo start --web    # versión web en la compu
```

En la demo, el código que llega "por mail" es `123456`. Face ID se simula en la web y en Expo Go.

## Agente Beli (backend)

```bash
npm install
cp .env.example .env.local   # poné tu ANTHROPIC_API_KEY (sin clave funciona en modo guion)
npm run dev:api              # http://localhost:3001
npm run test:agent           # recorre toda la demo en la consola
```

La app busca el backend en `localhost:3001` (web) o en la IP de la compu (Expo Go). Para usar otro, definí `EXPO_PUBLIC_BELI_API_URL`. En la app, el panel **Demo para el jurado** del menú simula cobros, bajas de precio y aumentos de servicios.

### Simulada o belo real: el interruptor
Beli puede trabajar con dos fuentes de datos, y se elige con una variable del servidor (ver `agent/data-source.ts`):

| `BELI_DATA_SOURCE` | Qué lee Beli | Para qué |
|---|---|---|
| `simulada` (por defecto) | La cuenta de ejemplo de `agent/seed.ts` | La demo: no depende de datos reales de nadie |
| `belo` + `BELO_MCP_TOKEN` | La cuenta real por el [MCP de belo](https://b2b.belo.app/mcp), solo herramientas de lectura (`belo_get_balances`, `belo_list_transactions`) | Probar Beli con una cuenta de verdad |

- En modo `belo`, las operaciones (repartir un cobro, comprar una meta) se calculan con el motor de reglas pero no salen a belo: para ejecutarlas hace falta el permiso de operar y aprobarlas con `transaction.approve`.
- Si belo no responde o el token no sirve, Beli sigue con la cuenta simulada y lo avisa en Tu perfil → Datos de la cuenta.
- `npm run check:belo` prueba el interruptor contra un MCP falso (sin red), y corre en cada PR.
- Para mostrar la conexión real sin tocar la app, en Claude Code: `/belo-real` (lee la cuenta con el MCP autenticado, solo lectura).

## Handover

Para llevar Beli a producción (arquitectura, variables, pruebas, qué está simulado y qué hay que cambiar) está [HANDOVER.md](HANDOVER.md).

## Cómo contribuir

Trabajamos con ramas y PRs chicos (uno por sección o funcionalidad), commits en formato *Conventional Commits* en español y chequeos automáticos en cada PR. Todo está en [CONTRIBUTING.md](CONTRIBUTING.md).

