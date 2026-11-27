import { useEffect, useState } from 'react';

import { storage } from '@/lib/storage';

const KEY = 'beli.cards.paused.v1';
let cache: Record<string, boolean> | null = null;
const listeners = new Set<(v: Record<string, boolean>) => void>();

/**
 * Qué tarjetas (y formatos) están pausados: "local", "local-fisica", "lux". Se guarda en el teléfono.
 * La Beli Card no va acá: congelarla es una regla del agente y vive en el backend.
 */
export function usePausedCards() {
  const [paused, setPaused] = useState<Record<string, boolean>>(cache ?? {});

  useEffect(() => {
    listeners.add(setPaused);
    if (!cache) {
      storage.get(KEY).then((raw) => {
        cache = raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
        listeners.forEach((l) => l(cache!));
      });
    }
    return () => {
      listeners.delete(setPaused);
    };
  }, []);

  const toggle = (key: string) => {
    cache = { ...(cache ?? {}), [key]: !(cache ?? {})[key] };
    void storage.set(KEY, JSON.stringify(cache));
    listeners.forEach((l) => l(cache!));
  };

  return { paused, toggle };
}
