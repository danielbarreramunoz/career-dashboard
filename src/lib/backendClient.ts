import { useMemo } from "react";
import type { BackendClient, BackendResult, Session } from "./backend";
import { getBackendConfigStatus } from "./amplifyBackendClient.ts";

export { getBackendConfigStatus };

/** Cliente local E1: sin red, devuelve vacío. Se conserva como doble offline; el real vive en `amplifyBackendClient.ts`. */
export function createLocalBackendClient(): BackendClient {
  const empty = <T>(data: T): BackendResult<T> => ({ data, error: null });

  return {
    async getSession(): Promise<BackendResult<Session>> {
      return empty(null);
    },
    async signIn(): Promise<BackendResult<Session>> {
      return {
        data: null,
        error: { code: "AUTH_UNAVAILABLE", message: "Autenticación no disponible en modo local." },
      };
    },
    async signOut() {
      return empty(undefined);
    },
    subscribeSessionChange(_listener: (hasSession: boolean) => void): () => void {
      return () => undefined;
    },
    async list() {
      return empty([]);
    },
    async getById<T>(table: string, id: string | number) {
      void table;
      void id;
      return empty(null as T | null) as BackendResult<T>;
    },
    async insert<T>(table: string, values: Record<string, unknown>) {
      void table;
      return empty(values as T);
    },
    async update<T>(table: string, id: string | number, values: Record<string, unknown>) {
      void table;
      void id;
      return empty(values as T);
    },
    async remove() {
      return empty(undefined);
    },
    async rpc<T>(fn: string) {
      void fn;
      return empty(null as T | null) as BackendResult<T>;
    },
  };
}

export function useLocalBackendClient(): BackendClient {
  return useMemo(() => createLocalBackendClient(), []);
}
