import { useMemo } from "react";
import type { BackendClient, BackendResult, Session } from "./backend";

const backendUrl = import.meta.env.VITE_AMPLIFY_BACKEND_URL as string | undefined;
const publishableKey = import.meta.env
  .VITE_AMPLIFY_BACKEND_PUBLISHABLE_KEY as string | undefined;

export function getBackendConfigStatus() {
  return {
    configured: Boolean(backendUrl && publishableKey),
    backendUrl: backendUrl ?? null,
  };
}

/** Cliente local E1: sin red, devuelve vacío. Se sustituye en E2. */
export function createLocalBackendClient(): BackendClient {
  const empty = <T>(data: T): BackendResult<T> => ({ data, error: null });

  return {
    async getSession(): Promise<BackendResult<Session>> {
      return empty(null);
    },
    async signOut() {
      return empty(undefined);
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
