import type { ReactNode } from "react";

export type BackendListParams = {
  limit?: number;
  offset?: number;
  orderBy?: string;
  ascending?: boolean;
};

export type BackendResult<T> = {
  data: T | null;
  error: BackendError | null;
};

export type BackendError = {
  code: string;
  message: string;
  status?: number;
};

export type Session = {
  userId: string;
  email: string | null;
} | null;

/**
 * Interfaz que usarán las features para acceder a datos.
 * E1: implementación en memoria / vacía. E2: Amplify Data API.
 * Los componentes nunca importan Amplify directamente.
 */
export interface BackendClient {
  getSession(): Promise<BackendResult<Session>>;
  signOut(): Promise<BackendResult<void>>;
  list<T>(table: string, params?: BackendListParams): Promise<BackendResult<T[]>>;
  getById<T>(table: string, id: string | number): Promise<BackendResult<T>>;
  insert<T>(table: string, values: Record<string, unknown>): Promise<BackendResult<T>>;
  update<T>(
    table: string,
    id: string | number,
    values: Record<string, unknown>,
  ): Promise<BackendResult<T>>;
  remove(table: string, id: string | number): Promise<BackendResult<void>>;
  rpc<T>(fn: string, args?: Record<string, unknown>): Promise<BackendResult<T>>;
}

export type BackendProviderProps = {
  children: ReactNode;
  client: BackendClient;
};
