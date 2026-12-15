import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import type { BackendClient, BackendError, BackendResult, Session } from "./backend.ts";
import { useBackendClient } from "./backendContext.tsx";

export type AuthStatus = "loading" | "authenticated" | "anonymous" | "error";

export type AuthContextValue = {
  status: AuthStatus;
  session: Session;
  error: BackendError | null;
  signIn(email: string, password: string): Promise<BackendResult<Session>>;
  signOut(): Promise<BackendResult<void>>;
  refresh(): Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

/** Accede al estado de autenticación; lanza si no hay provider. */
export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth debe usarse dentro de AuthProvider.");
  return value;
}

type AuthSnapshot = {
  status: AuthStatus;
  session: Session;
  error: BackendError | null;
};

const INITIAL_SNAPSHOT: AuthSnapshot = { status: "loading", session: null, error: null };

/**
 * Recupera la sesión al montar y la mantiene disponible. Una sola
 * petición en vuelo (incluso con el doble montaje de StrictMode) y
 * guarda de carrera: solo la última operación iniciada aplica estado,
 * y nunca sobre un componente desmontado.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const client: BackendClient = useBackendClient();
  const [snapshot, setSnapshot] = useState<AuthSnapshot>(INITIAL_SNAPSHOT);
  const mountedRef = useRef(true);
  const opRef = useRef(0);
  const inflightRef = useRef<Promise<BackendResult<Session>> | null>(null);
  // Última presencia de sesión confirmada. Evita el bucle evento→refresh→
  // evento: solo se re-lee cuando la presencia CAMBIA (el SDK notifica
  // también las lecturas propias). `null` = aún sin confirmar.
  const hasSessionRef = useRef<boolean | null>(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const load = useCallback(
    async (markLoading: boolean) => {
      const op = opRef.current + 1;
      opRef.current = op;
      if (markLoading && mountedRef.current) {
        setSnapshot((prev) => ({ ...prev, status: "loading" }));
      }
      if (!inflightRef.current) {
        inflightRef.current = client.getSession().finally(() => {
          inflightRef.current = null;
        });
      }
      const result = await inflightRef.current;
      if (!mountedRef.current || opRef.current !== op) return;
      if (result.error) {
        setSnapshot({ status: "error", session: null, error: result.error });
      } else if (result.data) {
        hasSessionRef.current = true;
        setSnapshot({ status: "authenticated", session: result.data, error: null });
      } else {
        hasSessionRef.current = false;
        setSnapshot({ status: "anonymous", session: null, error: null });
      }
    },
    [client],
  );

  useEffect(() => {
    void load(false);
  }, [load]);

  // Sincronización cross-tab con el mecanismo oficial (`$store` +
  // BroadcastChannel del SDK): un login/logout en otra pestaña re-lee la
  // sesión aquí. La guarda de presencia evita relecturas redundantes y
  // el cleanup evita suscripciones duplicadas en StrictMode.
  useEffect(() => {
    const unsubscribe = client.subscribeSessionChange((hasSession) => {
      if (!mountedRef.current) return;
      if (hasSessionRef.current === hasSession) return;
      void load(false);
    });
    return unsubscribe;
  }, [client, load]);

  const signIn = useCallback(
    async (email: string, password: string): Promise<BackendResult<Session>> => {
      const op = opRef.current + 1;
      opRef.current = op;
      const result = await client.signIn(email, password);
      if (!mountedRef.current || opRef.current !== op) return result;
      setSnapshot((prev) => {
        if (result.error) {
          // Un fallo no perturba una sesión existente; solo registra el error.
          return prev.status === "authenticated"
            ? { ...prev, error: result.error }
            : { status: "anonymous", session: null, error: result.error };
        }
        if (result.data) {
          hasSessionRef.current = true;
          return { status: "authenticated", session: result.data, error: null };
        }
        return { status: "anonymous", session: null, error: result.error };
      });
      return result;
    },
    [client],
  );

  const signOut = useCallback(async (): Promise<BackendResult<void>> => {
    const op = opRef.current + 1;
    opRef.current = op;
    const result = await client.signOut();
    if (!mountedRef.current || opRef.current !== op) return result;
    setSnapshot((prev) => {
      if (result.error) return { ...prev, error: result.error };
      hasSessionRef.current = false;
      return { status: "anonymous", session: null, error: null };
    });
    return result;
  }, [client]);

  const refresh = useCallback(async (): Promise<void> => {
    await load(true);
  }, [load]);

  const value = useMemo<AuthContextValue>(
    () => ({ ...snapshot, signIn, signOut, refresh }),
    [snapshot, signIn, signOut, refresh],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
