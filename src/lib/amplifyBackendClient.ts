import { createClient } from "@aws-amplifygen3/backend-client-js";
import type { BackendClient as SdkBackendClient } from "@aws-amplifygen3/backend-client-js";
import type {
  BackendClient,
  BackendError,
  BackendListParams,
  BackendResult,
  Session,
} from "./backend.ts";

/**
 * Adaptador real de `BackendClient` sobre Amplify Gen 3 Data API.
 *
 * La UI solo conoce la interfaz `BackendClient` (`backend.ts`); este módulo
 * es el único que importa el SDK. La sesión nunca se degrada a anónimo en
 * silencio: sin sesión el SDK resuelve `data.session === null`, y cualquier
 * fallo (red, 401, RLS) se traduce a `BackendError` con su código y estado.
 */

export const BACKEND_NOT_CONFIGURED_CODE = "BACKEND_NOT_CONFIGURED";
export const AUTH_NO_SESSION_CODE = "AUTH_NO_SESSION";

/** Error con la forma que expone PostgREST/auth a través del SDK. */
type SdkErrorShape = {
  message?: unknown;
  code?: unknown;
  status?: unknown;
};

/** Envoltorio `{ data, error }` que devuelven las lecturas/escrituras. */
export type SdkDataEnvelope = {
  data: unknown;
  error: SdkErrorShape | null;
  status?: number;
};

/** Consulta encadenable mínima que usa el adaptador (thenable como el SDK). */
export type SdkQueryShape = {
  select(columns?: string): SdkQueryShape;
  eq(column: string, value: string | number | boolean | null): SdkQueryShape;
  order(column: string, options?: { ascending?: boolean }): SdkQueryShape;
  limit(count: number): SdkQueryShape;
  range(from: number, to: number): SdkQueryShape;
  insert(values: unknown): SdkQueryShape;
  update(values: unknown): SdkQueryShape;
  delete(): SdkQueryShape;
  single(): PromiseLike<SdkDataEnvelope>;
  maybeSingle(): PromiseLike<SdkDataEnvelope>;
} & PromiseLike<SdkDataEnvelope>;

/** Superficie mínima del SDK que consume el adaptador (punto de inyección). */
export type SdkClientShape = {
  auth: {
    getSession(): Promise<{
      data: { session: { user: { id: string; email?: string } } | null };
      error: SdkErrorShape | null;
    }>;
    signIn: {
      email(params: { email: string; password: string }): Promise<{
        data: unknown;
        error: SdkErrorShape | null;
      }>;
    };
    signOut(): Promise<{ error: SdkErrorShape | null }>;
    /**
     * Store reactivo oficial (`backend.auth.$store`): `subscribe`
     * devuelve para cancelar y no invoca al suscribir.
     */
    $store: {
      subscribe(listener: (state: unknown) => void): () => void;
    };
  };
  from(table: string): SdkQueryShape;
  rpc(fn: string, args?: Record<string, unknown>): PromiseLike<SdkDataEnvelope>;
};

export type BackendEnv = {
  backendUrl: string | null;
  publishableKey: string | null;
};

type EnvKey = "AMPLIFY_BACKEND_URL" | "AMPLIFY_BACKEND_PUBLISHABLE_KEY";

/**
 * Lee las dos variables públicas. En Vite llegan por `define`
 * (ver `vite.config.ts`), que solo sustituye el acceso con nombre
 * literal; por eso los accesos son literales y no dinámicos. Fuera del
 * navegador se acepta `process.env` (pruebas Node). Vacío = ausente.
 */
