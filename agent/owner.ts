/**
 * La demo puede ser de quien la usa: al entrar pone su mail y su nombre, y la app guarda ese nombre en
 * world.profile. Internamente la dueña sigue siendo el id «anto» (Air, metas compartidas, ticket);
 * lo que se muestra o se le manda a la IA usa el nombre y el belotag de la persona.
 */
import type { World } from './types';

const DEFAULT = { name: 'Anto', handle: '$antogisegon' };

/** Nombre limpio y corto: sin comillas, barras ni símbolos que rompan un texto o un JSON. */
export const ownerName = (w: World) => w.profile.name?.replace(/["\\$`<>{}]/g, '').replace(/\s+/g, ' ').trim().slice(0, 24) || DEFAULT.name;
const ownerHandle = (w: World) => (w.profile.handle?.trim().match(/^\$[a-z0-9._]{1,30}$/i) ? w.profile.handle.trim() : DEFAULT.handle);

/** Cambia «Anto» y su belotag por los de la persona en un texto. */
export function forOwner(w: World, text: string): string {
  const name = ownerName(w);
  const handle = ownerHandle(w);
  if (name === DEFAULT.name && handle === DEFAULT.handle) return text;
  // Con función: un «$» en el reemplazo no se interpreta como patrón.
  return text.replaceAll(DEFAULT.handle, () => handle).replace(/\bAnto\b/g, () => name);
}

/** Lo mismo, en todos los textos de un objeto (mensajes entre Belis, partes de un ticket). */
export function asOwner<T>(w: World, value: T): T {
  if (ownerName(w) === DEFAULT.name && ownerHandle(w) === DEFAULT.handle) return value;
  // El reemplazo va escapado para JSON, así ningún nombre puede romper el JSON.parse.
  const name = JSON.stringify(ownerName(w)).slice(1, -1);
  const handle = JSON.stringify(ownerHandle(w)).slice(1, -1);
  const json = JSON.stringify(value).replaceAll(DEFAULT.handle, () => handle).replace(/\bAnto\b/g, () => name);
  return JSON.parse(json) as T;
}
