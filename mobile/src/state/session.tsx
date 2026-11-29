import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import type { Session } from '@/data/types';
import { storage } from '@/lib/storage';

export const SESSION_KEY = 'beli.session.v2';
const KEY = SESSION_KEY;

type SessionState = {
  /** Sesión confirmada: habilita las pantallas de la app. */
  session: Session | null;
  /** Sesión validada pero todavía en el paso de Face ID. */
  pending: Session | null;
  ready: boolean;
  setPending: (s: Session) => void;
  confirm: (biometrics: boolean) => Promise<void>;
  signOut: () => Promise<void>;
};

const Ctx = createContext<SessionState | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [pending, setPendingState] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    storage.get(KEY).then((raw) => {
      if (raw) {
        try {
          setSession(JSON.parse(raw) as Session);
        } catch {
          // Sesión guardada inválida: se ignora.
        }
      }
      setReady(true);
    });
  }, []);

  const setPending = useCallback((s: Session) => setPendingState(s), []);

  const confirm = useCallback(
    async (biometrics: boolean) => {
      if (!pending) return;
      await storage.set(KEY, JSON.stringify(pending));
      await storage.set(`${KEY}.biometrics`, biometrics ? '1' : '0');
      setSession(pending);
      setPendingState(null);
    },
    [pending],
  );

  const signOut = useCallback(async () => {
    await storage.remove(KEY);
    setSession(null);
  }, []);

  const value = useMemo(() => ({ session, pending, ready, setPending, confirm, signOut }), [session, pending, ready, setPending, confirm, signOut]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSession() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useSession tiene que usarse dentro de SessionProvider');
  return ctx;
}
