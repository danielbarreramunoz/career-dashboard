import { createContext, useContext, useMemo } from "react";
import type { ReactNode } from "react";
import type { BackendClient, BackendProviderProps } from "./backend.ts";
import { createAmplifyBackendClient } from "./amplifyBackendClient.ts";

const BackendContext = createContext<BackendClient | null>(null);

/** Provee un `BackendClient` ya construido a las páginas que lo consuman. */
export function BackendProvider({ children, client }: BackendProviderProps) {
  return <BackendContext.Provider value={client}>{children}</BackendContext.Provider>;
}

/** Accede al cliente del contexto; lanza si no hay provider. */
export function useBackendClient(): BackendClient {
  const client = useContext(BackendContext);
  if (!client) throw new Error("useBackendClient debe usarse dentro de BackendProvider.");
  return client;
}

/**
 * Construye el cliente real una sola vez por montaje (`useMemo`, sin red
 * en la construcción) y lo provee a toda la app.
 */
export function AmplifyBackendProvider({ children }: { children: ReactNode }) {
  const client = useMemo(() => createAmplifyBackendClient(), []);
  return <BackendProvider client={client}>{children}</BackendProvider>;
}
