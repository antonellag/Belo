# Cómo trabajamos

Guía para sumar cambios al proyecto Beli (app, agente y documentación). La idea es que cada cambio sea **chico, completo y fácil de revisar**.

## Flujo: GitHub Flow

1. `main` siempre funciona: es lo que publica Vercel.
2. Cada cambio sale de `main` en **una rama propia**.
3. Se abre un **PR chico** hacia `main`.
4. Los **chequeos automáticos** tienen que pasar (tipos, lint y la prueba del agente).
5. Se revisa la **vista previa de Vercel** que se arma sola para el PR.
6. Se integra con **Squash and merge**: un PR = un commit en `main`, con el título del PR.
7. Se borra la rama.

> No se sube nada directo a `main`.

## Ramas

`<tipo>/<descripción-corta-en-español>`, en minúscula y con guiones:

| Ejemplo | Para qué |
|---|---|
| `feat/mcp-belo` | Algo nuevo |
| `fix/hoja-de-moneda` | Un arreglo |
| `docs/guion-de-demo` | Documentación o vault |
| `refactor/motor-de-reglas` | Reordenar código sin cambiar lo que hace |
| `chore/dependencias-expo` | Mantenimiento, configuración, dependencias |

## Commits: Conventional Commits, en español

```
<tipo>(<alcance>): <qué cambia, en minúscula y sin punto final>
```

**Tipos**

| Tipo | Cuándo |
|---|---|
| `feat` | Funcionalidad nueva |
| `fix` | Arreglo de un error |
| `style` | Cambio visual que no cambia el comportamiento |
| `refactor` | Reordenar código sin cambiar lo que hace |
| `docs` | Documentación, README o vault |
| `test` | Pruebas |
| `ci` | Chequeos automáticos |
| `chore` | Configuración, dependencias, mantenimiento |

**Alcances** (la sección o la parte del sistema): `agente`, `api`, `app`, `ui`, `auth`, `home`, `beli`, `beli-card`, `cuenta`, `plan`, `ingresar`, `cambiar`, `enviar`, `air`, `qr`, `finanzas`, `tarjetas`, `descubrir`, `perfil`, `web`, `presentacion`, `prototipos`, `vault`, `github`.

**Ejemplos**

```
feat(enviar): envíos por belotag, transferencia, wallet, Airtm y Payoneer
fix(home): la hoja de moneda quedaba detrás de la barra
docs(vault): guion de demo con el recorrido real
```

**Reglas**
- **Un commit, una idea.** Si el mensaje necesita un "y además", probablemente son dos commits.
- **Cada commit compila por sí solo.** Antes de commitear, correr los chequeos (abajo).
- La documentación que acompaña un cambio puede ir en el mismo commit; si es grande, en uno propio con `docs`.

## Tamaño de los PR

- **Hasta ~400 líneas** cambiadas sin contar lockfiles. Si es más, se parte en varios PR.
- **Una sección o funcionalidad por PR.** Una pantalla nueva y un arreglo de otra van en PR distintos.
- El título del PR sigue el mismo formato que los commits: es el mensaje que queda en `main`.
- Completar la plantilla: qué cambia, por qué, cómo se probó y capturas si hay algo visual.

## Antes de abrir el PR

```bash
npm run typecheck                          # backend (raíz)
BELI_MODE=guion npm run test:agent         # recorrido completo del agente
cd mobile && npx tsc --noEmit && npx expo lint   # app
```

Y probar a mano en la app web lo que cambió (`npm run dev:api` en la raíz y `npx expo start --web` en `mobile/`).

## Convenciones del código

- **Textos en español rioplatense con voseo** ("Elegí", "Acercá").
- **Ningún valor visual fuera de `mobile/src/theme/tokens.ts`.**
- **Las pantallas no llaman a la API:** usan `mobile/src/data/` y el estado de Beli.
- **El motor de reglas decide las operaciones, no la IA** (`agent/engine.ts`).
- **Plata:** los cálculos van en el motor, redondeados a centavos; rendimientos y descuentos siempre "estimados".
- Si cambia `agent/types.ts`, correr `npm run sync:types` para copiar los tipos a la app.
- **Datos de ejemplo** en archivos propios (`agent/seed.ts`, `mobile/src/data/*.ts`). Nunca datos reales de personas.
- **Nada de claves en el código.** Van en `.env.local` (local) o en las variables de entorno de Vercel.

## Documentación

Cada cambio que se ve en la app se anota en el vault (`Vault-Belo/`): el **Registro de cambios** siempre, y **Decisiones** si se eligió algo con un porqué. Ver `Vault-Belo/Proyecto/Forma de trabajo.md`.