function readViteValue(key: EnvKey): string | undefined {
  const metaEnv = (import.meta as unknown as { env?: unknown }).env;
  if (typeof metaEnv !== "object" || metaEnv === null) return undefined;
  // Intencionadamente literales: es la forma que `define` sustituye.
  const value =
    key === "AMPLIFY_BACKEND_URL"
      ? import.meta.env.AMPLIFY_BACKEND_URL
      : import.meta.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY;
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

function readNodeValue(key: EnvKey): string | undefined {
  const holder = globalThis as unknown as { process?: { env?: Record<string, unknown> } };
  const raw = holder.process?.env?.[key];
  return typeof raw === "string" && raw.length > 0 ? raw : undefined;
}

function readEnvValue(key: EnvKey): string | undefined {
  return readViteValue(key) ?? readNodeValue(key);
}

export function readBackendEnv(): BackendEnv {
  return {
    backendUrl: readEnvValue("AMPLIFY_BACKEND_URL") ?? null,
    publishableKey: readEnvValue("AMPLIFY_BACKEND_PUBLISHABLE_KEY") ?? null,
  };
}

export function getBackendConfigStatus() {
  const { backendUrl, publishableKey } = readBackendEnv();
  return {
    configured: Boolean(backendUrl && publishableKey),
    backendUrl,
  };
}

/** Lee presencia de sesión de un estado del store sin acoplarse a su forma. */
function readHasSession(state: unknown): boolean {
  if (typeof state !== "object" || state === null) return false;
  const data = (state as { data?: unknown }).data;
  if (typeof data !== "object" || data === null) return false;
  return (data as { session?: unknown }).session != null;
}

function notConfiguredError(): BackendError {
  return {
    code: BACKEND_NOT_CONFIGURED_CODE,
    message:
      "Backend no configurado: faltan AMPLIFY_BACKEND_URL o AMPLIFY_BACKEND_PUBLISHABLE_KEY.",
  };
}

/** Traduce cualquier fallo (PostgREST, auth o red) a `BackendError`. */
export function toBackendError(error: unknown, status?: unknown): BackendError {
  if (typeof error === "object" && error !== null) {
    const shape = error as SdkErrorShape;
    const message =
      typeof shape.message === "string" && shape.message.length > 0
        ? shape.message
        : "Error desconocido del backend.";
    const code =
      typeof shape.code === "string" && shape.code.length > 0 ? shape.code : "UNKNOWN";
    const result: BackendError = { code, message };
    const rawStatus = status ?? shape.status;
    if (typeof rawStatus === "number") result.status = rawStatus;
    return result;
  }
  return {
    code: "UNKNOWN",
    message: error instanceof Error ? error.message : String(error),
  };
}

/**
 * Envuelve la forma mínima del SDK tras `BackendClient`. Acepta `null`
 * (sin configuración): cada método devuelve `BACKEND_NOT_CONFIGURED`.
 */
export function createBackendClientFromShape(sdk: SdkClientShape | null): BackendClient {
  async function readSession(): Promise<BackendResult<Session>> {
    if (!sdk) return { data: null, error: notConfiguredError() };
    try {
      const { data, error } = await sdk.auth.getSession();
      if (error) return { data: null, error: toBackendError(error) };
      const user = data?.session?.user ?? null;
      if (!user) return { data: null, error: null };
      return { data: { userId: user.id, email: user.email ?? null }, error: null };
    } catch (error) {
      return { data: null, error: toBackendError(error) };
    }
  }

  return {
    async getSession(): Promise<BackendResult<Session>> {
      return readSession();
    },

    async signIn(email: string, password: string): Promise<BackendResult<Session>> {
      if (!sdk) return { data: null, error: notConfiguredError() };
      try {
        const { error } = await sdk.auth.signIn.email({ email, password });
        if (error) return { data: null, error: toBackendError(error) };
      } catch (error) {
        return { data: null, error: toBackendError(error) };
      }
      // Relectura canónica: no depende de la forma de la respuesta del
      // sign-in y confirma que la sesión quedó establecida.
      const session = await readSession();
      if (!session.error && !session.data) {
        return {
          data: null,
          error: {
            code: AUTH_NO_SESSION_CODE,
            message: "Inicio de sesión incompleto: se requiere un paso adicional de verificación.",
          },
        };
      }
      return session;
    },

    async signOut(): Promise<BackendResult<void>> {
      if (!sdk) return { data: null, error: notConfiguredError() };
      try {
        const { error } = await sdk.auth.signOut();
        if (error) return { data: null, error: toBackendError(error) };
        return { data: undefined, error: null };
      } catch (error) {
        return { data: null, error: toBackendError(error) };
      }
    },

    subscribeSessionChange(listener: (hasSession: boolean) => void): () => void {
      // Sin SDK o sin store oficial: sin notificaciones, sin errores.
      const store = sdk?.auth.$store;
      if (!store || typeof store.subscribe !== "function") return () => undefined;
      return store.subscribe((state: unknown) => {
        listener(readHasSession(state));
      });
    },

    async list<T>(table: string, params?: BackendListParams): Promise<BackendResult<T[]>> {
      if (!sdk) return { data: null, error: notConfiguredError() };
      try {
        let query = sdk.from(table).select("*");
        if (params?.orderBy) {
          query = query.order(params.orderBy, { ascending: params.ascending ?? true });
        }
        if (params?.offset !== undefined && params?.limit !== undefined) {
          query = query.range(params.offset, params.offset + params.limit - 1);
        } else if (params?.limit !== undefined) {
          query = query.limit(params.limit);
        } else if (params?.offset !== undefined) {
          query = query.range(params.offset, params.offset + 999);
        }
        const { data, error, status } = await query;
        if (error) return { data: null, error: toBackendError(error, status) };
        return { data: (Array.isArray(data) ? data : []) as T[], error: null };
      } catch (error) {
        return { data: null, error: toBackendError(error) };
      }
    },

    async getById<T>(table: string, id: string | number): Promise<BackendResult<T>> {
      if (!sdk) return { data: null, error: notConfiguredError() };
      try {
        const { data, error, status } = await sdk
          .from(table)
          .select("*")
          .eq("id", id)
          .maybeSingle();
        if (error) return { data: null, error: toBackendError(error, status) };
        return { data: (data ?? null) as T, error: null };
      } catch (error) {
        return { data: null, error: toBackendError(error) };
      }
    },

    async insert<T>(table: string, values: Record<string, unknown>): Promise<BackendResult<T>> {
      if (!sdk) return { data: null, error: notConfiguredError() };
      try {
        // Los valores se envían tal cual: `owner_id` lo fija PostgreSQL
        // con `default auth.uid()`; nunca se inyecta identidad aquí.
        const { data, error, status } = await sdk.from(table).insert(values).select().single();
        if (error) return { data: null, error: toBackendError(error, status) };
        return { data: (data ?? null) as T, error: null };
      } catch (error) {
        return { data: null, error: toBackendError(error) };
      }
    },

    async update<T>(
      table: string,
      id: string | number,
      values: Record<string, unknown>,
    ): Promise<BackendResult<T>> {
      if (!sdk) return { data: null, error: notConfiguredError() };
      try {
        const { data, error, status } = await sdk
          .from(table)
          .update(values)
          .eq("id", id)
          .select()
          .single();
        if (error) return { data: null, error: toBackendError(error, status) };
        return { data: (data ?? null) as T, error: null };
      } catch (error) {
        return { data: null, error: toBackendError(error) };
      }
    },

    async remove(table: string, id: string | number): Promise<BackendResult<void>> {
      if (!sdk) return { data: null, error: notConfiguredError() };
      try {
        // PostgREST responde 204 aunque ninguna fila coincida (RLS filtra
        // en silencio): éxito aquí significa "sin error", no necesariamente
        // "fila eliminada". Quien necesite certeza debe re-leer (ver E2.7.5).
        const { error, status } = await sdk.from(table).delete().eq("id", id);
        if (error) return { data: null, error: toBackendError(error, status) };
        return { data: undefined, error: null };
      } catch (error) {
        return { data: null, error: toBackendError(error) };
      }
    },

    async rpc<T>(fn: string, args?: Record<string, unknown>): Promise<BackendResult<T>> {
      if (!sdk) return { data: null, error: notConfiguredError() };
      try {
        const { data, error, status } = await sdk.rpc(fn, args);
        if (error) return { data: null, error: toBackendError(error, status) };
        return { data: (data ?? null) as T, error: null };
      } catch (error) {
        return { data: null, error: toBackendError(error) };
      }
    },
  };
}

/** Envuelve un cliente real del SDK tras la interfaz `BackendClient`. */
export function wrapSdkClient(sdk: SdkBackendClient): BackendClient {
  // Cast deliberado y verificado en E2.7.5: el SDK distingue etapas del
  // builder (`from()` devuelve PostgrestQueryBuilder sin eq/order/… hasta
  // `select()`), así que ninguna forma estática única cubre la cadena.
  // La compatibilidad se verifica con mocks (secuencias de llamadas) +
  // E2E contra el backend real. Ver `SdkClientShape`.
  return createBackendClientFromShape(sdk as unknown as SdkClientShape);
}

export type AmplifyBackendClientOverrides = {
  backendUrl?: string;
  publishableKey?: string;
};

/**
 * Construye el cliente real una vez (ver provider). Sin configuración
 * devuelve un cliente que responde `BACKEND_NOT_CONFIGURED` en cada
 * método; construirlo nunca hace red.
 */
export function createAmplifyBackendClient(overrides?: AmplifyBackendClientOverrides): BackendClient {
  const env = readBackendEnv();
  const backendUrl = overrides?.backendUrl ?? env.backendUrl ?? undefined;
  const publishableKey = overrides?.publishableKey ?? env.publishableKey ?? undefined;
  if (!backendUrl || !publishableKey) return createBackendClientFromShape(null);
  return wrapSdkClient(createClient(backendUrl, publishableKey));
}
