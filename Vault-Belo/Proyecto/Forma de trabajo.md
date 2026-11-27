---
tags: [belo, proyecto, git]
actualizado: 2026-11-28
---

# Forma de trabajo

Cómo se suben los cambios al repositorio desde el 28/11. Las reglas completas están en `CONTRIBUTING.md` (en la raíz del repo); acá, el resumen y el porqué.

## Por qué
Hasta el 27/11 se trabajó todo de corrido y quedaron commits enormes (uno de 69 archivos y +5.300 líneas). Así es difícil revisar, entender qué cambió y volver atrás. La consigna pide **repositorio público**: el historial es parte de lo que se ve.

## Qué hicimos
1. **Limpieza del historial (una sola vez, 28/11).** Se rehízo `main` en **59 commits atómicos** por sección y funcionalidad, con *Conventional Commits* en español. Cada commit compila por sí solo (verificado con el chequeo de tipos de la app y del backend en cada uno) y el código final es idéntico al anterior. El historial viejo quedó en la etiqueta **`respaldo/historial-original`** (local y en GitHub).
2. **De acá en adelante: GitHub Flow.**

## El flujo
| Paso | Qué |
|---|---|
| Rama | `feat/…`, `fix/…`, `docs/…`, `refactor/…`, `chore/…` desde `main` |
| Commits | `<tipo>(<alcance>): <qué cambia>`, uno por idea, cada uno compila |
| PR | Chico: una sección o funcionalidad, hasta ~400 líneas sin lockfiles. Con la plantilla completa |
| Chequeos | GitHub Actions: tipos y prueba del agente (backend), tipos y lint (app), formato del título |
| Vista previa | Vercel arma una por PR |
| Integrar | **Squash and merge**: un PR = un commit en `main` |

## Pendiente
- **Proteger `main`** (que solo entre por PR con los chequeos en verde): GitHub no lo permite en repos privados del plan gratuito. Activarlo cuando el repo sea público.

Ver [[Repositorio y deploy]] y [[Decisiones]].
