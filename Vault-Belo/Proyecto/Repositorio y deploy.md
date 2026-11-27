---
tags: [belo, proyecto, tecnico]
actualizado: 2026-11-25
---

# Repositorio y deploy

- **GitHub:** [antonellag/Belo](https://github.com/antonellag/Belo) (privado). Rama `main`.
- **Vercel:** proyecto [belo.hackathon.30x](https://vercel.com/antonellagisellegonzalez-1291s-projects/belo.hackathon.30x). Cada push a `main` se publica solo.
- **Dominio:** https://belohackathon30x.vercel.app
- **Acceso:** el proyecto tiene la protección de Vercel activada: solo entra quien tenga cuenta en el equipo. Para mostrarlo a los organizadores hay que desactivarla o usar un link para compartir.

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
