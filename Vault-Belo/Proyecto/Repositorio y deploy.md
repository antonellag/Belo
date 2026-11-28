---
tags: [belo, proyecto, tecnico]
actualizado: 2026-11-28
---

# Repositorio y deploy

- **GitHub:** [antonellag/Belo](https://github.com/antonellag/Belo) (**público** desde el 27/11, lo pide la consigna). Rama `main`, PRs chicos con chequeos automáticos (tipos, lint, prueba del agente y evals sin IA). Antes de abrirlo se revisó: sin claves ni credenciales en los archivos ni en el historial, sin las capturas originales, datos de la demo inventados.

## Dos proyectos en Vercel
| Proyecto | Dominio | Qué publica | Variables |
|---|---|---|---|
| [belo.hackathon.30x](https://vercel.com/antonellagisellegonzalez-1291s-projects/belo.hackathon.30x) | https://belohackathon30x.vercel.app | La API de Beli (`/api/beli/*`), la presentación y los prototipos. `/` redirige a `/presentacion/` | `ANTHROPIC_API_KEY`, `BELI_DEMO_TOKEN` |
| [belo](https://vercel.com/antonellagisellegonzalez-1291s-projects/belo) (raíz `mobile`) | https://belo-tau.vercel.app | La app web (Expo), instalable como PWA | `EXPO_PUBLIC_BELI_API_URL`, `EXPO_PUBLIC_BELI_DEMO_TOKEN` |

- Los dos son públicos (sin la protección de Vercel).
- **Cuándo se publica** (`ignoreCommand` en `vercel.json` y `mobile/vercel.json`): solo los cambios en `main`, y solo si cambiaron los archivos de ese proyecto. La API: `api`, `agent`, `package*.json`, `tsconfig.json`, `vercel.json`, `index.html`, `presentacion`, `prototipos`. La app: la carpeta `mobile`.
- **Límite del plan gratis:** 100 publicaciones por día. Se alcanzó el 28/11 a la madrugada (cada PR y cada rama armaban los dos proyectos). Desde entonces Vercel responde «Deployment rate limited — retry in 24 hours» y el botón Redeploy también cuenta. Cuando se libere, hacer Redeploy del último deploy de `main` en los dos proyectos.
- **Plan B sin Vercel:** la demo corre en la compu: `npm run dev:api` en la raíz y `npx expo start --web` en `mobile/`; la presentación se abre como archivo.

## Lo que se arregló para publicar (28/11)
- La API fallaba al arrancar («Cannot use import statement outside a module»): ahora TypeScript arma CommonJS (`module: NodeNext`).
- La API estaba en modo guion porque faltaba `ANTHROPIC_API_KEY` en Vercel.
- El proyecto de la app servía la raíz del repo: se configuró la raíz en `mobile`, y `.vercelignore` dejó de borrar esa carpeta.

## Qué se publica en belohackathon30x
| Ruta | Qué es |
|---|---|
| `/` | Redirige a la presentación |
| `/presentacion/` | Presentación animada |
| `/prototipos/v3-beli.html`, `v2-sueldo-propio.html`, `v1-copiloto.html` | Los prototipos (también enlazados desde «Cómo llegamos») |
| `/api/beli/*` | world, diagnosis, plan, chat, event, decide, ticket, air |

`.vercelignore` deja afuera el vault, la configuración local y las capturas originales. `.gitignore` deja afuera las capturas originales (tienen datos personales sin tapar) y las fuentes de los artifacts.

## Seguridad de la clave
- `BELI_DEMO_TOKEN` evita que cualquiera use la API, pero viaja dentro de la app publicada: alguien que sepa buscarlo lo puede sacar. Por eso conviene un **límite de gasto bajo** en la consola de Anthropic.
- La clave de la API vence el 4/12.

## Historial
El 28/11 se rehízo `main` en commits atómicos. El historial anterior está en la etiqueta `respaldo/historial-original`. Ver [[Forma de trabajo]].

## Por dónde llega Beli a Claude
El agente tiene un interruptor, `BELI_PROVIDER`:

| Valor | Qué usa | Variables |
|---|---|---|
| `anthropic` (por defecto) | La API de Anthropic, con la cuenta personal de Anto | `ANTHROPIC_API_KEY` |
| `vertex` | Claude en Google Cloud (Vertex AI), pagado con los créditos de Google Cloud de la hackatón (hasta USD 300) | `ANTHROPIC_VERTEX_PROJECT_ID`, `CLOUD_ML_REGION=global`, y las credenciales: `GOOGLE_APPLICATION_CREDENTIALS=./gcp-beli.json` en la compu o `GOOGLE_SERVICE_ACCOUNT_JSON` en Vercel |

- `BELI_MODEL` elige el modelo: `claude-opus-5-5` por defecto (el del domingo); `claude-sonnet-5-5` sale más o menos la mitad. Los nombres son los mismos en los dos caminos.
- En Vertex no existe el respaldo automático del servidor (`fallbacks`); si Vertex rechaza el nivel de esfuerzo, el agente reintenta sin él.
- Si las credenciales fallan, Beli vuelve sola al modo guion: la demo no se rompe.
- Los archivos `gcp-*.json` están en `.gitignore`.
