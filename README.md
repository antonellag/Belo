# Beli · Hackatón belo

Propuesta de *agentic banking* para belo: **Beli, la app que te conoce**. Un asistente con personaje propio que entiende tu plata, te ayuda a decidir con conciencia y, con tu permiso, actúa por vos.

> Prototipo conceptual para la hackatón. No es la app oficial de belo. Todos los montos son de ejemplo.

## Qué hay acá

| Carpeta o archivo | Qué es |
|---|---|
| `index.html` | Portada con links a todo |
| `presentacion/` | Presentación web animada (intro con Beli y capítulos con scroll) |
| `presentacion/antes/` | Capturas de la app actual para el antes y el después |
| `prototipos/` | Prototipos clickeables v1, v2 y v3 |
| `mobile/` | **App móvil** (Expo + React Native + TypeScript). Ver `Vault-Belo/Producto/Arquitectura de la app.md` |
| `api/beli/`, `agent/` | **Agente Beli**: funciones de Vercel con Claude, herramientas con los nombres del MCP de belo y motor de reglas. Ver `Vault-Belo/Producto/Agente Beli.md` |
| `server/` | Servidor local del backend y prueba de punta a punta |
| `Vault-Belo/` | Documentación del proyecto en Obsidian: investigación, decisiones, diseño y guion |

## Publicación

Cada push a `main` se publica en Vercel (proyecto `belo.hackathon.30x`). Es un sitio estático, sin build.

Para verlo en local, abrí `index.html` en el navegador.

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

## Cómo contribuir

Trabajamos con ramas y PRs chicos (uno por sección o funcionalidad), commits en formato *Conventional Commits* en español y chequeos automáticos en cada PR. Todo está en [CONTRIBUTING.md](CONTRIBUTING.md).

