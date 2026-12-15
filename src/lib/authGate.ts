import type { AuthStatus } from "./authContext.tsx";
import type { BackendError } from "./backend.ts";

export type AuthGate = "loading" | "allow" | "login" | "retry";

/**
 * Sesión inequívocamente muerta: hay que volver a autenticar.
 * Códigos verificados en el SDK (`invalid_credential` es
 * `BEARER_REFUSED_ERROR_CODE`; `session_expired`/`session_not_found`
 * pertenecen a la unión `ErrorCode`) más el HTTP 401.
 */
export function isSessionDead(error: BackendError): boolean {
  if (typeof error.status === "number" && error.status === 401) return true;
  return /^(invalid_credential|session_expired|session_not_found|AUTH_NO_SESSION)$/i.test(
    error.code,
  );
}

/**
 * Decisión pura de la guardia de rutas (testeable sin React):
 * loading → espera sin mostrar contenido privado; authenticated → pasa;
 * anonymous o sesión muerta → login; otro error → reintentar.
 */
export function resolveAuthGate(status: AuthStatus, error: BackendError | null): AuthGate {
  if (status === "loading") return "loading";
  if (status === "authenticated") return "allow";
  if (status === "anonymous") return "login";
  return error && isSessionDead(error) ? "login" : "retry";
}
