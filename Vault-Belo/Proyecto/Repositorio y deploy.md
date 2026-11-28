---
tags: [belo, proyecto, tecnico]
actualizado: 2026-11-27
---

# Repositorio y deploy

- **GitHub:** [antonellag/Belo](https://github.com/antonellag/Belo) (**público** desde el 27/11, lo pide la consigna). Rama `main`. Antes de abrirlo se revisó: sin claves ni credenciales en los archivos ni en el historial (incluida la etiqueta de respaldo), sin las capturas originales, datos de la demo inventados.
- **Vercel:** proyecto [belo.hackathon.30x](https://vercel.com/antonellagisellegonzalez-1291s-projects/belo.hackathon.30x). Cada push a `main` se publica solo.
- **Dominio:** https://belohackathon30x.vercel.app
- **Acceso:** el proyecto tiene la protección de Vercel activada: solo entra quien tenga cuenta en el equipo. Para mostrarlo a los organizadores hay que desactivarla o usar un link para compartir.

- **API en Vercel:** al 27/11 `/api/beli/world` responde `FUNCTION_INVOCATION_FAILED`. En la compu (y compilada como CommonJS) anda: hace falta mirar los logs de la función en Vercel. La app web no está publicada; la demo corre en la compu.

## Qué se publica
| Ruta | Qué es |
|---|---|
| `/` | Portada con links |
| `/presentacion/` | Presentación animada |
| `/prototipos/v3-beli.html` | Prototipo vigente |
| `/prototipos/v2-sueldo-propio.html`, `/prototipos/v1-copiloto.html` | Versiones anteriores |

`.vercelignore` deja afuera el vault, la configuración local y las capturas originales. `.gitignore` deja afuera las capturas originales (tienen datos personales sin tapar) y las fuentes de los artifacts.

## Historial
El 28/11 se rehízo `main` en commits atómicos. El historial anterior está en la etiqueta `respaldo/historial-original`. Si tenés el repo clonado en otra compu de antes del 28/11, volvé a clonarlo. Ver [[Forma de trabajo]].

## Por dónde llega Beli a Claude
El agente tiene un interruptor, `BELI_PROVIDER`:

| Valor | Qué usa | Variables |
|---|---|---|
| `anthropic` (por defecto) | La API de Anthropic, con la cuenta personal de Anto | `ANTHROPIC_API_KEY` |
| `vertex` | Claude en Google Cloud (Vertex AI), pagado con los créditos de Google Cloud de la hackatón (hasta USD 300) | `ANTHROPIC_VERTEX_PROJECT_ID`, `CLOUD_ML_REGION=global`, y las credenciales: `GOOGLE_APPLICATION_CREDENTIALS=./gcp-beli.json` en la compu o `GOOGLE_SERVICE_ACCOUNT_JSON` en Vercel |

- `BELI_MODEL` elige el modelo: `claude-sonnet-5-5` para ensayos, `claude-opus-5-5` (por defecto) para el domingo. Los nombres son los mismos en los dos caminos.
- En Vertex no existe el respaldo automático del servidor (`fallbacks`); si Vertex rechaza el nivel de esfuerzo, el agente reintenta sin él.
- Si las credenciales fallan, Beli vuelve sola al modo guion: la demo no se rompe.
- Los archivos `gcp-*.json` están en `.gitignore`.

