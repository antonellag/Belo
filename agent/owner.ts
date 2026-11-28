/**
 * La demo puede ser de quien la usa: al entrar pone su mail y su nombre, y la app guarda ese nombre en
 * world.profile. Internamente la dueña sigue siendo el id «anto» (Air, metas compartidas, ticket);
 * lo que se muestra o se le manda a la IA usa el nombre y el belotag de la persona.
 */
import type { World } from './types';

const DEFAULT = { name: 'Anto', handle: '$antogisegon' };

export const ownerName = (w: World) => w.profile.name?.trim() || DEFAULT.name;

/** Cambia «Anto» y su belotag por los de la persona en un texto. */
export function forOwner(w: World, text: string): string {
  const name = ownerName(w);
  const handle = w.profile.handle?.trim() || DEFAULT.handle;
  if (name === DEFAULT.name && handle === DEFAULT.handle) return text;
  return text.replaceAll(DEFAULT.handle, handle).replace(/\bAnto\b/g, name);
}

/** Lo mismo, en todos los textos de un objeto (mensajes entre Belis, partes de un ticket). */
export function asOwner<T>(w: World, value: T): T {
  if (ownerName(w) === DEFAULT.name && (w.profile.handle?.trim() || DEFAULT.handle) === DEFAULT.handle) return value;
  return JSON.parse(forOwner(w, JSON.stringify(value))) as T;
}
